/**
 * Charts and Visual Analytics for DompetKu
 * Integrasi Chart.js untuk visualisasi pengeluaran dan pemasukan.
 */

let categoryChartInstance = null;
let trendChartInstance = null;

function renderCategoryChart() {
  const ctx = document.getElementById('categoryPieChart');
  if (!ctx) return;

  const summary = store.getMonthlySummary();
  const categoryExpenses = summary.categoryExpenses;

  const labels = [];
  const data = [];
  const bgColors = [];

  EXPENSE_CATEGORIES.forEach(cat => {
    const amount = categoryExpenses[cat.id] || 0;
    if (amount > 0) {
      labels.push(cat.name);
      data.push(amount);
      bgColors.push(cat.color);
    }
  });

  // Hancurkan chart sebelumnya jika ada
  if (categoryChartInstance) {
    categoryChartInstance.destroy();
  }

  // Jika belum ada pengeluaran bulan ini
  const emptyPlaceholder = document.getElementById('categoryChartEmpty');
  if (data.length === 0) {
    if (emptyPlaceholder) emptyPlaceholder.classList.remove('hidden');
    ctx.classList.add('hidden');
    return;
  } else {
    if (emptyPlaceholder) emptyPlaceholder.classList.add('hidden');
    ctx.classList.remove('hidden');
  }

  categoryChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: bgColors,
        borderWidth: 2,
        borderColor: store.settings.darkMode ? '#1E293B' : '#FFFFFF',
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 12,
            padding: 10,
            color: store.settings.darkMode ? '#CBD5E1' : '#475569',
            font: {
              family: "'Plus Jakarta Sans', sans-serif",
              size: 11
            }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const val = context.raw || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const pct = Math.round((val / total) * 100);
              return ` ${context.label}: ${AppStore.formatRupiah(val)} (${pct}%)`;
            }
          }
        }
      },
      cutout: '68%'
    }
  });
}

function renderTrendChart() {
  const ctx = document.getElementById('trendBarChart');
  if (!ctx) return;

  // Dapatkan 7 hari terakhir
  const days = [];
  const incomeData = [];
  const expenseData = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = toLocalDateStr(d);
    const dayLabel = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
    days.push(dayLabel);

    let inc = 0;
    let exp = 0;

    store.transactions.forEach(t => {
      if (t.date === dateStr) {
        if (t.type === 'income') inc += t.amount;
        if (t.type === 'expense') exp += t.amount;
      }
    });

    incomeData.push(inc);
    expenseData.push(exp);
  }

  if (trendChartInstance) {
    trendChartInstance.destroy();
  }

  trendChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: days,
      datasets: [
        {
          label: 'Masuk',
          data: incomeData,
          backgroundColor: '#10B981',
          borderRadius: 6,
          barPercentage: 0.6
        },
        {
          label: 'Keluar',
          data: expenseData,
          backgroundColor: '#EF4444',
          borderRadius: 6,
          barPercentage: 0.6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: store.settings.darkMode ? '#94A3B8' : '#64748B',
            font: { size: 10 }
          }
        },
        y: {
          grid: {
            color: store.settings.darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
          },
          ticks: {
            color: store.settings.darkMode ? '#94A3B8' : '#64748B',
            font: { size: 9 },
            callback: function(value) {
              if (value >= 1000000) return (value / 1000000) + 'jt';
              if (value >= 1000) return (value / 1000) + 'rb';
              return value;
            }
          }
        }
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          align: 'end',
          labels: {
            boxWidth: 10,
            color: store.settings.darkMode ? '#CBD5E1' : '#475569',
            font: { size: 11 }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` ${context.dataset.label}: ${AppStore.formatRupiah(context.raw)}`;
            }
          }
        }
      }
    }
  });
}

function updateFinancialHealthScore() {
  const summary = store.getMonthlySummary();
  const totalIncome = summary.totalIncome;
  const totalExpense = summary.totalExpense;
  const savingRate = summary.savingRate;

  const scoreBadge = document.getElementById('healthScoreBadge');
  const scoreDesc = document.getElementById('healthScoreDesc');
  const adviceList = document.getElementById('smartAdviceList');

  if (!scoreBadge || !scoreDesc) return;

  let badgeText = 'Sehat';
  let badgeClass = 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
  let desc = 'Kondisi finansial Anda stabil dan terkontrol.';
  const tips = [];

  if (totalIncome === 0 && totalExpense > 0) {
    badgeText = 'Perlu Pemasukan';
    badgeClass = 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
    desc = 'Belum ada pemasukan tercatat bulan ini, waspadai saldo menipis.';
    tips.push('Catat segera gaji atau pemasukan bulanan Anda.');
  } else if (totalExpense > totalIncome) {
    badgeText = 'Defisit (Bahaya)';
    badgeClass = 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
    desc = `Pengeluaran Anda melebihi pemasukan sebesar ${AppStore.formatRupiah(totalExpense - totalIncome)}.`;
    tips.push('Pangkas pengeluaran hiburan dan jajan di luar.');
    tips.push('Fokus prioritaskan tagihan wajib dan kebutuhan pokok.');
  } else if (savingRate >= 30) {
    badgeText = 'Sangat Sehat 🌟';
    badgeClass = 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
    desc = `Luar biasa! Anda mampu menyisihkan ${savingRate}% dari pemasukan untuk ditabung.`;
    tips.push('Pertahankan kebiasaan baik ini, alokasikan lebih ke Dana Darurat.');
    tips.push('Pertimbangkan diversifikasi ke instrumen investasi seperti Reksadana/Emas.');
  } else if (savingRate >= 15) {
    badgeText = 'Cukup Baik 👍';
    badgeClass = 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
    desc = `Rasio tabungan Anda ${savingRate}%. Coba tingkatkan hingga 20-30%.`;
    tips.push('Evaluasi belanja online mingguan untuk sedikit berhemat.');
  } else {
    badgeText = 'Waspada ⚠️';
    badgeClass = 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
    desc = `Rasio tabungan tipis (${savingRate}%). Sisihkan di awal bulan sebelum dibelanjakan.`;
    tips.push('Gunakan metode 50-30-20: 50% Kebutuhan, 30% Keinginan, 20% Tabungan.');
  }

  // Cari kategori pengeluaran terbesar
  let maxCatId = null;
  let maxCatAmount = 0;
  for (const [catId, amount] of Object.entries(summary.categoryExpenses)) {
    if (amount > maxCatAmount) {
      maxCatAmount = amount;
      maxCatId = catId;
    }
  }

  if (maxCatId && maxCatAmount > 0) {
    const catObj = EXPENSE_CATEGORIES.find(c => c.id === maxCatId);
    if (catObj) {
      const pct = Math.round((maxCatAmount / totalExpense) * 100);
      tips.push(`Kategori pengeluaran terbesar Anda adalah <strong>${catObj.name}</strong> (${pct}% dari total pengeluaran).`);
    }
  }

  scoreBadge.className = `px-3 py-1 rounded-full text-xs font-semibold ${badgeClass}`;
  scoreBadge.textContent = badgeText;
  scoreDesc.innerHTML = desc;

  if (adviceList) {
    adviceList.innerHTML = tips.map(t => `
      <li class="flex items-start gap-2 text-xs text-slate-300">
        <i class="fa-solid fa-circle-check text-emerald-400 mt-0.5"></i>
        <span>${t}</span>
      </li>
    `).join('');
  }
}
