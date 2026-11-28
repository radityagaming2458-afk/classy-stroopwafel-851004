/**
 * Core Application Logic for DompetKu
 * Mengatur navigasi, modal, interaksi pengguna, dan render antarmuka.
 */

// State UI Aktif
let currentTab = 'beranda';
let selectedCategory = 'makanan';
let currentTransactionType = 'expense';
let activeSavingsActionGoalId = null;

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  applyTheme();
  updateHideBalanceIcon();
  setupEventListeners();
  renderApp();
  registerServiceWorker();
  updateTimeHeader();
  setInterval(updateTimeHeader, 60000);
}

// Update jam di status bar HP mockup
function updateTimeHeader() {
  const clockEl = document.getElementById('phoneClock');
  if (clockEl) {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
  }
}

// Navigasi Tab
function switchTab(tabId) {
  currentTab = tabId;

  // Sembunyikan semua konten tab
  const tabs = ['beranda', 'transaksi', 'simpanan', 'analisis', 'akun'];
  tabs.forEach(tab => {
    const el = document.getElementById(`tab-${tab}`);
    if (el) {
      if (tab === tabId) {
        el.classList.remove('hidden');
        el.classList.add('animate-fade-in');
      } else {
        el.classList.add('hidden');
        el.classList.remove('animate-fade-in');
      }
    }

    // Update styling nav button
    const btn = document.getElementById(`nav-btn-${tab}`);
    if (btn) {
      if (tab === tabId) {
        btn.classList.add('text-emerald-400');
        btn.classList.remove('text-slate-400');
      } else {
        btn.classList.remove('text-emerald-400');
        btn.classList.add('text-slate-400');
      }
    }
  });

  // Re-render konten spesifik jika diperlukan
  if (tabId === 'analisis') {
    setTimeout(() => {
      renderCategoryChart();
      renderTrendChart();
      updateFinancialHealthScore();
    }, 50);
  } else if (tabId === 'transaksi') {
    renderTransactionHistory();
  } else if (tabId === 'simpanan') {
    renderSavingsList();
  } else if (tabId === 'beranda') {
    renderHome();
  } else if (tabId === 'akun') {
    renderWalletsList();
  }

  // Scroll ke paling atas konten
  const scrollContainer = document.getElementById('mobileScrollArea');
  if (scrollContainer) {
    scrollContainer.scrollTop = 0;
  }
}

// Render Keseluruhan
function renderApp() {
  renderHome();
  renderTransactionHistory();
  renderSavingsList();
  renderWalletsList();
  renderWalletsDropdown();
}

// --- TAB BERANDA ---
function renderHome() {
  const totalBalance = store.getTotalWalletBalance();
  const summary = store.getMonthlySummary();
  const totalSavings = store.getTotalSavings();

  // Saldo Utama
  const balanceEl = document.getElementById('totalBalanceDisplay');
  if (balanceEl) {
    if (store.settings.hideBalance) {
      balanceEl.textContent = 'Rp ••••••••';
    } else {
      balanceEl.textContent = AppStore.formatRupiah(totalBalance);
    }
  }

  // Ringkasan Pemasukan & Pengeluaran Bulan Ini
  const incomeEl = document.getElementById('monthlyIncomeDisplay');
  const expenseEl = document.getElementById('monthlyExpenseDisplay');
  const savingsCardEl = document.getElementById('totalSavingsDisplay');

  if (incomeEl) incomeEl.textContent = AppStore.formatRupiah(summary.totalIncome);
  if (expenseEl) expenseEl.textContent = AppStore.formatRupiah(summary.totalExpense);
  if (savingsCardEl) savingsCardEl.textContent = AppStore.formatRupiah(totalSavings);

  // Status Anggaran Bulanan (Budget)
  renderBudgetStatus(summary.totalExpense);

  // Target Simpanan Terdekat
  renderFeaturedSavings();

  // Transaksi Terkini (5 terbaru)
  renderRecentTransactions();
}

