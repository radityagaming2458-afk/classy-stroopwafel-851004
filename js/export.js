/**
 * Export & Backup utilities for DompetKu
 * Ekspor CSV, Backup/Restore JSON, dan Cetak Laporan Keuangan
 */

const ExportService = {
  // Ekspor Transaksi ke CSV
  exportTransactionsToCSV() {
    if (!store.transactions || store.transactions.length === 0) {
      alert('Belum ada transaksi untuk diekspor!');
      return;
    }

    const headers = ['ID', 'Tanggal', 'Jam', 'Tipe', 'Kategori', 'Dompet', 'Nominal (Rp)', 'Catatan'];
    const rows = store.transactions.map(tx => {
      const typeLabel = tx.type === 'income' ? 'Pemasukan' : (tx.type === 'expense' ? 'Pengeluaran' : 'Transfer');
      const categoryObj = (tx.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).find(c => c.id === tx.categoryId);
      const categoryName = tx.type === 'transfer' ? 'Transfer' : (categoryObj ? categoryObj.name : tx.categoryId);
      const walletObj = store.wallets.find(w => w.id === tx.walletId);
      const walletName = walletObj ? walletObj.name : tx.walletId;
      
      const safeNotes = `"${(tx.notes || '').replace(/"/g, '""')}"`;
      return [
        tx.id,
        tx.date,
        tx.time,
        typeLabel,
        `"${String(categoryName).replace(/"/g, '""')}"`,
        `"${String(walletName).replace(/"/g, '""')}"`,
        tx.amount,
        safeNotes
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `DompetKu_Laporan_${toLocalDateStr()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  // Backup Semua Data ke File JSON
  backupToJSON() {
    const backupData = {
      appName: 'DompetKu',
      version: '1.0.0',
      exportDate: new Date().toISOString(),
      transactions: store.transactions,
      savings: store.savings,
      wallets: store.wallets,
      budget: store.budget,
      settings: store.settings
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `DompetKu_Backup_${toLocalDateStr()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  },

  // Restore dari File JSON
  restoreFromJSON(file, onSuccess, onError) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
      try {
        const parsed = JSON.parse(event.target.result);
        if (!parsed.transactions || !parsed.savings || !parsed.wallets) {
          throw new Error('Format file backup tidak valid.');
        }

        store.transactions = parsed.transactions;
        store.savings = parsed.savings;
        store.wallets = parsed.wallets;
        if (parsed.budget) store.budget = parsed.budget;
        if (parsed.settings) store.settings = { ...store.settings, ...parsed.settings };

        store.saveTransactions();
        store.saveSavings();
        store.saveWallets();
        store.saveBudget();
        store.saveSettings();

        if (typeof applyTheme === 'function') applyTheme();
        if (typeof updateHideBalanceIcon === 'function') updateHideBalanceIcon();
        if (onSuccess) onSuccess();
      } catch (err) {
        if (onError) onError(err);
      }
    };
    reader.readAsText(file);
  },

  // Cetak / Print Ringkasan Laporan
  printReport() {
    const summary = store.getMonthlySummary();
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan.');
      return;
    }
    const today = new Date().toLocaleDateString('id-ID', { dateStyle: 'full' });

    let rowsHtml = '';
    store.transactions.slice(0, 50).forEach(tx => {
      const typeColor = tx.type === 'income' ? '#10B981' : (tx.type === 'transfer' ? '#6366F1' : '#EF4444');
      const sign = tx.type === 'income' ? '+' : (tx.type === 'transfer' ? '↔' : '-');
      const cat = (tx.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).find(c => c.id === tx.categoryId);
      const catName = tx.type === 'transfer' ? 'Transfer' : (cat ? cat.name : tx.categoryId);

      rowsHtml += `
        <tr style="border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 8px;">${tx.date}</td>
          <td style="padding: 8px;">${catName}</td>
          <td style="padding: 8px;">${AppStore.escapeHtml(tx.notes || '-')}</td>
          <td style="padding: 8px; font-weight: bold; color: ${typeColor}; text-align: right;">
            ${sign} ${AppStore.formatRupiah(tx.amount)}
          </td>
        </tr>
      `;
    });

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Laporan Keuangan - DompetKu</title>
        <style>
          body { font-family: sans-serif; padding: 24px; color: #1E293B; line-height: 1.5; }
          .header { text-align: center; margin-bottom: 24px; border-bottom: 2px solid #10B981; padding-bottom: 12px; }
          .summary-box { display: flex; justify-content: space-between; margin-bottom: 24px; background: #F1F5F9; padding: 16px; border-radius: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          th { background: #E2E8F0; padding: 10px; text-align: left; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h2 style="margin: 0; color: #10B981;">DOMPETKU - CATATAN KEUANGAN</h2>
          <p style="margin: 4px 0; color: #64748B;">Laporan Transaksi & Simpanan Pribadi</p>
          <small>Dicetak pada: ${today}</small>
        </div>
        
        <div class="summary-box">
          <div>
            <div>Pemasukan Bulan Ini:</div>
            <strong style="color: #10B981; font-size: 18px;">${AppStore.formatRupiah(summary.totalIncome)}</strong>
          </div>
          <div>
            <div>Pengeluaran Bulan Ini:</div>
            <strong style="color: #EF4444; font-size: 18px;">${AppStore.formatRupiah(summary.totalExpense)}</strong>
          </div>
          <div>
            <div>Total Simpanan/Tabungan:</div>
            <strong style="color: #3B82F6; font-size: 18px;">${AppStore.formatRupiah(store.getTotalSavings())}</strong>
          </div>
        </div>

        <div class="no-print" style="margin-bottom: 16px;">
          <button onclick="window.print()" style="padding: 10px 20px; background: #10B981; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">
            🖨️ Cetak / Simpan PDF
          </button>
        </div>

        <h3>Daftar Transaksi Terakhir</h3>
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Kategori</th>
              <th>Keterangan</th>
              <th style="text-align: right;">Nominal</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  }
};
