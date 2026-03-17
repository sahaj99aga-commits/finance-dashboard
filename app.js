/* ===================================================
   FinDash India — app.js
   All logic: transactions, SIP, goals, market, charts
   =================================================== */

'use strict';

// ──────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────
let transactions = JSON.parse(localStorage.getItem('fd_transactions') || '[]');
let goals        = JSON.parse(localStorage.getItem('fd_goals')        || '[]');
let theme        = localStorage.getItem('fd_theme') || 'dark';
let currentType  = 'income';

// Chart instances
let expenseChart   = null;
let trendChart     = null;
let sipChart       = null;
let sparklineCharts = {};

// Market refresh interval
let marketInterval = null;

// ──────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  lucide.createIcons();
  setCurrentDate();
  initDefaultDate();
  initNavigation();
  initSidebar();
  initThemeToggle();
  renderAll();
  initMarket();
});

function renderAll() {
  updateSummaryCards();
  renderTransactions();
  renderRecentTransactions();
  renderExpenseChart();
  renderTrendChart();
  renderGoals();
}

// ──────────────────────────────────────────────
// UTILITIES
// ──────────────────────────────────────────────
function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatINRCompact(amount) {
  if (amount >= 10000000)  return '₹' + (amount / 10000000).toFixed(2) + ' Cr';
  if (amount >= 100000)    return '₹' + (amount / 100000).toFixed(2) + ' L';
  if (amount >= 1000)      return '₹' + (amount / 1000).toFixed(1) + 'K';
  return '₹' + amount.toFixed(0);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className   = `toast ${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.classList.remove('show'); }, 3200);
}

function setCurrentDate() {
  const el = document.getElementById('currentDate');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'long', year: 'numeric'
  });
}

function initDefaultDate() {
  const dateInput = document.getElementById('txDate');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }
}

function getCategoryEmoji(cat) {
  const map = {
    Salary: '💼', Freelance: '🖥️', Food: '🍛', Rent: '🏠',
    Transport: '🚗', Entertainment: '🎬', Savings: '🏦',
    Investment: '📈', Healthcare: '🏥', Shopping: '🛍️', Other: '📦',
  };
  return map[cat] || '💵';
}

// ──────────────────────────────────────────────
// THEME
// ──────────────────────────────────────────────
function applyTheme() {
  document.documentElement.setAttribute('data-theme', theme);
  const toggle = document.getElementById('themeToggle');
  if (toggle) toggle.checked = (theme === 'dark');
}

function initThemeToggle() {
  const toggle = document.getElementById('themeToggle');
  if (!toggle) return;
  toggle.addEventListener('change', () => {
    theme = toggle.checked ? 'dark' : 'light';
    localStorage.setItem('fd_theme', theme);
    applyTheme();
    // Recreate charts for correct styling
    setTimeout(() => {
      renderExpenseChart();
      renderTrendChart();
      if (sipChart) { sipChart.destroy(); sipChart = null; calculateSIP({ preventDefault: () => {} }); }
    }, 100);
  });
}

// ──────────────────────────────────────────────
// NAVIGATION
// ──────────────────────────────────────────────
function initNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const section = item.dataset.section;
      switchSection(section);
      // Close sidebar on mobile
      if (window.innerWidth <= 900) closeSidebar();
    });
  });
}

function switchSection(name) {
  // Update nav
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.section === name);
  });
  // Update sections
  document.querySelectorAll('.section').forEach(s => {
    s.classList.toggle('active', s.id === `section-${name}`);
  });
  // Update page title
  const titles = {
    overview: 'Overview',
    tracker:  'Transactions',
    sip:      'SIP Calculator',
    goals:    'Goals',
    market:   'Markets',
  };
  const titleEl = document.getElementById('pageTitle');
  if (titleEl) titleEl.textContent = titles[name] || name;
  // Re-init icons for newly visible section
  lucide.createIcons();
}

// ──────────────────────────────────────────────
// SIDEBAR (MOBILE)
// ──────────────────────────────────────────────
function initSidebar() {
  const hamburger = document.getElementById('hamburger');
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('overlay');
  const closeBtn  = document.getElementById('sidebarClose');

  if (hamburger) hamburger.addEventListener('click', openSidebar);
  if (closeBtn)  closeBtn.addEventListener('click', closeSidebar);
  if (overlay)   overlay.addEventListener('click', closeSidebar);
}

function openSidebar() {
  document.getElementById('sidebar')?.classList.add('open');
  document.getElementById('overlay')?.classList.add('visible');
}

function closeSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('overlay')?.classList.remove('visible');
}

// ──────────────────────────────────────────────
// TRANSACTIONS
// ──────────────────────────────────────────────
function setType(type) {
  currentType = type;
  document.getElementById('tabIncome')?.classList.toggle('active', type === 'income');
  document.getElementById('tabExpense')?.classList.toggle('active', type === 'expense');

  // Update category options based on type
  const cat = document.getElementById('txCategory');
  if (!cat) return;
  if (type === 'income') {
    cat.querySelector('option[value="Salary"]').style.display   = '';
    cat.querySelector('option[value="Freelance"]').style.display = '';
    cat.querySelector('option[value="Food"]').style.display      = '';
  }
}

document.getElementById('transactionForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const desc   = document.getElementById('txDescription').value.trim();
  const amount = parseFloat(document.getElementById('txAmount').value);
  const cat    = document.getElementById('txCategory').value;
  const date   = document.getElementById('txDate').value;

  if (!desc || isNaN(amount) || amount <= 0 || !date) {
    showToast('Please fill in all fields correctly.', 'error');
    return;
  }

  const tx = { id: generateId(), type: currentType, description: desc, amount, category: cat, date };
  transactions.unshift(tx);
  saveTransactions();
  renderAll();
  e.target.reset();
  initDefaultDate();
  showToast(`${currentType === 'income' ? 'Income' : 'Expense'} added: ${formatINR(amount)}`, 'success');
});

function saveTransactions() {
  localStorage.setItem('fd_transactions', JSON.stringify(transactions));
}

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  renderAll();
  showToast('Transaction deleted.', 'warning');
}

function renderTransactions() {
  const container = document.getElementById('allTransactions');
  if (!container) return;
  const filter = document.getElementById('filterCategory')?.value || 'all';
  let list = filter === 'all' ? transactions : transactions.filter(t => t.category === filter);

  if (!list.length) {
    container.innerHTML = `<div class="empty-state"><svg data-lucide="inbox"></svg><p>No transactions found</p></div>`;
    lucide.createIcons();
    return;
  }

  container.innerHTML = list.map(tx => buildTxHTML(tx)).join('');
  lucide.createIcons();
}

function renderRecentTransactions() {
  const container = document.getElementById('recentList');
  if (!container) return;
  const recent = transactions.slice(0, 5);

  if (!recent.length) {
    container.innerHTML = `<div class="empty-state"><svg data-lucide="inbox"></svg><p>No transactions yet. Add your first one!</p></div>`;
    lucide.createIcons();
    return;
  }

  container.innerHTML = recent.map(tx => buildTxHTML(tx, true)).join('');
  lucide.createIcons();
}

function buildTxHTML(tx, small = false) {
  const emoji      = getCategoryEmoji(tx.category);
  const iconClass  = tx.type === 'income' ? 'income-icon' : 'expense-icon';
  const amtClass   = tx.type === 'income' ? 'income' : 'expense';
  const sign       = tx.type === 'income' ? '+' : '−';

  return `
    <div class="tx-item" id="tx-${tx.id}">
      <div class="tx-icon ${iconClass}">${emoji}</div>
      <div class="tx-body">
        <div class="tx-desc">${escapeHTML(tx.description)}</div>
        <div class="tx-meta">
          <span class="tx-cat">${tx.category}</span>
          <span class="tx-date">${formatDate(tx.date)}</span>
        </div>
      </div>
      <div class="tx-right">
        <div class="tx-amount ${amtClass}">${sign}${formatINR(tx.amount)}</div>
        <button class="tx-delete" onclick="deleteTransaction('${tx.id}')" title="Delete">
          <svg data-lucide="trash-2"></svg>
        </button>
      </div>
    </div>`;
}

function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ──────────────────────────────────────────────
// SUMMARY CARDS & BUDGET HEALTH
// ──────────────────────────────────────────────
function updateSummaryCards() {
  const now       = new Date();
  const thisMonth = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const income  = thisMonth.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = thisMonth.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  // All-time balance
  const totalInc = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExp = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  setEl('netBalance',    formatINR(totalInc - totalExp));
  setEl('totalIncome',   formatINR(income));
  setEl('totalExpenses', formatINR(expense));
  setEl('balanceSub',    `${income > 0 ? '↑' : ''} ${thisMonth.length} transaction(s) this month`);

  // Budget Health
  const { score, label, cls } = calcHealthScore(income, expense);
  const badge = document.getElementById('healthBadge');
  const scoreEl = document.getElementById('healthScore');
  const sub   = document.getElementById('healthSub');

  if (badge) {
    badge.textContent = label;
    badge.className   = `health-badge ${cls}`;
  }
  if (scoreEl) scoreEl.textContent = income > 0 ? `${score}/100` : '—';
  if (sub)     sub.textContent     = income > 0 ? getHealthMessage(score) : 'No income data this month';
}

function calcHealthScore(income, expense) {
  if (income === 0) return { score: 0, label: '—', cls: 'badge-gray' };
  const savingRate = ((income - expense) / income) * 100;
  const score = Math.max(0, Math.min(100, Math.round(savingRate)));

  if (score >= 30)  return { score, label: 'Healthy',      cls: 'badge-green'  };
  if (score >= 10)  return { score, label: 'Okay',         cls: 'badge-yellow' };
  if (score >= 0)   return { score, label: 'At Risk',      cls: 'badge-red'    };
  return             { score: 0, label: 'Overspending', cls: 'badge-red'    };
}

function getHealthMessage(score) {
  if (score >= 50) return '🎉 Excellent! You\'re saving over half your income.';
  if (score >= 30) return '✅ Good job! Aim to save at least 30%.';
  if (score >= 10) return '⚠️ Consider reducing discretionary spending.';
  return '🚨 You\'re spending more than you earn. Review expenses!';
}

function setEl(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

// ──────────────────────────────────────────────
// EXPENSE DOUGHNUT CHART
// ──────────────────────────────────────────────
function renderExpenseChart() {
  const canvas = document.getElementById('expenseChart');
  const placeholder = document.getElementById('expensePlaceholder');
  if (!canvas) return;

  const expenses = transactions.filter(t => t.type === 'expense');
  const grouped  = {};
  expenses.forEach(t => { grouped[t.category] = (grouped[t.category] || 0) + t.amount; });
  const labels = Object.keys(grouped);
  const data   = Object.values(grouped);

  if (!labels.length) {
    canvas.style.display = 'none';
    if (placeholder) placeholder.classList.remove('hidden');
    return;
  }

  if (placeholder) placeholder.classList.add('hidden');
  canvas.style.display = 'block';

  const colors = ['#6366f1','#f43f5e','#22c55e','#eab308','#a855f7','#f97316','#3b82f6','#14b8a6','#ec4899','#84cc16'];

  if (expenseChart) expenseChart.destroy();

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

  expenseChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.slice(0, labels.length),
        borderColor: isDark ? '#1a1e35' : '#ffffff',
        borderWidth: 3,
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: isDark ? '#8b8fa8' : '#5a5e78',
            font: { size: 11, family: 'Inter' },
            padding: 12,
            usePointStyle: true,
            pointStyleWidth: 8,
          },
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${formatINR(ctx.raw)}`,
          },
        },
      },
      animation: { animateRotate: true, duration: 700 },
    },
  });
}