function renderBudgetStatus(totalExpense) {
  const limit = store.budget.monthlyLimit || 3000000;
  const pct = Math.min(100, Math.round((totalExpense / limit) * 100));

  const budgetUsedEl = document.getElementById('budgetUsedDisplay');
  const budgetLimitEl = document.getElementById('budgetLimitDisplay');
  const budgetBarEl = document.getElementById('budgetProgressBar');
  const budgetStatusText = document.getElementById('budgetStatusText');

  if (budgetUsedEl) budgetUsedEl.textContent = AppStore.formatRupiah(totalExpense);
  if (budgetLimitEl) budgetLimitEl.textContent = `Limit: ${AppStore.formatRupiah(limit)}`;
  if (budgetBarEl) {
    budgetBarEl.style.width = `${pct}%`;
    if (pct >= 100) {
      budgetBarEl.className = 'h-2.5 rounded-full bg-rose-500 transition-all duration-500';
    } else if (pct >= 80) {
      budgetBarEl.className = 'h-2.5 rounded-full bg-amber-500 transition-all duration-500';
    } else {
      budgetBarEl.className = 'h-2.5 rounded-full bg-emerald-500 transition-all duration-500';
    }
  }

  if (budgetStatusText) {
    if (pct >= 100) {
      budgetStatusText.innerHTML = '<span class="text-rose-400 font-bold">⚠️ Melebihi Anggaran!</span>';
    } else if (pct >= 80) {
      budgetStatusText.innerHTML = `<span class="text-amber-400 font-medium">Sisa ${AppStore.formatRupiah(limit - totalExpense)} (${100 - pct}% tersisa)</span>`;
    } else {
      budgetStatusText.innerHTML = `<span class="text-emerald-400 font-medium">Aman (${pct}% terpakai)</span>`;
    }
  }
}

