/**
 * Store & Data Management for DompetKu
 * Mengelola state, LocalStorage, tabungan, transaksi, dan dompet.
 */

const STORAGE_KEYS = {
  TRANSACTIONS: 'dompetku_transactions_v1',
  SAVINGS: 'dompetku_savings_v1',
  WALLETS: 'dompetku_wallets_v1',
  BUDGET: 'dompetku_budget_v1',
  SETTINGS: 'dompetku_settings_v1'
};

// Kategori Pengeluaran
const EXPENSE_CATEGORIES = [
  { id: 'makanan', name: 'Makanan & Minuman', icon: 'fa-utensils', color: '#F97316' },
  { id: 'transport', name: 'Transportasi', icon: 'fa-motorcycle', color: '#3B82F6' },
  { id: 'belanja', name: 'Belanja & Mart', icon: 'fa-bag-shopping', color: '#EC4899' },
  { id: 'tagihan', name: 'Tagihan & Utilitas', icon: 'fa-bolt', color: '#EAB308' },
  { id: 'hiburan', name: 'Hiburan & Hobi', icon: 'fa-gamepad', color: '#8B5CF6' },
  { id: 'kesehatan', name: 'Kesehatan & Obat', icon: 'fa-heart-pulse', color: '#EF4444' },
  { id: 'pendidikan', name: 'Pendidikan / Buku', icon: 'fa-graduation-cap', color: '#06B6D4' },
  { id: 'keluarga', name: 'Keluarga & Sedekah', icon: 'fa-hands-holding-child', color: '#10B981' },
  { id: 'lainnya', name: 'Pengeluaran Lain', icon: 'fa-box-open', color: '#64748B' }
];

// Kategori Pemasukan
const INCOME_CATEGORIES = [
  { id: 'gaji', name: 'Gaji Utama', icon: 'fa-money-bill-wave', color: '#10B981' },
  { id: 'bonus', name: 'Bonus & THR', icon: 'fa-gift', color: '#F59E0B' },
  { id: 'bisnis', name: 'Usaha & Dagang', icon: 'fa-store', color: '#3B82F6' },
  { id: 'freelance', name: 'Freelance & Side Job', icon: 'fa-laptop-code', color: '#8B5CF6' },
  { id: 'investasi', name: 'Dividen & Investasi', icon: 'fa-chart-line', color: '#06B6D4' },
  { id: 'hadiah', name: 'Hadiah / Transfer', icon: 'fa-star', color: '#EC4899' }
];

// Dompet Bawaan
const DEFAULT_WALLETS = [
  { id: 'wallet_cash', name: 'Uang Tunai (Cash)', icon: 'fa-wallet', balance: 650000, type: 'cash', color: '#10B981' },
  { id: 'wallet_bca', name: 'Bank BCA', icon: 'fa-building-columns', balance: 4850000, type: 'bank', color: '#2563EB' },
  { id: 'wallet_gopay', name: 'GoPay / OVO', icon: 'fa-mobile-screen-button', balance: 320000, type: 'ewallet', color: '#00AED6' }
];

// Target Simpanan / Celengan Bawaan
const DEFAULT_SAVINGS = [
  {
    id: 'sav_1',
    name: 'Dana Darurat 6 Bulan',
    targetAmount: 12000000,
    currentAmount: 7500000,
    targetDate: '2026-12-31',
    icon: 'fa-shield-halved',
    color: '#10B981',
    notes: 'Simpanan keamanan finansial di reksadana pasar uang.',
    createdAt: '2026-01-01',
    history: [
      { id: 'sh_1', type: 'deposit', amount: 5000000, date: '2026-08-01', notes: 'Saldo awal' },
      { id: 'sh_2', type: 'deposit', amount: 2500000, date: '2026-09-15', notes: 'Tabungan bulanan' }
    ]
  },
  {
    id: 'sav_2',
    name: 'Liburan Akhir Tahun ke Bali',
    targetAmount: 5000000,
    currentAmount: 3200000,
    targetDate: '2026-12-20',
    icon: 'fa-plane-departure',
    color: '#3B82F6',
    notes: 'Tiket pesawat, hotel, dan biaya kuliner.',
    createdAt: '2026-05-10',
    history: [
      { id: 'sh_3', type: 'deposit', amount: 2000000, date: '2026-08-10', notes: 'Bonus proyek' },
      { id: 'sh_4', type: 'deposit', amount: 1200000, date: '2026-09-25', notes: 'Tabungan rutin' }
    ]
  },
  {
    id: 'sav_3',
    name: 'Upgrade Laptop Kerja',
    targetAmount: 8500000,
    currentAmount: 2800000,
    targetDate: '2027-03-31',
    icon: 'fa-laptop',
    color: '#8B5CF6',
    notes: 'Untuk menunjang produktivitas coding dan desain.',
    createdAt: '2026-07-01',
    history: [
      { id: 'sh_5', type: 'deposit', amount: 2800000, date: '2026-09-05', notes: 'Alokasi freelance' }
    ]
  }
];