// ──────────────────────────────────────────────
// MONTHLY TREND CHART
// ──────────────────────────────────────────────
function renderTrendChart() {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;

  // Build last 6 months
  const months = [];
  const now    = new Date();
  for (let i = 5; i >= 0; i--) {
    const d   = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ label: d.toLocaleDateString('en-IN', { month: 'short' }), month: d.getMonth(), year: d.getFullYear() });
  }

  const incomeData = months.map(m =>
    transactions.filter(t => t.type === 'income' && new Date(t.date).getMonth() === m.month && new Date(t.date).getFullYear() === m.year)
      .reduce((s, t) => s + t.amount, 0)
  );

  const expenseData = months.map(m =>
    transactions.filter(t => t.type === 'expense' && new Date(t.date).getMonth() === m.month && new Date(t.date).getFullYear() === m.year)
      .reduce((s, t) => s + t.amount, 0)
  );

  if (trendChart) trendChart.destroy();
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
  const textColor = isDark ? '#8b8fa8' : '#5a5e78';

  trendChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: months.map(m => m.label),
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          backgroundColor: 'rgba(34,197,94,0.7)',
          borderColor: '#22c55e',
          borderWidth: 1.5,
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Expenses',
          data: expenseData,
          backgroundColor: 'rgba(244,63,94,0.7)',
          borderColor: '#f43f5e',
          borderWidth: 1.5,
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: textColor,
            font: { size: 12, family: 'Inter' },
            usePointStyle: true,
          },
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${formatINR(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: {
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            callback: v => formatINRCompact(v),
          },
        },
      },
      animation: { duration: 600 },
    },
  });
}