function renderFeaturedSavings() {
  const container = document.getElementById('featuredSavingsContainer');
  if (!container) return;

  if (store.savings.length === 0) {
    container.innerHTML = `
      <div class="glass-card rounded-2xl p-4 text-center">
        <p class="text-xs text-slate-400 mb-2">Belum ada target tabungan dibuat.</p>
        <button onclick="openAddSavingsModal()" class="text-xs text-emerald-400 font-semibold hover:underline">
          + Buat Target Tabungan Pertama
        </button>
      </div>
    `;
    return;
  }

  // Tampilkan 2 tabungan teratas
  const featured = store.savings.slice(0, 2);
  let html = '';

  featured.forEach(item => {
    const pct = Math.min(100, Math.round((item.currentAmount / item.targetAmount) * 100));
    html += `
      <div class="glass-card rounded-2xl p-3.5 mb-2.5 border border-slate-700/50 hover:border-emerald-500/30 transition-all">
        <div class="flex items-center justify-between mb-2">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl flex items-center justify-center text-white" style="background-color: ${item.color || '#10B981'}">
              <i class="fa-solid ${item.icon || 'fa-piggy-bank'} text-sm"></i>
            </div>
            <div>
              <h4 class="text-xs font-bold text-slate-200 line-clamp-1">${AppStore.escapeHtml(item.name)}</h4>
              <p class="text-[10px] text-slate-400">${pct}% tercapai</p>
            </div>
          </div>
          <button onclick="openSavingsActionModal('${item.id}', 'deposit')" class="px-2.5 py-1 text-[11px] font-semibold bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30 active:scale-95">
            + Nabung
          </button>
        </div>
        
        <div class="w-full bg-slate-700/60 rounded-full h-2 mb-1.5 overflow-hidden">
          <div class="h-2 rounded-full transition-all duration-500" style="width: ${pct}%; background-color: ${item.color || '#10B981'};"></div>
        </div>

        <div class="flex justify-between gap-2 text-[11px]">
          <span class="amount text-slate-300 font-medium">${AppStore.formatRupiah(item.currentAmount)}</span>
          <span class="amount text-right text-slate-400">Target: ${AppStore.formatRupiah(item.targetAmount)}</span>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

function renderRecentTransactions() {
  const container = document.getElementById('recentTransactionsList');
  if (!container) return;

  const recent = store.transactions.slice(0, 5);
  if (recent.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 text-slate-400 text-xs">
        <i class="fa-regular fa-clipboard text-2xl mb-1 text-slate-500 block"></i>
        Belum ada transaksi hari ini.
      </div>
    `;
    return;
  }

  container.innerHTML = recent.map(tx => createTransactionRowHtml(tx)).join('');
}

// Template Baris Transaksi
function createTransactionRowHtml(tx) {
  const isIncome = tx.type === 'income';
  const isTransfer = tx.type === 'transfer';
  const categoryList = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const cat = { ...(categoryList.find(c => c.id === tx.categoryId) || { name: tx.categoryId, icon: 'fa-circle-question', color: '#64748B' }) };
  const wallet = store.wallets.find(w => w.id === tx.walletId) || { name: 'Dompet' };

  let iconClass = cat.icon;
  let bgIconColor = cat.color;
  let amountPrefix = '- ';
  let amountColor = 'text-rose-400';

  if (isIncome) {
    amountPrefix = '+ ';
    amountColor = 'text-emerald-400';
  } else if (isTransfer) {
    const toWallet = store.wallets.find(w => w.id === tx.toWalletId);
    cat.name = `Transfer ke ${toWallet ? toWallet.name : 'Dompet'}`;
    iconClass = 'fa-arrow-right-arrow-left';
    bgIconColor = '#6366F1';
    amountPrefix = '↔ ';
    amountColor = 'text-indigo-400';
  }

  return `
    <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-800/40 border border-slate-700/40 mb-2 hover:bg-slate-800/70 transition-all">
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm" style="background-color: ${bgIconColor}">
          <i class="fa-solid ${iconClass} text-sm"></i>
        </div>
        <div class="overflow-hidden min-w-0">
          <h4 class="text-xs font-bold text-slate-200 truncate">${AppStore.escapeHtml(cat.name)}</h4>
          <p class="text-[10px] text-slate-400 truncate">${AppStore.escapeHtml(tx.notes || wallet.name)} • ${tx.date}</p>
        </div>
      </div>
      <div class="text-right min-w-0 max-w-[50%]">
        <span class="amount text-xs font-bold ${amountColor} block">
          ${amountPrefix}${AppStore.formatRupiah(tx.amount)}
        </span>
        <button onclick="confirmDeleteTx('${tx.id}')" class="text-[10px] text-slate-500 hover:text-rose-400 transition-colors">
          <i class="fa-regular fa-trash-can"></i>
        </button>
      </div>
    </div>
  `;
}

// --- TAB TRANSAKSI (RIWAYAT) ---
function renderTransactionHistory() {
  const container = document.getElementById('allTransactionsList');
  if (!container) return;

  const searchQuery = (document.getElementById('txSearchInput')?.value || '').toLowerCase();
  const filterType = document.getElementById('txFilterType')?.value || 'all';

  let filtered = store.transactions.filter(tx => {
    if (filterType !== 'all' && tx.type !== filterType) return false;
    if (searchQuery) {
      const cat = (tx.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).find(c => c.id === tx.categoryId);
      const catName = cat ? cat.name.toLowerCase() : '';
      const notes = (tx.notes || '').toLowerCase();
      if (!catName.includes(searchQuery) && !notes.includes(searchQuery)) {
        return false;
      }
    }
    return true;
  });

  const filterSummaryEl = document.getElementById('filterSummaryHeader');

  if (filtered.length === 0) {
    if (filterSummaryEl) filterSummaryEl.innerHTML = '';
    container.innerHTML = `
      <div class="text-center py-12 text-slate-400 text-xs">
        <i class="fa-solid fa-magnifying-glass text-3xl mb-2 text-slate-600 block"></i>
        Tidak ada transaksi yang cocok dengan filter.
      </div>
    `;
    return;
  }

  // Ringkasan Total Hasil Filter
  let totalIn = 0;
  let totalOut = 0;
  filtered.forEach(t => {
    if (t.type === 'income') totalIn += t.amount;
    if (t.type === 'expense') totalOut += t.amount;
  });

  if (filterSummaryEl) {
    filterSummaryEl.innerHTML = `
      <div class="flex flex-wrap justify-between items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 mb-3 px-1">
        <span>Menampilkan <strong>${filtered.length}</strong> transaksi</span>
        <span class="amount text-emerald-400">+${AppStore.formatRupiah(totalIn)}</span>
        <span class="amount text-rose-400">-${AppStore.formatRupiah(totalOut)}</span>
      </div>
    `;
  }

  container.innerHTML = filtered.map(tx => createTransactionRowHtml(tx)).join('');
}

// --- TAB SIMPANAN & CELENGAN TARGET ---
function renderSavingsList() {
  const container = document.getElementById('savingsListContainer');
  const totalSavingsEl = document.getElementById('savingsTabTotalAmount');
  if (totalSavingsEl) {
    totalSavingsEl.textContent = AppStore.formatRupiah(store.getTotalSavings());
  }

  if (!container) return;

  if (store.savings.length === 0) {
    container.innerHTML = `
      <div class="glass-card rounded-2xl p-8 text-center my-4">
        <div class="w-14 h-14 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-3">
          <i class="fa-solid fa-piggy-bank text-2xl"></i>
        </div>
        <h4 class="text-sm font-bold text-slate-200 mb-1">Mulai Menabung Sekarang!</h4>
        <p class="text-xs text-slate-400 mb-4">Buat target tabungan seperti Dana Darurat, Liburan, Gadget, atau Rumah Impian.</p>
        <button onclick="openAddSavingsModal()" class="px-4 py-2 bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20">
          + Buat Target Tabungan
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = store.savings.map(item => {
    const pct = Math.min(100, Math.round((item.currentAmount / item.targetAmount) * 100));
    const isCompleted = pct >= 100;

    // Kalkulasi estimasi sisa tabungan & hari
    let remainingInfo = '';
    if (item.targetDate) {
      const today = new Date();
      const targetDate = new Date(item.targetDate);
      const diffTime = targetDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 0 && !isCompleted) {
        const remainingAmount = item.targetAmount - item.currentAmount;
        const perDay = Math.ceil(remainingAmount / diffDays);
        const perMonth = Math.ceil(remainingAmount / Math.max(1, (diffDays / 30)));
        remainingInfo = `
          <div class="mt-2.5 pt-2 border-t border-slate-700/50 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-400">
            <span class="shrink-0">⏳ Sisa <strong>${diffDays} hari</strong></span>
            <span class="amount">Nabung: <strong class="text-emerald-400">${AppStore.formatRupiah(perDay)}/hari</strong> (atau ${AppStore.formatRupiah(perMonth)}/bln)</span>
          </div>
        `;
      } else if (isCompleted) {
        remainingInfo = `
          <div class="mt-2.5 pt-2 border-t border-slate-700/50 text-[10px] text-emerald-400 font-semibold text-center">
            🎉 Selamat! Target Tabungan Ini Sudah Tercapai Penuh!
          </div>
        `;
      }
    }

    return `
      <div class="glass-card rounded-2xl p-4 mb-3 border border-slate-700/60 hover:border-emerald-500/40 transition-all">
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-white text-base shadow" style="background-color: ${item.color || '#10B981'}">
              <i class="fa-solid ${item.icon || 'fa-piggy-bank'}"></i>
            </div>
            <div class="min-w-0">
              <h4 class="text-sm font-bold text-slate-100 truncate">${AppStore.escapeHtml(item.name)}</h4>
              <p class="text-[11px] text-slate-400 truncate">${AppStore.escapeHtml(item.notes || 'Tabungan Impian')}</p>
            </div>
          </div>
          <div class="flex items-center gap-1">
            <button onclick="deleteSavings('${item.id}')" class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700/50 flex items-center justify-center text-xs">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="w-full bg-slate-700/50 rounded-full h-3 mb-2 overflow-hidden p-0.5">
          <div class="h-2 rounded-full transition-all duration-700 ${isCompleted ? 'bg-emerald-400 animate-pulse' : ''}" style="width: ${pct}%; background-color: ${isCompleted ? '#34D399' : item.color};"></div>
        </div>

        <div class="flex justify-between items-start gap-3 text-xs mb-3">
          <div class="min-w-0">
            <span class="text-slate-400 text-[10px] block">Terkumpul:</span>
            <span class="amount block font-bold text-slate-100">${AppStore.formatRupiah(item.currentAmount)}</span>
          </div>
          <div class="text-right min-w-0">
            <span class="text-slate-400 text-[10px] block">Target (${pct}%):</span>
            <span class="amount block font-bold text-slate-300">${AppStore.formatRupiah(item.targetAmount)}</span>
          </div>
        </div>

        <!-- Tombol Aksi Nabung & Tarik -->
        <div class="grid grid-cols-2 gap-2">
          <button onclick="openSavingsActionModal('${item.id}', 'deposit')" class="py-2 px-3 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold hover:bg-emerald-500 hover:text-slate-950 transition-all flex items-center justify-center gap-1.5 active:scale-95">
            <i class="fa-solid fa-plus text-[10px]"></i> Setor Nabung
          </button>
          <button onclick="openSavingsActionModal('${item.id}', 'withdraw')" class="py-2 px-3 rounded-xl bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold hover:bg-slate-700 transition-all flex items-center justify-center gap-1.5 active:scale-95">
            <i class="fa-solid fa-arrow-down text-[10px]"></i> Tarik Dana
          </button>
        </div>

        ${remainingInfo}
      </div>
    `;
  }).join('');
}

// --- TAB DOMPET & AKUN ---
function renderWalletsList() {
  const container = document.getElementById('walletsListContainer');
  if (!container) return;

  container.innerHTML = store.wallets.map(w => `
    <div class="glass-card rounded-2xl p-3.5 mb-2.5 flex items-center justify-between gap-3 border border-slate-700/60">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-white" style="background-color: ${w.color || '#3B82F6'}">
          <i class="fa-solid ${w.icon || 'fa-wallet'} text-sm"></i>
        </div>
        <div class="min-w-0">
          <h4 class="text-xs font-bold text-slate-200 truncate">${AppStore.escapeHtml(w.name)}</h4>
          <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 uppercase font-semibold tracking-wider">${w.type}</span>
        </div>
      </div>
      <div class="text-right min-w-0 max-w-[55%]">
        <span class="amount block text-xs font-bold text-emerald-400">${AppStore.formatRupiah(w.balance)}</span>
      </div>
    </div>
  `).join('');
}

function renderWalletsDropdown() {
  const selects = ['txWalletSelect', 'txToWalletSelect', 'savingsWalletSelect'];
  selects.forEach(selectId => {
    const el = document.getElementById(selectId);
    if (el) {
      el.innerHTML = store.wallets.map(w => `
        <option value="${w.id}">${AppStore.escapeHtml(w.name)} (${AppStore.formatRupiah(w.balance)})</option>
      `).join('');
    }
  });
}

// --- MODAL TRANSAKSI CEPAT ---
function openTransactionModal(type = 'expense') {
  currentTransactionType = type;
  setTransactionType(type);
  
  // Set default datetime to now
  const dateInput = document.getElementById('txDateInput');
  if (dateInput) {
    dateInput.value = toLocalDateStr();
  }
  const amountInput = document.getElementById('txAmountInput');
  if (amountInput) {
    amountInput.value = '';
  }
  const notesInput = document.getElementById('txNotesInput');
  if (notesInput) {
    notesInput.value = '';
  }

  renderWalletsDropdown();
  const modal = document.getElementById('transactionModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (amountInput) setTimeout(() => amountInput.focus(), 150);
  }
}

function closeTransactionModal() {
  const modal = document.getElementById('transactionModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function setTransactionType(type) {
  currentTransactionType = type;

  const btnExpense = document.getElementById('btnTypeExpense');
  const btnIncome = document.getElementById('btnTypeIncome');
  const btnTransfer = document.getElementById('btnTypeTransfer');
  const categorySection = document.getElementById('txCategorySection');
  const toWalletSection = document.getElementById('txToWalletSection');

  // Reset states
  [btnExpense, btnIncome, btnTransfer].forEach(b => {
    if (b) {
      b.className = 'flex-1 py-2 text-xs font-semibold rounded-xl text-slate-400 transition-all';
    }
  });

  if (type === 'expense') {
    if (btnExpense) btnExpense.className = 'flex-1 py-2 text-xs font-bold rounded-xl bg-rose-500 text-white shadow-md shadow-rose-500/20';
    if (categorySection) categorySection.classList.remove('hidden');
    if (toWalletSection) toWalletSection.classList.add('hidden');
    renderCategoryPills(EXPENSE_CATEGORIES);
  } else if (type === 'income') {
    if (btnIncome) btnIncome.className = 'flex-1 py-2 text-xs font-bold rounded-xl bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20';
    if (categorySection) categorySection.classList.remove('hidden');
    if (toWalletSection) toWalletSection.classList.add('hidden');
    renderCategoryPills(INCOME_CATEGORIES);
  } else if (type === 'transfer') {
    if (btnTransfer) btnTransfer.className = 'flex-1 py-2 text-xs font-bold rounded-xl bg-indigo-500 text-white shadow-md shadow-indigo-500/20';
    if (categorySection) categorySection.classList.add('hidden');
    if (toWalletSection) toWalletSection.classList.remove('hidden');
  }
}

function renderCategoryPills(categories) {
  const container = document.getElementById('txCategoryPills');
  if (!container) return;

  if (!categories.find(c => c.id === selectedCategory)) {
    selectedCategory = categories[0].id;
  }

  container.innerHTML = categories.map(cat => {
    const isSelected = cat.id === selectedCategory;
    return `
      <button type="button" onclick="selectCategory('${cat.id}')" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${isSelected ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-bold shadow-md' : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'}">
        <i class="fa-solid ${cat.icon} text-[11px]"></i>
        <span>${cat.name}</span>
      </button>
    `;
  }).join('');
}

function selectCategory(catId) {
  selectedCategory = catId;
  const categories = currentTransactionType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  renderCategoryPills(categories);
}

// Tambah nominal cepat (+10k, +20k, dll)
function addQuickAmount(amount) {
  const input = document.getElementById('txAmountInput');
  if (!input) return;
  const current = Number(input.value.replace(/\D/g, '')) || 0;
  input.value = (current + amount).toLocaleString('id-ID');
}

// Submit Transaksi
function handleTransactionSubmit(event) {
  event.preventDefault();
  const amountStr = document.getElementById('txAmountInput').value;
  const cleanAmount = Number(amountStr.replace(/\D/g, ''));

  if (!cleanAmount || cleanAmount <= 0) {
    showToast('Masukkan nominal transaksi yang valid!', 'error');
    return;
  }

  const walletId = document.getElementById('txWalletSelect').value;
  const toWalletId = document.getElementById('txToWalletSelect')?.value;
  const date = document.getElementById('txDateInput').value;
  const notes = document.getElementById('txNotesInput').value;
  const isTransfer = currentTransactionType === 'transfer';

  if (isTransfer && (!toWalletId || toWalletId === walletId)) {
    showToast('Pilih dompet tujuan yang berbeda dari dompet asal!', 'error');
    return;
  }

  const newTx = store.addTransaction({
    type: currentTransactionType,
    amount: cleanAmount,
    categoryId: isTransfer ? 'transfer' : selectedCategory,
    walletId: walletId,
    toWalletId: isTransfer ? toWalletId : null,
    date: date,
    notes: notes
  });

  closeTransactionModal();
  renderApp();

  const typeLabel = { income: 'Pemasukan', expense: 'Pengeluaran', transfer: 'Transfer' }[currentTransactionType];
  showToast(`Transaksi ${typeLabel} berhasil dicatat!`, 'success');

  // Trigger confetti jika pemasukan besar
  if (currentTransactionType === 'income' && cleanAmount >= 1000000 && typeof confetti === 'function') {
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
  }
}

function confirmDeleteTx(id) {
  if (confirm('Apakah Anda yakin ingin menghapus transaksi ini? Saldo dompet akan disesuaikan kembali.')) {
    store.deleteTransaction(id);
    renderApp();
    showToast('Transaksi berhasil dihapus.', 'info');
  }
}

// --- MODAL SIMPANAN / CELENGAN ---
function openAddSavingsModal() {
  document.getElementById('addSavingsModal')?.classList.remove('hidden');
  document.getElementById('addSavingsModal')?.classList.add('flex');
}

function closeAddSavingsModal() {
  document.getElementById('addSavingsModal')?.classList.add('hidden');
  document.getElementById('addSavingsModal')?.classList.remove('flex');
}

function handleAddSavingsSubmit(event) {
  event.preventDefault();
  const name = document.getElementById('savingsNameInput').value;
  const targetAmount = Number(document.getElementById('savingsTargetInput').value.replace(/\D/g, ''));
  const currentAmount = Number(document.getElementById('savingsInitialInput').value.replace(/\D/g, '') || 0);
  const targetDate = document.getElementById('savingsDateInput').value;
  const icon = document.getElementById('savingsIconSelect').value;
  const color = document.getElementById('savingsColorSelect').value;
  const notes = document.getElementById('savingsNotesInput').value;

  if (!name || targetAmount <= 0) {
    showToast('Nama target dan nominal target wajib diisi!', 'error');
    return;
  }

  store.addSavingsGoal({
    name,
    targetAmount,
    currentAmount,
    targetDate,
    icon,
    color,
    notes
  });

  event.target.reset();
  closeAddSavingsModal();
  renderSavingsList();
  renderHome();
  showToast('Target tabungan baru berhasil dibuat! 🎯', 'success');
}

// Setor / Tarik Tabungan Modal
function openSavingsActionModal(goalId, actionType = 'deposit') {
  activeSavingsActionGoalId = goalId;
  const goal = store.savings.find(g => g.id === goalId);
  if (!goal) return;

  const titleEl = document.getElementById('savingsActionModalTitle');
  const labelEl = document.getElementById('savingsActionAmountLabel');
  const submitBtn = document.getElementById('savingsActionSubmitBtn');
  const actionTypeInput = document.getElementById('savingsActionType');

  if (actionTypeInput) actionTypeInput.value = actionType;

  const amountInput = document.getElementById('savingsActionAmountInput');
  const notesInput = document.getElementById('savingsActionNotesInput');
  if (amountInput) amountInput.value = '';
  if (notesInput) notesInput.value = '';

  if (actionType === 'deposit') {
    if (titleEl) titleEl.textContent = `Setor ke: ${goal.name}`;
    if (labelEl) labelEl.textContent = 'Nominal Setoran (Rp)';
    if (submitBtn) {
      submitBtn.textContent = 'Setor Tabungan Sekarang';
      submitBtn.className = 'w-full py-3 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs hover:bg-emerald-400 transition-all';
    }
  } else {
    if (titleEl) titleEl.textContent = `Tarik dari: ${goal.name}`;
    if (labelEl) labelEl.textContent = `Nominal Tarik (Maks: ${AppStore.formatRupiah(goal.currentAmount)})`;
    if (submitBtn) {
      submitBtn.textContent = 'Tarik Dana Sekarang';
      submitBtn.className = 'w-full py-3 bg-amber-500 text-slate-950 font-bold rounded-xl text-xs hover:bg-amber-400 transition-all';
    }
  }

  renderWalletsDropdown();
  const modal = document.getElementById('savingsActionModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeSavingsActionModal() {
  const modal = document.getElementById('savingsActionModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleSavingsActionSubmit(event) {
  event.preventDefault();
  const actionType = document.getElementById('savingsActionType').value;
  const amount = Number(document.getElementById('savingsActionAmountInput').value.replace(/\D/g, ''));
  const walletId = document.getElementById('savingsWalletSelect').value;
  const notes = document.getElementById('savingsActionNotesInput').value;

  if (!amount || amount <= 0) {
    showToast('Masukkan nominal yang valid!', 'error');
    return;
  }

  if (actionType === 'deposit') {
    store.depositToSavings(activeSavingsActionGoalId, amount, walletId, notes);
    showToast('Setoran tabungan berhasil disimpan!', 'success');

    // Cek jika target tercapai 100%
    const goal = store.savings.find(g => g.id === activeSavingsActionGoalId);
    if (goal && goal.currentAmount >= goal.targetAmount) {
      if (typeof confetti === 'function') {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
      setTimeout(() => alert(`🎉 HORE! Target Tabungan "${goal.name}" TELAH TERCAPAI 100%! Selamat!`), 300);
    }
  } else {
    const success = store.withdrawFromSavings(activeSavingsActionGoalId, amount, walletId, notes);
    if (!success) {
      showToast('Saldo tabungan tidak mencukupi untuk ditarik!', 'error');
      return;
    }
    showToast('Penarikan dana berhasil diproses.', 'info');
  }

  closeSavingsActionModal();
  renderApp();
}

function deleteSavings(goalId) {
  const goal = store.savings.find(g => g.id === goalId);
  if (!goal) return;

  if (confirm(`Hapus target tabungan "${goal.name}"? Saldo terkumpul (${AppStore.formatRupiah(goal.currentAmount)}) tidak akan otomatis masuk ke dompet.`)) {
    store.deleteSavingsGoal(goalId);
    renderSavingsList();
    renderHome();
    showToast('Target tabungan berhasil dihapus.', 'info');
  }
}

// --- MODAL BUDGET / ANGGARAN ---
function openBudgetModal() {
  const input = document.getElementById('budgetMonthlyInput');
  if (input) {
    input.value = (store.budget.monthlyLimit || 3000000).toLocaleString('id-ID');
  }
  const modal = document.getElementById('budgetModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeBudgetModal() {
  const modal = document.getElementById('budgetModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleBudgetSubmit(event) {
  event.preventDefault();
  const limit = Number(document.getElementById('budgetMonthlyInput').value.replace(/\D/g, ''));
  if (limit > 0) {
    store.budget.monthlyLimit = limit;
    store.saveBudget();
    renderHome();
    closeBudgetModal();
    showToast('Batas anggaran bulanan berhasil diperbarui!', 'success');
  }
}

// --- MODAL TAMBAH DOMPET ---
function openAddWalletModal() {
  const modal = document.getElementById('addWalletModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeAddWalletModal() {
  const modal = document.getElementById('addWalletModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function handleAddWalletSubmit(event) {
  event.preventDefault();
  const name = document.getElementById('walletNameInput').value;
  const balance = Number(document.getElementById('walletBalanceInput').value.replace(/\D/g, '') || 0);
  const type = document.getElementById('walletTypeSelect').value;
  const icon = document.getElementById('walletIconSelect').value;
  const color = document.getElementById('walletColorSelect').value;

  if (!name) {
    showToast('Nama dompet / rekening wajib diisi!', 'error');
    return;
  }

  store.addWallet({ name, balance, type, icon, color });
  event.target.reset();
  closeAddWalletModal();
  renderApp();
  showToast('Dompet / rekening baru berhasil ditambahkan!', 'success');
}

// --- PENGATURAN & TEMA ---
function applyTheme() {
  if (store.settings.darkMode) {
    document.body.classList.remove('light-mode');
  } else {
    document.body.classList.add('light-mode');
  }
}

function toggleTheme() {
  store.settings.darkMode = !store.settings.darkMode;
  store.saveSettings();
  applyTheme();
  renderApp();
  if (currentTab === 'analisis') {
    renderCategoryChart();
    renderTrendChart();
  }
}

function toggleHideBalance() {
  store.settings.hideBalance = !store.settings.hideBalance;
  store.saveSettings();
  renderHome();
  updateHideBalanceIcon();
}

function updateHideBalanceIcon() {
  const icon = document.getElementById('hideBalanceIcon');
  if (icon) {
    icon.className = store.settings.hideBalance ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
  }
}

// Switcher Tampilan Desktop (Mockup vs Fullscreen)
function toggleDesktopMode() {
  document.body.classList.toggle('fullscreen-mode');
  const isFull = document.body.classList.contains('fullscreen-mode');
  const btn = document.getElementById('desktopModeBtn');
  if (btn) {
    btn.innerHTML = isFull ? '<i class="fa-solid fa-mobile-screen"></i> Mode HP' : '<i class="fa-solid fa-expand"></i> Mode Fullscreen';
  }
}

// Toast Notifikasi
function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'fixed top-12 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 pointer-events-none w-11/12 max-w-sm';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const bgClass = type === 'success' ? 'bg-emerald-600 text-white' : (type === 'error' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-100 border border-slate-700');
  toast.className = `${bgClass} px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold flex items-center gap-2.5 animate-slide-up pointer-events-auto`;
  
  const iconName = type === 'success' ? 'fa-circle-check' : (type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-info');
  toast.innerHTML = `
    <i class="fa-solid ${iconName} text-sm"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

// Format input ribuan otomatis
function formatNumberInput(input) {
  // Batasi 15 digit (hingga ratusan triliun) agar angka tetap presisi & muat di layar
  const value = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
  if (value) {
    input.value = Number(value).toLocaleString('id-ID');
  } else {
    input.value = '';
  }
}

// Event Listeners Setup
function setupEventListeners() {
  // Input currency autoformatters
  document.querySelectorAll('.input-currency').forEach(input => {
    input.addEventListener('input', (e) => formatNumberInput(e.target));
  });

  // Search input in history
  const searchInput = document.getElementById('txSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', () => renderTransactionHistory());
  }

  // Filter select in history
  const filterSelect = document.getElementById('txFilterType');
  if (filterSelect) {
    filterSelect.addEventListener('change', () => renderTransactionHistory());
  }
}

// Register PWA Service Worker
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => console.log('ServiceWorker registered:', reg.scope))
        .catch(err => console.log('ServiceWorker registration failed:', err));
    });
  }
}