// Tanggal lokal format YYYY-MM-DD (toISOString memakai UTC sehingga tanggal mundur sehari sebelum jam 07:00 WIB)
function toLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ID unik (Date.now() saja bisa bentrok bila dua data dibuat di milidetik yang sama)
function generateId(prefix) {
  return prefix + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

// Salinan baru data bawaan agar data demo tidak ikut berubah saat dimodifikasi
function cloneDefaults(data) {
  return JSON.parse(JSON.stringify(data));
}

// Transaksi Awal Contoh
function generateDefaultTransactions() {
  const today = new Date();
  const formatDate = (offsetDays) => {
    const d = new Date(today);
    d.setDate(d.getDate() - offsetDays);
    return toLocalDateStr(d);
  };

  return [
    {
      id: 'tx_1',
      type: 'income',
      amount: 6500000,
      categoryId: 'gaji',
      walletId: 'wallet_bca',
      date: formatDate(12),
      time: '08:30',
      notes: 'Gaji Bulanan Oktober 2026',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_2',
      type: 'expense',
      amount: 45000,
      categoryId: 'makanan',
      walletId: 'wallet_gopay',
      date: formatDate(0),
      time: '12:15',
      notes: 'Makan siang Nasi Padang Komplit',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_3',
      type: 'expense',
      amount: 25000,
      categoryId: 'makanan',
      walletId: 'wallet_cash',
      date: formatDate(0),
      time: '07:45',
      notes: 'Kopi Susu & Roti Sarapan',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_4',
      type: 'expense',
      amount: 35000,
      categoryId: 'transport',
      walletId: 'wallet_gopay',
      date: formatDate(1),
      time: '17:30',
      notes: 'Bensin Motor Pertamax',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_5',
      type: 'expense',
      amount: 175000,
      categoryId: 'belanja',
      walletId: 'wallet_bca',
      date: formatDate(2),
      time: '19:10',
      notes: 'Belanja bulanan sabun, pasta gigi, minyak',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_6',
      type: 'expense',
      amount: 250000,
      categoryId: 'tagihan',
      walletId: 'wallet_bca',
      date: formatDate(5),
      time: '10:00',
      notes: 'Token Listrik PLN Rumah',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_7',
      type: 'income',
      amount: 750000,
      categoryId: 'freelance',
      walletId: 'wallet_bca',
      date: formatDate(4),
      time: '14:20',
      notes: 'DP Pembuatan Landing Page',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx_8',
      type: 'expense',
      amount: 85000,
      categoryId: 'hiburan',
      walletId: 'wallet_gopay',
      date: formatDate(3),
      time: '20:15',
      notes: 'Nonton Bioskop Weekend',
      createdAt: new Date().toISOString()
    }
  ];
}

class AppStore {
  constructor() {
    this.transactions = [];
    this.savings = [];
    this.wallets = [];
    this.budget = {
      monthlyLimit: 3000000, // Budget pengeluaran per bulan
      categoryLimits: {
        makanan: 1200000,
        transport: 400000,
        belanja: 500000,
        tagihan: 400000,
        hiburan: 300000
      }
    };
    this.settings = {
      darkMode: true,
      currency: 'IDR',
      hideBalance: false,
      userName: 'Raditya'
    };
    this.init();
  }

  init() {
    try {
      const storedTx = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      const storedSavings = localStorage.getItem(STORAGE_KEYS.SAVINGS);
      const storedWallets = localStorage.getItem(STORAGE_KEYS.WALLETS);
      const storedBudget = localStorage.getItem(STORAGE_KEYS.BUDGET);
      const storedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);

      if (storedTx) {
        this.transactions = JSON.parse(storedTx);
      } else {
        this.transactions = generateDefaultTransactions();
        this.saveTransactions();
      }

      if (storedSavings) {
        this.savings = JSON.parse(storedSavings);
      } else {
        this.savings = cloneDefaults(DEFAULT_SAVINGS);
        this.saveSavings();
      }

      if (storedWallets) {
        this.wallets = JSON.parse(storedWallets);
      } else {
        this.wallets = cloneDefaults(DEFAULT_WALLETS);
        this.saveWallets();
      }

      if (storedBudget) {
        this.budget = JSON.parse(storedBudget);
      } else {
        this.saveBudget();
      }

      if (storedSettings) {
        this.settings = { ...this.settings, ...JSON.parse(storedSettings) };
      } else {
        this.saveSettings();
      }
    } catch (e) {
      console.error('Error loading data from localStorage, using defaults', e);
      this.transactions = generateDefaultTransactions();
      this.savings = cloneDefaults(DEFAULT_SAVINGS);
      this.wallets = cloneDefaults(DEFAULT_WALLETS);
    }
  }

  saveTransactions() {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(this.transactions));
  }

  saveSavings() {
    localStorage.setItem(STORAGE_KEYS.SAVINGS, JSON.stringify(this.savings));
  }

  saveWallets() {
    localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(this.wallets));
  }

  saveBudget() {
    localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(this.budget));
  }

  saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
  }

  // --- Transaksi ---
  addTransaction(txData) {
    const newTx = {
      id: generateId('tx_'),
      type: txData.type, // 'expense', 'income', 'transfer'
      amount: Number(txData.amount),
      categoryId: txData.categoryId || 'lainnya',
      walletId: txData.walletId,
      toWalletId: txData.toWalletId || null,
      date: txData.date || toLocalDateStr(),
      time: txData.time || new Date().toTimeString().slice(0, 5),
      notes: txData.notes || '',
      createdAt: new Date().toISOString()
    };

    // Update saldo dompet
    const wallet = this.wallets.find(w => w.id === newTx.walletId);
    if (wallet) {
      if (newTx.type === 'expense') {
        wallet.balance -= newTx.amount;
      } else if (newTx.type === 'income') {
        wallet.balance += newTx.amount;
      } else if (newTx.type === 'transfer' && newTx.toWalletId) {
        wallet.balance -= newTx.amount;
        const targetWallet = this.wallets.find(w => w.id === newTx.toWalletId);
        if (targetWallet) {
          targetWallet.balance += newTx.amount;
        }
      }
      this.saveWallets();
    }

    this.transactions.unshift(newTx);
    this.saveTransactions();
    return newTx;
  }

  deleteTransaction(id) {
    const txIndex = this.transactions.findIndex(t => t.id === id);
    if (txIndex === -1) return false;

    const tx = this.transactions[txIndex];
    // Revert saldo dompet
    const wallet = this.wallets.find(w => w.id === tx.walletId);
    if (wallet) {
      if (tx.type === 'expense') {
        wallet.balance += tx.amount;
      } else if (tx.type === 'income') {
        wallet.balance -= tx.amount;
      } else if (tx.type === 'transfer' && tx.toWalletId) {
        wallet.balance += tx.amount;
        const targetWallet = this.wallets.find(w => w.id === tx.toWalletId);
        if (targetWallet) {
          targetWallet.balance -= tx.amount;
        }
      }
      this.saveWallets();
    }

    this.transactions.splice(txIndex, 1);
    this.saveTransactions();
    return true;
  }

  // --- Simpanan / Tabungan ---
  addSavingsGoal(goalData) {
    const newGoal = {
      id: generateId('sav_'),
      name: goalData.name,
      targetAmount: Number(goalData.targetAmount),
      currentAmount: Number(goalData.currentAmount || 0),
      targetDate: goalData.targetDate || '',
      icon: goalData.icon || 'fa-piggy-bank',
      color: goalData.color || '#10B981',
      notes: goalData.notes || '',
      createdAt: toLocalDateStr(),
      history: []
    };

    if (newGoal.currentAmount > 0) {
      newGoal.history.push({
        id: generateId('sh_'),
        type: 'deposit',
        amount: newGoal.currentAmount,
        date: toLocalDateStr(),
        notes: 'Saldo awal target'
      });
    }

    this.savings.push(newGoal);
    this.saveSavings();
    return newGoal;
  }

  depositToSavings(goalId, amount, walletId, notes) {
    const goal = this.savings.find(g => g.id === goalId);
    amount = Number(amount);
    if (!goal || !(amount > 0)) return false;

    goal.currentAmount += amount;

    // Tambah history simpanan
    goal.history = goal.history || [];
    goal.history.unshift({
      id: generateId('sh_'),
      type: 'deposit',
      amount: amount,
      date: toLocalDateStr(),
      notes: notes || 'Setoran tabungan'
    });

    // Jika dipotong dari dompet
    if (walletId) {
      const wallet = this.wallets.find(w => w.id === walletId);
      if (wallet) {
        wallet.balance -= amount;
        this.saveWallets();

        // Buat catatan transaksi pengeluaran/tabungan otomatis
        this.transactions.unshift({
          id: generateId('tx_'),
          type: 'expense',
          amount: amount,
          categoryId: 'keluarga',
          walletId: walletId,
          date: toLocalDateStr(),
          time: new Date().toTimeString().slice(0, 5),
          notes: `Setor tabungan: ${goal.name}`,
          createdAt: new Date().toISOString()
        });
        this.saveTransactions();
      }
    }

    this.saveSavings();
    return true;
  }

  withdrawFromSavings(goalId, amount, walletId, notes) {
    const goal = this.savings.find(g => g.id === goalId);
    amount = Number(amount);
    if (!goal || !(amount > 0) || goal.currentAmount < amount) return false;
    goal.currentAmount -= amount;

    goal.history = goal.history || [];
    goal.history.unshift({
      id: generateId('sh_'),
      type: 'withdraw',
      amount: amount,
      date: toLocalDateStr(),
      notes: notes || 'Penarikan tabungan'
    });

    // Masuk ke dompet penerima
    if (walletId) {
      const wallet = this.wallets.find(w => w.id === walletId);
      if (wallet) {
        wallet.balance += amount;
        this.saveWallets();

        this.transactions.unshift({
          id: generateId('tx_'),
          type: 'income',
          amount: amount,
          categoryId: 'hadiah',
          walletId: walletId,
          date: toLocalDateStr(),
          time: new Date().toTimeString().slice(0, 5),
          notes: `Tarik dari tabungan: ${goal.name}`,
          createdAt: new Date().toISOString()
        });
        this.saveTransactions();
      }
    }

    this.saveSavings();
    return true;
  }

  deleteSavingsGoal(goalId) {
    const idx = this.savings.findIndex(g => g.id === goalId);
    if (idx !== -1) {
      this.savings.splice(idx, 1);
      this.saveSavings();
      return true;
    }
    return false;
  }

  // --- Dompet ---
  addWallet(walletData) {
    const newWallet = {
      id: generateId('wallet_'),
      name: walletData.name,
      balance: Number(walletData.balance || 0),
      type: walletData.type || 'bank',
      icon: walletData.icon || 'fa-credit-card',
      color: walletData.color || '#3B82F6'
    };
    this.wallets.push(newWallet);
    this.saveWallets();
    return newWallet;
  }

  // --- Ringkasan & Kalkulasi ---
  getTotalWalletBalance() {
    return this.wallets.reduce((acc, w) => acc + (Number(w.balance) || 0), 0);
  }

  getTotalSavings() {
    return this.savings.reduce((acc, s) => acc + (Number(s.currentAmount) || 0), 0);
  }

  getMonthlySummary(yearMonthStr = null) {
    // default bulan ini: YYYY-MM
    const currentYM = yearMonthStr || toLocalDateStr().slice(0, 7);
    
    let totalIncome = 0;
    let totalExpense = 0;
    const categoryExpenses = {};

    this.transactions.forEach(tx => {
      if (tx.date && tx.date.startsWith(currentYM)) {
        if (tx.type === 'income') {
          totalIncome += Number(tx.amount);
        } else if (tx.type === 'expense') {
          totalExpense += Number(tx.amount);
          categoryExpenses[tx.categoryId] = (categoryExpenses[tx.categoryId] || 0) + Number(tx.amount);
        }
      }
    });

    const netSavings = totalIncome - totalExpense;
    const savingRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

    return {
      currentYM,
      totalIncome,
      totalExpense,
      netSavings,
      savingRate,
      categoryExpenses
    };
  }

  // Helper escape teks input pengguna sebelum dimasukkan ke innerHTML
  static escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  // Helper format rupiah
  static formatRupiah(number) {
    if (isNaN(number)) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(number);
  }

  // Reset data ke default demo
  resetToDemo() {
    this.transactions = generateDefaultTransactions();
    this.savings = cloneDefaults(DEFAULT_SAVINGS);
    this.wallets = cloneDefaults(DEFAULT_WALLETS);
    this.saveTransactions();
    this.saveSavings();
    this.saveWallets();
  }

  // Bersihkan semua data
  clearAll() {
    this.transactions = [];
    this.savings = [];
    this.wallets = [
      { id: 'wallet_cash', name: 'Uang Tunai (Cash)', icon: 'fa-wallet', balance: 0, type: 'cash', color: '#10B981' }
    ];
    this.saveTransactions();
    this.saveSavings();
    this.saveWallets();
  }
}

// Instance global
const store = new AppStore();