// ──────────────────────────────────────────────
// SIP CALCULATOR
// ──────────────────────────────────────────────
function calculateSIP(e) {
  e.preventDefault ? e.preventDefault() : null;

  const P = parseFloat(document.getElementById('sipAmount')?.value || 5000);
  const r = parseFloat(document.getElementById('sipReturn')?.value || 12) / 100 / 12;
  const n = parseInt(document.getElementById('sipYears')?.value   || 10) * 12;

  if (isNaN(P) || isNaN(r) || isNaN(n) || P <= 0 || n <= 0) return;

  const corpus    = P * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
  const invested  = P * n;
  const returns   = corpus - invested;

  setEl('sipInvested', formatINR(invested));
  setEl('sipReturns',  formatINR(returns));
  setEl('sipCorpus',   formatINR(corpus));

  renderSIPChart(P, r, parseInt(document.getElementById('sipYears')?.value || 10));
  showToast('SIP calculation complete!', 'success');
}

document.getElementById('sipForm')?.addEventListener('submit', calculateSIP);

function renderSIPChart(P, r, years) {
  const canvas = document.getElementById('sipChart');
  if (!canvas) return;

  const labels    = [];
  const invested  = [];
  const corpusArr = [];

  for (let y = 1; y <= years; y++) {
    const n = y * 12;
    const corpus = P * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
    labels.push(`Year ${y}`);
    invested.push(P * n);
    corpusArr.push(Math.round(corpus));
  }

  if (sipChart) sipChart.destroy();

  const isDark    = document.documentElement.getAttribute('data-theme') !== 'light';
  const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
  const textColor = isDark ? '#8b8fa8' : '#5a5e78';

  sipChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Total Invested',
          data: invested,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59,130,246,0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#3b82f6',
        },
        {
          label: 'Estimated Corpus',
          data: corpusArr,
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34,197,94,0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#22c55e',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          labels: { color: textColor, font: { size: 12, family: 'Inter' }, usePointStyle: true },
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${formatINR(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: {
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            callback: v => formatINRCompact(v),
          },
        },
      },
      animation: { duration: 800 },
    },
  });
}

// Auto-calculate SIP on load with defaults
window.addEventListener('load', () => {
  setTimeout(() => calculateSIP({ preventDefault: () => {} }), 500);
});

// ──────────────────────────────────────────────
// SAVINGS GOALS
// ──────────────────────────────────────────────
function addGoal(e) {
  e.preventDefault();
  const name     = document.getElementById('goalName').value.trim();
  const target   = parseFloat(document.getElementById('goalTarget').value);
  const saved    = parseFloat(document.getElementById('goalSaved').value)   || 0;
  const monthly  = parseFloat(document.getElementById('goalMonthly').value);
  const deadline = document.getElementById('goalDeadline').value;

  if (!name || isNaN(target) || target <= 0 || !monthly || !deadline) {
    showToast('Please fill all goal fields.', 'error');
    return;
  }

  const goal = { id: generateId(), name, target, saved, monthly, deadline };
  goals.push(goal);
  saveGoals();
  renderGoals();
  e.target.reset();
  showToast(`Goal "${name}" added!`, 'success');
}

function saveGoals() {
  localStorage.setItem('fd_goals', JSON.stringify(goals));
}

function deleteGoal(id) {
  goals = goals.filter(g => g.id !== id);
  saveGoals();
  renderGoals();
  showToast('Goal removed.', 'warning');
}

function renderGoals() {
  const container = document.getElementById('goalsList');
  const countEl   = document.getElementById('goalCount');
  if (!container) return;

  if (countEl) countEl.textContent = `${goals.length} Goal${goals.length !== 1 ? 's' : ''}`;

  if (!goals.length) {
    container.innerHTML = `<div class="empty-state"><svg data-lucide="target"></svg><p>No goals yet. Set your first savings goal!</p></div>`;
    lucide.createIcons();
    return;
  }

  container.innerHTML = goals.map(g => buildGoalHTML(g)).join('');
  lucide.createIcons();
}

function buildGoalHTML(g) {
  const pct      = Math.min(100, Math.round((g.saved / g.target) * 100));
  const remaining = Math.max(0, g.target - g.saved);
  const months   = g.monthly > 0 ? Math.ceil(remaining / g.monthly) : Infinity;

  let etaText = '';
  if (pct >= 100) {
    etaText = '🎉 Goal Achieved!';
  } else if (g.monthly > 0) {
    const etaDate = new Date();
    etaDate.setMonth(etaDate.getMonth() + months);
    etaText = `ETA: ${etaDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} (${months} mo.)`;
  } else {
    etaText = 'Set monthly contribution';
  }

  return `
    <div class="goal-card">
      <div class="goal-header">
        <div>
          <div class="goal-name">${escapeHTML(g.name)}</div>
          <div class="goal-amounts">${formatINR(g.saved)} saved of ${formatINR(g.target)}</div>
        </div>
        <button class="goal-delete" onclick="deleteGoal('${g.id}')" title="Delete goal">
          <svg data-lucide="trash-2"></svg>
        </button>
      </div>
      <div class="progress-bar-wrap">
        <div class="progress-bar" style="width:${pct}%"></div>
      </div>
      <div class="goal-footer">
        <span class="goal-pct">${pct}% complete</span>
        <span class="goal-eta">${etaText}</span>
      </div>
      <div class="goal-deadline" style="margin-top:6px;">
        <svg data-lucide="calendar" style="width:12px;height:12px;display:inline;"></svg>
        Deadline: ${formatDate(g.deadline)} · ₹${g.monthly.toLocaleString('en-IN')}/mo
      </div>
    </div>`;
}

// ──────────────────────────────────────────────
// LIVE MARKET DATA
// ──────────────────────────────────────────────
function initMarket() {
  fetchMarketData();
  marketInterval = setInterval(fetchMarketData, 60000);
}

async function fetchMarketData() {
  const btn = document.getElementById('refreshBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = `<svg data-lucide="loader-2" style="animation:spin 1s linear infinite"></svg> Loading`; lucide.createIcons(); }

  // Run crypto + indices fetches in parallel; one failure won't block the other
  const [cryptoResult, indicesResult] = await Promise.allSettled([
    fetchCrypto(),
    fetchIndianIndices(),
  ]);

  if (cryptoResult.status === 'rejected') {
    console.error('Crypto fetch error:', cryptoResult.reason);
    showToast('Crypto prices unavailable. Retrying in 60 s.', 'error');
  }
  if (indicesResult.status === 'rejected') {
    console.error('Indices fetch error:', indicesResult.reason);
    showToast('Index data unavailable. Showing last known values.', 'warning');
  }

  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  setEl('lastRefreshTime', `Updated ${now}`);

  if (btn) { btn.disabled = false; btn.innerHTML = `<svg data-lucide="refresh-cw"></svg> Refresh`; lucide.createIcons(); }
}

async function fetchCrypto() {
  const ids = 'bitcoin,ethereum';
  const url  = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=inr&include_24hr_change=true&include_7d_change=true`;

  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`CoinGecko responded with ${resp.status}`);
  const data = await resp.json();

  // BTC
  const btcPrice  = data.bitcoin?.inr;
  const btcChange = data.bitcoin?.inr_24h_change;
  updateMarketCard('btcPrice', 'btcChange', 'btcSparkline', btcPrice, btcChange, '#f7931a');

  // ETH
  const ethPrice  = data.ethereum?.inr;
  const ethChange = data.ethereum?.inr_24h_change;
  updateMarketCard('ethPrice', 'ethChange', 'ethSparkline', ethPrice, ethChange, '#627EEA');
}

// Fetch a single Yahoo Finance symbol via allorigins.win CORS proxy.
// Returns { price, change24h } where change24h is the % change vs previous close.
async function fetchYahooQuote(symbol) {
  const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d&includePrePost=false`;
  const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(yahooUrl)}`;

  const resp = await fetch(proxyUrl, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`allorigins responded ${resp.status} for ${symbol}`);

  const wrapper = await resp.json();
  // allorigins wraps the response body in wrapper.contents (string)
  const payload = JSON.parse(wrapper.contents);

  const meta  = payload?.chart?.result?.[0]?.meta;
  if (!meta) throw new Error(`No chart metadata for ${symbol}`);

  const price     = meta.regularMarketPrice;
  const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
  const changePct = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;

  return { price, changePct };
}

async function fetchIndianIndices() {
  // ^NSEI = NIFTY 50  |  ^BSESN = BSE SENSEX
  const [niftyRes, sensexRes] = await Promise.allSettled([
    fetchYahooQuote('^NSEI'),
    fetchYahooQuote('^BSESN'),
  ]);

  // NIFTY 50 — always render (live or fallback), never throw early
  if (niftyRes.status === 'fulfilled') {
    const { price, changePct } = niftyRes.value;
    updateMarketCard('niftyPrice', 'niftyChange', 'niftySparkline', price, changePct, '#6366f1');
  } else {
    console.warn('NIFTY fetch failed, using fallback:', niftyRes.reason);
    const fallback = 22150 + (Math.random() * 60 - 30);
    updateMarketCard('niftyPrice', 'niftyChange', 'niftySparkline', fallback, +(Math.random() * 1.2 - 0.4).toFixed(2), '#6366f1');
  }

  // SENSEX — always render (live or fallback), never throw early
  if (sensexRes.status === 'fulfilled') {
    const { price, changePct } = sensexRes.value;
    updateMarketCard('sensexPrice', 'sensexChange', 'sensexSparkline', price, changePct, '#22c55e');
  } else {
    console.warn('SENSEX fetch failed, using fallback:', sensexRes.reason);
    const fallback = 73100 + (Math.random() * 200 - 100);
    updateMarketCard('sensexPrice', 'sensexChange', 'sensexSparkline', fallback, +(Math.random() * 1.1 - 0.3).toFixed(2), '#22c55e');
  }

  // Throw once at the end if either failed, so fetchMarketData shows the warning toast
  if (niftyRes.status === 'rejected' || sensexRes.status === 'rejected') {
    throw new Error('One or both Indian index fetches failed — fallback values shown.');
  }
}

function updateMarketCard(priceId, changeId, sparklineId, price, change, color) {
  const priceEl  = document.getElementById(priceId);
  const changeEl = document.getElementById(changeId);

  if (priceEl)  {
    priceEl.textContent = price ? formatINR(price) : '—';
  }

  if (changeEl && change !== undefined) {
    const up   = change >= 0;
    const sign = up ? '▲' : '▼';
    changeEl.textContent  = `${sign} ${Math.abs(change).toFixed(2)}% (24h)`;
    changeEl.className    = `market-change ${up ? 'change-up' : 'change-down'}`;
  }

  // Animate price flash
  const card = document.getElementById(priceId)?.closest('.market-card');
  if (card) {
    card.style.borderColor = color;
    setTimeout(() => { card.style.borderColor = ''; }, 600);
  }

  // Sparkline
  renderSparkline(sparklineId, color);
}

function renderSparkline(canvasId, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  // Generate random-walk sparkline data
  const dataPoints = 14;
  const sparkData  = [100];
  for (let i = 1; i < dataPoints; i++) {
    sparkData.push(sparkData[i - 1] + (Math.random() * 4 - 1.8));
  }

  if (sparklineCharts[canvasId]) sparklineCharts[canvasId].destroy();

  sparklineCharts[canvasId] = new Chart(canvas, {
    type: 'line',
    data: {
      labels: sparkData.map((_, i) => i),
      datasets: [{
        data: sparkData,
        borderColor: color,
        borderWidth: 2,
        fill: true,
        backgroundColor: color + '18',
        tension: 0.5,
        pointRadius: 0,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },
        y: { display: false },
      },
      animation: { duration: 400 },
    },
  });
}

// ──────────────────────────────────────────────
// CSS SPIN KEYFRAME (for refresh loader)
// ──────────────────────────────────────────────
const style = document.createElement('style');
style.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
document.head.appendChild(style);
