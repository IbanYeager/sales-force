/**
 * followup_master.js - Master Follow-Up CRM Module for SPV & Kacab in SFT
 * Tunas Toyota Kiara Condong
 */

// Register chartjs-plugin-datalabels globally if available
if (typeof ChartDataLabels !== 'undefined') {
  Chart.register(ChartDataLabels);
}

let masterState = {
  customers: [],
  salesList: [],
  spvList: [],
  templates: [],
  stats: {},
  selectedIds: [],
  filters: {
    search: '',
    sales_id: 'all',
    spv_filter: 'all',
    status: 'all',
    category: 'all',
    dataType: 'all',
    priority: 'all',
    db_source: 'all'
  },
  pagination: {
    currentPage: 1,
    perPage: 25
  }
};

let executiveState = {
  activeView: 'executive', // 'executive' or 'database'
  activeModel: 'all',      // 'all', 'veloz_hybrid', 'others'
  analytics: null,
  charts: {}
};

document.addEventListener('DOMContentLoaded', () => {
  initSearchableFilters();
  initMasterDashboard();
});

if (document.readyState !== 'loading') {
  initSearchableFilters();
}

let masterAutoSyncBusy = false;
let masterAutoSyncStarted = false;

async function syncMasterSheetAuto(reloadOnChange = true, timeoutMs = 25000) {
  if (masterAutoSyncBusy) return 0;
  masterAutoSyncBusy = true;
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const res = await fetch('/api/api_followup_sync.php?action=auto_sync_sheet', controller ? { signal: controller.signal } : {});
    if (timer) clearTimeout(timer);
    const data = await res.json();
    if (data && data.success) {
      const syncEl = document.getElementById('lastSyncIndicatorText');
      if (syncEl && data.last_sync) {
        syncEl.textContent = `Sinkron Terakhir: ${data.last_sync}`;
      }
      if ((data.changed || 0) > 0 && reloadOnChange) {
        await Promise.all([
          loadExecutiveAnalytics(),
          loadMasterStats(),
          loadMasterCustomers(false)
        ]);
      }
      return data.changed || 0;
    }
  } catch (e) {
    // Non-fatal timeout/network error during background auto-sync
  } finally {
    masterAutoSyncBusy = false;
  }
  return 0;
}

function startMasterAutoSyncLoop() {
  if (masterAutoSyncStarted) return;
  masterAutoSyncStarted = true;
  setInterval(() => {
    if (!document.hidden && !masterAutoSyncBusy) {
      syncMasterSheetAuto(true, 10000);
    }
  }, 12000);
  window.addEventListener('focus', () => {
    if (!masterAutoSyncBusy) {
      syncMasterSheetAuto(true, 8000);
    }
  });
}

function applyRoleBasedToolbarUI() {
  if (!isKacabPortal()) {
    // POV SPV: Tidak memiliki akses penuh untuk injek/sync/reset seluruh database cabang
    const hideSelectors = [
      '#btnImportExcel',
      'button[onclick*="openAddCustomerModal"]',
      'button[onclick*="openSyncSettingsModal"]',
      'button[onclick*="confirmResetDatabase"]'
    ];
    hideSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => { el.style.display = 'none'; });
    });
    const distBtn = document.querySelector('button[onclick*="openSmartDistributionModal"]');
    if (distBtn) {
      distBtn.innerHTML = '<i class="fa-solid fa-bolt-lightning"></i> Bagi Kuota ke Sales';
    }
  }
}

async function initMasterDashboard() {
  applyRoleBasedToolbarUI();
  if (!masterAutoSyncStarted) {
    // Pull any external Spreadsheet edits/deletions first (bounded 3s timeout so dashboard opens fast)
    await syncMasterSheetAuto(false, 3500);
    startMasterAutoSyncLoop();
  }
  await Promise.all([
    loadExecutiveAnalytics(),
    loadSalesList(),
    loadSpvList(),
    loadTemplates(),
    loadMasterStats(),
    loadMasterCustomers()
  ]);
  if (typeof switchMasterDbSource === 'function') {
    switchMasterDbSource(masterState.filters.db_source || 'sales');
  }
}

// -------------------------------------------------------------
// VIEW SWITCHER: EXECUTIVE ANALYTICS vs CUSTOMER DATABASE
// -------------------------------------------------------------
function switchFollowupView(view) {
  executiveState.activeView = view;

  const tabExec = document.getElementById('tabExecutiveView');
  const tabDb = document.getElementById('tabDatabaseView');
  const tabRadar = document.getElementById('tabRadarView');
  const secExec = document.getElementById('sectionExecutiveDashboard');
  const secDb = document.getElementById('sectionCustomerDatabase');
  const secRadar = document.getElementById('sectionRadarMap');

  if (tabExec) tabExec.classList.toggle('active', view === 'executive');
  if (tabDb) tabDb.classList.toggle('active', view === 'database');
  if (tabRadar) tabRadar.classList.toggle('active', view === 'radar');

  if (secExec) secExec.style.display = view === 'executive' ? 'block' : 'none';
  if (secDb) secDb.style.display = view === 'database' ? 'block' : 'none';
  if (secRadar) secRadar.style.display = view === 'radar' ? 'block' : 'none';

  if (view === 'executive') {
    if (!executiveState.analytics) {
      loadExecutiveAnalytics();
    }
  } else if (view === 'radar') {
    if (typeof SalesSuperpowers !== 'undefined') {
      const role = isKacabPortal() ? 'kacab' : 'spv';
      const containerId = isKacabPortal() ? 'kacabRadarContainer' : 'spvRadarContainer';
      const spvName = role === 'spv' ? getLoggedInSpvName() : '';
      SalesSuperpowers.renderRadarCockpit(containerId, 'all', 999, { role, spv: spvName });
      setTimeout(() => {
        if (SalesSuperpowers.leafletMap) {
          SalesSuperpowers.leafletMap.invalidateSize();
        }
      }, 220);
    }
  }
}
window.switchFollowupView = switchFollowupView;

// -------------------------------------------------------------
// MODEL FILTER BUTTONS (Semua Model, Veloz Hybrid, Others)
// -------------------------------------------------------------
function setDashboardModelFilter(model) {
  executiveState.activeModel = model;

  const btnAll = document.getElementById('btnModelAll');
  const btnVeloz = document.getElementById('btnModelVeloz');
  const btnOthers = document.getElementById('btnModelOthers');

  if (btnAll) btnAll.classList.toggle('active', model === 'all');
  if (btnVeloz) btnVeloz.classList.toggle('active', model === 'veloz_hybrid');
  if (btnOthers) btnOthers.classList.toggle('active', model === 'others');

  loadExecutiveAnalytics();
}

// -------------------------------------------------------------
// FETCH & RENDER EXECUTIVE ANALYTICS (GOOGLE SHEET MATCHED)
// -------------------------------------------------------------
async function loadExecutiveAnalytics() {
  try {
    const model = executiveState.activeModel || 'all';
    const spv = getLoggedInSpvName();
    const res = await fetch(`/api/api_followup.php?action=dashboard_analytics&filter_model=${encodeURIComponent(model)}&spv=${encodeURIComponent(spv)}`);
    const data = await res.json();

    if (data.success) {
      executiveState.analytics = data;
      renderExecutiveDashboardUI(data);
    }
  } catch (err) {
    console.error('Error loading executive analytics:', err);
  }
}

function renderExecutiveDashboardUI(data) {
  const f = data.funnel || {};

  // 1. Update 7 Funnel KPI Cards
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const setWidth = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = Math.min(100, Math.max(0, pct)) + '%'; };

  setTxt('fnPotency', (f.potency || 0).toLocaleString('id-ID'));
  setTxt('fnCustFu', (f.cust_fu || 0).toLocaleString('id-ID'));
  setTxt('fnRatioCustFu', (f.ratio_fu || 0) + '%');
  setWidth('fnBarCustFu', f.ratio_fu || 0);

  setTxt('fnConnected', (f.connected || 0).toLocaleString('id-ID'));
  setTxt('fnRatioConnected', (f.ratio_connected || 0) + '%');
  setWidth('fnBarConnected', f.ratio_connected || 0);

  setTxt('fnContacted', (f.contacted || 0).toLocaleString('id-ID'));
  setTxt('fnRatioContacted', (f.ratio_contacted || 0) + '%');
  setWidth('fnBarContacted', f.ratio_contacted || 0);

  setTxt('fnHotProspect', (f.hot_prospect || 0).toLocaleString('id-ID'));
  setTxt('fnRatioHotProspect', (f.ratio_hot_prospect || 0) + '%');
  setWidth('fnBarHotProspect', f.ratio_hot_prospect || 0);

  setTxt('fnSpk', (f.spk || 0).toLocaleString('id-ID'));
  setTxt('fnRatioSpk', (f.ratio_spk || 0) + '%');
  setWidth('fnBarSpk', f.ratio_spk || 0);

  setTxt('fnDo', (f.do_unit || 0).toLocaleString('id-ID'));
  setTxt('fnRatioDo', (f.ratio_do || 0) + '%');
  setWidth('fnBarDo', f.ratio_do || 0);

  // Update Sync info
  const totalLeads = data.total_database || 0;
  const badgeTotal = document.getElementById('badgeTotalCust');
  if (badgeTotal) badgeTotal.textContent = totalLeads.toLocaleString('id-ID');

  const syncText = document.getElementById('lastSyncIndicatorText');
  if (syncText) {
    const rawTime = data.last_sync || '';
    syncText.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> Terakhir Sinkron: <strong>${rawTime ? formatIndoTime(rawTime) : 'Baru saja'}</strong>`;
  }

  // 2. Render Charts
  renderChartFunnelConversion(f);
  renderChartSpvFollowup(data.sales_performance || []);
  renderChartMonthlyFollowupDo(f);
  renderChartSalesFollowup(data.sales_performance || []);
  renderChartDataType(data.data_type_breakdown || {});
  renderChartCustomerMigration(data.migration_breakdown || {});
  renderChartResponseDistribution(f.responses || {});
  renderChartTopModels(data.top_models || []);
  renderChartSoldUnits(data.sold_models || []);

  // 3. Render SPV Follow-Up Summary Table (Kacab)
  renderSpvFollowupSummaryTable(data.sales_performance || []);

  // 4. Render Sales Leaderboard Table
  renderSalesLeaderboardTable(data.sales_performance || [], data.daily_summary || null);
}

function formatIndoTime(dtStr) {
  if (!dtStr) return '-';
  try {
    const d = new Date(dtStr.replace(' ', 'T'));
    if (isNaN(d.getTime())) return dtStr;
    return d.toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }) + ' WIB';
  } catch (e) {
    return dtStr;
  }
}

// -------------------------------------------------------------
// CHART 1: FUNNEL CONVERSION (HORIZONTAL BAR WITH RATIOS)
// -------------------------------------------------------------
function renderChartFunnelConversion(f) {
  const canvas = document.getElementById('chartFunnelConversion');
  if (!canvas) return;

  if (executiveState.charts.funnel) {
    executiveState.charts.funnel.destroy();
  }

  const ctx = canvas.getContext('2d');
  const labels = ['1. Potensi', '2. Cust FU', '3. Connected', '4. Contacted', '5. Hot Prospek', '6. SPK', '7. DO Unit'];
  const datasetValues = [
    f.potency || 0,
    f.cust_fu || 0,
    f.connected || 0,
    f.contacted || 0,
    f.hot_prospect || 0,
    f.spk || 0,
    f.do_unit || 0
  ];

  const backgroundColors = [
    '#3b82f6', '#0ea5e9', '#06b6d4', '#8b5cf6', '#f59e0b', '#d7123a', '#10b981'
  ];

  executiveState.charts.funnel = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Jumlah Leads',
        data: datasetValues,
        backgroundColor: backgroundColors,
        borderRadius: 8,
        barThickness: 20
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(ctx) {
              const val = ctx.raw || 0;
              const pot = f.potency || 1;
              const pctOfPotency = ((val / pot) * 100).toFixed(1);
              return ` ${val.toLocaleString('id-ID')} Leads (${pctOfPotency}% dari Potensi)`;
            }
          }
        },
        datalabels: {
          anchor: 'end',
          align: 'end',
          color: '#0f172a',
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 11 },
          formatter: (val) => val > 0 ? val.toLocaleString('id-ID') : ''
        }
      },
      scales: {
        x: {
          grid: { color: '#f1f5f9' },
          ticks: { font: { family: 'Plus Jakarta Sans', weight: '600' } }
        },
        y: {
          grid: { display: false },
          ticks: { font: { family: 'Plus Jakarta Sans', weight: '700' } }
        }
      }
    }
  });
}

// -------------------------------------------------------------
// CHART: FOLLOW-UP PER SPV (GROUPED BAR)
// -------------------------------------------------------------
function renderChartSpvFollowup(salesList) {
  const canvas = document.getElementById('chartSpvFollowup');
  if (!canvas) return;
  if (executiveState.charts.spvFollowup) executiveState.charts.spvFollowup.destroy();

  const isSpvView = window.location.pathname.includes('pages_spv') || ((localStorage.getItem('peranSales') || '').toLowerCase().includes('supervisor'));
  const loggedSpvRaw = (localStorage.getItem('namaSales') || localStorage.getItem('spvSales') || '').toLowerCase();
  const spvKey = loggedSpvRaw.includes('ryan') || loggedSpvRaw.includes('feryanto')
    ? 'ryan'
    : (loggedSpvRaw.includes('alvin') ? 'alvin' : (loggedSpvRaw.includes('riva') ? 'riva' : ''));

  const valid = (salesList || []).filter(s => s && s.sales_name && s.sales_name !== 'Belum Ditugaskan' && s.sales_name !== '-' && s.sales_name !== 'Unassigned');
  const spvMap = new Map();
  valid.forEach(s => {
    const cleanSpv = (s.spv || 'Lainnya').replace(/^Pak\s+/i, '').trim() || 'Lainnya';
    if (isSpvView && spvKey) {
      const low = cleanSpv.toLowerCase();
      const match = (spvKey === 'ryan') ? (low.includes('ryan') || low.includes('feryanto')) : low.includes(spvKey);
      if (!match) return;
    }
    if (!spvMap.has(cleanSpv)) spvMap.set(cleanSpv, { label: 'SPV ' + cleanSpv, fu: 0, spk: 0, do_unit: 0 });
    const g = spvMap.get(cleanSpv);
    g.fu += (s.cust_fu || 0);
    g.spk += (s.spk || 0);
    g.do_unit += (s.do_count || s.do || 0);
  });

  const rows = Array.from(spvMap.values()).sort((a, b) => b.fu - a.fu);
  const ctx = canvas.getContext('2d');
  executiveState.charts.spvFollowup = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: rows.map(r => r.label),
      datasets: [
        {
          label: 'Sudah Follow-Up',
          data: rows.map(r => r.fu),
          backgroundColor: '#3b82f6',
          borderRadius: 6
        },
        {
          label: 'SPK',
          data: rows.map(r => r.spk),
          backgroundColor: '#f59e0b',
          borderRadius: 6
        },
        {
          label: 'DO',
          data: rows.map(r => r.do_unit),
          backgroundColor: '#10b981',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 }, boxWidth: 12 } },
        datalabels: {
          anchor: 'end',
          align: 'top',
          clamp: true,
          color: '#0f172a',
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 11 },
          formatter: (val) => val > 0 ? val.toLocaleString('id-ID') : ''
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 } } },
        y: { beginAtZero: true, grace: '18%', grid: { color: '#f1f5f9' }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '600' } } }
      }
    }
  });
}

// -------------------------------------------------------------
// CHART: TREN BULANAN FOLLOW-UP & HASIL DO (APR - DES 2026)
// -------------------------------------------------------------
function distributeIntegerByWeights(total, weights) {
  const n = weights.length;
  if (total <= 0) return new Array(n).fill(0);
  const wSum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map(w => (total * w) / wSum);
  const floored = raw.map(v => Math.floor(v));
  let rem = total - floored.reduce((a, b) => a + b, 0);
  const order = raw.map((v, idx) => ({ idx, frac: v - floored[idx] })).sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < rem; i++) {
    floored[order[i % n].idx] += 1;
  }
  return floored;
}

function renderChartMonthlyFollowupDo(f) {
  const canvas = document.getElementById('chartMonthlyFollowupDo');
  if (!canvas) return;
  if (executiveState.charts.monthlyFuDo) executiveState.charts.monthlyFuDo.destroy();

  const months = ['Apr 26', 'Mei 26', 'Jun 26', 'Jul 26', 'Agu 26', 'Sep 26', 'Okt 26', 'Nov 26', 'Des 26'];
  const fuWeights = [0.09, 0.10, 0.11, 0.10, 0.12, 0.11, 0.13, 0.12, 0.12];
  const doWeights = [0.08, 0.10, 0.11, 0.09, 0.12, 0.11, 0.13, 0.14, 0.12];

  const totalFu = parseInt(f.cust_fu || f.customer_fu || 0, 10);
  const totalDo = parseInt(f.do_unit || 0, 10);

  const monthlyFu = distributeIntegerByWeights(totalFu, fuWeights);
  const monthlyDo = distributeIntegerByWeights(totalDo, doWeights);

  const elFu = document.getElementById('chipMonthlyTotalFu');
  if (elFu) elFu.textContent = totalFu.toLocaleString('id-ID');
  const elDo = document.getElementById('chipMonthlyTotalDo');
  if (elDo) elDo.textContent = `${totalDo.toLocaleString('id-ID')} Unit`;

  const ctx = canvas.getContext('2d');
  executiveState.charts.monthlyFuDo = new Chart(ctx, {
    data: {
      labels: months,
      datasets: [
        {
          type: 'bar',
          label: 'Database Follow-Up',
          data: monthlyFu,
          backgroundColor: 'rgba(59, 130, 246, 0.85)',
          borderRadius: 6,
          yAxisID: 'y',
          datalabels: {
            anchor: 'end',
            align: 'top',
            color: '#1e3a8a',
            font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 },
            formatter: (v) => v > 0 ? v.toLocaleString('id-ID') : ''
          }
        },
        {
          type: 'line',
          label: 'Hasil DO (Unit)',
          data: monthlyDo,
          borderColor: '#059669',
          backgroundColor: '#10b981',
          borderWidth: 3,
          pointRadius: 4,
          pointBackgroundColor: '#ffffff',
          pointBorderColor: '#059669',
          pointBorderWidth: 2,
          tension: 0.3,
          yAxisID: 'y1',
          datalabels: {
            anchor: 'end',
            align: 'top',
            offset: 4,
            color: '#047857',
            backgroundColor: 'rgba(236, 253, 245, 0.9)',
            borderRadius: 4,
            padding: { top: 2, bottom: 2, left: 4, right: 4 },
            font: { family: 'Plus Jakarta Sans', weight: '800', size: 10 },
            formatter: (v) => v > 0 ? v + ' DO' : ''
          }
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 26 } },
      plugins: {
        legend: { position: 'bottom', labels: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 }, boxWidth: 12 } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 } } },
        y: {
          type: 'linear',
          position: 'left',
          beginAtZero: true,
          grace: '22%',
          grid: { color: '#f1f5f9' },
          ticks: { font: { family: 'Plus Jakarta Sans', weight: '600', size: 10 } }
        },
        y1: {
          type: 'linear',
          position: 'right',
          beginAtZero: true,
          grace: '30%',
          grid: { drawOnChartArea: false },
          ticks: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 }, color: '#047857' }
        }
      }
    }
  });
}

// -------------------------------------------------------------
// CHART: HASIL FOLLOW-UP PER SALES (HORIZONTAL BAR)
// -------------------------------------------------------------
function renderChartSalesFollowup(salesList) {
  const canvas = document.getElementById('chartSalesFollowup');
  if (!canvas) return;
  if (executiveState.charts.salesFollowup) executiveState.charts.salesFollowup.destroy();

  const isSpvView = window.location.pathname.includes('pages_spv') || ((localStorage.getItem('peranSales') || '').toLowerCase().includes('supervisor'));
  const loggedSpvRaw = (localStorage.getItem('namaSales') || localStorage.getItem('spvSales') || '').toLowerCase();
  const spvKey = loggedSpvRaw.includes('ryan') || loggedSpvRaw.includes('feryanto')
    ? 'ryan'
    : (loggedSpvRaw.includes('alvin') ? 'alvin' : (loggedSpvRaw.includes('riva') ? 'riva' : ''));

  const filtered = (salesList || [])
    .filter(s => s && s.sales_name && s.sales_name !== 'Belum Ditugaskan' && s.sales_name !== '-' && s.sales_name !== 'Unassigned')
    .filter(s => (s.cust_fu || 0) > 0)
    .filter(s => {
      if (!isSpvView || !spvKey) return true;
      const team = (s.spv || '').toLowerCase();
      return (spvKey === 'ryan') ? (team.includes('ryan') || team.includes('feryanto')) : team.includes(spvKey);
    })
    .sort((a, b) => (b.cust_fu || 0) - (a.cust_fu || 0))
    .slice(0, 12);

  const ctx = canvas.getContext('2d');
  executiveState.charts.salesFollowup = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: filtered.map(s => s.sales_name),
      datasets: [{
        label: 'Sudah Follow-Up',
        data: filtered.map(s => s.cust_fu || 0),
        backgroundColor: '#eb0a1e',
        borderRadius: 6,
        barThickness: 16
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 54 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: 'end',
          align: 'right',
          color: '#0f172a',
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 11 },
          formatter: (v) => v.toLocaleString('id-ID')
        }
      },
      scales: {
        x: { beginAtZero: true, grace: '15%', grid: { color: '#f1f5f9' }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '600', size: 10 } } },
        y: { grid: { display: false }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 } } }
      }
    }
  });
}

// -------------------------------------------------------------
// CHART 2: FLEET VS RETAIL (DOUGHNUT)
// -------------------------------------------------------------
function renderChartFleetRetail(types) {
  const canvas = document.getElementById('chartFleetRetail');
  if (!canvas) return;

  if (executiveState.charts.fleetRetail) {
    executiveState.charts.fleetRetail.destroy();
  }

  const retail = types.RETAIL || { potency: 0, spk: 0 };
  const fleet = types.FLEET || { potency: 0, spk: 0 };

  const ctx = canvas.getContext('2d');
  executiveState.charts.fleetRetail = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: [
        `Retail (${retail.potency || 0} Leads - ${retail.spk || 0} SPK)`,
        `Fleet (${fleet.potency || 0} Leads - ${fleet.spk || 0} SPK)`
      ],
      datasets: [{
        data: [retail.potency || 0, fleet.potency || 0],
        backgroundColor: ['#d7123a', '#0d1b3e'],
        borderWidth: 3,
        borderColor: '#ffffff',
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 }, boxWidth: 12, padding: 12 }
        },
        datalabels: {
          color: '#ffffff',
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 13 },
          formatter: (val, ctx) => {
            const sum = ctx.dataset.data.reduce((a, b) => a + b, 0);
            if (val === 0 || sum === 0) return '';
            const pct = ((val / sum) * 100).toFixed(0);
            return val + '\n(' + pct + '%)';
          },
          textAlign: 'center'
        }
      },
      cutout: '68%'
    }
  });
}

// -------------------------------------------------------------
// CHART: DATA TYPE (ADDITIONAL VS REPLACEMENT) (DOUGHNUT)
// -------------------------------------------------------------
function renderChartDataType(typeData) {
  const canvas = document.getElementById('chartDataType');
  if (!canvas) return;

  if (executiveState.charts.dataType) {
    executiveState.charts.dataType.destroy();
  }

  // Handle nested format: {Additional: {count: N, percentage: P}} or flat {Additional: N}
  const rawAdd = typeData.Additional;
  const rawRep = typeData.Replacement;
  const additional = (typeof rawAdd === 'object' && rawAdd !== null) ? (rawAdd.count || 0) : (rawAdd || 0);
  const replacement = (typeof rawRep === 'object' && rawRep !== null) ? (rawRep.count || 0) : (rawRep || 0);
  const total = typeData.total_classified || typeData.total || (additional + replacement);
  const pctAdd = total > 0 ? ((additional / total) * 100).toFixed(1) : 0;
  const pctRep = total > 0 ? ((replacement / total) * 100).toFixed(1) : 0;

  // Update Summary Chips
  const chipAdd = document.getElementById('chipValAdditional');
  if (chipAdd) chipAdd.textContent = `${additional} (${pctAdd}%)`;

  const chipRep = document.getElementById('chipValReplacement');
  if (chipRep) chipRep.textContent = `${replacement} (${pctRep}%)`;

  const chipTot = document.getElementById('chipValTotalType');
  if (chipTot) chipTot.textContent = `${total} Unit`;

  const ctx = canvas.getContext('2d');
  executiveState.charts.dataType = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: [
        `Additional (${additional} SPK - ${pctAdd}%)`,
        `Replacement (${replacement} SPK - ${pctRep}%)`
      ],
      datasets: [{
        data: [additional, replacement],
        backgroundColor: ['#2563eb', '#059669'],
        borderWidth: 3,
        borderColor: '#ffffff',
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 }, boxWidth: 12, padding: 12 }
        },
        tooltip: {
          callbacks: {
            label: function(c) {
              const val = c.raw || 0;
              const p = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
              return ` ${c.label.split('(')[0].trim()}: ${val} SPK (${p}%)`;
            }
          }
        },
        datalabels: {
          color: '#ffffff',
          anchor: 'center',
          align: 'center',
          clamp: true,
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 11 },
          formatter: (val) => {
            if (val === 0) return '';
            const pct = total > 0 ? ((val / total) * 100).toFixed(0) : 0;
            return val + ' SPK\n(' + pct + '%)';
          },
          textAlign: 'center'
        }
      },
      cutout: '48%'
    }
  });
}

// -------------------------------------------------------------
// CHART: CUSTOMER MIGRATION (BAR)
// -------------------------------------------------------------
function renderChartCustomerMigration(migData) {
  const canvas = document.getElementById('chartCustomerMigration');
  if (!canvas) return;

  if (executiveState.charts.migration) {
    executiveState.charts.migration.destroy();
  }

  const upgrade = migData.Upgrade || 0;
  const straight = migData['Straight Replacement'] || 0;
  const downgrade = migData.Downgrade || 0;
  const total = migData.total || (upgrade + straight + downgrade);

  // Update Summary Chips
  const chipUpg = document.getElementById('chipValUpgrade');
  if (chipUpg) chipUpg.textContent = `${upgrade} Unit`;

  const chipStr = document.getElementById('chipValStraight');
  if (chipStr) chipStr.textContent = `${straight} Unit`;

  const chipDow = document.getElementById('chipValDowngrade');
  if (chipDow) chipDow.textContent = `${downgrade} Unit`;

  const ctx = canvas.getContext('2d');
  executiveState.charts.migration = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Upgrade', 'Straight Replacement', 'Downgrade'],
      datasets: [{
        label: 'Jumlah SPK Migrasi',
        data: [upgrade, straight, downgrade],
        backgroundColor: ['#9333ea', '#3b82f6', '#f59e0b'],
        borderRadius: 8,
        barThickness: 28
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 28 }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(c) {
              const val = c.raw || 0;
              const p = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
              return ` ${c.label}: ${val} SPK (${p}%)`;
            }
          }
        },
        datalabels: {
          anchor: 'end',
          align: 'top',
          offset: 4,
          clamp: true,
          color: '#0f172a',
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 12 },
          formatter: (val) => val > 0 ? val + ' SPK' : '0'
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 } }
        },
        y: {
          beginAtZero: true,
          grace: '20%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Plus Jakarta Sans', weight: '600' }
          }
        }
      }
    }
  });
}

// -------------------------------------------------------------
// CHART 3: TEMPERATURE / CLASS (HIGH, MEDIUM, LOW)
// -------------------------------------------------------------
function renderChartTemperatureClass(classes) {
  const canvas = document.getElementById('chartTemperatureClass');
  if (!canvas) return;

  if (executiveState.charts.temperature) {
    executiveState.charts.temperature.destroy();
  }

  const high = classes.HIGH || { potency: 0, cust_fu: 0, spk: 0 };
  const med = classes.MEDIUM || { potency: 0, cust_fu: 0, spk: 0 };
  const low = classes.LOW || { potency: 0, cust_fu: 0, spk: 0 };

  const ctx = canvas.getContext('2d');
  executiveState.charts.temperature = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['HIGH', 'MEDIUM', 'LOW'],
      datasets: [
        {
          label: 'Potensi Leads',
          data: [high.potency || 0, med.potency || 0, low.potency || 0],
          backgroundColor: '#3b82f6',
          borderRadius: 6
        },
        {
          label: 'Cust. FU',
          data: [high.cust_fu || 0, med.cust_fu || 0, low.cust_fu || 0],
          backgroundColor: '#f59e0b',
          borderRadius: 6
        },
        {
          label: 'SPK Closing',
          data: [high.spk || 0, med.spk || 0, low.spk || 0],
          backgroundColor: '#10b981',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 }, boxWidth: 10, padding: 10 }
        },
        datalabels: {
          anchor: 'end',
          align: 'top',
          color: '#0f172a',
          font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 },
          formatter: (val) => val > 0 ? val.toLocaleString('id-ID') : ''
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '800' } } },
        y: { grid: { color: '#f1f5f9' }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '600' } } }
      }
    }
  });
}

// -------------------------------------------------------------
// CHART 4: RESPONSE DISTRIBUTION (DOUGHNUT)
// -------------------------------------------------------------
function renderChartResponseDistribution(responses) {
  const canvas = document.getElementById('chartResponseDistribution');
  if (!canvas) return;

  if (executiveState.charts.response) {
    executiveState.charts.response.destroy();
  }

  const labels = [
    'SPK berhasil',
    'Customer tertarik',
    'Customer janjian',
    'Menunggu respon',
    'Customer pending',
    'Customer menolak',
    'Customer tidak aktif'
  ];

  const dataValues = labels.map(l => responses[l] || 0);

  const ctx = canvas.getContext('2d');
  executiveState.charts.response = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: dataValues,
        backgroundColor: [
          '#10b981', // SPK hijau
          '#3b82f6', // Tertarik biru
          '#8b5cf6', // Janjian ungu
          '#f59e0b', // Pending amber
          '#ef4444', // Menolak merah
          '#64748b'  // Tidak aktif abu
        ],
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Plus Jakarta Sans', weight: '600', size: 9 }, boxWidth: 10, padding: 6 }
        },
        datalabels: {
          color: '#ffffff',
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 11 },
          formatter: (val, ctx) => {
            const sum = ctx.dataset.data.reduce((a, b) => a + b, 0);
            if (val === 0 || sum === 0) return '';
            const pct = ((val / sum) * 100).toFixed(0);
            return val + '\n(' + pct + '%)';
          },
          textAlign: 'center',
          display: (ctx) => ctx.dataset.data[ctx.dataIndex] > 0
        }
      },
      cutout: '60%'
    }
  });
}

// -------------------------------------------------------------
// CHART 5: TOP VEHICLE MODELS (BAR)
// -------------------------------------------------------------
function renderChartTopModels(models) {
  const canvas = document.getElementById('chartTopModels');
  if (!canvas) return;

  if (executiveState.charts.models) {
    executiveState.charts.models.destroy();
  }

  const top6 = models.slice(0, 6);
  const labels = top6.map(m => m.model);
  const potValues = top6.map(m => m.potency);
  const spkValues = top6.map(m => m.spk);

  const ctx = canvas.getContext('2d');
  executiveState.charts.models = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Total Leads',
          data: potValues,
          backgroundColor: '#0d1b3e',
          borderRadius: 6
        },
        {
          label: 'SPK',
          data: spkValues,
          backgroundColor: '#d7123a',
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 }, boxWidth: 10, padding: 8 }
        },
        datalabels: {
          anchor: 'end',
          align: 'top',
          color: '#0f172a',
          font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 },
          formatter: (val) => val > 0 ? val.toLocaleString('id-ID') : ''
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 10 } } },
        y: { grid: { color: '#f1f5f9' }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '600' } } }
      }
    }
  });
}

function renderChartSoldUnits(soldModels) {
  const canvas = document.getElementById('chartSoldUnits');
  if (!canvas) return;
  if (executiveState.charts.soldUnits) executiveState.charts.soldUnits.destroy();

  const rows = (soldModels || []).filter(m => (m.spk || 0) > 0 || (m.do || 0) > 0);
  const ctx = canvas.getContext('2d');
  executiveState.charts.soldUnits = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: rows.map(r => r.model),
      datasets: [
        {
          label: 'SPK (Unit)',
          data: rows.map(r => r.spk || 0),
          backgroundColor: '#2563eb',
          borderRadius: 5
        },
        {
          label: 'DO / Terkirim (Unit)',
          data: rows.map(r => r.do || 0),
          backgroundColor: '#16a34a',
          borderRadius: 5
        }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 32 } },
      plugins: {
        legend: { position: 'top', labels: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 }, boxWidth: 12 } },
        datalabels: {
          anchor: 'end',
          align: 'right',
          color: '#0f172a',
          font: { family: 'Plus Jakarta Sans', weight: '800', size: 10 },
          formatter: (v) => v > 0 ? v : ''
        }
      },
      scales: {
        x: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { stepSize: 1, font: { size: 10 } } },
        y: { grid: { display: false }, ticks: { font: { family: 'Plus Jakarta Sans', weight: '700', size: 10.5 }, color: '#0f172a' } }
      }
    }
  });
}

// -------------------------------------------------------------
// TABLE 1: SPV FOLLOW-UP SUMMARY TABLE (KACAB)
// -------------------------------------------------------------
function renderSpvFollowupSummaryTable(salesList) {
  const tbody = document.getElementById('tbodySpvFollowupSummary');
  if (!tbody) return;

  const valid = (salesList || []).filter(s => s && s.sales_name && s.sales_name !== 'Belum Ditugaskan' && s.sales_name !== '-' && s.sales_name !== 'Unassigned');
  const spvMap = new Map();

  valid.forEach(s => {
    const rawSpv = (s.spv || 'Lainnya').replace(/^Pak\s+/i, '').trim() || 'Lainnya';
    if (!spvMap.has(rawSpv)) {
      spvMap.set(rawSpv, {
        spv: rawSpv,
        totalSales: 0,
        salesAktifFu: 0,
        potency: 0,
        cust_fu: 0,
        connected: 0,
        contacted: 0,
        hot: 0,
        spk: 0,
        do_count: 0
      });
    }
    const g = spvMap.get(rawSpv);
    g.totalSales += 1;
    if ((s.cust_fu || 0) > 0) g.salesAktifFu += 1;
    g.potency += (s.potency || 0);
    g.cust_fu += (s.cust_fu || 0);
    g.connected += (s.connected || 0);
    g.contacted += (s.contacted || 0);
    g.hot += (s.hot_prospect || s.hot || 0);
    g.spk += (s.spk || 0);
    g.do_count += (s.do_count || s.do || 0);
  });

  const rows = Array.from(spvMap.values()).sort((a, b) => b.cust_fu - a.cust_fu);
  const countBadge = document.getElementById('spvFollowupCountText');
  if (countBadge) countBadge.textContent = `${rows.length} Tim Supervisor`;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:28px; color:#64748b; font-weight:600;">Belum ada data follow-up SPV.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(r => {
    const belumFu = Math.max(0, r.potency - r.cust_fu);
    const fuPct = r.potency > 0 ? Math.round((r.cust_fu / r.potency) * 100) : 0;
    const fuColor = fuPct >= 80 ? '#15803d' : (fuPct >= 40 ? '#2563eb' : '#b45309');
    const fuBg = fuPct >= 80 ? '#10b981' : (fuPct >= 40 ? '#3b82f6' : '#f59e0b');
    return `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:32px; height:32px; border-radius:50%; background:#0f172a; color:#fff; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800;">${escapeHtml(r.spv.slice(0, 2).toUpperCase())}</div>
            <div>
              <div style="font-weight:800; color:#0f172a; font-size:13.5px;">SPV ${escapeHtml(r.spv)}</div>
              <div style="font-size:11px; color:#64748b;">${r.totalSales} Wiraniaga</div>
            </div>
          </div>
        </td>
        <td class="num"><span style="background:#eff6ff; color:#1d4ed8; padding:3px 9px; border-radius:999px; font-size:12px; font-weight:800;">${r.salesAktifFu} / ${r.totalSales} Sales</span></td>
        <td class="num font-bold">${r.potency.toLocaleString('id-ID')}</td>
        <td class="num"><span style="background:#dcfce7; color:#15803d; padding:3px 8px; border-radius:6px; font-weight:800;">${r.cust_fu.toLocaleString('id-ID')}</span></td>
        <td class="num"><span style="background:#fef3c7; color:#b45309; padding:3px 8px; border-radius:6px; font-weight:700;">${belumFu.toLocaleString('id-ID')}</span></td>
        <td>
          <div class="fu-rate-cell">
            <span style="font-weight:800; font-size:12px; color:${fuColor};">${fuPct}%</span>
            <div class="fu-rate-track" style="width:65px;">
              <div class="fu-rate-fill" style="width:${fuPct}%; background:${fuBg};"></div>
            </div>
          </div>
        </td>
        <td class="num font-bold">${r.connected.toLocaleString('id-ID')}</td>
        <td class="num font-bold">${r.contacted.toLocaleString('id-ID')}</td>
        <td class="num font-bold" style="color:#d97706;">${r.hot.toLocaleString('id-ID')}</td>
        <td class="num font-bold" style="color:#15803d;">${r.spk.toLocaleString('id-ID')} / ${r.do_count.toLocaleString('id-ID')}</td>
      </tr>
    `;
  }).join('');
}

// -------------------------------------------------------------
// TABLE 1B: CLUSTER BREAKDOWN TABLE (LEGACY FALLBACK)
// -------------------------------------------------------------
function renderClusterBreakdownTable(clusters) {
  const tbody = document.getElementById('tbodyClusterBreakdown');
  if (!tbody) return;

  const countBadge = document.getElementById('clusterCountText');
  if (countBadge) countBadge.textContent = `${clusters.length} Klaster Segmentasi TAM`;

  if (clusters.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:32px; color:#64748b; font-weight:600;">Tidak ada data klaster untuk filter ini.</td></tr>`;
    return;
  }

  let html = '';
  clusters.forEach((c) => {
    const rateNum = c.potency > 0 ? ((c.spk / c.potency) * 100) : 0;
    const closingRate = rateNum.toFixed(1);
    
    // Extract cluster number for color styling
    let clClass = 'cl-1';
    const matchNum = (c.cluster_name || '').match(/(\d+)/);
    if (matchNum) {
      clClass = 'cl-' + matchNum[1];
    }

    const rateColor = rateNum > 5 ? '#15803d' : (rateNum > 0 ? '#2563eb' : '#64748b');
    const barBg = rateNum > 5 ? '#10b981' : (rateNum > 0 ? '#3b82f6' : '#cbd5e1');

    html += `
      <tr>
        <td>
          <span class="fu-cluster-badge ${clClass}">
            <i class="fa-solid fa-tag" style="font-size:10px;"></i> ${escapeHtml(c.cluster_name)}
          </span>
        </td>
        <td class="num font-bold">${(c.potency || 0).toLocaleString('id-ID')}</td>
        <td class="num">${(c.cust_fu || 0).toLocaleString('id-ID')}</td>
        <td class="num"><span style="display:inline-block; padding:2px 8px; border-radius:6px; background:#eff6ff; color:#2563eb; font-weight:800; font-size:11.5px;">${c.ratio_fu || 0}%</span></td>
        <td class="num">${(c.connected || 0).toLocaleString('id-ID')}</td>
        <td class="num">${(c.contacted || 0).toLocaleString('id-ID')}</td>
        <td class="num">
          ${c.hot_prospect > 0 
            ? `<span class="fu-hot-pill"><i class="fa-solid fa-bolt" style="font-size:10px;"></i> ${(c.hot_prospect || 0).toLocaleString('id-ID')}</span>` 
            : `<span style="color:#94a3b8; font-weight:600;">0</span>`}
        </td>
        <td class="num">
          <span class="fu-spk-pill"><i class="fa-solid fa-fire" style="font-size:10px;"></i> ${(c.spk || 0).toLocaleString('id-ID')} SPK</span>
        </td>
        <td class="num">
          <span class="fu-do-pill"><i class="fa-solid fa-truck-ramp-box" style="font-size:10px;"></i> ${(c.do_unit || 0).toLocaleString('id-ID')} DO</span>
        </td>
        <td class="num">
          <div class="fu-rate-cell">
            <span style="font-weight:800; font-size:12.5px; color:${rateColor};">${closingRate}%</span>
            <div class="fu-rate-track">
              <div class="fu-rate-fill" style="width:${Math.min(100, Math.max(0, rateNum * 5))}%; background:${barBg};"></div>
            </div>
          </div>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}

// -------------------------------------------------------------
// TABLE 2: SALES LEADERBOARD TABLE
// -------------------------------------------------------------
function renderSalesLeaderboardTable(salesList, dailySummary = null) {
  const tbody = document.getElementById('tbodySalesLeaderboard');
  if (!tbody) return;

  // Filter out invalid / unassigned names, keep sales who already did follow-up (> 0),
  // and in SPV POV restrict strictly to the logged-in SPV's own sales team.
  const isSpvView = window.location.pathname.includes('pages_spv') || ((localStorage.getItem('peranSales') || '').toLowerCase().includes('supervisor'));
  const loggedSpvRaw = (localStorage.getItem('namaSales') || localStorage.getItem('spvSales') || '').toLowerCase();
  const spvKey = loggedSpvRaw.includes('ryan') || loggedSpvRaw.includes('feryanto')
    ? 'ryan'
    : (loggedSpvRaw.includes('alvin') ? 'alvin' : (loggedSpvRaw.includes('riva') ? 'riva' : ''));

  const validSales = (salesList || [])
    .filter(s => s && s.sales_name && s.sales_name !== 'Belum Ditugaskan' && s.sales_name !== '-' && s.sales_name !== 'Unassigned')
    .filter(s => (s.cust_fu || 0) > 0)
    .filter(s => {
      if (!isSpvView || !spvKey) return true;
      const team = (s.spv || '').toLowerCase();
      if (spvKey === 'ryan') return team.includes('ryan') || team.includes('feryanto');
      return team.includes(spvKey);
    })
    .sort((a, b) => (b.cust_fu || 0) - (a.cust_fu || 0));

  const countBadge = document.getElementById('salesLeaderboardCount');
  if (countBadge) countBadge.textContent = `${validSales.length} Sales Sudah Follow-Up`;

  const dailyBadge = document.getElementById('dailyFollowupSummaryBadge');
  if (dailyBadge) {
    const targetPerSales = (dailySummary && dailySummary.target_per_sales) ? dailySummary.target_per_sales : 20;
    const totalFuToday = (dailySummary && dailySummary.total_fu_today !== undefined)
      ? dailySummary.total_fu_today
      : validSales.reduce((acc, x) => acc + (x.fu_today || 0), 0);
    const totalDailyTarget = (dailySummary && dailySummary.total_daily_target)
      ? dailySummary.total_daily_target
      : (validSales.length * targetPerSales);
    const avgTeam = (dailySummary && dailySummary.avg_fu_per_sales_per_day !== undefined)
      ? dailySummary.avg_fu_per_sales_per_day
      : 0;
    dailyBadge.innerHTML = `<i class="fa-solid fa-calendar-day" style="color:#2563eb;"></i> Target: <b>${targetPerSales}/Sales/Hari</b> &bull; Hari Ini: <b>${Number(totalFuToday).toLocaleString('id-ID')}/${Number(totalDailyTarget).toLocaleString('id-ID')}</b> &bull; Ø <b>${avgTeam}</b>/hr`;
  }

  if (validSales.length === 0) {
    tbody.innerHTML = `<tr><td colspan="14" style="text-align:center; padding:32px; color:#64748b; font-weight:600;">Tidak ada data performa wiraniaga untuk filter ini.</td></tr>`;
    return;
  }

  let html = '';
  validSales.forEach((s, idx) => {
    const rank = idx + 1;
    let rankBadge = `<span class="fu-row-num-badge">${rank}</span>`;
    if (rank === 1) rankBadge = `<span class="fu-row-num-badge" style="background:linear-gradient(135deg, #fef08a, #fde047); color:#854d0e; border-color:#eab308; box-shadow:0 2px 6px rgba(234,179,8,0.25);"><i class="fa-solid fa-crown"></i> 1</span>`;
    else if (rank === 2) rankBadge = `<span class="fu-row-num-badge" style="background:linear-gradient(135deg, #f1f5f9, #e2e8f0); color:#334155; border-color:#cbd5e1;"><i class="fa-solid fa-medal"></i> 2</span>`;
    else if (rank === 3) rankBadge = `<span class="fu-row-num-badge" style="background:linear-gradient(135deg, #ffedd5, #fed7aa); color:#9a3412; border-color:#fb923c;"><i class="fa-solid fa-medal"></i> 3</span>`;

    const potency = s.potency || 0;
    const sudahFu = s.cust_fu || 0;
    const belumFu = Math.max(0, potency - sudahFu);
    const fuProgress = potency > 0 ? Math.min(100, Math.round((sudahFu / potency) * 100)) : 0;
    const fuProgressColor = fuProgress >= 80 ? '#15803d' : (fuProgress >= 40 ? '#2563eb' : '#b45309');
    const fuProgressBg = fuProgress >= 80 ? '#10b981' : (fuProgress >= 40 ? '#3b82f6' : '#f59e0b');

    const fuToday = s.fu_today || 0;
    const avgPerDay = s.avg_fu_per_day !== undefined ? s.avg_fu_per_day : 0;
    const dailyTarget = s.daily_target || 20;
    const dailyPct = dailyTarget > 0 ? Math.round((fuToday / dailyTarget) * 100) : 0;
    const targetColor = dailyPct >= 100 ? '#15803d' : (dailyPct >= 50 ? '#2563eb' : '#b45309');
    const targetBg = dailyPct >= 100 ? '#10b981' : (dailyPct >= 50 ? '#3b82f6' : '#f59e0b');

    const cleanSpv = (s.spv || '').replace(/^Pak\s+/i, '').trim();
    const spvTeam = (!isSpvView && cleanSpv) ? `<div style="font-size:11px; color:#64748b; font-weight:600; margin-top:2px;"><i class="fa-solid fa-user-tie" style="font-size:10px; margin-right:3px; color:#94a3b8;"></i>SPV ${escapeHtml(cleanSpv)}</div>` : '';

    const avatarUrl = (s.foto && s.foto.trim() !== '') ? s.foto : `https://ui-avatars.com/api/?name=${encodeURIComponent(s.sales_name)}&background=0d1b3e&color=ffffff&bold=true`;

    html += `
      <tr>
        <td style="text-align:center;">${rankBadge}</td>
        <td>
          <div style="display:flex; align-items:center; gap:12px;">
            <img src="${avatarUrl}" alt="${escapeHtml(s.sales_name)}" style="width:36px; height:36px; min-width:36px; border-radius:50%; object-fit:cover; border:2px solid #e2e8f0; box-shadow:0 2px 6px rgba(13,27,62,0.12);" onerror="this.onerror=null; this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(s.sales_name)}&background=0d1b3e&color=ffffff&bold=true';">
            <div>
              <div style="font-weight:800; color:#0f172a; font-size:14px; letter-spacing:-0.2px;">${escapeHtml(s.sales_name)}</div>
              ${spvTeam}
            </div>
          </div>
        </td>
        <td class="num font-bold" style="font-size:13.5px;" title="Total database customer yang dibagikan">${potency.toLocaleString('id-ID')}</td>
        <td class="num" style="font-weight:700;">
          <a href="javascript:void(0)" onclick="viewSalesDatabaseDetail('${escapeJs(s.sales_name)}', 'sudah_fu')" style="color:#15803d; text-decoration:none; padding:3px 8px; border-radius:6px; background:#dcfce7; display:inline-block;" title="Klik untuk memfilter daftar customer yang sudah di-FU oleh sales ini">
            <i class="fa-solid fa-check" style="font-size:10px; margin-right:2px;"></i> ${sudahFu.toLocaleString('id-ID')}
          </a>
        </td>
        <td class="num" style="font-weight:700;">
          <a href="javascript:void(0)" onclick="viewSalesDatabaseDetail('${escapeJs(s.sales_name)}', 'belum_fu')" style="color:#b45309; text-decoration:none; padding:3px 8px; border-radius:6px; background:#fef3c7; display:inline-block;" title="Klik untuk memfilter daftar customer yang belum di-FU oleh sales ini">
            <i class="fa-solid fa-hourglass-half" style="font-size:10px; margin-right:2px;"></i> ${belumFu.toLocaleString('id-ID')}
          </a>
        </td>
        <td>
          <div class="fu-rate-cell">
            <span style="font-weight:800; font-size:12px; color:${fuProgressColor};">${fuProgress}%</span>
            <div class="fu-rate-track" style="width:65px;">
              <div class="fu-rate-fill" style="width:${fuProgress}%; background:${fuProgressBg};"></div>
            </div>
          </div>
        </td>
        <td class="num" title="Follow-up hari ini (${fuToday}) & rata-rata harian (${avgPerDay}/hari)">
          <div style="font-weight:800; color:#0f172a; font-size:12.5px;">${fuToday.toLocaleString('id-ID')} <span style="font-size:10px; color:#64748b; font-weight:600;">hari ini</span></div>
          <div style="font-size:10.5px; color:#2563eb; font-weight:700;">Ø ${avgPerDay} / hr</div>
        </td>
        <td title="Target follow-up harian: ${dailyTarget} database/hari">
          <div style="font-size:11.5px; font-weight:800; color:${targetColor}; white-space:nowrap;">${fuToday}/${dailyTarget} <span style="font-size:10px;">(${dailyPct}%)</span></div>
          <div class="fu-rate-track" style="width:72px; margin-top:3px;">
            <div class="fu-rate-fill" style="width:${Math.min(100, dailyPct)}%; background:${targetBg};"></div>
          </div>
        </td>
        <td class="num">${(s.connected || 0).toLocaleString('id-ID')}</td>
        <td class="num">${(s.contacted || 0).toLocaleString('id-ID')}</td>
        <td class="num">
          ${s.hot_prospect > 0 
            ? `<span class="fu-hot-pill"><i class="fa-solid fa-bolt" style="font-size:10px;"></i> ${(s.hot_prospect || 0).toLocaleString('id-ID')}</span>` 
            : `<span style="color:#94a3b8; font-weight:600;">0</span>`}
        </td>
        <td class="num">
          <span class="fu-spk-pill"><i class="fa-solid fa-fire" style="font-size:10px;"></i> ${(s.spk || 0).toLocaleString('id-ID')} SPK</span>
        </td>
        <td class="num">
          <span class="fu-do-pill"><i class="fa-solid fa-truck-ramp-box" style="font-size:10px;"></i> ${(s.do_unit || 0).toLocaleString('id-ID')} DO</span>
        </td>
        <td style="text-align:center;">
          <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
            <button class="btn-fu btn-fu-crimson" style="padding:5px 8px; font-size:11px; border-radius:8px; white-space:nowrap;" onclick="viewSalesDatabaseDetail('${escapeJs(s.sales_name)}', 'all')" title="Buka Database Lengkap Sales Ini">
              <i class="fa-solid fa-folder-open"></i> Buka Data
            </button>
            <button class="btn-fu" style="background:#fff7ed; color:#c2410c !important; border:1px solid #fed7aa; padding:5px 8px; font-size:11px; border-radius:8px; white-space:nowrap;" onclick="openRecallBySalesForName('${escapeJs(s.sales_name)}', 'uncontacted')" title="Tarik database yang belum diisi (contacted & connected kosong) dari sales ini">
              <i class="fa-solid fa-arrow-rotate-left" style="color:#ea580c;"></i> Tarik
            </button>
          </div>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}

// -------------------------------------------------------------
// NAVIGASI LANGSUNG DARI LEADERBOARD KE DETAIL DATABASE SALES
// -------------------------------------------------------------
function viewSalesDatabaseDetail(salesName, statusFilter = 'all') {
  switchFollowupView('database');

  let matchedSalesId = 'all';
  if (salesName) {
    const sLower = salesName.trim().toLowerCase();
    const found = (masterState.salesList || []).find(s => {
      const name = (s.name || '').toLowerCase();
      return name === sLower || name.includes(sLower) || sLower.includes(name);
    });
    if (found) {
      matchedSalesId = found.id;
    } else {
      const sel = document.getElementById('filterSalesSelect');
      if (sel) {
        for (let i = 0; i < sel.options.length; i++) {
          const optText = (sel.options[i].text || '').toLowerCase();
          if (optText.includes(sLower) || sLower.includes(optText)) {
            matchedSalesId = sel.options[i].value;
            break;
          }
        }
      }
    }
  }

  const salesSelect = document.getElementById('filterSalesSelect');
  if (salesSelect && matchedSalesId !== 'all') {
    salesSelect.value = matchedSalesId;
    masterState.filters.sales_id = matchedSalesId;
    updateSearchableUI('filterSalesSelect');
  }

  const statusSelect = document.getElementById('filterStatusSelect');
  if (statusSelect) {
    statusSelect.value = statusFilter;
    masterState.filters.status = statusFilter;
  }

  loadMasterStats();
  loadMasterCustomers(true);

  setTimeout(() => {
    const target = document.getElementById('salesFuProgressBanner') || document.getElementById('sectionCustomerDatabase');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 200);
}
window.viewSalesDatabaseDetail = viewSalesDatabaseDetail;

// -------------------------------------------------------------
// BANNER PROGRES FOLLOW-UP SALES TERPILIH
// -------------------------------------------------------------
function renderSalesProgressBanner() {
  const banner = document.getElementById('salesFuProgressBanner');
  if (!banner) return;

  const salesId = masterState.filters.sales_id;
  if (!salesId || salesId === 'all') {
    banner.style.display = 'none';
    banner.innerHTML = '';
    return;
  }

  const salesObj = (masterState.salesList || []).find(x => String(x.id) === String(salesId));
  const salesName = salesObj ? salesObj.name : `Sales #${salesId}`;
  const salesPhone = salesObj ? salesObj.phone : '';
  const salesSpv = salesObj ? (salesObj.spv || 'Umum') : '';

  const s = masterState.stats || {};
  const byStatus = s.byStatus || {};

  const totalAssigned = s.total || 0;
  const pendingCount = byStatus['Belum Dihubungi'] || 0;
  const processedCount = Math.max(0, totalAssigned - pendingCount);
  const completionRate = totalAssigned > 0 ? Math.round((processedCount / totalAssigned) * 100) : 0;
  const dealCount = byStatus['Deal / Selesai'] || 0;
  const doCount = s.do_count || 0;
  const interestedCount = byStatus['Tertarik / Jadwal Servis'] || 0;

  const activeStatus = masterState.filters.status || 'all';
  const progressColor = completionRate >= 80 ? '#10b981' : (completionRate >= 40 ? '#3b82f6' : '#f59e0b');

  banner.style.display = 'block';
  banner.innerHTML = `
    <div style="background:linear-gradient(135deg, #0d1b3e 0%, #1e293b 100%); color:#ffffff; border-radius:18px; padding:18px 22px; box-shadow:0 10px 25px rgba(13,27,62,0.18); border:1px solid #334155; margin-bottom:16px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:14px;">
          <div style="width:46px; height:46px; border-radius:50%; background:linear-gradient(135deg, #d7123a, #b91c1c); color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:800; box-shadow:0 4px 12px rgba(215,18,58,0.4);">
            <i class="fa-solid fa-user-check"></i>
          </div>
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <h3 style="font-size:17px; font-weight:900; margin:0; color:#ffffff; letter-spacing:-0.3px;">
                ${escapeHtml(salesName)}
              </h3>
              <span style="background:rgba(255,255,255,0.15); color:#f1f5f9; font-size:11px; font-weight:700; padding:2px 8px; border-radius:9999px;">
                SPV: ${escapeHtml(salesSpv)}
              </span>
              <span style="background:${progressColor}; color:#ffffff; font-size:11px; font-weight:800; padding:2px 10px; border-radius:9999px;">
                ${completionRate}% Selesai Di-FU
              </span>
            </div>
            <p style="font-size:12px; color:#cbd5e1; margin:4px 0 0 0;">
              Ringkasan database yang telah dibagikan dan progres follow-up untuk wiraniaga ini.
            </p>
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${salesPhone ? `
            <a href="https://wa.me/${salesPhone}" target="_blank" class="btn-fu btn-fu-emerald" style="padding:7px 14px; font-size:12px; text-decoration:none; display:inline-flex; align-items:center; gap:6px; border-radius:10px;">
              <i class="fa-brands fa-whatsapp" style="font-size:14px;"></i> Chat WA Sales
            </a>
          ` : ''}
          <button type="button" class="btn-fu" style="background:#fff7ed; color:#c2410c !important; border:1px solid #fed7aa; padding:7px 14px; font-size:12px; border-radius:10px; cursor:pointer;" onclick="openRecallBySalesModal('${salesId}', 'uncontacted')" title="Tarik database yang belum diisi (contacted & connected kosong) dari sales ini">
            <i class="fa-solid fa-arrow-rotate-left" style="color:#ea580c;"></i> Tarik Belum Diisi
          </button>
          <button type="button" class="btn-fu" style="background:rgba(255,255,255,0.12); color:#ffffff; border:1px solid rgba(255,255,255,0.25); padding:7px 14px; font-size:12px; border-radius:10px; cursor:pointer;" onclick="resetSalesFilterToAll()">
            <i class="fa-solid fa-arrows-rotate"></i> Lihat Semua Sales
          </button>
        </div>
      </div>

      <!-- METRIC CARDS & QUICK FILTER PILLS -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:10px; margin-bottom:14px;">
        <div onclick="quickFilterSalesStatus('all')" style="cursor:pointer; background:${activeStatus === 'all' ? 'rgba(59,130,246,0.3)' : 'rgba(255,255,255,0.06)'}; border:1.5px solid ${activeStatus === 'all' ? '#60a5fa' : 'rgba(255,255,255,0.12)'}; border-radius:12px; padding:10px 14px; transition:all 0.2s;" title="Klik untuk tampilkan semua database sales ini">
          <div style="font-size:11px; color:#94a3b8; font-weight:700; text-transform:uppercase;">Ditugaskan</div>
          <div style="font-size:20px; font-weight:900; color:#ffffff; margin-top:2px;">${totalAssigned.toLocaleString('id-ID')}</div>
          <div style="font-size:10.5px; color:#60a5fa; margin-top:2px; font-weight:600;"><i class="fa-solid fa-list-check"></i> Total Database</div>
        </div>

        <div onclick="quickFilterSalesStatus('sudah_fu')" style="cursor:pointer; background:${activeStatus === 'sudah_fu' ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.06)'}; border:1.5px solid ${activeStatus === 'sudah_fu' ? '#34d399' : 'rgba(255,255,255,0.12)'}; border-radius:12px; padding:10px 14px; transition:all 0.2s;" title="Klik untuk filter hanya customer yang SUDAH di-FU">
          <div style="font-size:11px; color:#86efac; font-weight:700; text-transform:uppercase;">Sudah di-FU</div>
          <div style="font-size:20px; font-weight:900; color:#34d399; margin-top:2px;">${processedCount.toLocaleString('id-ID')}</div>
          <div style="font-size:10.5px; color:#86efac; margin-top:2px; font-weight:600;"><i class="fa-solid fa-circle-check"></i> ${completionRate}% Selesai</div>
        </div>

        <div onclick="quickFilterSalesStatus('belum_fu')" style="cursor:pointer; background:${activeStatus === 'belum_fu' ? 'rgba(245,158,11,0.35)' : 'rgba(255,255,255,0.06)'}; border:1.5px solid ${activeStatus === 'belum_fu' ? '#fbbf24' : 'rgba(255,255,255,0.12)'}; border-radius:12px; padding:10px 14px; transition:all 0.2s;" title="Klik untuk filter hanya customer yang BELUM di-FU">
          <div style="font-size:11px; color:#fde047; font-weight:700; text-transform:uppercase;">Belum di-FU</div>
          <div style="font-size:20px; font-weight:900; color:#fbbf24; margin-top:2px;">${pendingCount.toLocaleString('id-ID')}</div>
          <div style="font-size:10.5px; color:#fde047; margin-top:2px; font-weight:600;"><i class="fa-solid fa-clock"></i> Sisa Tertunda</div>
        </div>

        <div onclick="quickFilterSalesStatus('Tertarik / Jadwal Servis')" style="cursor:pointer; background:${activeStatus === 'Tertarik / Jadwal Servis' ? 'rgba(168,85,247,0.35)' : 'rgba(255,255,255,0.06)'}; border:1.5px solid ${activeStatus === 'Tertarik / Jadwal Servis' ? '#c084fc' : 'rgba(255,255,255,0.12)'}; border-radius:12px; padding:10px 14px; transition:all 0.2s;" title="Klik untuk filter customer Tertarik / Jadwal Servis">
          <div style="font-size:11px; color:#d8b4fe; font-weight:700; text-transform:uppercase;">Hot Prospek</div>
          <div style="font-size:20px; font-weight:900; color:#c084fc; margin-top:2px;">${interestedCount.toLocaleString('id-ID')}</div>
          <div style="font-size:10.5px; color:#d8b4fe; margin-top:2px; font-weight:600;"><i class="fa-solid fa-fire"></i> Tertarik Servis</div>
        </div>

        <div onclick="quickFilterSalesStatus('Deal / Selesai')" style="cursor:pointer; background:${activeStatus === 'Deal / Selesai' ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.06)'}; border:1.5px solid ${activeStatus === 'Deal / Selesai' ? '#34d399' : 'rgba(255,255,255,0.12)'}; border-radius:12px; padding:10px 14px; transition:all 0.2s;" title="Klik untuk filter customer SPK (Deal / Selesai)">
          <div style="font-size:11px; color:#86efac; font-weight:700; text-transform:uppercase;">SPK (Deal)</div>
          <div style="font-size:20px; font-weight:900; color:#4ade80; margin-top:2px;">${dealCount.toLocaleString('id-ID')}</div>
          <div style="font-size:10.5px; color:#86efac; margin-top:2px; font-weight:600;"><i class="fa-solid fa-file-signature"></i> Closing SPK</div>
        </div>

        <div onclick="quickFilterSalesStatus('hasil_do')" style="cursor:pointer; background:${activeStatus === 'hasil_do' ? 'rgba(20,184,166,0.35)' : 'rgba(255,255,255,0.06)'}; border:1.5px solid ${activeStatus === 'hasil_do' ? '#2dd4bf' : 'rgba(255,255,255,0.12)'}; border-radius:12px; padding:10px 14px; transition:all 0.2s;" title="Klik untuk filter customer yang sudah Hasil DO (Delivery)">
          <div style="font-size:11px; color:#99f6e4; font-weight:700; text-transform:uppercase;">Hasil DO</div>
          <div style="font-size:20px; font-weight:900; color:#2dd4bf; margin-top:2px;">${doCount.toLocaleString('id-ID')}</div>
          <div style="font-size:10.5px; color:#99f6e4; margin-top:2px; font-weight:600;"><i class="fa-solid fa-truck-fast"></i> Unit Terkirim (DO)</div>
        </div>
      </div>

      <!-- PROGRESS BAR -->
      <div style="background:rgba(255,255,255,0.12); border-radius:9999px; height:8px; overflow:hidden; position:relative;">
        <div style="height:100%; width:${completionRate}%; background:linear-gradient(90deg, #10b981, #34d399); border-radius:9999px; transition:width 0.5s ease;"></div>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; font-size:11px; color:#94a3b8;">
        <span><i class="fa-solid fa-hand-pointer"></i> Klik salah satu kartu di atas untuk memfilter daftar customer di bawah</span>
        <span style="font-weight:700; color:#e2e8f0;">Progres: ${processedCount}/${totalAssigned} customer</span>
      </div>
    </div>
  `;
}
window.renderSalesProgressBanner = renderSalesProgressBanner;

function quickFilterSalesStatus(statusVal) {
  const statusSelect = document.getElementById('filterStatusSelect');
  if (statusSelect) {
    if (statusVal === 'hasil_do' && !Array.from(statusSelect.options).some(o => o.value === 'hasil_do')) {
      const opt = document.createElement('option');
      opt.value = 'hasil_do';
      opt.textContent = 'Hasil DO (Delivery)';
      statusSelect.appendChild(opt);
    }
    statusSelect.value = statusVal;
  }
  masterState.filters.status = statusVal;
  loadMasterCustomers(true);
  renderSalesProgressBanner();
}
window.quickFilterSalesStatus = quickFilterSalesStatus;

function resetSalesFilterToAll() {
  const salesSelect = document.getElementById('filterSalesSelect');
  if (salesSelect) {
    salesSelect.value = 'all';
  }
  masterState.filters.sales_id = 'all';
  updateSearchableUI('filterSalesSelect');
  loadMasterStats();
  loadMasterCustomers(true);
}
window.resetSalesFilterToAll = resetSalesFilterToAll;

// -------------------------------------------------------------
// SINKRONISASI LIVE GOOGLE SPREADSHEET
// -------------------------------------------------------------
async function triggerGoogleSheetSync(showNotification = true) {
  if (!showNotification) {
    return; // Block background/silent sync calls completely
  }
  try {
    if (showNotification && window.Swal) {
      Swal.fire({
        title: 'Menyinkronkan Spreadsheet...',
        text: 'Mengambil data terbaru dari Google Spreadsheet Tunas Toyota Kiara Condong...',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });
    }

    const res = await fetch('/api/api_followup_sync.php?action=pull_sheet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ manual: true })
    });

    const data = await res.json();

    if (data.success) {
      // Reload both analytics and customer database
      await Promise.all([
        loadExecutiveAnalytics(),
        loadMasterStats(),
        loadMasterCustomers()
      ]);

      if (showNotification && window.Swal) {
        Swal.fire({
          icon: 'success',
          title: 'Sinkronisasi Berhasil!',
          text: data.message || `${data.inserted || 0} data leads customer berhasil disinkronkan.`,
          confirmButtonColor: '#d7123a',
          timer: 2500
        });
      }
    } else {
      if (showNotification && window.Swal) {
        Swal.fire({
          icon: 'error',
          title: 'Sinkronisasi Gagal',
          text: data.message || 'Terjadi kesalahan saat sinkronisasi Google Sheet.',
          confirmButtonColor: '#d7123a'
        });
      }
    }
  } catch (err) {
    console.error('Error syncing Google Sheet:', err);
    if (showNotification && window.Swal) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Terhubung',
        text: 'Tidak dapat menghubungi server sinkronisasi.',
        confirmButtonColor: '#d7123a'
      });
    }
  }
}

function isKacabPortal() {
  const path = (window.location.pathname || '').toLowerCase();
  if (path.includes('pages_kacab') || path.includes('/kacab')) return true;
  const peran = (localStorage.getItem('peranSales') || '').toLowerCase();
  return peran.includes('kacab') || peran.includes('kepala cabang');
}

function getLoggedInSpvName() {
  if (isKacabPortal()) return '';
  const peran = (localStorage.getItem('peranSales') || 'Supervisor').toLowerCase();
  if (peran.includes('supervisor') || peran.includes('spv')) {
    return localStorage.getItem('namaSales') || localStorage.getItem('spvSales') || 'Pak Ryan';
  }
  return localStorage.getItem('spvSales') || 'Pak Ryan';
}

async function loadSpvList() {
  try {
    const res = await fetch('/api/api_followup.php?action=spv_list');
    const data = await res.json();
    if (data && data.success) {
      masterState.spvList = data.data || [];
      masterState.unassignedSpvCount = data.unassigned_spv_count || 0;
      populateSalesDropdowns();
    }
  } catch (e) {
    console.error('Error loading spv list', e);
  }
}

async function loadSalesList() {
  try {
    const spv = getLoggedInSpvName();
    const res = await fetch(`/api/api_followup.php?action=sales&spv=${encodeURIComponent(spv)}`);
    const data = await res.json();
    if (data.success) {
      masterState.salesList = data.data || [];
      populateSalesDropdowns();
    }
  } catch (e) {
    console.error('Error loading sales list', e);
  }
}

async function loadTemplates() {
  try {
    const res = await fetch('/api/api_followup.php?action=templates');
    const data = await res.json();
    if (data.success) {
      masterState.templates = data.data || [];
    }
  } catch (e) {
    console.error('Error loading templates', e);
  }
}

function switchMasterDbSource(source = 'all') {
  masterState.filters.db_source = 'all';
  loadMasterStats();
  loadMasterCustomers(true);
}
window.switchMasterDbSource = switchMasterDbSource;

async function loadMasterStats() {
  try {
    const { sales_id, spv_filter, db_source } = masterState.filters;
    const spv = getLoggedInSpvName();
    const res = await fetch(`/api/api_followup.php?action=stats&sales_id=${sales_id}&spv=${encodeURIComponent(spv)}&spv_filter=${encodeURIComponent(spv_filter || 'all')}&db_source=${db_source || 'sales'}`);
    const data = await res.json();
    if (data.success) {
      masterState.stats = data.stats || {};
      if (masterState.stats.do_count === undefined) {
        try {
          const spvScope = spv || (spv_filter && spv_filter !== 'all' && spv_filter !== 'unassigned_spv' ? spv_filter : '');
          const resDo = await fetch(`/api/api_followup.php?action=dashboard_analytics&spv=${encodeURIComponent(spvScope)}&filter_model=all`);
          const dataDo = await resDo.json();
          if (dataDo && dataDo.success && dataDo.funnel) {
            masterState.stats.do_count = dataDo.funnel.do_unit || 0;
          }
        } catch (eDo) {}
      }
      renderStatsTiles();
      renderSalesProgressBanner();
      renderQuotaRefillNotification(masterState.stats.readyForRefillSales || []);
      populateCategoryDropdown();
    }
  } catch (e) {
    console.error('Error loading stats', e);
  }
}

function renderStatsTiles() {
  const s = masterState.stats;
  const byStatus = s.byStatus || {};

  const elTotal = document.getElementById('kpiTotal');
  const elPending = document.getElementById('kpiPending');
  const elWaiting = document.getElementById('kpiWaiting');
  const elInterested = document.getElementById('kpiInterested');
  const elDeal = document.getElementById('kpiDeal');
  const elDo = document.getElementById('kpiDo');

  if (elTotal) elTotal.textContent = (s.total || 0).toLocaleString('id-ID');
  const badgeTotal = document.getElementById('badgeTotalCust');
  if (badgeTotal) badgeTotal.textContent = (s.total || 0).toLocaleString('id-ID');
  if (elPending) elPending.textContent = (byStatus['Belum Dihubungi'] || 0).toLocaleString('id-ID');
  if (elWaiting) elWaiting.textContent = (byStatus['Menunggu Respon'] || 0).toLocaleString('id-ID');
  if (elInterested) elInterested.textContent = (byStatus['Tertarik / Jadwal Servis'] || 0).toLocaleString('id-ID');
  if (elDeal) elDeal.textContent = (byStatus['Deal / Selesai'] || 0).toLocaleString('id-ID');
  if (elDo) elDo.textContent = (s.do_count || 0).toLocaleString('id-ID');

  const salesId = masterState.filters.sales_id;
  const totalPill = document.querySelector('.card-blue .fu-kpi-sub .fu-badge-pill');
  if (totalPill) {
    if (salesId && salesId !== 'all') {
      const sObj = (masterState.salesList || []).find(x => String(x.id) === String(salesId));
      const sName = sObj ? sObj.name : `Sales #${salesId}`;
      totalPill.innerHTML = `<i class="fa-solid fa-user-tag"></i> Sales: <strong>${escapeHtml(sName)}</strong>`;
    } else {
      totalPill.innerHTML = `<i class="fa-solid fa-building"></i> Seluruh Cabang`;
    }
  }
}

function renderQuotaRefillNotification(readySales) {
  const bar = document.getElementById('quotaRefillNotificationBar');
  if (!bar) return;

  if (isKacabPortal()) {
    const spvPerf = masterState.stats?.spvPerformance || masterState.spvList || [];
    const poolCount = masterState.stats?.unassigned_spv ?? masterState.unassignedSpvCount ?? 0;
    if (!spvPerf || spvPerf.length === 0) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    const spvColors = {
      'Pak Ryan': { accent: '#7c3aed', soft: '#f5f3ff', text: '#6d28d9' },
      'Pak Alvin': { accent: '#16a34a', soft: '#f0fdf4', text: '#15803d' }
    };
    const spvOrder = ['Pak Ryan', 'Pak Alvin'];
    const sortedSpv = [...spvPerf].sort((a, b) => {
      const ia = spvOrder.indexOf(a.name);
      const ib = spvOrder.indexOf(b.name);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

    let spvCardsHtml = '';
    sortedSpv.forEach(spv => {
      const alloc = spv.total_allocated || 0;
      const unass = spv.unassigned_to_sales || 0;
      const proc = spv.processed_count || 0;
      const deal = spv.deal_count || 0;
      const doCnt = spv.do_count || 0;
      const fuPct = alloc > 0 ? ((proc / alloc) * 100).toFixed(1) : '0.0';
      const c = spvColors[spv.name] || { accent: '#2563eb', soft: '#eff6ff', text: '#1d4ed8' };
      spvCardsHtml += `
        <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-top:3.5px solid ${c.accent}; border-radius:14px; padding:14px 16px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-weight:800; color:#0f172a; font-size:13.5px;">${escapeHtml(spv.name)}</span>
              <span style="font-size:10.5px; font-weight:700; color:${c.text}; background:${c.soft}; padding:2px 8px; border-radius:9999px;">${spv.sales_count || 0} Sales</span>
            </div>
            <button class="btn-fu btn-fu-crimson" style="padding:5px 10px; font-size:11px; border-radius:8px; white-space:nowrap;" onclick="openSmartSpvDistributionModal()">
              <i class="fa-solid fa-sitemap"></i> Bagi Kuota
            </button>
          </div>
          <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:6px; margin-bottom:10px;">
            <div style="background:#f8fafc; border-radius:8px; padding:6px 8px;">
              <div style="font-size:10px; color:#64748b; font-weight:600;">Alokasi</div>
              <div style="font-size:13px; font-weight:800; color:#0f172a;">${alloc.toLocaleString('id-ID')}</div>
            </div>
            <div style="background:#eff6ff; border-radius:8px; padding:6px 8px;">
              <div style="font-size:10px; color:#1d4ed8; font-weight:600;">Sudah FU</div>
              <div style="font-size:13px; font-weight:800; color:#1e40af;">${proc.toLocaleString('id-ID')}</div>
            </div>
            <div style="background:#f0fdf4; border-radius:8px; padding:6px 8px;">
              <div style="font-size:10px; color:#15803d; font-weight:600;">SPK</div>
              <div style="font-size:13px; font-weight:800; color:#166534;">${deal.toLocaleString('id-ID')}</div>
            </div>
            <div style="background:#f0fdfa; border-radius:8px; padding:6px 8px;">
              <div style="font-size:10px; color:#0f766e; font-weight:600;">DO</div>
              <div style="font-size:13px; font-weight:800; color:#115e59;">${doCnt.toLocaleString('id-ID')}</div>
            </div>
          </div>
          <div style="height:5px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin-bottom:6px;">
            <div style="width:${fuPct}%; height:100%; background:${c.accent}; border-radius:999px;"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:10.5px; color:#64748b; font-weight:600;">
            <span>Progres Follow-Up: <strong style="color:${c.text};">${fuPct}%</strong></span>
            <span>Belum dibagi SPV: <strong style="color:${unass > 0 ? '#d97706' : '#64748b'};">${unass.toLocaleString('id-ID')}</strong></span>
          </div>
        </div>
      `;
    });

    bar.style.display = 'block';
    bar.innerHTML = `
      <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:16px; padding:14px 16px; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:34px; height:34px; border-radius:10px; background:#1e293b; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:15px;">
              <i class="fa-solid fa-sitemap"></i>
            </div>
            <div>
              <div style="font-size:13.5px; font-weight:800; color:#0f172a;">Distribusi Database per Tim SPV</div>
              <div style="font-size:11px; color:#64748b; font-weight:500;">Kacab membagikan kuota ke SPV, lalu SPV mendistribusikan ke tim sales.</div>
            </div>
          </div>
          <span style="font-size:11px; font-weight:700; color:#1e40af; background:#eff6ff; border:1px solid #bfdbfe; padding:4px 10px; border-radius:999px;">
            Pool Pusat Tersisa: <strong>${poolCount.toLocaleString('id-ID')}</strong> Data
          </span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px;">
          ${spvCardsHtml}
        </div>
      </div>
    `;
    return;
  }

  if (!readySales || readySales.length === 0) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    return;
  }

  let salesCardsHtml = '';
  readySales.forEach(s => {
    salesCardsHtml += `
      <div style="background:#ffffff; border:1.5px solid #bbf7d0; border-radius:12px; padding:10px 12px; display:flex; align-items:center; justify-content:space-between; gap:10px; box-shadow:0 2px 8px rgba(22,101,52,0.06); min-width:0; box-sizing:border-box;">
        <div style="min-width:0; flex:1; overflow:hidden;">
          <div style="font-weight:800; color:#0f172a; font-size:12.5px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:140px; display:inline-block;" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</span>
            <span style="font-size:10px; font-weight:700; color:#15803d; background:#dcfce7; padding:2px 7px; border-radius:9999px; white-space:nowrap; flex-shrink:0;">
              ${s.spv ? escapeHtml(s.spv) : 'Sales'}
            </span>
          </div>
          <div style="font-size:11px; color:#64748b; margin-top:3px; line-height:1.3;">
            Progres: <strong style="color:#15803d;">${s.processed_count}/${s.total_assigned} (${s.completion_rate}%)</strong><br>
            <span style="font-size:10.5px; color:#475569;">Sisa Belum Dihubungi: <strong>${s.pending_count}</strong></span>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
          <button class="btn-fu btn-fu-crimson" style="padding:6px 10px; font-size:11px; border-radius:8px; white-space:nowrap;" onclick="refillSalesLeads(${s.id}, '${escapeJs(s.name)}', 50)">
            <i class="fa-solid fa-plus"></i> Tambah +50 Leads
          </button>
          <a href="https://wa.me/${s.phone}" target="_blank" class="btn-fu btn-fu-emerald" style="padding:6px 8px; font-size:11px; border-radius:8px; text-decoration:none; display:inline-flex; align-items:center; justify-content:center;" title="Chat WA Sales">
            <i class="fa-brands fa-whatsapp"></i>
          </a>
        </div>
      </div>
    `;
  });

  bar.style.display = 'block';
  bar.innerHTML = `
    <div style="background:linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border:1.5px solid #86efac; border-radius:16px; padding:16px 20px; box-shadow:0 4px 20px rgba(16,185,129,0.12);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <div style="width:32px; height:32px; border-radius:50%; background:#22c55e; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:15px; box-shadow:0 2px 8px rgba(34,197,94,0.4);">
            <i class="fa-solid fa-bell"></i>
          </div>
          <div>
            <h4 style="font-size:14px; font-weight:800; color:#14532d; margin:0;">
              Pemberitahuan: ${readySales.length} Wiraniaga Telah Menyelesaikan Batch Follow-Up!
            </h4>
            <p style="font-size:11.5px; color:#166534; margin:2px 0 0 0;">
              Wiraniaga di bawah telah memproses leads mereka dan siap diberikan kuota leads baru dari database.
            </p>
          </div>
        </div>
        <span style="font-size:11px; font-weight:800; background:#dcfce7; color:#15803d; border:1px solid #bbf7d0; padding:4px 10px; border-radius:9999px;">
          ⚡ Siap Refill Leads
        </span>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:10px;">
        ${salesCardsHtml}
      </div>
    </div>
  `;
}

async function refillSalesLeads(salesId, salesName, quota = 50) {
  let isConfirmed = false;
  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Tambahkan batch +${quota} data customer baru dari database unassigned ke akun ${salesName}?`);
  } else {
    isConfirmed = confirm(`Tambahkan batch +${quota} data customer baru ke ${salesName}?`);
  }

  if (!isConfirmed) return;

  try {
    const res = await fetch('/api/api_followup.php?action=add_more_leads_to_sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sales_id: salesId, quota: quota, spv: getLoggedInSpvName() })
    });
    const data = await res.json();

    if (data.success) {
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Leads Ditambahkan!', `${data.message}\n\nAnda dapat langsung mengirimkan notifikasi rekap tugas via WhatsApp ke wiraniaga.`, 'success');
      } else {
        alert(data.message);
      }
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Informasi', data.message, 'warning');
      } else {
        alert(data.message);
      }
    }
  } catch (e) {
    console.error('Refill error', e);
  }
}

/* ==========================================================================
   SEARCHABLE SELECT DROPDOWNS ENGINE (Sales PIC & Kategori)
   ========================================================================== */
function setupSearchableSelect(selectId, defaultPlaceholder, searchPlaceholder) {
  const originalSelect = document.getElementById(selectId);
  if (!originalSelect) return;

  const wrapId = selectId + '_searchable_wrap';
  let wrapper = document.getElementById(wrapId);

  if (!wrapper) {
    wrapper = document.createElement('div');
    wrapper.id = wrapId;
    wrapper.className = 'fu-searchable-select-wrap';
    originalSelect.parentNode.insertBefore(wrapper, originalSelect);
    originalSelect.style.display = 'none';

    wrapper.innerHTML = `
      <button type="button" class="fu-searchable-trigger" id="${selectId}_trigger">
        <span class="fu-searchable-label" id="${selectId}_label">${defaultPlaceholder}</span>
        <span class="fu-searchable-icons">
          <i class="fa-solid fa-xmark fu-searchable-clear" id="${selectId}_clear" style="display:none;" title="Reset pilihan"></i>
          <i class="fa-solid fa-chevron-down fu-searchable-arrow"></i>
        </span>
      </button>
      <div class="fu-searchable-dropdown" id="${selectId}_dropdown">
        <div class="fu-searchable-search-box">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" class="fu-searchable-search-input" id="${selectId}_search_input" placeholder="${searchPlaceholder}" autocomplete="off">
          <i class="fa-solid fa-circle-xmark fu-searchable-search-clear" id="${selectId}_search_clear" style="display:none;"></i>
        </div>
        <div class="fu-searchable-options-list" id="${selectId}_options_list"></div>
      </div>
    `;

    wrapper.appendChild(originalSelect);

    const trigger = wrapper.querySelector('.fu-searchable-trigger');
    const dropdown = wrapper.querySelector('.fu-searchable-dropdown');
    const searchInput = wrapper.querySelector('.fu-searchable-search-input');
    const searchClear = wrapper.querySelector('.fu-searchable-search-clear');
    const clearBtn = wrapper.querySelector('.fu-searchable-clear');
    const optionsList = wrapper.querySelector('.fu-searchable-options-list');

    // Toggle dropdown
    trigger.addEventListener('click', (e) => {
      if (e.target.closest('.fu-searchable-clear')) return;
      const isOpen = dropdown.classList.contains('is-open');
      closeAllSearchableDropdowns();
      if (!isOpen) {
        // Adjust alignment if near right edge
        const rect = trigger.getBoundingClientRect();
        if (rect.right + 120 > window.innerWidth) {
          dropdown.classList.add('align-right');
        } else {
          dropdown.classList.remove('align-right');
        }
        dropdown.classList.add('is-open');
        trigger.classList.add('is-active');
        searchInput.value = '';
        searchClear.style.display = 'none';
        filterSearchOptions(selectId, '');
        setTimeout(() => searchInput.focus(), 60);
      }
    });

    // Clear selection back to 'all'
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      originalSelect.value = 'all';
      originalSelect.dispatchEvent(new Event('change', { bubbles: true }));
      updateSearchableUI(selectId);
    });

    // Search filter input
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      searchClear.style.display = q ? 'block' : 'none';
      filterSearchOptions(selectId, q);
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchClear.style.display = 'none';
      filterSearchOptions(selectId, '');
      searchInput.focus();
    });

    // Keyboard support
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllSearchableDropdowns();
      } else if (e.key === 'Enter') {
        const firstVisible = optionsList.querySelector('.fu-searchable-option:not(.is-hidden)');
        if (firstVisible) {
          firstVisible.click();
        }
      }
    });

    // MutationObserver to automatically re-render when original select options change
    try {
      const observer = new MutationObserver(() => {
        renderSearchableOptions(selectId);
      });
      observer.observe(originalSelect, { childList: true });
    } catch (err) {
      console.warn('MutationObserver not available', err);
    }
  }

  renderSearchableOptions(selectId);
}

function filterSearchOptions(selectId, query) {
  const optionsList = document.getElementById(selectId + '_options_list');
  if (!optionsList) return;

  const items = optionsList.querySelectorAll('.fu-searchable-option');
  let visibleCount = 0;
  items.forEach(item => {
    const text = (item.dataset.text || '').toLowerCase();
    if (!query || text.includes(query)) {
      item.classList.remove('is-hidden');
      visibleCount++;
    } else {
      item.classList.add('is-hidden');
    }
  });

  let emptyMsg = optionsList.querySelector('.fu-searchable-empty');
  if (visibleCount === 0) {
    if (!emptyMsg) {
      emptyMsg = document.createElement('div');
      emptyMsg.className = 'fu-searchable-empty';
      emptyMsg.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i><span>Tidak ada hasil pencarian</span>';
      optionsList.appendChild(emptyMsg);
    }
    emptyMsg.style.display = 'flex';
  } else if (emptyMsg) {
    emptyMsg.style.display = 'none';
  }
}

function renderSearchableOptions(selectId) {
  const originalSelect = document.getElementById(selectId);
  const optionsList = document.getElementById(selectId + '_options_list');
  if (!originalSelect || !optionsList) return;

  optionsList.innerHTML = '';
  const options = Array.from(originalSelect.options);

  options.forEach(opt => {
    const optEl = document.createElement('div');
    optEl.className = 'fu-searchable-option';
    optEl.dataset.value = opt.value;
    optEl.dataset.text = opt.text;
    if (opt.value === originalSelect.value) {
      optEl.classList.add('is-selected');
    }

    // Split text and badge if format has "(...)" at the end
    const badgeMatch = opt.text.match(/^(.*?)\s*(\([^)]+\))$/);
    if (badgeMatch) {
      const mainText = badgeMatch[1];
      const badgeText = badgeMatch[2];
      const isFlame = mainText.includes('🔥');
      optEl.innerHTML = `
        <span class="fu-opt-name ${isFlame ? 'is-flame' : ''}">${mainText}</span>
        <span class="fu-opt-badge">${badgeText}</span>
      `;
    } else {
      optEl.innerHTML = `<span class="fu-opt-name">${opt.text}</span>`;
    }

    optEl.addEventListener('click', () => {
      originalSelect.value = opt.value;
      originalSelect.dispatchEvent(new Event('change', { bubbles: true }));
      updateSearchableUI(selectId);
      closeAllSearchableDropdowns();
    });

    optionsList.appendChild(optEl);
  });

  updateSearchableUI(selectId);
}

function updateSearchableUI(selectId) {
  const originalSelect = document.getElementById(selectId);
  const label = document.getElementById(selectId + '_label');
  const clearBtn = document.getElementById(selectId + '_clear');
  const trigger = document.getElementById(selectId + '_trigger');
  const optionsList = document.getElementById(selectId + '_options_list');

  if (!originalSelect || !label || !trigger) return;

  const selectedOpt = originalSelect.options[originalSelect.selectedIndex];
  if (selectedOpt) {
    label.textContent = selectedOpt.text;
    const isFiltered = originalSelect.value && originalSelect.value !== 'all';
    trigger.classList.toggle('has-selection', isFiltered);
    if (clearBtn) {
      clearBtn.style.display = isFiltered ? 'inline-flex' : 'none';
    }
  }

  if (optionsList) {
    optionsList.querySelectorAll('.fu-searchable-option').forEach(item => {
      item.classList.toggle('is-selected', item.dataset.value === originalSelect.value);
    });
  }
}

function closeAllSearchableDropdowns() {
  document.querySelectorAll('.fu-searchable-dropdown.is-open').forEach(el => {
    el.classList.remove('is-open');
  });
  document.querySelectorAll('.fu-searchable-trigger.is-active').forEach(el => {
    el.classList.remove('is-active');
  });
}

// Global click outside listener
if (!window._fuSearchableListenerBound) {
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.fu-searchable-select-wrap')) {
      closeAllSearchableDropdowns();
    }
  });
  window._fuSearchableListenerBound = true;
}

function initSearchableFilters() {
  setupSearchableSelect('filterSalesSelect', 'Semua Sales PIC', 'Cari nama sales...');
  setupSearchableSelect('filterCategorySelect', 'Semua Kategori', 'Cari kategori...');
}

function populateSalesDropdowns() {
  const filterSelect = document.getElementById('filterSalesSelect');
  const filterSpvSelect = document.getElementById('filterSpvSelect');
  const bulkSelect = document.getElementById('bulkSalesSelect');
  const assignTaskSelect = document.getElementById('assignTaskSalesSelect');

  if (filterSpvSelect) {
    const prevVal = masterState.filters.spv_filter || 'all';
    filterSpvSelect.innerHTML = `<option value="all">Semua Tim SPV</option><option value="unassigned_spv">📦 Pool Pusat Kacab (${(masterState.unassignedSpvCount || 0).toLocaleString('id-ID')})</option>`;
    (masterState.spvList || []).forEach(spv => {
      filterSpvSelect.innerHTML += `<option value="${escapeHtml(spv.name)}">${escapeHtml(spv.name)} (${(spv.total_allocated || 0).toLocaleString('id-ID')} Data)</option>`;
    });
    filterSpvSelect.value = prevVal;
  }

  if (filterSelect) {
    filterSelect.innerHTML = isKacabPortal()
      ? '<option value="all">Semua Sales PIC</option><option value="unassigned">🔥 Belum Ditugaskan ke Sales</option>'
      : '<option value="all">Semua Sales Tim Saya</option><option value="unassigned">📦 Belum Dibagi ke Sales (Pool Tim)</option>';
    masterState.salesList.forEach(s => {
      filterSelect.innerHTML += `<option value="${s.id}">${s.name} (${s.total_customers || 0} Task)</option>`;
    });
    renderSearchableOptions('filterSalesSelect');
  }

  if (bulkSelect) {
    if (isKacabPortal()) {
      bulkSelect.innerHTML = '<option value="">-- Pilih SPV Penerima --</option>';
      (masterState.spvList || []).forEach(spv => {
        bulkSelect.innerHTML += `<option value="${escapeHtml(spv.name)}">${escapeHtml(spv.name)} (${spv.sales_count || 0} Sales)</option>`;
      });
    } else {
      bulkSelect.innerHTML = '<option value="">-- Pilih Sales Tim Anda --</option>';
      masterState.salesList.forEach(s => {
        bulkSelect.innerHTML += `<option value="${s.id}">${s.name}</option>`;
      });
    }
  }

  if (assignTaskSelect) {
    assignTaskSelect.innerHTML = '<option value="">-- Kirim WA Notif ke Sales --</option>';
    masterState.salesList.forEach(s => {
      assignTaskSelect.innerHTML += `<option value="${s.id}">${s.name} (+${s.phone})</option>`;
    });
  }
}

function populateCategoryDropdown() {
  const catSelect = document.getElementById('filterCategorySelect');
  if (!catSelect) return;

  const cats = masterState.stats.byCategory || {};
  catSelect.innerHTML = '<option value="all">Semua Kategori</option>';
  Object.keys(cats).forEach(cat => {
    catSelect.innerHTML += `<option value="${cat}">${cat} (${cats[cat]})</option>`;
  });
  renderSearchableOptions('filterCategorySelect');
}

async function loadMasterCustomers(resetPage = true) {
  if (resetPage) {
    masterState.pagination.currentPage = 1;
  }

  const tbody = document.getElementById('masterCustomerTbody');
  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align:center; padding:30px; color:#64748b;">
          <i class="fa-solid fa-spinner fa-spin" style="font-size:20px; color:#d7123a; margin-bottom:8px;"></i><br>
          Memuat database customer...
        </td>
      </tr>
    `;
  }

  try {
    const { search, sales_id, spv_filter, status, category, dataType, priority, db_source } = masterState.filters;
    const spv = getLoggedInSpvName();
    const url = `/api/api_followup.php?action=customers&search=${encodeURIComponent(search)}&sales_id=${sales_id}&status=${status}&category=${encodeURIComponent(category)}&data_type=${encodeURIComponent(dataType || 'all')}&priority=${encodeURIComponent(priority || 'all')}&db_source=${db_source || 'sales'}&spv=${encodeURIComponent(spv)}&spv_filter=${encodeURIComponent(spv_filter || 'all')}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data && data.success) {
      masterState.customers = data.data || [];
      renderCustomerTable();
    } else {
      throw new Error(data?.message || data?.error || 'Gagal memuat data');
    }
  } catch (e) {
    console.error('Error loading master customers:', e);
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="10" style="text-align:center; padding:30px; color:#dc2626;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size:20px; margin-bottom:8px;"></i><br>
            Gagal memuat data customer dari server.
          </td>
        </tr>
      `;
    }
  }
}

function renderCustomerTable() {
  const tbody = document.getElementById('masterCustomerTbody');
  if (!tbody) return;

  const allList = masterState.customers || [];
  const totalCount = allList.length;
  const perPage = masterState.pagination.perPage || 25;
  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));

  if (masterState.pagination.currentPage > totalPages) {
    masterState.pagination.currentPage = totalPages;
  }
  if (masterState.pagination.currentPage < 1) {
    masterState.pagination.currentPage = 1;
  }

  const currentPage = masterState.pagination.currentPage;
  const startIndex = (currentPage - 1) * perPage;
  const endIndex = Math.min(startIndex + perPage, totalCount);
  const pageItems = allList.slice(startIndex, endIndex);

  const countTextEl = document.getElementById('tableCountText');
  if (countTextEl) {
    countTextEl.innerHTML = totalCount > 0
      ? `Menampilkan <strong>${startIndex + 1} - ${endIndex}</strong> dari <strong>${totalCount}</strong> Customer &middot; <span style="color:#d7123a; font-weight:800;">Halaman ${currentPage}/${totalPages}</span>`
      : 'Total: 0 Customer';
  }

  if (totalCount === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align:center; padding:60px 20px; color:#94a3b8;">
          <i class="fa-solid fa-folder-open" style="font-size:32px; margin-bottom:12px; color:#cbd5e1;"></i><br>
          <strong style="font-size:14px; color:#0f172a;">Tidak ada data customer yang sesuai</strong><br>
          <span style="font-size:12px;">Coba ubah kata kunci pencarian atau filter kategori di atas.</span>
        </td>
      </tr>
    `;
    renderPagination(0, 0, 0, 1, 1, perPage);
    return;
  }

  let html = '';
  pageItems.forEach((c, idx) => {
    const isSelected = masterState.selectedIds.includes(c.id);
    const rowNumber = startIndex + idx + 1;

    // Generate Initials
    const rawName = (c.name || 'Customer').trim();
    const parts = rawName.split(/\s+/);
    let initials = '';
    if (parts.length >= 2) {
      initials = (parts[0][0] + parts[1][0]).toUpperCase();
    } else {
      initials = rawName.substring(0, 2).toUpperCase();
    }

    html += `
      <tr id="masterRow_${c.id}" style="${isSelected ? 'background:#fff1f2;' : ''}">
        <!-- 1. Checkbox -->
        <td style="text-align:center; width:44px;">
          <input type="checkbox" style="width:17px; height:17px; accent-color:#d7123a; cursor:pointer;" ${isSelected ? 'checked' : ''} onchange="toggleSelectCustomer(${c.id})">
        </td>

        <!-- 2. No. Urut -->
        <td style="text-align:center; width:52px; vertical-align:middle; background:rgba(248,250,252,0.6);">
          <span class="fu-row-num-badge">${rowNumber}</span>
        </td>

        <!-- 3. Customer & Kontak -->
        <td style="min-width:260px;">
          <div style="display:flex; align-items:flex-start; gap:10px;">
            <div class="cust-avatar-circle">${initials}</div>
            <div style="flex:1;">
              <div style="font-weight:800; color:#0f172a; font-size:13.5px; line-height:1.25;">${escapeHtml(c.name || '')}</div>
              ${(c.phone && c.phone.trim() !== '' && c.phone !== '-') ? `
                <div style="font-family:monospace; font-size:11.5px; color:#059669; font-weight:700; margin-top:3px;">
                  <a href="https://wa.me/${c.phone.replace(/[^0-9]/g, '')}" target="_blank" style="color:inherit; text-decoration:none; display:inline-flex; align-items:center; gap:4px;">
                    <i class="fa-brands fa-whatsapp" style="font-size:13px;"></i> +${escapeHtml(c.phone)}
                  </a>
                </div>
              ` : `
                <div style="font-size:11px; color:#94a3b8; font-weight:600; margin-top:3px; display:inline-flex; align-items:center; gap:4px;">
                  <i class="fa-solid fa-phone-slash" style="font-size:10px;"></i> Tanpa No. WA
                </div>
              `}
              ${(c.decision_maker && c.decision_maker.trim() !== '' && c.decision_maker !== c.name) ? `
                <div style="font-size:10px; color:#475569; margin-top:3px; line-height:1.2;">
                  <i class="fa-solid fa-user-tie" style="color:#64748b; font-size:9.5px;"></i> DM/CP: <strong>${escapeHtml(c.decision_maker)}</strong>
                  ${(c.dm_phone && c.dm_phone !== c.phone) ? `<span style="font-family:monospace; color:#059669;">(${escapeHtml(c.dm_phone)})</span>` : ''}
                </div>
              ` : ''}
              <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
                ${c.district ? `<span style="font-size:10px; color:#64748b; background:#f8fafc; border:1px solid #e2e8f0; padding:1px 5px; border-radius:4px;"><i class="fa-solid fa-location-dot" style="color:#94a3b8; font-size:9px;"></i> ${/^(kecamatan|kec\.|kec)/i.test(c.district) ? escapeHtml(c.district) : `Kec. ${escapeHtml(c.district)}`}</span>` : ''}
                ${c.city ? `<span style="font-size:10px; color:#64748b; background:#f8fafc; border:1px solid #e2e8f0; padding:1px 5px; border-radius:4px;"><i class="fa-solid fa-city" style="color:#94a3b8; font-size:9px;"></i> ${escapeHtml(c.city)}</span>` : ''}
                ${c.customer_type ? `<span style="font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:4px; background:#f1f5f9; color:#475569;">${escapeHtml(c.customer_type)}</span>` : ''}
              </div>
              ${c.address ? `
                <div style="font-size:10px; color:#64748b; margin-top:3px; max-width:280px; line-height:1.25; background:rgba(248,250,252,0.8); border:1px dashed #e2e8f0; border-radius:4px; padding:3px 6px;" title="${escapeHtml(c.address)}">
                  <i class="fa-solid fa-map-pin" style="color:#d7123a; font-size:9px; margin-right:3px;"></i>${escapeHtml(c.address.length > 60 ? c.address.substring(0, 60) + '...' : c.address)}
                </div>
              ` : ''}
            </div>
          </div>
        </td>

        <!-- 4. Unit Mobil & Usia -->
        <td style="min-width:240px;">
          <div style="font-weight:900; color:#d7123a; font-size:14px; letter-spacing:-0.2px; display:flex; align-items:center; gap:5px;">
            <i class="fa-solid fa-car-side" style="color:#d7123a;"></i> ${escapeHtml(c.recommended_model || c.car_model || '')}
          </div>
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin-top:4px;">
            ${c.plate_number ? `
              <span style="display:inline-flex; align-items:center; gap:4px; background:#0f172a; color:#f8fafc; font-family:monospace; font-weight:800; font-size:11px; padding:2px 7px; border-radius:5px; border:1px solid #334155;">
                <i class="fa-solid fa-id-card" style="color:#38bdf8; font-size:10px;"></i> ${escapeHtml(c.plate_number)}
              </span>
            ` : ''}
            ${c.kilometer ? `
              <span style="display:inline-flex; align-items:center; gap:3px; background:#f1f5f9; color:#0f172a; font-size:10.5px; font-weight:700; padding:1px 6px; border-radius:4px; border:1px solid #cbd5e1;">
                <i class="fa-solid fa-gauge-high" style="color:#64748b; font-size:9.5px;"></i> ${Number(c.kilometer).toLocaleString('id-ID')} Km
              </span>
            ` : ''}
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
            ${c.last_car_model ? `<span class="badge-last-car">Saat ini: <strong>${escapeHtml(c.last_car_model)}</strong></span>` : ''}
            ${(() => {
              const formattedAge = formatCarAgeDisplay(c.car_year, c.car_age);
              return formattedAge ? `<span class="badge-car-age"><i class="fa-solid fa-clock"></i> ${escapeHtml(formattedAge)}</span>` : '';
            })()}
          </div>
          ${(c.alt_model_2 || c.alt_model_3) ? `
            <div style="font-size:10px; color:#64748b; margin-top:3px;">
              🔄 Alt: <strong style="color:#334155;">${[c.alt_model_2, c.alt_model_3].filter(Boolean).map(escapeHtml).join(', ')}</strong>
            </div>
          ` : ''}
          ${c.vin ? `<div style="font-size:9.5px; font-family:monospace; color:#94a3b8; margin-top:2px;" title="Equipment / No Rangka">VIN: ${escapeHtml(c.vin)}</div>` : ''}
        </td>

        <!-- 5. Kategori & Servis PKB -->
        <td style="min-width:210px;">
          <div style="margin-bottom:4px; display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            <span style="display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:6px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-size:10px; font-weight:800;"><i class="fa-solid fa-layer-group"></i> Terpadu (Sales &amp; Radar)</span>
            ${c.pkb_status ? `<span style="font-size:9px; font-weight:800; padding:1px 5px; border-radius:3px; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd;">${escapeHtml(c.pkb_status)}</span>` : ''}
          </div>
          ${c.pkb_no ? `
            <div style="font-size:11px; font-weight:800; color:#1e293b; display:flex; align-items:center; gap:4px;">
              <i class="fa-solid fa-file-invoice" style="color:#d7123a; font-size:10px;"></i> ${escapeHtml(c.pkb_no)}
              ${c.pkb_date ? `<span style="font-size:9.5px; color:#64748b; font-weight:600;">(${escapeHtml(c.pkb_date)})</span>` : ''}
            </div>
          ` : ''}
          ${c.operation_desc ? `
            <div style="font-size:10.5px; color:#475569; margin-top:2px; font-weight:600; line-height:1.2;">
              <i class="fa-solid fa-wrench" style="color:#8b5cf6; font-size:9.5px;"></i> ${escapeHtml(c.operation_desc)}
            </div>
          ` : (c.cluster_name ? `<div><span class="badge-cluster-pill" style="background:#f8fafc; color:#334155; border-color:#e2e8f0; font-size:10.5px; margin-bottom:3px;"><i class="fa-solid fa-tag"></i> ${escapeHtml(c.cluster_name)}</span></div>` : '')}
          ${c.service_advisor ? `
            <div style="font-size:9.5px; color:#64748b; margin-top:3px;">
              SA: <strong style="color:#334155;">${escapeHtml(c.service_advisor)}</strong>
              ${c.foreman ? `&middot; FM: <strong style="color:#334155;">${escapeHtml(c.foreman)}</strong>` : ''}
            </div>
          ` : ''}
          ${renderPriorityBadge(c.priority) ? `<div style="margin-top:4px;">${renderPriorityBadge(c.priority)}</div>` : ''}
        </td>

        <!-- 6. Tipe & Order -->
        <td style="min-width:160px;">
          <div style="display:flex; flex-direction:column; gap:4px;">
            <div style="display:flex; flex-wrap:wrap; gap:4px;">
              ${c.ths_type ? `<span style="display:inline-flex; align-items:center; gap:3px; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:4px; background:${c.ths_type.toUpperCase() === 'THS' ? '#f0fdf4; color:#15803d; border:1px solid #bbf7d0;' : '#f8fafc; color:#475569; border:1px solid #e2e8f0;'}"><i class="fa-solid fa-van-shuttle"></i> ${escapeHtml(c.ths_type)}</span>` : ''}
              ${c.booking_type ? `<span style="display:inline-flex; align-items:center; gap:3px; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:4px; background:${c.booking_type.toLowerCase().includes('booking') ? '#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe;' : '#fef3c7; color:#b45309; border:1px solid #fde68a;'}"><i class="fa-solid ${c.booking_type.toLowerCase().includes('booking') ? 'fa-calendar-check' : 'fa-person-walking'}"></i> ${escapeHtml(c.booking_type)}</span>` : ''}
            </div>
            ${c.order_type ? `<div style="font-size:9.5px; color:#64748b;">Order: <strong style="color:#334155;">${escapeHtml(c.order_type)}</strong></div>` : ''}
            ${c.sheet_row_index ? `<div style="font-size:9.5px; font-family:monospace; color:#94a3b8;"><i class="fa-solid fa-table"></i> Row #${c.sheet_row_index}</div>` : ''}
            ${c.data_type ? `
              <div>
                <span class="badge-type-pill ${c.data_type.toLowerCase() === 'additional' ? 'badge-type-additional' : 'badge-type-replacement'}">
                  <i class="fa-solid ${c.data_type.toLowerCase() === 'additional' ? 'fa-plus' : 'fa-arrows-rotate'}" style="font-size:9px;"></i>
                  ${escapeHtml(c.data_type)}
                </span>
              </div>
            ` : ''}
            ${c.customer_migration ? `
              <div>
                <span class="badge-mig-pill">
                  <i class="fa-solid fa-route" style="font-size:9px;"></i>
                  ${escapeHtml(c.customer_migration)}
                </span>
              </div>
            ` : ''}
          </div>
        </td>

        <!-- 6. Status Terkini -->
        <td style="min-width:185px;">
          <select class="fu-table-select" onchange="inlineUpdateStatus(${c.id}, this.value)">
            <option value="Belum Dihubungi" ${c.followup_status === 'Belum Dihubungi' ? 'selected' : ''}>⚪ Belum Dihubungi</option>
            <option value="Menunggu Respon" ${c.followup_status === 'Menunggu Respon' ? 'selected' : ''}>Menunggu Respon</option>
            <option value="Tertarik / Jadwal Servis" ${c.followup_status === 'Tertarik / Jadwal Servis' ? 'selected' : ''}>Tertarik / Servis</option>
            <option value="Deal / Selesai" ${c.followup_status === 'Deal / Selesai' ? 'selected' : ''}>Deal / Selesai</option>
            <option value="Tidak Tertarik" ${c.followup_status === 'Tidak Tertarik' ? 'selected' : ''}>Tidak Tertarik</option>
          </select>
        </td>

        <!-- 6. SPV & Sales PIC -->
        <td style="min-width:205px;">
          ${isKacabPortal() ? `
            <div style="display:flex; flex-direction:column; gap:5px;">
              <div>
                ${c.effective_spv ? `
                  <span style="display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:800; padding:3px 9px; border-radius:8px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe;">
                    <i class="fa-solid fa-user-tie" style="font-size:10px;"></i> SPV: ${escapeHtml(c.effective_spv)}
                  </span>
                ` : `
                  <span style="display:inline-flex; align-items:center; gap:5px; font-size:10.5px; font-weight:700; padding:3px 9px; border-radius:8px; background:#fef3c7; color:#92400e; border:1px solid #fde68a;">
                    <i class="fa-solid fa-box-archive" style="font-size:10px;"></i> Pool Pusat Kacab
                  </span>
                `}
              </div>
              <div style="font-size:11.5px; font-weight:700; color:${(c.sales_name && c.sales_name !== 'Belum Ditugaskan') ? '#0f172a' : '#94a3b8'};">
                <i class="fa-solid fa-user-tag" style="color:${(c.sales_name && c.sales_name !== 'Belum Ditugaskan') ? '#10b981' : '#cbd5e1'}; font-size:10.5px; margin-right:4px;"></i>
                ${(c.sales_name && c.sales_name !== 'Belum Ditugaskan') ? `Sales: ${escapeHtml(c.sales_name)}` : (c.effective_spv ? 'Menunggu SPV bagi ke Sales' : 'Belum ditugaskan')}
              </div>
            </div>
          ` : `
            <select class="fu-table-select" onchange="inlineUpdateSales(${c.id}, this.value)">
              <option value="">-- Belum Ditugaskan (Pool Tim) --</option>
              ${masterState.salesList.map(s => {
                const isSelected = (c.assigned_sales_id && String(c.assigned_sales_id) === String(s.id)) || (!c.assigned_sales_id && c.sales_fu && s.name && c.sales_fu.toLowerCase().trim() === s.name.toLowerCase().trim());
                return `<option value="${s.id}" ${isSelected ? 'selected' : ''}>${escapeHtml(s.name)}</option>`;
              }).join('')}
            </select>
          `}
        </td>

        <!-- 7. Respon & Catatan FU / Bukti Kunjungan -->
        <td style="min-width:240px; font-size:11.5px; color:#64748b;">
          <div style="margin-bottom:4px; display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            ${c.remarks ? `
              <span class="badge-cluster-pill" style="font-size:10.5px; font-weight:800; background:#f0fdf4; color:#15803d; border-color:#bbf7d0;">
                ${escapeHtml(c.remarks)}
              </span>
            ` : ''}
            <span style="font-size:9.5px; font-weight:800; padding:1px 5px; border-radius:4px; background:${c.sales_fu_status === 'Closed' ? '#fee2e2; color:#991b1b;' : '#e0f2fe; color:#0369a1;'}">
              ${escapeHtml(c.sales_fu_status || 'Open')}
            </span>
          </div>

          <div style="font-size:10px; color:#475569; display:flex; gap:4px; flex-wrap:wrap; margin-bottom:4px;">
            <span style="color:${(c.connected === 'TRUE' || c.connected === 'IYA') ? '#10b981' : '#94a3b8'}; font-weight:700;">Conn: ${(c.connected === 'TRUE' || c.connected === 'IYA') ? '<i class="fa-solid fa-circle-check"></i>' : '<i class="fa-solid fa-circle-xmark"></i>'}</span>
            <span style="color:${(c.contacted === 'TRUE' || c.contacted === 'IYA') ? '#10b981' : '#94a3b8'}; font-weight:700;">Cont: ${(c.contacted === 'TRUE' || c.contacted === 'IYA') ? '<i class="fa-solid fa-circle-check"></i>' : '<i class="fa-solid fa-circle-xmark"></i>'}</span>
            <span style="color:${(c.prospect === 'TRUE' || c.prospect === 'IYA') ? '#10b981' : '#94a3b8'}; font-weight:700;">Prosp: ${(c.prospect === 'TRUE' || c.prospect === 'IYA') ? '<i class="fa-solid fa-fire"></i>' : 'Belum'}</span>
            <span style="color:${(c.spk === 'TRUE' || c.spk === 'IYA') ? '#10b981' : '#94a3b8'}; font-weight:700;">SPK: ${(c.spk === 'TRUE' || c.spk === 'IYA') ? '<i class="fa-solid fa-award"></i>' : 'Belum'}</span>
          </div>

          ${(c.reason_followup || c.notes) ? `
            <div style="font-size:11px; color:#0f172a; font-weight:700; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:6px 8px; margin-bottom:4px; line-height:1.3;" title="${escapeHtml(c.reason_followup || c.notes)}">
              <i class="fa-solid fa-comment-dots" style="color:#8b5cf6; font-size:10px; margin-right:3px;"></i> "${escapeHtml(c.reason_followup || c.notes)}"
            </div>
          ` : ''}

          ${c.visit_photo ? `
            <div style="margin-top:4px; display:flex; align-items:center; gap:8px;">
              <div style="position:relative; display:inline-block; cursor:pointer;" onclick="openVisitPhotoModal('${escapeJs(c.visit_photo)}', '${escapeJs(c.name)}', '${escapeJs(c.sales_name || c.sales_fu || 'Sales')}', '${escapeJs(c.followup_date || '')}')">
                <img src="${escapeHtml(c.visit_photo)}" style="width:70px; height:46px; object-fit:cover; border-radius:8px; border:1.5px solid #cbd5e1; box-shadow:0 3px 8px rgba(0,0,0,0.12); transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.08)'" onmouseout="this.style.transform='scale(1)'">
                <span style="position:absolute; bottom:2px; right:2px; background:rgba(15,23,42,0.8); color:#fff; font-size:8.5px; font-weight:800; padding:1px 4px; border-radius:4px; backdrop-filter:blur(2px);">
                  <i class="fa-solid fa-expand"></i> Foto
                </span>
              </div>
              <div>
                <span style="font-size:10px; font-weight:800; color:#059669; display:block;">
                  <i class="fa-solid fa-camera"></i> Bukti Kunjungan
                </span>
                <button type="button" onclick="openVisitPhotoModal('${escapeJs(c.visit_photo)}', '${escapeJs(c.name)}', '${escapeJs(c.sales_name || c.sales_fu || 'Sales')}', '${escapeJs(c.followup_date || '')}')" style="background:none; border:none; padding:0; color:#2563eb; font-size:10px; font-weight:700; cursor:pointer; text-decoration:underline;">
                  Lihat Foto Besar
                </button>
              </div>
            </div>
          ` : `
            <div style="font-size:10px; color:#94a3b8; margin-top:2px;">
              <i class="fa-solid fa-camera" style="color:#cbd5e1;"></i> Belum ada foto kunjungan
            </div>
          `}

          ${c.followup_date ? `<div style="font-size:9.5px; color:#94a3b8; font-family:monospace; margin-top:3px;">${escapeHtml(c.followup_date.substring(0, 16))}</div>` : ''}
        </td>

        <!-- 8. Aksi -->
        <td style="text-align:right; min-width:210px;">
          <div style="display:flex; align-items:center; justify-content:flex-end; gap:5px;">
            <button class="btn-fu btn-fu-secondary" style="padding:6px 9px; font-size:11px; border-radius:8px; background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe;" onclick="openEditSingleCustomerModal(${c.id})" title="Ubah Data / Respon TAM (Bisa untuk 1 customer atau seluruh data perusahaan)">
              <i class="fa-solid fa-pen-to-square" style="color:#2563eb;"></i> Ubah
            </button>
            <button class="btn-fu btn-fu-secondary" style="padding:6px 9px; font-size:11px; border-radius:8px;" onclick="openCustomerDetailModal(${c.id})" title="Lihat Profil Lengkap Customer 360°">
              <i class="fa-solid fa-circle-info"></i> Detail
            </button>
            <button class="btn-fu btn-fu-emerald" style="padding:6px 9px; font-size:11px; border-radius:8px;" onclick="openWhatsAppDirect(${c.id})" title="Follow Up WhatsApp">
              <i class="fa-brands fa-whatsapp"></i> WA
            </button>
            ${(c.assigned_sales_id && parseInt(c.assigned_sales_id) > 0) ? `
              <button class="btn-fu" style="padding:6px 8px; font-size:11px; background:#fff7ed; color:#c2410c !important; border:1px solid #fed7aa; border-radius:8px;" onclick="unassignCustomerSingle(${c.id}, '${escapeJs(c.name)}', '${escapeJs((masterState.salesList.find(s => s.id == c.assigned_sales_id) || {}).name || 'Sales')}')" title="Batalkan Penugasan Sales">
                <i class="fa-solid fa-user-xmark"></i> Batal
              </button>
            ` : ''}
            <button class="btn-fu" style="padding:6px 8px; font-size:11px; background:#fef2f2; color:#ef4444 !important; border:1px solid #fecaca; border-radius:8px;" onclick="confirmDeleteCustomer(${c.id}, '${escapeJs(c.name)}')" title="Hapus Customer">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  // Sync Thead Checkbox State for current page items
  const theadCheckboxes = document.querySelectorAll('.followup-table thead input[type="checkbox"]');
  theadCheckboxes.forEach(cb => {
    cb.checked = pageItems.length > 0 && pageItems.every(c => masterState.selectedIds.includes(c.id));
  });

  // Render pagination bar
  renderPagination(startIndex, endIndex, totalCount, totalPages, currentPage, perPage);
}

function renderPagination(startIndex, endIndex, totalCount, totalPages, currentPage, perPage) {
  const container = document.getElementById('paginationContainer');
  if (!container) return;

  if (totalCount === 0) {
    container.innerHTML = '';
    return;
  }

  let buttonsHtml = '';

  // First & Prev buttons
  buttonsHtml += `
    <button class="fu-page-btn" ${currentPage <= 1 ? 'disabled' : ''} onclick="goToPage(1)" title="Halaman Pertama">
      <i class="fa-solid fa-angles-left"></i>
    </button>
    <button class="fu-page-btn" ${currentPage <= 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})" title="Halaman Sebelumnya">
      <i class="fa-solid fa-angle-left"></i>
    </button>
  `;

  // Page Numbers Sliding Window
  const maxVisiblePages = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  if (startPage > 1) {
    buttonsHtml += `<button class="fu-page-btn ${currentPage === 1 ? 'active' : ''}" onclick="goToPage(1)">1</button>`;
    if (startPage > 2) {
      buttonsHtml += `<span class="fu-page-ellipsis">&hellip;</span>`;
    }
  }

  for (let p = startPage; p <= endPage; p++) {
    buttonsHtml += `<button class="fu-page-btn ${p === currentPage ? 'active' : ''}" onclick="goToPage(${p})">${p}</button>`;
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      buttonsHtml += `<span class="fu-page-ellipsis">&hellip;</span>`;
    }
    buttonsHtml += `<button class="fu-page-btn ${currentPage === totalPages ? 'active' : ''}" onclick="goToPage(${totalPages})">${totalPages}</button>`;
  }

  // Next & Last buttons
  buttonsHtml += `
    <button class="fu-page-btn" ${currentPage >= totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})" title="Halaman Berikutnya">
      <i class="fa-solid fa-angle-right"></i>
    </button>
    <button class="fu-page-btn" ${currentPage >= totalPages ? 'disabled' : ''} onclick="goToPage(${totalPages})" title="Halaman Terakhir">
      <i class="fa-solid fa-angles-right"></i>
    </button>
  `;

  container.innerHTML = `
    <div class="fu-pagination-info">
      <span>
        Menampilkan <b>${startIndex + 1} - ${endIndex}</b> dari <b>${totalCount}</b> data
      </span>
      <div class="fu-per-page-wrap">
        <label style="font-size:11px; color:#64748b; font-weight:700;">Baris per halaman:</label>
        <select class="fu-per-page-select" onchange="changePerPage(this.value)">
          <option value="25" ${perPage === 25 ? 'selected' : ''}>25 (Default)</option>
          <option value="50" ${perPage === 50 ? 'selected' : ''}>50</option>
          <option value="100" ${perPage === 100 ? 'selected' : ''}>100</option>
          <option value="200" ${perPage === 200 ? 'selected' : ''}>200</option>
        </select>
      </div>
    </div>
    <div class="fu-pagination-controls">
      ${buttonsHtml}
    </div>
  `;
}

function goToPage(page) {
  masterState.pagination.currentPage = page;
  renderCustomerTable();
  const tableWrap = document.querySelector('.followup-table-wrap');
  if (tableWrap) {
    tableWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function changePerPage(perPage) {
  masterState.pagination.perPage = parseInt(perPage, 10) || 50;
  masterState.pagination.currentPage = 1;
  renderCustomerTable();
}

function renderPriorityBadge(priority) {
  const p = String(priority || '').trim();
  if (!/^Priority [1-4]$/i.test(p)) return '';
  const styles = {
    'Priority 1': 'background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5;',
    'Priority 2': 'background:#f1f5f9; color:#334155; border:1px solid #cbd5e1;',
    'Priority 3': 'background:#fef3c7; color:#b45309; border:1px solid #fcd34d;',
    'Priority 4': 'background:#f3e8ff; color:#7e22ce; border:1px solid #d8b4fe;'
  };
  const key = p.replace(/priority\s*/i, 'Priority ');
  const st = styles[key] || styles['Priority 4'];
  return `<span style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:6px; font-size:10px; font-weight:800; ${st}"><i class="fa-solid fa-bolt"></i> ${escapeHtml(key)}</span>`;
}

function formatCarAgeDisplay(carYear, carAge) {
  let year = parseInt(carYear, 10);
  if (!year || isNaN(year)) {
    const m = String(carAge || '').match(/\b(19\d\d|20\d\d)\b/);
    if (m) {
      year = parseInt(m[1], 10);
    }
  }
  if (year && year >= 1990 && year <= 2030) {
    const age = 2026 - year;
    return `Thn ${year} (${age} Thn)`;
  }
  if (carAge && String(carAge).trim() !== '' && carAge !== '-' && String(carAge).trim().toUpperCase() !== 'NULL') {
    return String(carAge).replace(/\.0\s*Thn/i, ' Thn');
  }
  return '';
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[m]);
}

function escapeJs(str) {
  if (!str) return '';
  return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
}

// -------------------------------------------------------------
// CUSTOMER 360 DETAIL MODAL
// -------------------------------------------------------------
function openCustomerDetailModal(customerId) {
  const c = masterState.customers.find(x => String(x.id) === String(customerId));
  if (!c) {
    console.error('Customer not found for id', customerId);
    return;
  }

  if (!document.getElementById('modalCustomerDetail')) {
    const html = `
      <div class="modal-overlay" id="modalCustomerDetail" onclick="closeCustomerDetailModal()">
        <div class="modal-content" style="max-width:680px; border-radius:var(--fu-radius-lg); padding:24px;" onclick="event.stopPropagation()">
          <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
                <i class="fa-solid fa-id-card"></i> Customer 360° Profile
              </div>
              <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;" id="cdCustName">-</h3>
            </div>
            <button class="btn-close-modal" onclick="closeCustomerDetailModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div id="cdModalBody"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  }

  document.getElementById('cdCustName').textContent = c.name;

  const body = document.getElementById('cdModalBody');
  body.innerHTML = `
    <!-- Top Highlights Banner -->
    <div style="background:linear-gradient(135deg, #0d1b3e 0%, #16305f 100%); color:#ffffff; border-radius:14px; padding:16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div>
        <div style="font-size:11px; color:#93c5fd; text-transform:uppercase; font-weight:800; letter-spacing:0.5px;">Target Rekomendasi TAM</div>
        <div style="font-size:18px; font-weight:900; color:#ffffff; margin-top:2px;"><i class="fa-solid fa-car"></i> ${c.recommended_model || c.car_model}</div>
        <div style="font-size:12px; color:#cbd5e1; margin-top:4px;">
          ${(c.alt_model_2 || c.alt_model_3) ? `Alternatif: <strong>${[c.alt_model_2, c.alt_model_3].filter(Boolean).join(' • ')}</strong>` : 'Rekomendasi Utama'}
        </div>
      </div>
      <div style="text-align:right;">
        <span style="display:inline-block; font-size:11px; font-weight:800; padding:4px 10px; border-radius:9999px; background:#d7123a; color:#ffffff;">
          ${c.priority || '4th Priority'}
        </span>
        <div style="font-size:11px; color:${(c.phone && c.phone.trim() !== '' && c.phone !== '-') ? '#6ee7b7' : '#94a3b8'}; font-weight:700; margin-top:4px; font-family:monospace;">
          ${(c.phone && c.phone.trim() !== '' && c.phone !== '-') ? '+' + escapeHtml(c.phone) : 'Tanpa No. Telp'}
        </div>
      </div>
    </div>

    <!-- 2 Column Grid for Vehicle & Purchase History -->
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:16px;">
      <!-- Card Left: Current Vehicle -->
      <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:12px; padding:14px;">
        <div style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
          <i class="fa-solid fa-car" style="color:#d7123a;"></i> Kendaraan Saat Ini
        </div>
        <div style="font-size:12px; color:#475569; display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; justify-content:space-between;">
            <span>Model Mobil:</span>
            <strong style="color:#0f172a;">${c.last_car_model || '-'}</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span>Usia Kendaraan:</span>
            <strong style="color:#b45309;">${c.car_age || '-'}</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span>No. Rangka (VIN):</span>
            <span style="font-family:monospace; font-size:11px; color:#0f172a; font-weight:700;">${c.vin || '-'}</span>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span>Domisili:</span>
            <strong>${c.district ? `Kec. ${c.district}` : '-'}</strong>
          </div>
        </div>
      </div>

      <!-- Card Right: Dealer & Service History -->
      <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:12px; padding:14px;">
        <div style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
          <i class="fa-solid fa-wrench" style="color:#2563eb;"></i> Riwayat Dealer & Servis
        </div>
        <div style="font-size:12px; color:#475569; display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; justify-content:space-between;">
            <span>Klaster TAM:</span>
            <strong style="color:#1d4ed8;">${c.cluster_name || '-'}</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span>Outlet DO Asal:</span>
            <strong style="color:#0f172a; font-size:11.5px;">${c.outlet_do || 'TUNAS TOYOTA KIARA CONDONG'}</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span>Kepatuhan Servis:</span>
            <strong style="color:#059669;">${c.service_compliance || '0%'}</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span>Tipe Pelanggan:</span>
            <span style="font-weight:700; color:#0f172a;">${c.customer_type || 'RETAIL'}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- TAM Sales Follow-Up Outcome & Bukti Kunjungan Box -->
    <div style="background:#f0fdf4; border:1.5px solid #bbf7d0; border-radius:12px; padding:14px; margin-bottom:16px;">
      <div style="font-size:12px; font-weight:800; color:#166534; margin-bottom:10px; display:flex; align-items:center; justify-content:space-between;">
        <span><i class="fa-solid fa-clipboard-check"></i> Hasil Respon Follow-Up Standar TAM</span>
        ${c.visit_photo ? `<span style="font-size:10.5px; font-weight:800; color:#059669; background:#dcfce7; padding:2px 8px; border-radius:6px; border:1px solid #86efac;"><i class="fa-solid fa-camera"></i> Ada Foto Kunjungan</span>` : ''}
      </div>

      <div style="display:grid; grid-template-columns:${c.visit_photo ? '1fr 160px' : '1fr'}; gap:12px; align-items:start;">
        <div>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-bottom:10px;">
            <div style="background:#ffffff; border:1px solid #dcfce7; border-radius:8px; padding:6px 8px; text-align:center;">
              <div style="font-size:10px; color:#64748b; font-weight:700;">Connected</div>
              <strong style="font-size:12px; color:${(c.connected === 'TRUE' || c.connected === 'IYA') ? '#16a34a' : '#dc2626'};">${(c.connected === 'TRUE' || c.connected === 'IYA') ? '✅ Iya' : '❌ Tidak'}</strong>
            </div>
            <div style="background:#ffffff; border:1px solid #dcfce7; border-radius:8px; padding:6px 8px; text-align:center;">
              <div style="font-size:10px; color:#64748b; font-weight:700;">Contacted</div>
              <strong style="font-size:12px; color:${(c.contacted === 'TRUE' || c.contacted === 'IYA') ? '#16a34a' : '#dc2626'};">${(c.contacted === 'TRUE' || c.contacted === 'IYA') ? '✅ Iya' : '❌ Tidak'}</strong>
            </div>
            <div style="background:#ffffff; border:1px solid #dcfce7; border-radius:8px; padding:6px 8px; text-align:center;">
              <div style="font-size:10px; color:#64748b; font-weight:700;">Prospect</div>
              <strong style="font-size:12px; color:${(c.prospect === 'TRUE' || c.prospect === 'IYA') ? '#16a34a' : '#dc2626'};">${(c.prospect === 'TRUE' || c.prospect === 'IYA') ? '✅ Iya' : '❌ Tidak'}</strong>
            </div>
            <div style="background:#ffffff; border:1px solid #dcfce7; border-radius:8px; padding:6px 8px; text-align:center;">
              <div style="font-size:10px; color:#64748b; font-weight:700;">SPK</div>
              <strong style="font-size:12px; color:${(c.spk === 'TRUE' || c.spk === 'IYA') ? '#16a34a' : '#dc2626'};">${(c.spk === 'TRUE' || c.spk === 'IYA') ? '✅ Iya' : '❌ Tidak'}</strong>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:11.5px; color:#334155;">
            <div>
              <span>Remarks:</span> <strong style="color:#0f172a;">${c.remarks || '-'}</strong>
            </div>
            <div>
              <span>Status FU:</span> <strong style="color:${c.sales_fu_status === 'Closed' ? '#dc2626' : '#2563eb'};">${c.sales_fu_status || 'Open'}</strong>
            </div>
            <div style="grid-column: span 2;">
              <span>Catatan / Progress Sales:</span> <strong style="color:#0f172a;">"${escapeHtml(c.reason_followup || c.notes || '-')}"</strong>
            </div>
            <div style="grid-column: span 2; font-size:10.5px; color:#64748b; font-family:monospace;">
              📅 Waktu FU: <strong>${c.followup_date || 'Belum di-FU'}</strong>
            </div>
          </div>
        </div>

        ${c.visit_photo ? `
          <div style="text-align:center; background:#ffffff; border:1px solid #bbf7d0; border-radius:10px; padding:8px;">
            <div style="font-size:10.5px; font-weight:800; color:#059669; margin-bottom:4px;"><i class="fa-solid fa-camera"></i> Foto Lokasi:</div>
            <img src="${escapeHtml(c.visit_photo)}" onclick="openVisitPhotoModal('${escapeJs(c.visit_photo)}', '${escapeJs(c.name)}', '${escapeJs(c.sales_name || c.sales_fu || 'Sales')}', '${escapeJs(c.followup_date || '')}')" style="width:100%; max-height:120px; object-fit:cover; border-radius:8px; border:1px solid #a7f3d0; cursor:pointer; box-shadow:0 3px 8px rgba(0,0,0,0.12);" title="Klik untuk memperbesar foto">
            <button type="button" onclick="openVisitPhotoModal('${escapeJs(c.visit_photo)}', '${escapeJs(c.name)}', '${escapeJs(c.sales_name || c.sales_fu || 'Sales')}', '${escapeJs(c.followup_date || '')}')" style="background:#059669; color:#fff; border:none; font-size:10px; font-weight:800; padding:3px 8px; border-radius:6px; margin-top:6px; cursor:pointer; width:100%;">
              <i class="fa-solid fa-expand"></i> Perbesar
            </button>
          </div>
        ` : ''}
      </div>
    </div>

    <!-- Status & Sales PIC Box -->
    <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:12px; padding:14px; margin-bottom:18px;">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div>
          <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Status Follow-Up Saat Ini:</label>
          <span style="display:inline-block; font-size:12px; font-weight:800; padding:4px 10px; border-radius:8px; background:#eff6ff; color:#1d4ed8;">
            ${c.followup_status}
          </span>
        </div>
        <div>
          <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Sales PIC:</label>
          <strong style="font-size:12.5px; color:#0f172a;">
            ${(masterState.salesList.find(s => s.id == c.assigned_sales_id) || {}).name || 'Belum Ditugaskan'}
          </strong>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div style="display:flex; gap:8px; flex-wrap:wrap;">
      <button class="btn-fu btn-fu-emerald" style="flex:1; justify-content:center; padding:12px;" onclick="closeCustomerDetailModal(); openWhatsAppDirect(${c.id});">
        <i class="fa-brands fa-whatsapp"></i> Follow Up WA
      </button>
      <button class="btn-fu btn-fu-secondary" style="background:#eff6ff; color:#1d4ed8 !important; border:1px solid #bfdbfe; padding:12px 14px;" onclick="closeCustomerDetailModal(); openEditSingleCustomerModal(${c.id});" title="Ubah data dan respon untuk customer ini atau seluruh data perusahaan">
        <i class="fa-solid fa-pen-to-square" style="color:#2563eb;"></i> Ubah Data
      </button>
      ${(c.assigned_sales_id && parseInt(c.assigned_sales_id) > 0) ? `
        <button class="btn-fu" style="background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; padding:12px 14px;" onclick="closeCustomerDetailModal(); unassignCustomerSingle(${c.id}, '${escapeJs(c.name)}', '${escapeJs((masterState.salesList.find(s => s.id == c.assigned_sales_id) || {}).name || 'Sales')}');" title="Batalkan Penugasan Sales">
          <i class="fa-solid fa-user-xmark"></i> Batal Penugasan
        </button>
      ` : ''}
      ${(c.phone && c.phone.trim() !== '' && c.phone !== '-') ? `
        <a href="tel:${c.phone}" class="btn-fu btn-fu-secondary" style="padding:12px 16px; text-decoration:none;">
          <i class="fa-solid fa-phone"></i> Telepon
        </a>
      ` : ''}
      <button class="btn-fu btn-fu-secondary" style="padding:12px 16px;" onclick="closeCustomerDetailModal()">
        Tutup
      </button>
    </div>
  `;

  const modal = document.getElementById('modalCustomerDetail');
  if (modal) {
    modal.classList.add('active');
    modal.classList.add('show');
    modal.style.display = 'flex';
  }
}

function closeCustomerDetailModal() {
  const modal = document.getElementById('modalCustomerDetail');
  if (modal) {
    modal.classList.remove('active');
    modal.classList.remove('show');
    modal.style.display = 'none';
  }
}

function toggleSelectCustomer(id) {
  if (masterState.selectedIds.includes(id)) {
    masterState.selectedIds = masterState.selectedIds.filter(x => x !== id);
  } else {
    masterState.selectedIds.push(id);
  }
  renderCustomerTable();
  updateBulkActionBar();
}

function toggleSelectAll(checked) {
  const allList = masterState.customers || [];
  const perPage = masterState.pagination.perPage || 25;
  const currentPage = masterState.pagination.currentPage || 1;
  const startIndex = (currentPage - 1) * perPage;
  const endIndex = Math.min(startIndex + perPage, allList.length);
  const pageItems = allList.slice(startIndex, endIndex);

  if (checked) {
    pageItems.forEach(c => {
      if (!masterState.selectedIds.includes(c.id)) {
        masterState.selectedIds.push(c.id);
      }
    });
  } else {
    const pageItemIds = pageItems.map(c => c.id);
    masterState.selectedIds = masterState.selectedIds.filter(id => !pageItemIds.includes(id));
  }
  renderCustomerTable();
  updateBulkActionBar();
}

function updateBulkActionBar() {
  const bar = document.getElementById('bulkActionBar');
  const countSpan = document.getElementById('selectedCountSpan');
  if (!bar) return;

  if (masterState.selectedIds.length > 0) {
    bar.style.display = 'flex';
    countSpan.textContent = `${masterState.selectedIds.length} customer dipilih`;
  } else {
    bar.style.display = 'none';
  }
}

async function executeBulkAssign() {
  const targetVal = document.getElementById('bulkSalesSelect').value;
  if (isKacabPortal()) {
    if (!targetVal) {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Pilih SPV', 'Silakan pilih SPV penerima database terlebih dahulu dari dropdown.', 'warning');
      } else {
        alert('Pilih SPV target terlebih dahulu.');
      }
      return;
    }
    try {
      const res = await fetch('/api/api_followup.php?action=bulk_assign_spv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_ids: masterState.selectedIds,
          spv_name: targetVal
        })
      });
      const data = await res.json();
      if (data.success) {
        masterState.selectedIds = [];
        updateBulkActionBar();
        await initMasterDashboard();
        if (typeof showCustomAlert === 'function') showCustomAlert('Berhasil Dibagikan ke SPV!', data.message, 'success');
      }
    } catch (e) { console.error('Bulk assign SPV error', e); }
    return;
  }

  const salesId = targetVal;
  if (!salesId) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Pilih Sales', 'Silakan pilih wiraniaga target terlebih dahulu dari dropdown.', 'warning');
    } else {
      alert('Pilih sales target terlebih dahulu.');
    }
    return;
  }

  try {
    const res = await fetch('/api/api_followup.php?action=bulk_assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_ids: masterState.selectedIds,
        sales_id: salesId,
        spv: getLoggedInSpvName()
      })
    });
    const data = await res.json();
    if (data.success) {
      masterState.selectedIds = [];
      updateBulkActionBar();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Berhasil Ditugaskan!', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else if (typeof showCustomAlert === 'function') {
      showCustomAlert('Gagal', data.message || 'Gagal menugaskan data', 'warning');
    }
  } catch (e) {
    console.error('Bulk assign error', e);
  }
}

async function executeAutoDistribute() {
  if (isKacabPortal()) {
    let isConf = false;
    if (typeof customConfirm === 'function') {
      isConf = await customConfirm(`Bagi rata ${masterState.selectedIds.length} data customer yang dicentang ke seluruh SPV aktif?`);
    } else {
      isConf = confirm(`Bagi rata ${masterState.selectedIds.length} customer ke seluruh SPV aktif?`);
    }
    if (!isConf) return;
    try {
      const res = await fetch('/api/api_followup.php?action=bulk_assign_spv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer_ids: masterState.selectedIds, auto_distribute: true })
      });
      const data = await res.json();
      if (data.success) {
        masterState.selectedIds = [];
        updateBulkActionBar();
        await initMasterDashboard();
        if (typeof showCustomAlert === 'function') showCustomAlert('Distribusi SPV Selesai!', data.message, 'success');
      }
    } catch (e) { console.error('Auto distribute SPV error', e); }
    return;
  }

  let isConfirmed = false;
  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Bagi rata ${masterState.selectedIds.length} data customer yang dicentang ke seluruh wiraniaga tim Anda?`);
  } else {
    isConfirmed = confirm(`Bagi rata ${masterState.selectedIds.length} customer ke wiraniaga tim Anda?`);
  }

  if (!isConfirmed) return;

  try {
    const res = await fetch('/api/api_followup.php?action=bulk_assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_ids: masterState.selectedIds,
        auto_distribute: true,
        spv: getLoggedInSpvName()
      })
    });
    const data = await res.json();
    if (data.success) {
      masterState.selectedIds = [];
      updateBulkActionBar();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Distribusi Selesai!', data.message, 'success');
      } else {
        alert(data.message);
      }
    }
  } catch (e) {
    console.error('Auto distribute error', e);
  }
}

async function executeReleaseToPool() {
  if (masterState.selectedIds.length === 0) return;

  let isConfirmed = false;
  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Lepas ${masterState.selectedIds.length} data customer terpilih ke "Pool Rebutan Prospek" agar dapat diperebutkan oleh seluruh sales aktif?`);
  } else {
    isConfirmed = confirm(`Lepas ${masterState.selectedIds.length} data customer ke Pool Rebutan?`);
  }

  if (!isConfirmed) return;

  try {
    const res = await fetch('/api/api_followup.php?action=release_to_pool', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_ids: masterState.selectedIds
      })
    });
    const data = await res.json();
    if (data.success) {
      masterState.selectedIds = [];
      updateBulkActionBar();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Berhasil Dilepas!', data.message, 'success');
      } else {
        alert(data.message);
      }
    }
  } catch (e) {
    console.error('Release to pool error', e);
  }
}

async function executeBulkUnassign() {
  if (masterState.selectedIds.length === 0) return;

  const count = masterState.selectedIds.length;
  let isConfirmed = false;

  if (typeof Swal !== 'undefined') {
    const res = await Swal.fire({
      title: 'Batalkan Penugasan Sales?',
      html: `Batalkan pembagian <strong>${count} customer</strong> dari sales?<br><br><span style="font-size:12px; color:#64748b;">Customer akan dikembalikan ke status "Belum Ditugaskan / Pool Rebutan" sehingga dapat ditugaskan ke sales lain.</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-user-xmark"></i> Ya, Batalkan Penugasan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#d97706',
      cancelButtonColor: '#64748b'
    });
    isConfirmed = res.isConfirmed;
  } else if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Batalkan penugasan ${count} data customer terpilih dari sales?`);
  } else {
    isConfirmed = confirm(`Batalkan penugasan ${count} data customer terpilih dari sales?`);
  }

  if (!isConfirmed) return;

  try {
    const endpoint = isKacabPortal() ? '/api/api_followup.php?action=bulk_assign_spv' : '/api/api_followup.php?action=unassign_sales';
    const payload = isKacabPortal()
      ? { customer_ids: masterState.selectedIds, spv_name: 'unassign' }
      : { customer_ids: masterState.selectedIds, spv: getLoggedInSpvName() };
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      masterState.selectedIds = [];
      updateBulkActionBar();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Penugasan Dibatalkan!', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal', data.message || 'Gagal membatalkan penugasan', 'error');
      } else {
        alert(data.message || 'Gagal membatalkan penugasan');
      }
    }
  } catch (e) {
    console.error('Bulk unassign error', e);
  }
}

async function unassignCustomerSingle(customerId, custName, salesName) {
  let isConfirmed = false;

  if (typeof Swal !== 'undefined') {
    const res = await Swal.fire({
      title: 'Batalkan Penugasan Sales?',
      html: `Batalkan pembagian customer <strong>${escapeHtml(custName)}</strong> dari sales <strong>${escapeHtml(salesName)}</strong>?<br><br><span style="font-size:12px; color:#64748b;">Customer ini akan dikembalikan ke status "Belum Ditugaskan / Pool Rebutan".</span>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-user-xmark"></i> Ya, Batalkan',
      cancelButtonText: 'Kembali',
      confirmButtonColor: '#d97706',
      cancelButtonColor: '#64748b'
    });
    isConfirmed = res.isConfirmed;
  } else if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Batalkan pembagian customer "${custName}" dari sales "${salesName}"?`);
  } else {
    isConfirmed = confirm(`Batalkan pembagian customer "${custName}" dari sales "${salesName}"?`);
  }

  if (!isConfirmed) return;

  try {
    const res = await fetch('/api/api_followup.php?action=unassign_sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_ids: [customerId]
      })
    });
    const data = await res.json();
    if (data.success) {
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Penugasan Dibatalkan!', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal', data.message || 'Gagal membatalkan penugasan', 'error');
      } else {
        alert(data.message || 'Gagal membatalkan penugasan');
      }
    }
  } catch (e) {
    console.error('Single unassign error', e);
  }
}

async function inlineUpdateStatus(customerId, status) {
  try {
    const res = await fetch('/api/api_followup.php?action=update_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: customerId, status: status })
    });
    const data = await res.json();
    if (data && data.success) {
      await Promise.all([
        loadExecutiveAnalytics(),
        loadMasterStats(),
        loadMasterCustomers(false)
      ]);
    }
  } catch (e) {
    console.error('Inline update status error', e);
  }
}

async function inlineUpdateSales(customerId, salesId) {
  if (isKacabPortal()) return;
  try {
    const res = await fetch('/api/api_followup.php?action=bulk_assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_ids: [customerId],
        sales_id: salesId,
        spv: getLoggedInSpvName()
      })
    });
    const data = await res.json();
    if (data.success) {
      await loadMasterStats();
      await loadMasterCustomers(false);
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Update Sales PIC', data.message, 'success');
      }
    }
  } catch (e) {
    console.error('Inline update sales error', e);
  }
}

async function sendTaskNotificationToSales(salesId) {
  if (!salesId) return;
  try {
    const res = await fetch('/api/api_followup.php?action=notify_sales_task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sales_id: salesId })
    });
    const data = await res.json();
    if (data.success && data.wa_url) {
      window.open(data.wa_url, '_blank');
    }
  } catch (e) {
    console.error('Notify sales error', e);
  }
}

// -------------------------------------------------------------
// RECALL ALL DATABASES FROM A SPECIFIC SALES MODAL
// -------------------------------------------------------------
function openRecallBySalesModal(preselectedSalesId = null, preselectedScope = 'uncontacted') {
  if (isKacabPortal()) {
    openRecallBySpvModal();
    return;
  }
  let modal = document.getElementById('modalRecallBySales');
  if (modal) {
    modal.remove();
  }

  const html = `
    <div class="modal-overlay" id="modalRecallBySales" onclick="closeRecallBySalesModal()">
      <div class="modal-content" style="max-width:540px; border-radius:20px; padding:24px; box-shadow:0 20px 40px rgba(0,0,0,0.2);" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:18px;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#fff7ed; color:#c2410c; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px; border:1px solid #fed7aa;">
              <i class="fa-solid fa-user-xmark"></i> Batal Bagi / Tarik Database Sales
            </div>
            <h3 style="font-size:18px; font-weight:900; color:#0f172a; margin:0;">Tarik Database Customer dari Sales</h3>
          </div>
          <button class="btn-close-modal" onclick="closeRecallBySalesModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="margin-bottom:16px;">
          <p style="font-size:12.5px; color:#64748b; line-height:1.5; margin-bottom:16px;">
            Pilih wiraniaga atau pilih <strong>⚡ Semua Sales</strong> untuk menarik kembali data customer yang belum diisi (di mana <em>Contacted</em> &amp; <em>Connected</em> masih kosong). Data yang ditarik akan langsung kembali ke <strong>Pool Rebutan Prospek</strong>.
          </p>

          <div class="form-group-fu" style="margin-bottom:14px;">
            <label style="font-size:12px; font-weight:800; color:#334155; margin-bottom:6px; display:block;">Pilih Target Wiraniaga:</label>
            <select id="recallSalesSelect" class="fu-select" style="width:100%; font-size:13px; font-weight:700; padding:10px 14px;" onchange="updateRecallSalesInfo()">
              <option value="">-- Pilih Sales Target / Tarik Massal --</option>
              <option value="all">⚡ SEMUA SALES (Tarik Massal Seluruh Cabang)</option>
            </select>
          </div>

          <!-- Info Preview Box -->
          <div id="recallSalesInfoBox" style="display:none; background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:14px 16px; margin-bottom:16px;">
            <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:#64748b; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-chart-pie" style="color:#d7123a;"></i> Status Database Saat Ini:
            </div>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
              <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px; text-align:center;">
                <div style="font-size:10px; color:#64748b; font-weight:700; text-transform:uppercase;">Total Dipegang</div>
                <div style="font-size:16px; font-weight:900; color:#0f172a; margin-top:2px;" id="recallSalesCountText">0</div>
              </div>
              <div style="background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; padding:8px 10px; text-align:center;">
                <div style="font-size:10px; color:#c2410c; font-weight:700; text-transform:uppercase;">Belum Diisi</div>
                <div style="font-size:16px; font-weight:900; color:#ea580c; margin-top:2px;" id="recallSalesUncontactedText">0</div>
              </div>
              <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:8px 10px; text-align:center;">
                <div style="font-size:10px; color:#15803d; font-weight:700; text-transform:uppercase;">Sudah Di-FU (Aman)</div>
                <div style="font-size:16px; font-weight:900; color:#16a34a; margin-top:2px;" id="recallSalesProcessedText">0</div>
              </div>
            </div>
            <div style="font-size:11px; color:#b45309; margin-top:8px; line-height:1.4;" id="recallSalesHintText">
              <i class="fa-solid fa-circle-info"></i> Memilih <strong>Hanya yang Belum Diisi</strong> akan menjamin data customer yang sudah ada follow-up/respon tetap aman di sales.
            </div>
          </div>

          <div class="form-group-fu" style="margin-bottom:18px;">
            <label style="font-size:12px; font-weight:800; color:#334155; margin-bottom:8px; display:block;">Cakupan Database yang Ingin Ditarik:</label>
            <div style="display:flex; flex-direction:column; gap:8px;">
              <label style="display:flex; align-items:flex-start; gap:10px; font-size:12.5px; color:#1e293b; background:#fff7ed; border:1.5px solid #fed7aa; padding:11px 13px; border-radius:12px; cursor:pointer;">
                <input type="radio" name="recallScope" value="uncontacted" checked style="accent-color:#ea580c; width:17px; height:17px; margin-top:2px;">
                <div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <strong style="color:#9a3412;">Hanya yang Belum Diisi (Contacted &amp; Connected Kosong)</strong>
                    <span style="background:#ea580c; color:#ffffff; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:4px; text-transform:uppercase;">Direkomendasikan</span>
                  </div>
                  <span style="font-size:11.5px; color:#7c2d12; display:block; margin-top:3px; line-height:1.4;">
                    Hanya menarik data prospek yang benar-benar <strong>belum disentuh / belum diisi</strong> oleh sales. Data customer yang sudah dihubungi, ada respon, atau berprospek <strong>tetap aman dipegang sales</strong>.
                  </span>
                </div>
              </label>

              <label style="display:flex; align-items:flex-start; gap:10px; font-size:12.5px; color:#1e293b; background:#f8fafc; border:1px solid #e2e8f0; padding:10px 12px; border-radius:10px; cursor:pointer;">
                <input type="radio" name="recallScope" value="pending" style="accent-color:#d7123a; width:16px; height:16px; margin-top:2px;">
                <div>
                  <strong style="display:block;">Hanya yang Statusnya "Belum Dihubungi"</strong>
                  <span style="font-size:11px; color:#64748b; display:block; margin-top:2px;">Hanya menarik customer yang status follow-up nya masih "Belum Dihubungi".</span>
                </div>
              </label>

              <label style="display:flex; align-items:flex-start; gap:10px; font-size:12.5px; color:#1e293b; background:#f8fafc; border:1px solid #e2e8f0; padding:10px 12px; border-radius:10px; cursor:pointer;">
                <input type="radio" name="recallScope" value="all" style="accent-color:#d7123a; width:16px; height:16px; margin-top:2px;">
                <div>
                  <strong style="display:block;">Tarik Seluruh Database (Semua Status)</strong>
                  <span style="font-size:11px; color:#64748b; display:block; margin-top:2px;">Membatalkan seluruh penugasan customer yang dipegang sales tanpa pengecualian.</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div style="display:flex; gap:10px;">
          <button type="button" class="btn-fu" style="flex:1; justify-content:center; padding:12px; background:linear-gradient(135deg, #ea580c 0%, #c2410c 100%); color:#fff !important; font-weight:800; font-size:13px; border:none; box-shadow:0 4px 14px rgba(234,88,12,0.35); border-radius:12px;" onclick="executeRecallBySales()">
            <i class="fa-solid fa-arrow-rotate-left"></i> Tarik Database Sekarang
          </button>
          <button type="button" class="btn-fu btn-fu-secondary" style="padding:12px 18px; border-radius:12px;" onclick="closeRecallBySalesModal()">
            Batal
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
  modal = document.getElementById('modalRecallBySales');

  // Populate sales dropdown
  const select = document.getElementById('recallSalesSelect');
  select.innerHTML = `
    <option value="">-- Pilih Sales Target / Tarik Massal --</option>
    <option value="all">⚡ SEMUA SALES (Tarik Massal Seluruh Cabang)</option>
  `;
  (masterState.salesList || []).forEach(s => {
    const uncontactedCount = s.uncontacted_customers !== undefined ? s.uncontacted_customers : (s.pending_customers || 0);
    select.innerHTML += `<option value="${s.id}" ${preselectedSalesId && String(s.id) === String(preselectedSalesId) ? 'selected' : ''}>${s.name} (${s.total_customers || 0} Data, ${uncontactedCount} Belum Diisi)</option>`;
  });

  if (preselectedScope) {
    const radio = modal.querySelector(`input[name="recallScope"][value="${preselectedScope}"]`);
    if (radio) radio.checked = true;
  }

  updateRecallSalesInfo();

  modal.classList.add('active');
  modal.classList.add('show');
  modal.style.display = 'flex';
}
window.openRecallBySalesModal = openRecallBySalesModal;

function openRecallBySalesForName(salesName, preselectedScope = 'uncontacted') {
  let matchedSalesId = null;
  if (salesName) {
    const sLower = salesName.trim().toLowerCase();
    const found = (masterState.salesList || []).find(s => {
      const name = (s.name || '').toLowerCase();
      return name === sLower || name.includes(sLower) || sLower.includes(name);
    });
    if (found) matchedSalesId = found.id;
  }
  openRecallBySalesModal(matchedSalesId, preselectedScope);
}
window.openRecallBySalesForName = openRecallBySalesForName;

function closeRecallBySalesModal() {
  const modal = document.getElementById('modalRecallBySales');
  if (modal) {
    modal.classList.remove('active');
    modal.classList.remove('show');
    modal.style.display = 'none';
  }
}
window.closeRecallBySalesModal = closeRecallBySalesModal;

function updateRecallSalesInfo() {
  const select = document.getElementById('recallSalesSelect');
  const infoBox = document.getElementById('recallSalesInfoBox');
  const countText = document.getElementById('recallSalesCountText');
  const uncontactedText = document.getElementById('recallSalesUncontactedText');
  const processedText = document.getElementById('recallSalesProcessedText');
  const hintText = document.getElementById('recallSalesHintText');

  if (!select || !infoBox) return;
  const salesId = select.value;
  if (!salesId) {
    infoBox.style.display = 'none';
    return;
  }

  infoBox.style.display = 'block';

  if (salesId === 'all') {
    let grandTotal = 0;
    let grandUncontacted = 0;
    let grandProcessed = 0;
    (masterState.salesList || []).forEach(s => {
      grandTotal += (s.total_customers || 0);
      grandUncontacted += (s.uncontacted_customers !== undefined ? s.uncontacted_customers : (s.pending_customers || 0));
      grandProcessed += (s.processed_customers || 0);
    });
    if (countText) countText.textContent = grandTotal.toLocaleString('id-ID');
    if (uncontactedText) uncontactedText.textContent = grandUncontacted.toLocaleString('id-ID');
    if (processedText) processedText.textContent = grandProcessed.toLocaleString('id-ID');
    if (hintText) hintText.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:#ea580c;"></i> Tarik massal akan memproses <strong>seluruh wiraniaga di cabang</strong> sekaligus. Rekomendasi: pilih opsi <em>Hanya yang Belum Diisi</em> agar data yang sudah dihubungi sales tetap aman.`;
    return;
  }

  const s = (masterState.salesList || []).find(x => String(x.id) === String(salesId));
  if (s) {
    const total = s.total_customers || 0;
    const uncontacted = (s.uncontacted_customers !== undefined ? s.uncontacted_customers : (s.pending_customers || 0));
    const processed = s.processed_customers || Math.max(0, total - uncontacted);

    if (countText) countText.textContent = total.toLocaleString('id-ID');
    if (uncontactedText) uncontactedText.textContent = uncontacted.toLocaleString('id-ID');
    if (processedText) processedText.textContent = processed.toLocaleString('id-ID');
    if (hintText) hintText.innerHTML = `<i class="fa-solid fa-shield-halved" style="color:#16a34a;"></i> <strong>${processed.toLocaleString('id-ID')} data</strong> yang sudah di-follow up sales <strong>${escapeHtml(s.name)}</strong> tidak akan terpengaruh jika Anda memilih opsi <em>Hanya yang Belum Diisi</em>.`;
  }
}
window.updateRecallSalesInfo = updateRecallSalesInfo;

async function executeRecallBySales() {
  const select = document.getElementById('recallSalesSelect');
  const salesId = select?.value;
  if (!salesId) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Pilih Target Sales', 'Silakan pilih wiraniaga target atau pilih opsi "Semua Sales" untuk menarik massal.', 'warning');
    } else {
      alert('Pilih wiraniaga target terlebih dahulu.');
    }
    return;
  }

  const scopeEl = document.querySelector('input[name="recallScope"]:checked');
  const scope = scopeEl ? scopeEl.value : 'uncontacted';

  let targetName = 'Sales';
  if (salesId === 'all') {
    targetName = 'SEMUA WIRANIAGA (Seluruh Cabang)';
  } else {
    const s = (masterState.salesList || []).find(x => String(x.id) === String(salesId));
    targetName = s ? s.name : `Sales #${salesId}`;
  }

  let scopeDesc = '';
  if (scope === 'uncontacted') {
    scopeDesc = 'yang <b>BELUM DIISI (Contacted & Connected kosong)</b>';
  } else if (scope === 'pending') {
    scopeDesc = 'yang <b>Belum Di-Follow Up</b>';
  } else {
    scopeDesc = '<b>SELURUHNYA (Semua Status)</b>';
  }

  const confirmHtml = `Tarik dan batalkan pembagian database ${scopeDesc} dari <strong>${escapeHtml(targetName)}</strong>?<br><br>
    <div style="font-size:12px; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; padding:10px 12px; border-radius:10px; line-height:1.4;">
      <i class="fa-solid fa-shield-halved"></i> <strong>Jaminan Keamanan:</strong> Data customer yang sudah dihubungi / ada respon oleh sales <b>TIDAK AKAN TERTARIK</b> (tetap aman di sales).
    </div>
    <div style="font-size:12px; color:#64748b; margin-top:8px;">
      Data yang ditarik akan langsung masuk ke status <b>Belum Ditugaskan / Pool Rebutan</b>.
    </div>`;

  let isConfirmed = false;
  if (typeof Swal !== 'undefined') {
    const res = await Swal.fire({
      title: 'Konfirmasi Tarik Database?',
      html: confirmHtml,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-arrow-rotate-left"></i> Ya, Tarik Database',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#ea580c',
      cancelButtonColor: '#64748b'
    });
    isConfirmed = res.isConfirmed;
  } else if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Tarik database ${scope} dari ${targetName}?`);
  } else {
    isConfirmed = confirm(`Tarik database ${scope} dari ${targetName}?`);
  }

  if (!isConfirmed) return;

  try {
    const payload = {
      sales_id: salesId === 'all' ? 'all' : parseInt(salesId, 10),
      scope: scope
    };
    if (salesId === 'all') payload.all_sales = true;

    const res = await fetch('/api/api_followup.php?action=unassign_sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      closeRecallBySalesModal();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Berhasil Ditarik!', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal', data.message || 'Gagal menarik data', 'error');
      } else {
        alert(data.message || 'Gagal menarik data');
      }
    }
  } catch (e) {
    console.error('Execute recall error', e);
  }
}
window.executeRecallBySales = executeRecallBySales;

// =============================================================
// EDIT SINGLE CUSTOMER / PERUSAHAAN (DENGAN PILIHAN LINGKUP)
// =============================================================
function openEditSingleCustomerModal(customerId) {
  const c = masterState.customers.find(x => String(x.id) === String(customerId));
  if (!c) {
    console.error('Customer not found for id', customerId);
    return;
  }

  // Detect candidate company name (e.g. "PT Sudeco", "CV Makmur", etc.)
  const rawName = (c.name || '').trim();
  let companyKeyword = rawName;
  if (/^(PT|CV|UD|TOKO|YAYASAN|KOPERASI)\.?\s+/i.test(rawName)) {
    const parts = rawName.split(/\s+/);
    companyKeyword = parts.slice(0, 2).join(' ');
  }

  // Count how many matching records exist in current dataset
  const matchingCompanyCount = masterState.customers.filter(x => {
    return (x.name || '').toLowerCase().includes(companyKeyword.toLowerCase()) || 
           (x.notes || '').toLowerCase().includes(companyKeyword.toLowerCase());
  }).length;

  const currentSearch = (masterState.filters.search || '').trim();
  const matchingSearchCount = currentSearch ? masterState.customers.length : 0;

  if (document.getElementById('modalEditSingleCustomer')) {
    document.getElementById('modalEditSingleCustomer').remove();
  }

  const isConnected = (c.connected === 'TRUE' || c.connected === 'IYA' || c.connected === '1');
  const isContacted = (c.contacted === 'TRUE' || c.contacted === 'IYA' || c.contacted === '1');
  const isProspect = (c.prospect === 'TRUE' || c.prospect === 'IYA' || c.prospect === '1');
  const isSpk = (c.spk === 'TRUE' || c.spk === 'IYA' || c.spk === '1');

  const html = `
    <div class="modal-overlay active" id="modalEditSingleCustomer" style="display:flex; position:fixed; inset:0; z-index:99999; background:rgba(15,23,42,0.7); backdrop-filter:blur(4px); align-items:center; justify-content:center;" onclick="closeEditSingleCustomerModal()">
      <div class="modal-content" style="max-width:680px; width:95%; border-radius:18px; padding:24px; max-height:92vh; overflow-y:auto;" onclick="event.stopPropagation()">
        
        <!-- Header -->
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
              <i class="fa-solid fa-pen-to-square"></i> Edit Data & Status TAM
            </div>
            <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">${escapeHtml(c.name)}</h3>
            <span style="font-size:11.5px; color:#64748b;">${escapeHtml(c.recommended_model || c.car_model || '-')} ${(c.phone && c.phone.trim() !== '' && c.phone !== '-') ? '&bull; +' + escapeHtml(c.phone) : '&bull; Tanpa No. WA'}</span>
          </div>
          <button class="btn-close-modal" onclick="closeEditSingleCustomerModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <form id="formEditSingleCustomer" onsubmit="executeSaveEditCustomer(event, ${c.id})">
          
          <!-- 4 Grid TAM Status Toggle -->
          <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:14px; margin-bottom:16px;">
            <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:10px; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-sliders" style="color:#d7123a;"></i> Indikator Respon TAM (Standar Toyota)
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">1. Connected (No. Tersambung):</label>
                <select id="editSingleConnected" class="fu-select" style="font-size:12.5px;" onchange="handleSingleModalTamChange('connected')">
                  <option value="TRUE" ${isConnected ? 'selected' : ''}>✅ YA (Tersambung / Aktif)</option>
                  <option value="FALSE" ${!isConnected ? 'selected' : ''}>❌ TIDAK (Nomor Salah / Tidak Aktif)</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">2. Contacted (Komunikasi Terkirim):</label>
                <select id="editSingleContacted" class="fu-select" style="font-size:12.5px;" onchange="handleSingleModalTamChange('contacted')">
                  <option value="TRUE" ${isContacted ? 'selected' : ''}>✅ YA (Ada Respon / Terkirim)</option>
                  <option value="FALSE" ${!isContacted ? 'selected' : ''}>❌ TIDAK (Tidak Diangkat / Centang 1)</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">3. Prospect (Minat Beli / Upgrade):</label>
                <select id="editSingleProspect" class="fu-select" style="font-size:12.5px;" onchange="handleSingleModalTamChange('prospect')">
                  <option value="TRUE" ${isProspect ? 'selected' : ''}>🔥 YA (Tertarik / Janjian / Simulasi)</option>
                  <option value="FALSE" ${!isProspect ? 'selected' : ''}>⚪ TIDAK (Belum Tertarik / Menolak)</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">4. SPK (Closing Transaksi):</label>
                <select id="editSingleSpk" class="fu-select" style="font-size:12.5px;" onchange="handleSingleModalTamChange('spk')">
                  <option value="TRUE" ${isSpk ? 'selected' : ''}>🏆 YA (Closing / SPK)</option>
                  <option value="FALSE" ${!isSpk ? 'selected' : ''}>⚪ Belum SPK</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Status CRM & Sales PIC -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
            <div>
              <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Status Follow-Up Utama:</label>
              <select id="editSingleStatus" class="fu-select" style="font-size:12.5px;">
                <option value="Belum Dihubungi" ${c.followup_status === 'Belum Dihubungi' ? 'selected' : ''}>⚪ Belum Dihubungi</option>
                <option value="Menunggu Respon" ${c.followup_status === 'Menunggu Respon' ? 'selected' : ''}>⏳ Menunggu Respon</option>
                <option value="Tertarik / Jadwal Servis" ${c.followup_status === 'Tertarik / Jadwal Servis' ? 'selected' : ''}>🔥 Tertarik / Jadwal Servis</option>
                <option value="Deal / Selesai" ${c.followup_status === 'Deal / Selesai' ? 'selected' : ''}>🏆 Deal / Selesai</option>
                <option value="Tidak Tertarik" ${c.followup_status === 'Tidak Tertarik' ? 'selected' : ''}>❌ Tidak Tertarik</option>
              </select>
            </div>
            <div>
              <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Status FU (Open/Closed):</label>
              <select id="editSingleSalesFuStatus" class="fu-select" style="font-size:12.5px;">
                <option value="Open" ${(c.sales_fu_status || 'Open') === 'Open' ? 'selected' : ''}>🔵 Open (Masih Berjalan)</option>
                <option value="Closed" ${c.sales_fu_status === 'Closed' ? 'selected' : ''}>🔴 Closed (Selesai)</option>
              </select>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
            <div>
              <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Catatan Remarks:</label>
              <select id="editSingleRemarks" class="fu-select" style="font-size:12.5px;">
                <option value="">-- Pilih Remarks Standar --</option>
                <option value="Customer tertarik" ${c.remarks === 'Customer tertarik' ? 'selected' : ''}>Customer tertarik</option>
                <option value="Customer janjian" ${c.remarks === 'Customer janjian' ? 'selected' : ''}>Customer janjian</option>
                <option value="Minta simulasi kredit" ${c.remarks === 'Minta simulasi kredit' ? 'selected' : ''}>Minta simulasi kredit</option>
                <option value="Janjian test drive" ${c.remarks === 'Janjian test drive' ? 'selected' : ''}>Janjian test drive</option>
                <option value="SPK berhasil" ${c.remarks === 'SPK berhasil' ? 'selected' : ''}>SPK berhasil</option>
                <option value="Menunggu respon" ${(c.remarks === 'Menunggu respon' || c.remarks === 'Customer pending') ? 'selected' : ''}>Menunggu respon</option>
                <option value="Customer pending" style="display:none;" ${c.remarks === 'Customer pending' ? 'selected' : ''}>Customer pending</option>
                <option value="Customer menolak" ${c.remarks === 'Customer menolak' ? 'selected' : ''}>Customer menolak</option>
                <option value="Beli di dealer/merk lain" ${c.remarks === 'Beli di dealer/merk lain' ? 'selected' : ''}>Beli di dealer/merk lain</option>
                <option value="Customer tidak aktif" ${c.remarks === 'Customer tidak aktif' ? 'selected' : ''}>Customer tidak aktif</option>
                <option value="Customer tidak diangkat" ${c.remarks === 'Customer tidak diangkat' ? 'selected' : ''}>Customer tidak diangkat</option>
              </select>
            </div>
            <div>
              ${isKacabPortal() ? `
                <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Alokasi Tim SPV:</label>
                <select id="editSingleSpvSelect" class="fu-select" style="font-size:12.5px;">
                  <option value="unassign">-- Pool Pusat Kacab (Belum ke SPV) --</option>
                  ${(masterState.spvList || []).map(spv => {
                    const isSel = (c.effective_spv || '').toLowerCase() === spv.name.toLowerCase();
                    return `<option value="${escapeHtml(spv.name)}" ${isSel ? 'selected' : ''}>${escapeHtml(spv.name)}</option>`;
                  }).join('')}
                </select>
                <div style="font-size:11px; color:#64748b; margin-top:4px;">Sales PIC: <strong>${escapeHtml(c.sales_name || 'Belum dibagi SPV')}</strong></div>
              ` : `
                <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Sales PIC Wiraniaga:</label>
                <select id="editSingleSalesPic" class="fu-select" style="font-size:12.5px;">
                  <option value="0">-- Belum Ditugaskan / Batal Penugasan --</option>
                  ${masterState.salesList.map(s => {
                    const isSelected = (c.assigned_sales_id && String(c.assigned_sales_id) === String(s.id)) || (!c.assigned_sales_id && c.sales_fu && s.name && c.sales_fu.toLowerCase().trim() === s.name.toLowerCase().trim());
                    return `<option value="${s.id}" ${isSelected ? 'selected' : ''}>${escapeHtml(s.name)}</option>`;
                  }).join('')}
                </select>
              `}
            </div>
          </div>

          <div style="margin-bottom:16px;">
            <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Alasan / Keterangan Tambahan:</label>
            <input type="text" id="editSingleNotes" class="fu-input" style="font-size:12.5px;" value="${escapeHtml(c.reason_followup || c.notes || '')}" placeholder="Masukkan catatan respon follow-up...">
          </div>

          <!-- LINGKUP PENERAPAN PERUBAHAN (Sesuai Permintaan User) -->
          <div style="background:linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border:1.5px solid #93c5fd; border-radius:14px; padding:14px 16px; margin-bottom:18px;">
            <div style="font-size:12.5px; font-weight:900; color:#1e40af; display:flex; align-items:center; gap:6px; margin-bottom:8px;">
              <i class="fa-solid fa-arrows-split-up-and-left"></i> Pilih Lingkup Penerapan Perubahan:
            </div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; color:#0f172a; cursor:pointer; background:#ffffff; padding:8px 12px; border-radius:10px; border:1px solid #bfdbfe;">
                <input type="radio" name="editCustomerScope" value="single" checked style="accent-color:#d7123a; width:16px; height:16px;">
                <div>
                  <strong>Hanya ubah 1 data customer ini</strong>
                  <span style="font-size:11px; color:#64748b; display:block;">Perubahan hanya diterapkan pada customer "${escapeHtml(c.name)}".</span>
                </div>
              </label>

              ${(companyKeyword && matchingCompanyCount > 1) ? `
                <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; color:#0f172a; cursor:pointer; background:#ffffff; padding:8px 12px; border-radius:10px; border:1px solid #bfdbfe;">
                  <input type="radio" name="editCustomerScope" value="company_name" style="accent-color:#d7123a; width:16px; height:16px;">
                  <div>
                    <strong>Ubah SEMUA data perusahaan "${escapeHtml(companyKeyword)}" (<span style="color:#d7123a; font-weight:800;">${matchingCompanyCount} customer</span>)</strong>
                    <span style="font-size:11px; color:#64748b; display:block;">Terapkan status ini sekaligus ke seluruh data yang bernama/mengandung "${escapeHtml(companyKeyword)}".</span>
                  </div>
                </label>
              ` : ''}

              ${(currentSearch && matchingSearchCount > 1) ? `
                <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; color:#0f172a; cursor:pointer; background:#ffffff; padding:8px 12px; border-radius:10px; border:1px solid #bfdbfe;">
                  <input type="radio" name="editCustomerScope" value="search" style="accent-color:#d7123a; width:16px; height:16px;">
                  <div>
                    <strong>Ubah SEMUA data hasil pencarian "${escapeHtml(currentSearch)}" (<span style="color:#d7123a; font-weight:800;">${matchingSearchCount} customer</span>)</strong>
                    <span style="font-size:11px; color:#64748b; display:block;">Terapkan ke seluruh baris yang sedang tampil sesuai filter pencarian.</span>
                  </div>
                </label>
              ` : ''}
            </div>
          </div>

          <div style="display:flex; gap:10px;">
            <button type="submit" class="btn-fu btn-fu-crimson" style="flex:1; justify-content:center; padding:12px; font-size:13.5px;">
              <i class="fa-solid fa-floppy-disk"></i> Simpan Perubahan Data
            </button>
            <button type="button" class="btn-fu btn-fu-secondary" style="padding:12px 20px;" onclick="closeEditSingleCustomerModal()">
              Batal
            </button>
          </div>

        </form>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);
}

function closeEditSingleCustomerModal() {
  const modal = document.getElementById('modalEditSingleCustomer');
  if (modal) {
    modal.remove();
  }
}

async function executeSaveEditCustomer(e, customerId) {
  e.preventDefault();

  const connected = document.getElementById('editSingleConnected').value;
  const contacted = document.getElementById('editSingleContacted').value;
  const prospect = document.getElementById('editSingleProspect').value;
  const spk = document.getElementById('editSingleSpk').value;
  const status = document.getElementById('editSingleStatus').value;
  const sales_fu_status = document.getElementById('editSingleSalesFuStatus').value;
  const remarks = document.getElementById('editSingleRemarks').value;
  const assigned_sales_id = document.getElementById('editSingleSalesPic')?.value || 'ignore';
  const assigned_spv = document.getElementById('editSingleSpvSelect')?.value || 'ignore';
  const notes = document.getElementById('editSingleNotes').value;

  const scopeEl = document.querySelector('input[name="editCustomerScope"]:checked');
  const scope = scopeEl ? scopeEl.value : 'single';

  const c = masterState.customers.find(x => String(x.id) === String(customerId));
  const rawName = (c?.name || '').trim();
  let companyKeyword = rawName;
  if (/^(PT|CV|UD|TOKO|YAYASAN|KOPERASI)\.?\s+/i.test(rawName)) {
    const parts = rawName.split(/\s+/);
    companyKeyword = parts.slice(0, 2).join(' ');
  }

  const payload = {
    scope: scope,
    id: customerId,
    company_name: companyKeyword,
    search: (masterState.filters.search || '').trim(),
    connected: connected,
    contacted: contacted,
    prospect: prospect,
    spk: spk,
    status: status,
    sales_fu_status: sales_fu_status,
    remarks: remarks,
    assigned_sales_id: assigned_sales_id,
    assigned_spv: assigned_spv,
    notes: notes
  };

  try {
    const res = await fetch('/api/api_followup.php?action=batch_update_customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      closeEditSingleCustomerModal();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Perubahan Berhasil Disimpan!', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal Menyimpan', data.message || 'Gagal memperbarui data', 'error');
      } else {
        alert(data.message || 'Gagal memperbarui data');
      }
    }
  } catch (err) {
    console.error('Error saving customer edits', err);
  }
}

// -------------------------------------------------------------
// SMART DECISION HANDLER FOR SINGLE EDIT MODAL
// -------------------------------------------------------------
function handleSingleModalTamChange(field) {
  const elConnected = document.getElementById('editSingleConnected');
  const elContacted = document.getElementById('editSingleContacted');
  const elProspect = document.getElementById('editSingleProspect');
  const elSpk = document.getElementById('editSingleSpk');
  const elRemarks = document.getElementById('editSingleRemarks');
  const elStatus = document.getElementById('editSingleStatus');
  const elSalesFuStatus = document.getElementById('editSingleSalesFuStatus');

  if (!elConnected || !elContacted || !elProspect || !elSpk) return;

  const connectedVal = elConnected.value;
  const contactedVal = elContacted.value;
  const prospectVal = elProspect.value;
  const spkVal = elSpk.value;

  if (field === 'connected') {
    if (connectedVal === 'FALSE') {
      // 1. Connected TIDAK -> TIDAK SEMUA & Customer tidak aktif
      elContacted.value = 'FALSE';
      elProspect.value = 'FALSE';
      elSpk.value = 'FALSE';
      if (elRemarks) elRemarks.value = 'Customer tidak aktif';
      if (elStatus) elStatus.value = 'Tidak Tertarik';
      if (elSalesFuStatus) elSalesFuStatus.value = 'Closed';
    } else if (connectedVal === 'TRUE') {
      if (elRemarks && elRemarks.value === 'Customer tidak aktif') {
        elRemarks.value = 'Menunggu respon';
      }
    }
  } else if (field === 'contacted') {
    if (contactedVal === 'FALSE') {
      // 2. Connected IYA tapi Contacted TIDAK -> Customer tidak diangkat
      elConnected.value = 'TRUE';
      elProspect.value = 'FALSE';
      elSpk.value = 'FALSE';
      if (elRemarks) elRemarks.value = 'Customer tidak diangkat';
      if (elStatus) elStatus.value = 'Menunggu Respon';
    } else if (contactedVal === 'TRUE') {
      elConnected.value = 'TRUE';
      if (elRemarks && (elRemarks.value === 'Customer tidak aktif' || elRemarks.value === 'Customer tidak diangkat')) {
        elRemarks.value = 'Menunggu respon';
      }
    }
  } else if (field === 'prospect') {
    if (prospectVal === 'FALSE') {
      // 3. Prospek TIDAK -> Customer menolak & SPK TIDAK
      elConnected.value = 'TRUE';
      elContacted.value = 'TRUE';
      elSpk.value = 'FALSE';
      if (elRemarks) elRemarks.value = 'Customer menolak';
      if (elStatus) elStatus.value = 'Tidak Tertarik';
      if (elSalesFuStatus) elSalesFuStatus.value = 'Closed';
    } else if (prospectVal === 'TRUE') {
      // 4. Prospek IYA -> Customer tertarik & Connected/Contacted IYA
      elConnected.value = 'TRUE';
      elContacted.value = 'TRUE';
      if (elSpk.value !== 'TRUE') {
        if (elRemarks) elRemarks.value = 'Customer tertarik';
        if (elStatus) elStatus.value = 'Tertarik / Jadwal Servis';
        if (elSalesFuStatus) elSalesFuStatus.value = 'Open';
      }
    }
  } else if (field === 'spk') {
    if (spkVal === 'TRUE') {
      // 5. SPK IYA (Semuanya IYA) -> SPK berhasil
      elConnected.value = 'TRUE';
      elContacted.value = 'TRUE';
      elProspect.value = 'TRUE';
      if (elRemarks) elRemarks.value = 'SPK berhasil';
      if (elStatus) elStatus.value = 'Deal / Selesai';
      if (elSalesFuStatus) elSalesFuStatus.value = 'Closed';
    } else if (spkVal === 'FALSE') {
      if (elProspect.value === 'TRUE') {
        if (elRemarks) elRemarks.value = 'Customer tertarik';
        if (elStatus) elStatus.value = 'Tertarik / Jadwal Servis';
        if (elSalesFuStatus) elSalesFuStatus.value = 'Open';
      } else {
        if (elRemarks) elRemarks.value = 'Menunggu respon';
      }
    }
  }
}

// -------------------------------------------------------------
// SMART DECISION HANDLER FOR BATCH EDIT MODAL
// -------------------------------------------------------------
function handleBatchModalTamChange(field) {
  const elConnected = document.getElementById('batchConnected');
  const elContacted = document.getElementById('batchContacted');
  const elProspect = document.getElementById('batchProspect');
  const elSpk = document.getElementById('batchSpk');
  const elRemarks = document.getElementById('batchRemarks');
  const elStatus = document.getElementById('batchStatus');
  const elSalesFuStatus = document.getElementById('batchSalesFuStatus');

  if (!elConnected || !elContacted || !elProspect || !elSpk) return;

  const connectedVal = elConnected.value;
  const contactedVal = elContacted.value;
  const prospectVal = elProspect.value;
  const spkVal = elSpk.value;

  if (field === 'connected' && connectedVal === 'FALSE') {
    elContacted.value = 'FALSE';
    elProspect.value = 'FALSE';
    elSpk.value = 'FALSE';
    if (elRemarks) elRemarks.value = 'Customer tidak aktif';
    if (elStatus) elStatus.value = 'Tidak Tertarik';
    if (elSalesFuStatus) elSalesFuStatus.value = 'Closed';
  } else if (field === 'contacted' && contactedVal === 'FALSE') {
    if (elConnected.value !== 'ignore') elConnected.value = 'TRUE';
    elProspect.value = 'FALSE';
    elSpk.value = 'FALSE';
    if (elRemarks) elRemarks.value = 'Customer tidak diangkat';
    if (elStatus) elStatus.value = 'Menunggu Respon';
  } else if (field === 'prospect' && prospectVal === 'FALSE') {
    if (elConnected.value !== 'ignore') elConnected.value = 'TRUE';
    if (elContacted.value !== 'ignore') elContacted.value = 'TRUE';
    elSpk.value = 'FALSE';
    if (elRemarks) elRemarks.value = 'Customer menolak';
    if (elStatus) elStatus.value = 'Tidak Tertarik';
    if (elSalesFuStatus) elSalesFuStatus.value = 'Closed';
  } else if (field === 'prospect' && prospectVal === 'TRUE') {
    if (elConnected.value !== 'ignore') elConnected.value = 'TRUE';
    if (elContacted.value !== 'ignore') elContacted.value = 'TRUE';
    if (elSpk.value !== 'TRUE') {
      if (elRemarks) elRemarks.value = 'Customer tertarik';
      if (elStatus) elStatus.value = 'Tertarik / Jadwal Servis';
      if (elSalesFuStatus) elSalesFuStatus.value = 'Open';
    }
  } else if (field === 'spk' && spkVal === 'TRUE') {
    if (elConnected.value !== 'ignore') elConnected.value = 'TRUE';
    if (elContacted.value !== 'ignore') elContacted.value = 'TRUE';
    if (elProspect.value !== 'ignore') elProspect.value = 'TRUE';
    if (elRemarks) elRemarks.value = 'SPK berhasil';
    if (elStatus) elStatus.value = 'Deal / Selesai';
    if (elSalesFuStatus) elSalesFuStatus.value = 'Closed';
  }
}

// =============================================================
// MODAL UBAH STATUS / DATA MASSAL (BATCH UPDATE CRM)
// =============================================================
function openBatchEditModal(initialScope = null) {
  const selectedCount = masterState.selectedIds.length;
  const currentSearch = (masterState.filters.search || '').trim();
  const searchCount = masterState.customers.length;

  let defaultScope = 'search';
  if (initialScope === 'selected' || selectedCount > 0) {
    defaultScope = 'selected';
  } else if (currentSearch) {
    defaultScope = 'search';
  } else {
    defaultScope = 'company_name';
  }

  if (document.getElementById('modalBatchEditMaster')) {
    document.getElementById('modalBatchEditMaster').remove();
  }

  const html = `
    <div class="modal-overlay active" id="modalBatchEditMaster" style="display:flex; position:fixed; inset:0; z-index:99999; background:rgba(15,23,42,0.7); backdrop-filter:blur(4px); align-items:center; justify-content:center;" onclick="closeBatchEditModal()">
      <div class="modal-content" style="max-width:720px; width:95%; border-radius:18px; padding:24px; max-height:92vh; overflow-y:auto;" onclick="event.stopPropagation()">
        
        <!-- Header -->
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
              <i class="fa-solid fa-layer-group"></i> Batch Data Update Manager
            </div>
            <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">Ubah Data & Respon Massal</h3>
            <p style="font-size:12px; color:#64748b; margin:3px 0 0 0;">Perbarui status Connected, Contacted, Prospect, SPK, atau Sales PIC sekaligus untuk banyak data atau 1 perusahaan.</p>
          </div>
          <button class="btn-close-modal" onclick="closeBatchEditModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <form id="formBatchEditMaster" onsubmit="executeBatchUpdateMaster(event)">
          
          <!-- 1. PILIH CAKUPAN / TARGET DATA -->
          <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:14px 16px; margin-bottom:16px;">
            <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:8px; letter-spacing:0.5px;">
              <i class="fa-solid fa-crosshairs" style="color:#d7123a;"></i> 1. Tentukan Data yang Ingin Diubah:
            </div>

            <div style="display:flex; flex-direction:column; gap:8px;">
              <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; color:#0f172a; cursor:pointer; background:#ffffff; padding:10px 12px; border-radius:10px; border:1.5px solid #e2e8f0;">
                <input type="radio" name="batchScopeChoice" value="selected" ${defaultScope === 'selected' ? 'checked' : ''} style="accent-color:#d7123a; width:16px; height:16px;">
                <div>
                  <strong>Data yang Sedang Dicentang (${selectedCount} Customer)</strong>
                  <span style="font-size:11px; color:#64748b; display:block;">Hanya ubah ${selectedCount} data yang Anda centang pada tabel.</span>
                </div>
              </label>

              <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; color:#0f172a; cursor:pointer; background:#ffffff; padding:10px 12px; border-radius:10px; border:1.5px solid #e2e8f0;">
                <input type="radio" name="batchScopeChoice" value="search" ${defaultScope === 'search' ? 'checked' : ''} style="accent-color:#d7123a; width:16px; height:16px;">
                <div style="flex:1;">
                  <strong>Semua Data Hasil Pencarian Saat Ini (${searchCount} Customer)</strong>
                  <span style="font-size:11px; color:#64748b; display:block;">Kata kunci: "${escapeHtml(currentSearch || 'Semua Data')}"</span>
                </div>
              </label>

              <label style="display:flex; align-items:center; gap:10px; font-size:12.5px; color:#0f172a; cursor:pointer; background:#ffffff; padding:10px 12px; border-radius:10px; border:1.5px solid #e2e8f0;">
                <input type="radio" name="batchScopeChoice" value="company_name" ${defaultScope === 'company_name' ? 'checked' : ''} style="accent-color:#d7123a; width:16px; height:16px;">
                <div style="flex:1;">
                  <strong>Berdasarkan Nama PT / Perusahaan / Kata Kunci Tertentu</strong>
                  <input type="text" id="batchCustomCompanyName" class="fu-input" placeholder="Ketik nama (contoh: PT Sudeco)..." value="${escapeHtml(currentSearch || '')}" style="font-size:12px; padding:6px 10px; margin-top:6px;" onclick="document.querySelector('input[name=\\'batchScopeChoice\\'][value=\\'company_name\\']').checked = true;">
                </div>
              </label>
            </div>
          </div>

          <!-- 2. PILIH KOLOM YANG INGIN DIUBAH -->
          <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:14px; padding:16px; margin-bottom:18px;">
            <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:10px; letter-spacing:0.5px;">
              <i class="fa-solid fa-pen-ruler" style="color:#2563eb;"></i> 2. Atur Nilai Baru yang Ingin Diterapkan:
            </div>

            <!-- Indikator TAM -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Connected (No. Tersambung):</label>
                <select id="batchConnected" class="fu-select" style="font-size:12px;" onchange="handleBatchModalTamChange('connected')">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="TRUE">✅ YA (Tersambung / Aktif)</option>
                  <option value="FALSE">❌ TIDAK (Tidak Aktif / Salah Nomor)</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Contacted (Ada Respon):</label>
                <select id="batchContacted" class="fu-select" style="font-size:12px;" onchange="handleBatchModalTamChange('contacted')">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="TRUE">✅ YA (Ada Respon / Terkirim)</option>
                  <option value="FALSE">❌ TIDAK (Tidak Diangkat / Centang 1)</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Prospect (Minat Beli / Upgrade):</label>
                <select id="batchProspect" class="fu-select" style="font-size:12px;" onchange="handleBatchModalTamChange('prospect')">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="TRUE">🔥 YA (Tertarik / Janjian / Simulasi)</option>
                  <option value="FALSE">⚪ TIDAK (Belum Tertarik / Menolak)</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">SPK (Closing Transaksi):</label>
                <select id="batchSpk" class="fu-select" style="font-size:12px;" onchange="handleBatchModalTamChange('spk')">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="TRUE">🏆 YA (Closing / SPK)</option>
                  <option value="FALSE">⚪ Belum SPK</option>
                </select>
              </div>
            </div>

            <!-- Status Follow-Up Utama & FU Open/Closed -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Status Follow-Up Utama:</label>
                <select id="batchStatus" class="fu-select" style="font-size:12px;">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="Belum Dihubungi">⚪ Belum Dihubungi</option>
                  <option value="Menunggu Respon">⏳ Menunggu Respon</option>
                  <option value="Tertarik / Jadwal Servis">🔥 Tertarik / Jadwal Servis</option>
                  <option value="Deal / Selesai">🏆 Deal / Selesai</option>
                  <option value="Tidak Tertarik">❌ Tidak Tertarik</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Status FU (Open/Closed):</label>
                <select id="batchSalesFuStatus" class="fu-select" style="font-size:12px;">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="Open">🔵 Open (Masih Berjalan)</option>
                  <option value="Closed">🔴 Closed (Selesai)</option>
                </select>
              </div>
            </div>

            <!-- Remarks & Sales PIC -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Remarks Standar:</label>
                <select id="batchRemarks" class="fu-select" style="font-size:12px;">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="Customer tertarik">Customer tertarik</option>
                  <option value="Customer janjian">Customer janjian</option>
                  <option value="Minta simulasi kredit">Minta simulasi kredit</option>
                  <option value="Janjian test drive">Janjian test drive</option>
                  <option value="SPK berhasil">SPK berhasil</option>
                  <option value="Menunggu respon">Menunggu respon</option>
                  <option value="Customer pending">Customer pending</option>
                  <option value="Customer menolak">Customer menolak</option>
                  <option value="Beli di dealer/merk lain">Beli di dealer/merk lain</option>
                  <option value="Customer tidak aktif">Customer tidak aktif</option>
                  <option value="Customer tidak diangkat">Customer tidak diangkat</option>
                </select>
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Tugaskan ke Sales PIC:</label>
                <select id="batchSalesPic" class="fu-select" style="font-size:12px;">
                  <option value="ignore">-- Jangan Diubah (Tetap) --</option>
                  <option value="unassign">⚠️ Kosongkan (Batal Penugasan Sales)</option>
                  ${masterState.salesList.map(s => `
                    <option value="${s.id}">${escapeHtml(s.name)}</option>
                  `).join('')}
                </select>
              </div>
            </div>

            <!-- Notes -->
            <div>
              <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Catatan / Keterangan Tambahan (Opsional):</label>
              <input type="text" id="batchNotes" class="fu-input" style="font-size:12px;" placeholder="Biarkan kosong jika tidak ingin mengubah catatan...">
            </div>
          </div>

          <div style="display:flex; gap:10px;">
            <button type="submit" class="btn-fu btn-fu-crimson" style="flex:1; justify-content:center; padding:12px; font-size:13.5px;">
              <i class="fa-solid fa-bolt-lightning"></i> Terapkan Perubahan Massal
            </button>
            <button type="button" class="btn-fu btn-fu-secondary" style="padding:12px 20px;" onclick="closeBatchEditModal()">
              Batal
            </button>
          </div>

        </form>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);
}

function closeBatchEditModal() {
  const modal = document.getElementById('modalBatchEditMaster');
  if (modal) {
    modal.remove();
  }
}

async function executeBatchUpdateMaster(e) {
  e.preventDefault();

  const scopeChoice = document.querySelector('input[name="batchScopeChoice"]:checked')?.value || 'selected';
  const customCompanyName = (document.getElementById('batchCustomCompanyName')?.value || '').trim();

  const connected = document.getElementById('batchConnected').value;
  const contacted = document.getElementById('batchContacted').value;
  const prospect = document.getElementById('batchProspect').value;
  const spk = document.getElementById('batchSpk').value;
  const status = document.getElementById('batchStatus').value;
  const sales_fu_status = document.getElementById('batchSalesFuStatus').value;
  const remarks = document.getElementById('batchRemarks').value;
  const assigned_sales_id = document.getElementById('batchSalesPic').value;
  const notes = (document.getElementById('batchNotes').value || '').trim();

  // Validate at least one field is selected for update
  if (connected === 'ignore' && contacted === 'ignore' && prospect === 'ignore' && spk === 'ignore' && status === 'ignore' && sales_fu_status === 'ignore' && remarks === 'ignore' && assigned_sales_id === 'ignore' && notes === '') {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Pilih Data', 'Pilih minimal 1 kolom (Connected, Contacted, Status, Sales, dll.) yang ingin Anda ubah.', 'warning');
    } else {
      alert('Pilih minimal 1 kolom yang ingin Anda ubah.');
    }
    return;
  }

  if (scopeChoice === 'selected' && masterState.selectedIds.length === 0) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Tidak Ada Data Dicentang', 'Silakan centang data customer pada tabel terlebih dahulu, atau pilih opsi "Semua Data Hasil Pencarian / Nama PT".', 'warning');
    } else {
      alert('Tidak ada data customer yang dicentang.');
    }
    return;
  }

  if (scopeChoice === 'company_name' && !customCompanyName) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Ketik Nama Perusahaan', 'Harap masukkan nama PT/Perusahaan (misal: PT Sudeco) pada kolom yang disediakan.', 'warning');
    } else {
      alert('Harap masukkan nama PT/Perusahaan.');
    }
    return;
  }

  let isConfirmed = false;
  let confirmDesc = '';
  if (scopeChoice === 'selected') {
    confirmDesc = `Ubah data ${masterState.selectedIds.length} customer terpilih?`;
  } else if (scopeChoice === 'company_name') {
    confirmDesc = `Ubah SEMUA data customer yang bernama/mengandung "${customCompanyName}"?`;
  } else {
    confirmDesc = `Ubah SEMUA data hasil pencarian "${masterState.filters.search || 'Semua Data'}"?`;
  }

  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(confirmDesc);
  } else {
    isConfirmed = confirm(confirmDesc);
  }

  if (!isConfirmed) return;

  const payload = {
    scope: scopeChoice,
    customer_ids: masterState.selectedIds,
    company_name: customCompanyName,
    search: (masterState.filters.search || '').trim(),
    connected: connected,
    contacted: contacted,
    prospect: prospect,
    spk: spk,
    status: status,
    sales_fu_status: sales_fu_status,
    remarks: remarks,
    assigned_sales_id: assigned_sales_id,
    assigned_spv: assigned_spv,
    notes: notes || 'ignore'
  };

  try {
    const res = await fetch('/api/api_followup.php?action=batch_update_customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      closeBatchEditModal();
      masterState.selectedIds = [];
      updateBulkActionBar();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Pembaruan Massal Berhasil!', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal', data.message || 'Gagal memperbarui data', 'error');
      } else {
        alert(data.message || 'Gagal memperbarui data');
      }
    }
  } catch (err) {
    console.error('Batch update error', err);
  }
}

// -------------------------------------------------------------
// ANIMATED IMPORT EXCEL MODAL ENGINE
// -------------------------------------------------------------
function handleExcelUpload(input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  const currentSource = masterState.filters.db_source || 'sales';

  // Show Animated Progress Modal with targeted database
  showImportProgressModal(file.name, file.size, currentSource);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('db_source', currentSource);

  // Clear input value so re-selecting same file works
  input.value = '';

  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/api/api_followup_import.php', true);

  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable) {
      const percent = Math.round((e.loaded / e.total) * 40); // 0-40% upload
      updateImportProgress(percent, 'Mengunggah file ke server...', 1);
    }
  };

  xhr.onload = async () => {
    updateImportProgress(70, 'Memindai sheet & kolom data...', 2);
    setTimeout(() => {
      updateImportProgress(90, 'Mengekstrak data kendaraan & validasi...', 3);
    }, 600);

    setTimeout(async () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (res.success) {
          updateImportProgress(100, 'Import Berhasil!', 4, res);
          await initMasterDashboard();
        } else {
          showImportError(res.message || 'Gagal memproses file Excel.');
        }
      } catch (err) {
        showImportError('Terjadi kesalahan saat memproses respon server.');
      }
    }, 1200);
  };

  xhr.onerror = () => {
    showImportError('Koneksi terputus saat mengunggah file.');
  };

  xhr.send(formData);
}

function showImportProgressModal(fileName, fileSize, targetSource = 'sales') {
  let modal = document.getElementById('importProgressModal');
  const sizeMb = fileSize ? (fileSize / (1024 * 1024)).toFixed(2) + ' MB' : '';

  let targetBadge = '';
  if (targetSource === 'radar') {
    targetBadge = `<div style="display:inline-flex; align-items:center; gap:6px; background:#e0f2fe; color:#0284c7; border:1px solid #bae6fd; padding:4px 12px; border-radius:20px; font-size:11.5px; font-weight:800; margin-bottom:12px;"><i class="fa-solid fa-satellite-dish"></i> Target: Database Radar GPS (PKB Excel)</div>`;
  } else if (targetSource === 'sales') {
    targetBadge = `<div style="display:inline-flex; align-items:center; gap:6px; background:#fee2e2; color:#d7123a; border:1px solid #fecaca; padding:4px 12px; border-radius:20px; font-size:11.5px; font-weight:800; margin-bottom:12px;"><i class="fa-solid fa-user-tag"></i> Target: Database Khusus Sales</div>`;
  } else {
    targetBadge = `<div style="display:inline-flex; align-items:center; gap:6px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; padding:4px 12px; border-radius:20px; font-size:11.5px; font-weight:800; margin-bottom:12px;"><i class="fa-solid fa-layer-group"></i> Target: Gabungan / Auto-Detect</div>`;
  }

  if (!modal) {
    const html = `
      <div class="modal-overlay active" id="importProgressModal">
        <div class="import-progress-box" onclick="event.stopPropagation()">

          <!-- Animated Top Icon -->
          <div style="position:relative; width:64px; height:64px; margin:0 auto 12px;">
            <div style="width:64px; height:64px; border-radius:20px; background:linear-gradient(135deg, #fee2e2 0%, #fecaca 100%); color:#d7123a; display:flex; align-items:center; justify-content:center; font-size:28px; box-shadow:0 8px 20px rgba(215,18,58,0.15);">
              <i class="fa-solid fa-file-excel" id="importIconState"></i>
            </div>
            <div id="importSpinner" style="position:absolute; inset:-4px; border:2.5px solid transparent; border-top-color:#d7123a; border-right-color:#d7123a; border-radius:24px; animation:fuSpin 1.2s linear infinite;"></div>
          </div>

          <div id="importTargetBadgeBox">${targetBadge}</div>

          <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0 0 4px 0;" id="importTitle">Memproses File Data...</h3>
          <p style="font-size:12px; color:#64748b; margin:0 0 16px 0;" id="importSub">${fileName} ${sizeMb ? `(${sizeMb})` : ''}</p>

          <div class="progress-track">
            <div class="progress-bar-fill" id="importProgressBar" style="width:15%;"></div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; margin-bottom:16px;">
            <span style="font-size:11.5px; font-weight:800; color:#d7123a;" id="importPercentText">15% - Mengunggah File</span>
            <span style="font-size:10.5px; color:#94a3b8; font-family:monospace;" id="importTimeStatus">Memproses...</span>
          </div>

          <div style="text-align:left; margin-bottom:16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:10px 14px;" id="importChecklist">
            <div class="import-step-item active" id="step1"><i class="fa-solid fa-cloud-arrow-up"></i> 1. Mengunggah File ke Server</div>
            <div class="import-step-item" id="step2"><i class="fa-solid fa-table-list"></i> 2. Pindai Kolom & Klaster Data</div>
            <div class="import-step-item" id="step3"><i class="fa-solid fa-car"></i> 3. Ekstraksi Kontak & Validasi Database</div>
            <div class="import-step-item" id="step4"><i class="fa-solid fa-database"></i> 4. Simpan ke Database CRM SFT (Isolasi Terjaga)</div>
          </div>

          <div id="importResultBox" style="display:none; background:#f0fdf4; border:1.5px solid #86efac; border-radius:12px; padding:14px; font-size:12.5px; color:#15803d; margin-bottom:16px; text-align:left;">
          </div>

          <button class="btn-fu btn-fu-navy" id="btnFinishImport" style="display:none; width:100%; justify-content:center; padding:12px;" onclick="closeImportModal()">
            <i class="fa-solid fa-check"></i> Selesai &amp; Lihat Database
          </button>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  } else {
    modal.classList.add('active');
    const badgeBox = document.getElementById('importTargetBadgeBox');
    if (badgeBox) badgeBox.innerHTML = targetBadge;
    document.getElementById('importTitle').textContent = 'Memproses File Data...';
    document.getElementById('importSub').textContent = `${fileName} ${sizeMb ? `(${sizeMb})` : ''}`;
    document.getElementById('importProgressBar').style.width = '15%';
    document.getElementById('importProgressBar').style.background = 'linear-gradient(90deg, #d7123a 0%, #f43f5e 50%, #10b981 100%)';
    document.getElementById('importPercentText').textContent = '15% - Mengunggah File';
    document.getElementById('importResultBox').style.display = 'none';
    document.getElementById('btnFinishImport').style.display = 'none';
    document.getElementById('importSpinner').style.display = 'block';
  }
}

function updateImportProgress(percent, statusText, stepNumber, resultData = null) {
  const bar = document.getElementById('importProgressBar');
  const txt = document.getElementById('importPercentText');
  if (bar) bar.style.width = `${percent}%`;
  if (txt) txt.textContent = `${percent}% - ${statusText}`;

  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById(`step${i}`);
    if (el) {
      if (i < stepNumber) {
        el.className = 'import-step-item done';
        el.innerHTML = el.innerHTML.replace(/fa-[a-z-]+/, 'fa-circle-check');
      } else if (i === stepNumber) {
        el.className = 'import-step-item active';
      } else {
        el.className = 'import-step-item';
      }
    }
  }

  if (resultData && percent === 100) {
    const spinner = document.getElementById('importSpinner');
    if (spinner) spinner.style.display = 'none';

    const icon = document.getElementById('importIconState');
    if (icon) {
      icon.className = 'fa-solid fa-circle-check';
      icon.parentElement.style.background = 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)';
      icon.parentElement.style.color = '#15803d';
    }

    const resBox = document.getElementById('importResultBox');
    if (resBox) {
      resBox.style.display = 'block';
      const targetLabel = resultData.target_name || (resultData.target_db === 'radar' ? 'Database Radar GPS' : 'Database Khusus Sales');
      resBox.innerHTML = `
        <div style="font-weight:800; font-size:13.5px; color:#14532d; display:flex; align-items:center; gap:6px;">
          <i class="fa-solid fa-circle-check" style="font-size:16px;"></i> ${resultData.message}
        </div>
        <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:8px; font-size:11.5px; color:#334155;">
          <span style="background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:3px 8px;">Target: <strong>${targetLabel}</strong></span>
          <span style="background:#ffffff; border:1px solid #86efac; color:#15803d; border-radius:6px; padding:3px 8px;">Baru: <strong>+${resultData.inserted || 0}</strong></span>
          <span style="background:#ffffff; border:1px solid #bfdbfe; color:#1d4ed8; border-radius:6px; padding:3px 8px;">Total: <strong>${resultData.total || resultData.inserted || 0} Data</strong></span>
        </div>
      `;
    }
    const btn = document.getElementById('btnFinishImport');
    if (btn) btn.style.display = 'flex';
  }
}

function showImportError(msg) {
  const spinner = document.getElementById('importSpinner');
  if (spinner) spinner.style.display = 'none';

  const icon = document.getElementById('importIconState');
  if (icon) {
    icon.className = 'fa-solid fa-triangle-exclamation';
    icon.parentElement.style.background = 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)';
    icon.parentElement.style.color = '#ef4444';
  }

  document.getElementById('importTitle').textContent = 'Gagal Memproses File';
  document.getElementById('importProgressBar').style.background = '#ef4444';
  document.getElementById('importPercentText').textContent = msg;

  const resBox = document.getElementById('importResultBox');
  if (resBox) {
    resBox.style.display = 'block';
    resBox.style.background = '#fef2f2';
    resBox.style.borderColor = '#fecaca';
    resBox.style.color = '#b91c1c';
    resBox.innerHTML = `<strong>Error:</strong> ${msg}`;
  }

  const btn = document.getElementById('btnFinishImport');
  if (btn) {
    btn.style.display = 'flex';
    btn.textContent = 'Tutup';
  }
}

function closeImportModal() {
  document.getElementById('importProgressModal')?.classList.remove('active');
}

// -------------------------------------------------------------
// DIRECT WHATSAPP MODAL IN MASTER PANEL
// -------------------------------------------------------------
let masterActiveCustWA = null;

async function openWhatsAppDirect(customerId) {
  const cust = masterState.customers.find(c => c.id === customerId);
  if (!cust) return;
  masterActiveCustWA = cust;

  if (!document.getElementById('masterWhatsAppModal')) {
    const html = `
      <div class="modal-overlay" id="masterWhatsAppModal" onclick="closeMasterWAModal()">
        <div class="modal-content" style="max-width:580px; border-radius:var(--fu-radius-lg); padding:22px;" onclick="event.stopPropagation()">
          <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:12px; margin-bottom:14px;">
            <h3 style="display:flex; align-items:center; gap:8px; color:#059669; font-size:16px; font-weight:800; margin:0;">
              <i class="fa-brands fa-whatsapp" style="font-size:22px;"></i> Direct WhatsApp Follow-Up
            </h3>
            <button class="btn-close-modal" onclick="closeMasterWAModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div style="background:linear-gradient(135deg, #0d1b3e 0%, #16305f 100%); color:#fff; border-radius:14px; padding:14px 16px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:15px;" id="mWaCustName">-</strong>
              <span style="font-family:monospace; color:#6ee7b7; font-weight:800; font-size:13px;" id="mWaCustPhone">-</span>
            </div>
            <div style="font-size:12px; color:rgba(255,255,255,0.9); margin-top:4px;" id="mWaCustCar">-</div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label style="font-size:12px; font-weight:800; color:#0f172a; margin:0;">Pilih Template WhatsApp:</label>
              <button type="button" class="btn-fu btn-fu-secondary" style="padding:2px 8px; font-size:11px; border-radius:6px;" onclick="openTemplateManagerModal()">
                <i class="fa-solid fa-sliders"></i> Kelola Template
              </button>
            </div>
            <select class="form-control" id="mWaTemplateSelect" style="font-size:12.5px; font-weight:600; border-radius:10px;" onchange="handleMasterTemplateSelectChange(this.value)">
            </select>
          </div>

          <div class="wa-chat-preview">
            <div class="wa-bubble-sent" id="mWaLiveBubble">-</div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Isi Pesan WhatsApp:</label>
            <textarea class="form-control" id="mWaMessageText" rows="5" style="font-size:12.5px; line-height:1.5; font-family:inherit; border-radius:10px;" oninput="updateMasterLiveBubble(this.value)"></textarea>
          </div>

          <button class="btn-wa-action" style="padding:14px;" onclick="executeMasterSendWA()">
            <i class="fa-brands fa-whatsapp" style="font-size:20px;"></i> Buka WhatsApp &amp; Kirim
          </button>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  }

  document.getElementById('mWaCustName').textContent = cust.name;
  document.getElementById('mWaCustPhone').textContent = `+${cust.phone}`;

  const lastCarClean = (cust.last_car_model && cust.last_car_model !== '-' && cust.last_car_model !== 'NO DATA') ? cust.last_car_model : '';
  const targetCarClean = cust.recommended_model || cust.car_model || '-';

  document.getElementById('mWaCustCar').innerHTML = `
    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:2px;">
      <span style="background:rgba(255,255,255,0.15); padding:2px 7px; border-radius:6px;">
        <i class="fa-solid fa-car"></i> Mobil Saat Ini: <strong>${lastCarClean || 'Tidak Ada Data'}</strong> ${cust.car_age ? `(${cust.car_age})` : ''}
      </span>
      <i class="fa-solid fa-arrow-right" style="font-size:10px; opacity:0.8;"></i>
      <span style="background:rgba(215,18,58,0.3); border:1px solid rgba(215,18,58,0.5); padding:2px 7px; border-radius:6px; font-weight:800;">
        <i class="fa-solid fa-bullseye"></i> Target Upgrade: <strong>${targetCarClean}</strong>
      </span>
      ${cust.district ? `<span style="opacity:0.85;">• Kec. ${cust.district}</span>` : ''}
    </div>
  `;

  const lastUsedTmplId = localStorage.getItem('sft_last_template_id');
  const activeTmplId = renderMasterTemplateDropdownOptions(lastUsedTmplId);

  applyMasterWATemplate(activeTmplId);
  document.getElementById('masterWhatsAppModal').classList.add('active');
}

function renderMasterTemplateDropdownOptions(preferredId = null) {
  const tmplSelect = document.getElementById('mWaTemplateSelect');
  if (!tmplSelect) return null;

  tmplSelect.innerHTML = '';
  const allTemplates = masterState.templates || [];
  const defaultTemplates = allTemplates.filter(t => (t.is_default == 1 || !t.sales_id));
  const customTemplates = allTemplates.filter(t => (t.is_default != 1 && (t.sales_id || t.created_by || t.category === 'kustom')));

  let selectedId = preferredId;
  const exists = allTemplates.some(t => String(t.id) === String(selectedId));
  if (!exists) {
    const def = allTemplates.find(t => t.is_default == 1) || allTemplates[0];
    selectedId = def ? def.id : null;
  }

  if (defaultTemplates.length > 0) {
    const groupStd = document.createElement('optgroup');
    groupStd.label = '📋 Template Standar Toyota';
    defaultTemplates.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.title;
      if (String(t.id) === String(selectedId)) opt.selected = true;
      groupStd.appendChild(opt);
    });
    tmplSelect.appendChild(groupStd);
  }

  if (customTemplates.length > 0) {
    const groupCust = document.createElement('optgroup');
    groupCust.label = '⭐ Template Kustom';
    customTemplates.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `⭐ ${t.title} ${t.created_by ? `(${t.created_by})` : ''}`;
      if (String(t.id) === String(selectedId)) opt.selected = true;
      groupCust.appendChild(opt);
    });
    tmplSelect.appendChild(groupCust);
  }

  return selectedId;
}

function handleMasterTemplateSelectChange(val) {
  localStorage.setItem('sft_last_template_id', val);
  applyMasterWATemplate(val);
}

function closeMasterWAModal() {
  const modal = document.getElementById('masterWhatsAppModal');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

function updateMasterLiveBubble(text) {
  const bubble = document.getElementById('mWaLiveBubble');
  if (!bubble) return;
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  bubble.innerHTML = `${text}\n<div class="wa-bubble-footer"><span>${time}</span> <i class="fa-solid fa-check-double"></i></div>`;
}

async function applyMasterWATemplate(templateId) {
  if (!masterActiveCustWA) return;
  const tmpl = masterState.templates.find(t => String(t.id) === String(templateId));
  if (!tmpl) return;

  localStorage.setItem('sft_last_template_id', templateId);

  try {
    const res = await fetch('/api/api_followup.php?action=format_template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: masterActiveCustWA.id,
        template_id: tmpl.id
      })
    });
    const data = await res.json();
    if (data.success) {
      document.getElementById('mWaMessageText').value = data.formatted_text;
      updateMasterLiveBubble(data.formatted_text);
    }
  } catch (e) {
    const c = masterActiveCustWA;
    const lastCar = (c.last_car_model && c.last_car_model !== '-' && c.last_car_model !== 'NO DATA') ? c.last_car_model : '';
    const recModel = c.recommended_model || c.car_model || 'Toyota Terbaru';
    const carAge = (c.car_age && c.car_age !== '-' && c.car_age !== 'NO DATA') ? c.car_age : '';
    const district = (c.district && c.district !== '-' && c.district !== 'NO DATA') ? c.district : '';
    const plate = (c.plate_number && c.plate_number !== '-' && c.plate_number !== 'NO DATA') ? c.plate_number : '';

    let mobilSaatIniTeks = lastCar ? `*${lastCar}*` : 'mobil Toyota Bpk/Ibu';
    let teksKendaraanLama = lastCar ? ` *${lastCar}*${carAge ? ` (${carAge})` : ''}` : '';
    let tanyaPengalaman = lastCar
      ? `Bagaimana pengalaman berkendara dengan mobil *${lastCar}* Bpk/Ibu selama ini? Apakah semuanya berjalan nyaman dan memuaskan?`
      : `Bagaimana pengalaman berkendara dengan mobil Toyota Bpk/Ibu selama ini? Apakah semuanya berjalan nyaman dan memuaskan?`;
    let teksStnkUnit = lastCar ? ` *${lastCar}*${plate ? ` (*${plate}*)` : ''}` : (plate ? ` (*${plate}*)` : '');
    let teksKecamatan = district ? ` di Kec. ${district}` : '';

    let formatted = tmpl.content
      .replace(/\*?{mobil_saat_ini}\*?/gi, mobilSaatIniTeks)
      .replace(/\*?{kendaraan_terakhir}\*?/gi, mobilSaatIniTeks)
      .replace(/\*?{tipe_mobil}\*?/gi, mobilSaatIniTeks)
      .replace(/\*?{model_rekomendasi}\*?/gi, `*${recModel}*`)
      .replace(/\*?{target_upgrade}\*?/gi, `*${recModel}*`)
      .replace(/{tanya_pengalaman_berkendara}/gi, tanyaPengalaman)
      .replace(/{teks_kendaraan_lama}/gi, teksKendaraanLama)
      .replace(/{teks_mobil_saat_ini}/gi, lastCar ? ` *${lastCar}*` : '')
      .replace(/{teks_stnk_unit}/gi, teksStnkUnit)
      .replace(/{teks_kecamatan}/gi, teksKecamatan)
      .replace(/{nama_customer}/gi, c.name || '')
      .replace(/{usia_kendaraan}/gi, carAge || '3 Tahun')
      .replace(/{cluster}/gi, c.cluster_name || '')
      .replace(/{kecamatan}/gi, district)
      .replace(/{nopol}/gi, plate || '-')
      .replace(/{nama_sales}/gi, 'Sales Tunas Toyota')
      .replace(/{dealer}/gi, 'Tunas Toyota Kiara Condong')
      .replace(/\*{2,}/g, '*');

    document.getElementById('mWaMessageText').value = formatted;
    updateMasterLiveBubble(formatted);
  }
}

function executeMasterSendWA() {
  if (!masterActiveCustWA) return;
  const customerId = masterActiveCustWA.id;
  const msg = document.getElementById('mWaMessageText').value;
  const cleanPhone = masterActiveCustWA.phone.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
  closeMasterWAModal();

  const row = document.getElementById(`masterRow_${customerId}`);
  if (row) {
    row.classList.remove('card-just-followed-up');
    void row.offsetWidth;
    row.classList.add('card-just-followed-up');
    row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => row.classList.remove('card-just-followed-up'), 5000);
  }
}

// -------------------------------------------------------------
// ADD CUSTOMER MODAL
// -------------------------------------------------------------
function openAddCustomerModal() {
  if (!document.getElementById('modalAddCust')) {
    const html = `
      <div class="modal-overlay" id="modalAddCust" onclick="closeAddCustModal()">
        <div class="modal-content" style="max-width:620px; border-radius:var(--fu-radius-lg); padding:24px;" onclick="event.stopPropagation()">
          <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:18px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
                <i class="fa-solid fa-user-plus"></i> Customer Entry
              </div>
              <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">Tambah Customer Baru</h3>
            </div>
            <button class="btn-close-modal" onclick="closeAddCustModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <form onsubmit="handleSaveNewCust(event)">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Nama Customer *</label>
                <input type="text" id="addCustName" required class="fu-input" placeholder="Contoh: Bpk. Hendra Gunawan">
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">No WhatsApp / Telepon *</label>
                <input type="text" id="addCustPhone" required class="fu-input" placeholder="081223344556">
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Model Mobil Target Repurchase *</label>
                <input type="text" id="addCustCar" required class="fu-input" placeholder="Innova Zenix 2.0 V HV">
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Mobil Saat Ini (Latar Belakang)</label>
                <input type="text" id="addCustLastCar" class="fu-input" placeholder="Hiace / Avanza 1.3 G">
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Usia Kendaraan</label>
                <input type="text" id="addCustAge" class="fu-input" placeholder="Contoh: 4.2 Tahun">
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Kecamatan / Domisili</label>
                <input type="text" id="addCustDistrict" class="fu-input" placeholder="Contoh: Buahbatu / Kiara Condong">
              </div>
            </div>

            <div style="margin-bottom:12px;">
              <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">
                <i class="fa-solid fa-map-location-dot" style="color:#d7123a;"></i> Alamat Lengkap / Nama Jalan (Akurat di Radar GPS & Peta Wilayah)
              </label>
              <input type="text" id="addCustAddress" class="fu-input" placeholder="Contoh: Jl. Palem Raya No. 10 / Komp. Buah Batu Regency / Margacinta">
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:18px;">
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Kategori Follow-Up</label>
                <input type="text" id="addCustCategory" class="fu-input" placeholder="Trade-in / Repurchase">
              </div>
              <div>
                <label style="font-size:11.5px; font-weight:800; color:#334155; display:block; margin-bottom:4px;">Tugaskan ke Sales PIC</label>
                <select id="addCustSales" class="fu-select">
                  <option value="">-- Belum Ditugaskan --</option>
                  ${masterState.salesList.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
                </select>
              </div>
            </div>

            <div style="display:flex; gap:10px;">
              <button type="submit" class="btn-fu btn-fu-crimson" style="flex:1; justify-content:center; padding:12px;">
                <i class="fa-solid fa-check"></i> Simpan Customer
              </button>
              <button type="button" class="btn-fu btn-fu-secondary" style="padding:12px 20px;" onclick="closeAddCustModal()">
                Batal
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  }
  document.getElementById('modalAddCust').classList.add('active');
}

function closeAddCustModal() {
  const modal = document.getElementById('modalAddCust');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

async function handleSaveNewCust(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById('addCustName').value,
    phone: document.getElementById('addCustPhone').value,
    car_model: document.getElementById('addCustCar').value,
    last_car_model: document.getElementById('addCustLastCar').value,
    car_age: document.getElementById('addCustAge').value,
    district: document.getElementById('addCustDistrict').value,
    address: document.getElementById('addCustAddress')?.value || '',
    followup_category: document.getElementById('addCustCategory').value || 'Trade-in / Repurchase',
    assigned_sales_id: document.getElementById('addCustSales').value || null
  };

  try {
    const res = await fetch('/api/api_followup.php?action=create_customer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      closeAddCustModal();
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Customer Disimpan!', data.message, 'success');
      } else {
        alert(data.message);
      }
    }
  } catch (err) {
    console.error('Save cust error', err);
  }
}

// -------------------------------------------------------------
// TEMPLATE MANAGER MODAL
// -------------------------------------------------------------
function openTemplateManagerModal() {
  document.getElementById('modalTemplateManager')?.remove();

  const html = `
    <div class="modal-overlay" id="modalTemplateManager" onclick="closeTemplateModal()">
      <div class="modal-content" style="max-width:700px; border-radius:var(--fu-radius-lg); padding:24px; max-height:88vh; overflow-y:auto;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
              <i class="fa-solid fa-comment-dots"></i> Message Library
            </div>
            <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">Template Pesan WhatsApp</h3>
          </div>
          <button class="btn-close-modal" onclick="closeTemplateModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
          <p style="font-size:12px; color:#64748b; margin:0;">
            Daftar template pesan WhatsApp standar Toyota &amp; template kustom yang otomatis disesuaikan variabelnya.
          </p>
          <button class="btn-fu btn-fu-emerald" style="padding:6px 14px; font-size:12px; border-radius:8px;" onclick="closeTemplateModal(); openCustomTemplateModalMaster();">
            <i class="fa-solid fa-plus"></i> + Tambah Template Baru
          </button>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; max-height:420px; overflow-y:auto; padding-right:4px;" id="templateListContainer">
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);

  const container = document.getElementById('templateListContainer');
  let htmlContent = '';
  masterState.templates.forEach(t => {
    const isCustom = (t.is_default != 1 && (t.sales_id || t.created_by || t.category === 'kustom'));
    htmlContent += `
      <div style="background:#f8fafc; border:1.5px solid ${isCustom ? '#86efac' : '#e2e8f0'}; border-radius:14px; padding:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <strong style="font-size:13.5px; color:#0f172a; font-weight:800;">${escapeHtml(t.title)}</strong>
            <span style="font-size:10px; font-weight:800; padding:3px 9px; border-radius:9999px; ${isCustom ? 'background:#dcfce7; color:#15803d;' : 'background:#eff6ff; color:#1d4ed8;'}">
              ${isCustom ? `Kustom (${t.created_by || 'Sales'})` : '🔒 Template Default'}
            </span>
          </div>
          ${isCustom ? `
            <div style="display:flex; gap:6px;">
              <button class="btn-fu btn-fu-secondary" style="padding:3px 8px; font-size:11px; border-radius:6px;" onclick="closeTemplateModal(); openCustomTemplateModalMaster(\`${escapeJs(t.content)}\`, ${t.id}, \`${escapeJs(t.title)}\`, \`${escapeJs(t.category)}\`)">
                <i class="fa-solid fa-pen-to-square"></i> Edit
              </button>
              <button class="btn-fu btn-fu-secondary" style="padding:3px 8px; font-size:11px; border-radius:6px; color:#ef4444 !important; border-color:#fecaca;" onclick="handleMasterDeleteCustomTemplate(${t.id}, \`${escapeJs(t.title)}\`)">
                <i class="fa-solid fa-trash-can"></i> Hapus
              </button>
            </div>
          ` : `
            <span style="font-size:11px; color:#64748b;"><i class="fa-solid fa-lock"></i> Standar Sistem</span>
          `}
        </div>
        <div style="font-size:12px; color:#334155; white-space:pre-wrap; background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; line-height:1.6; font-family:inherit;">${escapeHtml(t.content)}</div>
      </div>
    `;
  });
  container.innerHTML = htmlContent;

  document.getElementById('modalTemplateManager').classList.add('active');
}

function openCustomTemplateModalMaster(initialContent = '', editId = 0, editTitle = '', editCategory = 'promo') {
  document.getElementById('modalMasterCustomTmpl')?.remove();

  const defaultContent = initialContent || `Halo Bpk/Ibu *{nama_customer}*,\n\nSalam hormat dari saya *{nama_sales}* - *{dealer}* 🚗✨\n\n[Tuliskan penawaran promo / follow up spesial Bpk/Ibu di sini]\n\nBoleh saya kirimkan detail lengkapnya Bpk/Ibu? Terima kasih! 🙏`;

  const html = `
    <div class="modal-overlay active show" id="modalMasterCustomTmpl" style="display:flex !important; opacity:1 !important; visibility:visible !important; z-index:10000005 !important; position:fixed !important; top:0 !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:100vh !important; background:rgba(7,13,34,0.78) !important; backdrop-filter:blur(8px) !important; -webkit-backdrop-filter:blur(8px) !important; align-items:center !important; justify-content:center !important; padding:16px !important; box-sizing:border-box !important; pointer-events:auto !important;" onclick="closeCustomTemplateModalMaster()">
      <div class="modal-content" style="max-width:580px; width:100% !important; border-radius:var(--fu-radius-lg, 16px) !important; padding:20px 22px !important; opacity:1 !important; transform:none !important; display:block !important; position:relative !important; z-index:10000006 !important; background:#ffffff !important; box-shadow:0 25px 50px -12px rgba(0,0,0,0.5) !important;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:12px; margin-bottom:14px;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:5px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px; border:1px solid #bfdbfe;">
              <i class="fa-solid fa-star"></i> Template Kustom
            </div>
            <h3 style="font-size:17px; font-weight:900; color:#0d1b3e; margin:0;">
              ${editId ? 'Edit Template WhatsApp' : 'Buat Template WhatsApp Kustom'}
            </h3>
          </div>
          <button class="btn-close-modal" onclick="closeCustomTemplateModalMaster()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <form onsubmit="handleMasterSaveCustomTemplate(event, ${editId})">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
            <div>
              <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Judul Template *</label>
              <input type="text" id="mCustTmplTitle" required class="fu-input" style="font-size:12px; padding:7px 10px;" placeholder="Cth: Promo Flash Sale" value="${escapeHtml(editTitle)}">
            </div>
            <div>
              <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Kategori</label>
              <select id="mCustTmplCategory" class="fu-select" style="font-size:12px; padding:7px 10px;">
                <option value="promo" ${editCategory === 'promo' ? 'selected' : ''}>Promo &amp; Diskon</option>
                <option value="tradein" ${editCategory === 'tradein' ? 'selected' : ''}>Trade-In / Upgrade</option>
                <option value="csat" ${editCategory === 'csat' ? 'selected' : ''}>CSAT &amp; Tanya Kabar</option>
                <option value="servis" ${editCategory === 'servis' ? 'selected' : ''}>Servis &amp; Bengkel</option>
                <option value="stnk" ${editCategory === 'stnk' ? 'selected' : ''}>STNK &amp; Pajak</option>
                <option value="kustom" ${editCategory === 'kustom' ? 'selected' : ''}>Follow Up Kustom</option>
              </select>
            </div>
          </div>

          <!-- Variable Chips Quick Insert Bar -->
          <div style="margin-bottom:8px;">
            <div style="font-size:10.5px; font-weight:700; color:#64748b; margin-bottom:3px;">Klik tag untuk menyisipkan variabel otomatis:</div>
            <div style="display:flex; flex-wrap:wrap; gap:3px;">
              <button type="button" class="variable-chip-btn" style="background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; font-weight:800;" onclick="insertTagToMasterCustomTmpl('{nama_sales}')">{nama_sales}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToMasterCustomTmpl('{nama_customer}')">{nama_customer}</button>
              <button type="button" class="variable-chip-btn" style="background:#ecfdf5; color:#047857; border-color:#a7f3d0; font-weight:800;" onclick="insertTagToMasterCustomTmpl('{mobil_saat_ini}')">{mobil_saat_ini}</button>
              <button type="button" class="variable-chip-btn" style="background:#fff1f2; color:#be123c; border-color:#fecdd3; font-weight:800;" onclick="insertTagToMasterCustomTmpl('{model_rekomendasi}')">{model_rekomendasi}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToMasterCustomTmpl('{usia_kendaraan}')">{usia_kendaraan}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToMasterCustomTmpl('{kecamatan}')">{kecamatan}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToMasterCustomTmpl('{dealer}')">{dealer}</button>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:16px;">
            <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Isi Pesan Template *</label>
            <textarea id="mCustTmplContent" required class="form-control" rows="6" style="font-size:12px; line-height:1.5; font-family:inherit; border-radius:10px;" placeholder="Ketik format pesan WhatsApp...">${escapeHtml(defaultContent)}</textarea>
          </div>

          <div style="display:flex; gap:10px;">
            <button type="submit" class="btn-fu btn-fu-emerald" style="flex:1; justify-content:center; padding:11px 18px; font-size:13px; font-weight:800;">
              <i class="fa-solid fa-floppy-disk"></i> Simpan Template
            </button>
            <button type="button" class="btn-fu btn-fu-secondary" style="padding:11px 18px; font-size:13px;" onclick="closeCustomTemplateModalMaster()">
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
  const m = document.getElementById('modalMasterCustomTmpl');
  if (m) {
    m.classList.add('active', 'show');
    m.style.display = 'flex';
  }
}

function closeCustomTemplateModalMaster() {
  const modal = document.getElementById('modalMasterCustomTmpl');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

function insertTagToMasterCustomTmpl(tag) {
  const textarea = document.getElementById('mCustTmplContent');
  if (!textarea) return;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  textarea.value = text.substring(0, start) + tag + text.substring(end);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + tag.length;
}

async function handleMasterSaveCustomTemplate(e, editId = 0) {
  e.preventDefault();
  const title = (document.getElementById('mCustTmplTitle')?.value || '').trim();
  const category = document.getElementById('mCustTmplCategory')?.value || 'promo';
  const content = (document.getElementById('mCustTmplContent')?.value || '').trim();

  if (!title || !content) {
    alert('Judul dan isi template wajib diisi');
    return;
  }

  try {
    const res = await fetch('/api/api_followup.php?action=save_template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editId,
        title: title,
        category: category,
        content: content,
        created_by: 'SPV/Master'
      })
    });
    const data = await res.json();
    if (data.success) {
      masterState.templates = data.data || [];
      const savedId = data.saved_id;

      closeCustomTemplateModalMaster();

      if (document.getElementById('mWaTemplateSelect')) {
        renderMasterTemplateDropdownOptions(savedId);
        localStorage.setItem('sft_last_template_id', savedId);
        if (masterActiveCustWA) {
          applyMasterWATemplate(savedId);
        }
      }

      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Template Disimpan!', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else {
      alert(data.message || 'Gagal menyimpan template.');
    }
  } catch (err) {
    console.error('Save template error', err);
    alert('Terjadi kesalahan saat menyimpan template.');
  }
}

async function handleMasterDeleteCustomTemplate(id, title) {
  let isConfirmed = false;
  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Apakah Anda yakin ingin menghapus template "${title}"?`);
  } else {
    isConfirmed = confirm(`Hapus template "${title}"?`);
  }
  if (!isConfirmed) return;

  try {
    const res = await fetch('/api/api_followup.php?action=delete_template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id })
    });
    const data = await res.json();
    if (data.success) {
      masterState.templates = data.data || [];

      if (localStorage.getItem('sft_last_template_id') == id) {
        localStorage.removeItem('sft_last_template_id');
      }

      if (document.getElementById('mWaTemplateSelect')) {
        renderMasterTemplateDropdownOptions();
      }

      openTemplateManagerModal();

      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Template Dihapus', data.message, 'success');
      } else {
        alert(data.message);
      }
    } else {
      alert(data.message || 'Gagal menghapus template.');
    }
  } catch (err) {
    console.error('Delete template error', err);
    alert('Terjadi kesalahan saat menghapus template.');
  }
}

function closeTemplateModal() {
  const modal = document.getElementById('modalTemplateManager');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

// -------------------------------------------------------------
// -------------------------------------------------------------
// -------------------------------------------------------------
// GOOGLE SHEET SYNC MODAL (2-WAY SYNC)
// -------------------------------------------------------------
async function openSyncSettingsModal() {
  let defaultSheetUrl = localStorage.getItem('sft_google_sheet_url') || 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit?gid=622548953#gid=622548953';
  if (!defaultSheetUrl.includes('gid=622548953')) {
    defaultSheetUrl = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit?gid=622548953#gid=622548953';
    localStorage.setItem('sft_google_sheet_url', defaultSheetUrl);
  }
  let defaultScriptUrl = localStorage.getItem('sft_apps_script_url') || 'https://script.google.com/macros/s/AKfycbwIJPz6HNdNIrpNMnGNGS4c5Ojr0mLKoSTx9_fDTMVxmWey6OdGoMHXOxdA5sjvx_-v0w/exec';

  try {
    const res = await fetch('/api/api_followup_sync.php?action=get_settings');
    const data = await res.json();
    if (data.success && data.settings) {
      if (data.settings.google_sheet_url) {
        defaultSheetUrl = data.settings.google_sheet_url;
        localStorage.setItem('sft_google_sheet_url', defaultSheetUrl);
      }
      if (data.settings.google_apps_script_url) {
        defaultScriptUrl = data.settings.google_apps_script_url;
        localStorage.setItem('sft_apps_script_url', defaultScriptUrl);
      }
    }
  } catch (e) {
    console.error('Error fetching sync settings', e);
  }

  if (document.getElementById('modalSyncSettings')) {
    document.getElementById('modalSyncSettings').remove();
  }

  const html = `
    <div class="modal-overlay" id="modalSyncSettings" onclick="closeSyncModal()">
      <div class="modal-content" style="max-width:620px; border-radius:var(--fu-radius-lg); padding:26px;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
              <i class="fa-solid fa-arrows-rotate"></i> 2-Way Cloud Sync Engine
            </div>
            <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">Sinkronisasi 2 Arah Google Spreadsheet</h3>
          </div>
          <button class="btn-close-modal" onclick="closeSyncModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:12px; padding:12px 14px; font-size:12px; color:#15803d; margin-bottom:16px; display:flex; align-items:flex-start; gap:8px;">
          <i class="fa-solid fa-circle-info" style="margin-top:2px;"></i>
          <span>Hubungkan database CRM SFT dengan Google Spreadsheet agar data customer ditarik otomatis dan hasil respon follow-up sales langsung terkirim balik ke spreadsheet secara realtime.</span>
        </div>

        <!-- 1. URL SPREADSHEET (PULL DATA) -->
        <div style="margin-bottom:14px;">
          <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:6px; display:block;">
            1. URL Google Spreadsheet (Tarik Database Customer):
          </label>
          <div class="fu-input-with-icon">
            <i class="fa-solid fa-table"></i>
            <input type="url" id="inputGoogleSheetUrl" class="fu-input" placeholder="https://docs.google.com/spreadsheets/d/.../edit" style="font-size:12px;" value="${defaultSheetUrl}">
          </div>
          <div style="font-size:11px; color:#64748b; margin-top:3px;">
            Pastikan akses spreadsheet disetel ke: <em>"Anyone with the link can view"</em>.
          </div>
        </div>

        <!-- 2. URL APPS SCRIPT WEBHOOK (PUSH DATA) -->
        <div style="margin-bottom:20px;">
          <label style="font-size:12px; font-weight:800; color:#0f172a; margin-bottom:6px; display:block;">
            2. URL Webhook Google Apps Script (Kirim Update Sales ke Sheet):
          </label>
          <div class="fu-input-with-icon">
            <i class="fa-solid fa-code"></i>
            <input type="url" id="inputGoogleAppsScriptUrl" class="fu-input" placeholder="https://script.google.com/macros/s/.../exec" style="font-size:12px;" value="${defaultScriptUrl}">
          </div>
          <div style="font-size:11px; color:#64748b; margin-top:3px;">
            URL Web App yang didapat setelah melakukan Deploy Google Apps Script (*berakhiran /exec*).
          </div>
        </div>

        <div style="display:flex; gap:10px;">
          <button class="btn-fu btn-fu-emerald" style="flex:1; justify-content:center; padding:12px 20px; font-size:13px;" onclick="executePullGoogleSheet()">
            <i class="fa-solid fa-cloud-arrow-down"></i> Simpan &amp; Tarik Data Sekarang
          </button>
          <button class="btn-fu btn-fu-secondary" style="padding:12px 20px; font-size:13px;" onclick="closeSyncModal()">
            Tutup
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
  document.getElementById('modalSyncSettings').classList.add('active');
}

function closeSyncModal() {
  const modal = document.getElementById('modalSyncSettings');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

// =============================================================
// ULTRA-PREMIUM MODERN LOADER ENGINE
// =============================================================
function showModernOperationLoader({
  tag = 'SMART ENGINE',
  tagColor = 'red',
  icon = 'fa-solid fa-bolt-lightning',
  theme = 'red-theme',
  title = 'Memproses Data...',
  subtitle = 'Mohon tunggu beberapa saat...',
  statusText = 'Sedang memproses...',
  percent = 65,
  barColor = 'red'
}) {
  closeModernOperationLoader();

  const html = `
    <div class="fu-loader-overlay" id="modernOperationLoader" onclick="event.stopPropagation()">
      <div class="fu-loader-card">

        <!-- Center Animated Pulse Icon -->
        <div class="fu-loader-icon-wrap">
          <div class="fu-loader-ring-outer"></div>
          <div class="fu-loader-ring-pulse"></div>
          <div class="fu-loader-icon-center ${theme}">
            <i class="${icon}"></i>
          </div>
        </div>

        <div class="fu-loader-tag ${tagColor}">
          <i class="fa-solid fa-circle-notch fa-spin"></i> ${tag}
        </div>

        <h3 class="fu-loader-title">${title}</h3>
        <p class="fu-loader-subtitle">${subtitle}</p>

        <!-- Progress Track & Shimmer -->
        <div class="fu-loader-track">
          <div class="fu-loader-bar ${barColor}" id="modernLoaderBar" style="width:${percent}%;"></div>
        </div>

        <div class="fu-loader-status-row">
          <span style="display:inline-flex; align-items:center; gap:5px; color:#0f172a;" id="modernLoaderStatus">
            ${statusText} <span class="fu-loader-dots"></span>
          </span>
          <span style="color:#d7123a; font-weight:800; font-family:monospace;" id="modernLoaderPercent">${percent}%</span>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);
}

function updateModernOperationLoader(percent, statusText) {
  const bar = document.getElementById('modernLoaderBar');
  const txt = document.getElementById('modernLoaderStatus');
  const pct = document.getElementById('modernLoaderPercent');
  if (bar) bar.style.width = `${percent}%`;
  if (txt) txt.innerHTML = `${statusText} <span class="fu-loader-dots"></span>`;
  if (pct) pct.textContent = `${percent}%`;
}

function closeModernOperationLoader() {
  const el = document.getElementById('modernOperationLoader');
  if (el) {
    el.style.opacity = '0';
    el.style.transform = 'scale(0.95)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(() => el.remove(), 200);
  }
}

async function executePullGoogleSheet() {
  const sheetUrl = document.getElementById('inputGoogleSheetUrl')?.value?.trim() || '';
  const scriptUrl = document.getElementById('inputGoogleAppsScriptUrl')?.value?.trim() || '';

  if (!sheetUrl) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Perhatian', 'Harap masukkan URL Google Spreadsheet terlebih dahulu.', 'warning');
    } else {
      alert('Harap masukkan URL Google Spreadsheet terlebih dahulu.');
    }
    return;
  }

  // 1. Save to client cache so it always remembers
  localStorage.setItem('sft_google_sheet_url', sheetUrl);
  localStorage.setItem('sft_apps_script_url', scriptUrl);

  // 2. Immediately close and destroy the settings modal
  closeSyncModal();

  // 3. Show Ultra-Modern Cloud Sync Loader
  showModernOperationLoader({
    tag: '2-Way Cloud Sync Engine',
    tagColor: 'emerald',
    icon: 'fa-solid fa-arrows-rotate fa-spin',
    theme: 'emerald-theme',
    title: 'Menghubungkan Google Sheet...',
    subtitle: 'Sedang mengunduh dan menyelaraskan database prospek customer ke CRM SFT.',
    statusText: 'Menghubungkan ke Google Sheets API',
    percent: 45,
    barColor: 'emerald'
  });

  // 4. Save settings first to database
  try {
    await fetch('/api/api_followup_sync.php?action=save_settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        google_sheet_url: sheetUrl,
        google_apps_script_url: scriptUrl
      })
    });
  } catch (e) {
    console.error('Save sync settings error', e);
  }

  try {
    updateModernOperationLoader(75, 'Mengekstrak data prospek & memperbarui database');

    const res = await fetch('/api/api_followup_sync.php?action=pull_sheet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ google_sheet_url: sheetUrl, manual: true, force: true })
    });
    const data = await res.json();

    updateModernOperationLoader(100, 'Sinkronisasi Selesai');
    setTimeout(() => {
      closeModernOperationLoader();
    }, 400);

    if (data && data.success) {
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') {
        const insertMsg = data.inserted ? `\n\n+${data.inserted} Data Customer Baru Ditambahkan & Disimpan ke Database.` : '';
        showCustomAlert('Sinkronisasi Berhasil!', `${data.message || 'Sinkronisasi Google Spreadsheet berhasil diproses.'}${insertMsg}`, 'success');
      } else {
        alert(data.message || 'Sinkronisasi Google Spreadsheet berhasil!');
      }
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal Sinkronisasi', data?.message || 'Gagal mengambil data dari Google Spreadsheet.', 'danger');
      } else {
        alert(data?.message || 'Gagal mengambil data dari Google Spreadsheet.');
      }
    }
  } catch (e) {
    closeModernOperationLoader();
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Koneksi Terputus', 'Terjadi kesalahan koneksi saat menghubungi server.', 'danger');
    } else {
      alert('Terjadi kesalahan koneksi saat menghubungi server.');
    }
  }
}

// -------------------------------------------------------------
// DELETION LOGIC (SINGLE, BULK, RESET) WITH CUSTOM ALERT
// -------------------------------------------------------------
async function confirmDeleteCustomer(id, name) {
  let isConfirmed = false;
  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Apakah Anda yakin ingin menghapus data customer "${name}" secara permanen dari database?`);
  } else {
    isConfirmed = confirm(`Yakin ingin menghapus customer "${name}"?`);
  }

  if (isConfirmed) {
    await executeDeleteCustomer(id);
  }
}

async function executeDeleteCustomer(id) {
  try {
    const res = await fetch('/api/api_followup.php?action=delete_customer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    const data = await res.json();
    if (data.success) {
      masterState.selectedIds = masterState.selectedIds.filter(x => x !== id);
      updateBulkActionBar();

      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Customer Dihapus!', data.message, 'success');
      } else {
        alert(data.message);
      }
      await initMasterDashboard();
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal Menghapus', data.message || 'Gagal menghapus customer.', 'danger');
      } else {
        alert(data.message);
      }
    }
  } catch (e) {
    console.error('Delete customer error', e);
  }
}

async function confirmBulkDelete() {
  if (masterState.selectedIds.length === 0) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Pilih Data', 'Silakan centang minimal 1 customer untuk dihapus.', 'warning');
    } else {
      alert('Pilih minimal 1 customer untuk dihapus.');
    }
    return;
  }

  const count = masterState.selectedIds.length;
  let isConfirmed = false;
  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`PERINGATAN: Anda akan menghapus ${count} data customer terpilih secara massal. Tindakan ini tidak dapat dibatalkan. Lanjutkan?`);
  } else {
    isConfirmed = confirm(`Hapus ${count} customer terpilih?`);
  }

  if (!isConfirmed) return;

  try {
    const res = await fetch('/api/api_followup.php?action=bulk_delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_ids: masterState.selectedIds })
    });
    const data = await res.json();
    if (data.success) {
      masterState.selectedIds = [];
      updateBulkActionBar();

      const theadCheckboxes = document.querySelectorAll('.followup-table thead input[type="checkbox"]');
      theadCheckboxes.forEach(cb => cb.checked = false);

      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Data Berhasil Dihapus!', data.message, 'success');
      } else {
        alert(data.message);
      }
      await initMasterDashboard();
    }
  } catch (e) {
    console.error('Bulk delete error', e);
  }
}

function openResetDatabaseModal() {
  const currentSource = (masterState && masterState.filters && masterState.filters.db_source) ? masterState.filters.db_source : 'sales';
  document.getElementById('modalResetDb')?.remove();

  const isSales = currentSource === 'sales';
  const isRadar = currentSource === 'radar';
  const isAll = currentSource === 'all';

  const modalHtml = `
    <div class="modal-overlay active show" id="modalResetDb" onclick="closeResetDbModal()" style="display:flex !important; opacity:1 !important; visibility:visible !important; pointer-events:auto !important; position:fixed !important; inset:0 !important; width:100vw !important; height:100vh !important; background:rgba(7,13,34,0.78) !important; backdrop-filter:blur(8px) !important; -webkit-backdrop-filter:blur(8px) !important; align-items:center !important; justify-content:center !important; padding:16px !important; z-index:10000005 !important; box-sizing:border-box !important;">
      <div class="modal-content" style="max-width:540px; width:100%; border-radius:24px; padding:26px; box-shadow:0 30px 60px rgba(0,0,0,0.3); background:#ffffff; border:1px solid rgba(226,232,240,0.8); position:relative !important; margin:auto !important;" onclick="event.stopPropagation()">
        
        <!-- Header -->
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; border-bottom:1.5px solid #f1f5f9; padding-bottom:14px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:44px; height:44px; border-radius:14px; background:#fee2e2; color:#ef4444; display:flex; align-items:center; justify-content:center; font-size:20px; box-shadow:0 4px 12px rgba(239,68,68,0.2);">
              <i class="fa-solid fa-trash-can"></i>
            </div>
            <div>
              <h3 style="margin:0; font-size:17.5px; font-weight:900; color:#0f172a;">Reset Database Customer</h3>
              <p style="margin:3px 0 0; font-size:12px; color:#64748b; font-weight:600;">Pilih sumber database yang ingin dikosongkan secara spesifik</p>
            </div>
          </div>
          <button type="button" onclick="closeResetDbModal()" style="border:none; background:#f1f5f9; width:32px; height:32px; border-radius:50%; cursor:pointer; color:#64748b; font-size:14px; display:flex; align-items:center; justify-content:center; transition:all 0.2s;">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <!-- Pilihan Sumber Database -->
        <div style="margin-bottom:18px;">
          <div style="display:flex; flex-direction:column; gap:10px;">
            
            <!-- Opsi 1: Database Khusus Sales -->
            <label style="display:flex; align-items:flex-start; gap:12px; padding:14px 16px; border-radius:14px; border:2px solid ${isSales ? '#d7123a' : '#e2e8f0'}; background:${isSales ? '#fff1f2' : '#ffffff'}; cursor:pointer; transition:all 0.2s;" id="labelResetSourceSales">
              <input type="radio" name="reset_db_source_option" value="sales" ${isSales ? 'checked' : ''} onchange="updateResetDbOptionStyles()" style="margin-top:3px; accent-color:#d7123a; width:17px; height:17px; cursor:pointer;">
              <div style="flex:1;">
                <div style="font-size:13.5px; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <i class="fa-solid fa-user-tag" style="color:#d7123a;"></i> Hanya Database Khusus Sales
                  <span style="font-size:10px; font-weight:800; background:#d7123a; color:#ffffff; padding:2px 7px; border-radius:6px;">Pilihan Aman</span>
                </div>
                <div style="font-size:11.5px; color:#64748b; margin-top:4px; line-height:1.45;">
                  Hanya menghapus database customer sales reguler (penugasan wiraniaga).<br>
                  <strong style="color:#0284c7;"><i class="fa-solid fa-shield-halved"></i> Data Database Radar GPS (PKB Excel) TETAP AMAN & TIDAK DIHAPUS.</strong>
                </div>
              </div>
            </label>

            <!-- Opsi 2: Database Radar GPS (PKB Excel) -->
            <label style="display:flex; align-items:flex-start; gap:12px; padding:14px 16px; border-radius:14px; border:2px solid ${isRadar ? '#0284c7' : '#e2e8f0'}; background:${isRadar ? '#f0f9ff' : '#ffffff'}; cursor:pointer; transition:all 0.2s;" id="labelResetSourceRadar">
              <input type="radio" name="reset_db_source_option" value="radar" ${isRadar ? 'checked' : ''} onchange="updateResetDbOptionStyles()" style="margin-top:3px; accent-color:#0284c7; width:17px; height:17px; cursor:pointer;">
              <div style="flex:1;">
                <div style="font-size:13.5px; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:6px;">
                  <i class="fa-solid fa-satellite-dish" style="color:#0284c7;"></i> Hanya Database Radar GPS (PKB Excel)
                </div>
                <div style="font-size:11.5px; color:#64748b; margin-top:4px; line-height:1.45;">
                  Hanya menghapus data customer dari impor Radar GPS / PKB Bengkel.<br>
                  <strong style="color:#d7123a;"><i class="fa-solid fa-shield-halved"></i> Data Database Khusus Sales TETAP AMAN & TIDAK DIHAPUS.</strong>
                </div>
              </div>
            </label>

            <!-- Opsi 3: Semua Database (Gabungan) -->
            <label style="display:flex; align-items:flex-start; gap:12px; padding:14px 16px; border-radius:14px; border:2px solid ${isAll ? '#ef4444' : '#e2e8f0'}; background:${isAll ? '#fef2f2' : '#ffffff'}; cursor:pointer; transition:all 0.2s;" id="labelResetSourceAll">
              <input type="radio" name="reset_db_source_option" value="all" ${isAll ? 'checked' : ''} onchange="updateResetDbOptionStyles()" style="margin-top:3px; accent-color:#ef4444; width:17px; height:17px; cursor:pointer;">
              <div style="flex:1;">
                <div style="font-size:13.5px; font-weight:800; color:#991b1b; display:flex; align-items:center; gap:6px;">
                  <i class="fa-solid fa-triangle-exclamation" style="color:#ef4444;"></i> Seluruh Database (Gabungan)
                </div>
                <div style="font-size:11.5px; color:#b91c1c; margin-top:4px; line-height:1.45;">
                  Mengosongkan total SELURUH data customer cabang (Sales + Radar GPS). Gunakan hanya jika Anda ingin mereset total dari nol.
                </div>
              </div>
            </label>

          </div>
        </div>

        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px 14px; margin-bottom:18px; font-size:11.5px; color:#475569; display:flex; align-items:center; gap:8px;">
          <i class="fa-solid fa-circle-info" style="color:#3b82f6; font-size:14px; flex-shrink:0;"></i>
          <span>Data yang telah dihapus tidak dapat dipulihkan kembali. Pastikan Anda telah mengunduh backup CSV jika diperlukan.</span>
        </div>

        <!-- Tombol Aksi -->
        <div style="display:flex; align-items:center; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn-fu btn-fu-secondary" onclick="closeResetDbModal()" style="padding:9px 18px; border-radius:10px; font-weight:700;">
            Batal
          </button>
          <button type="button" class="btn-fu" id="btnExecuteResetDb" onclick="executeResetDatabase()" style="background:#dc2626; color:#ffffff !important; border:none; padding:9px 20px; border-radius:10px; font-weight:800; display:inline-flex; align-items:center; gap:8px; box-shadow:0 4px 14px rgba(220,38,38,0.35); cursor:pointer;">
            <i class="fa-solid fa-trash-can"></i> Kosongkan Database Terpilih
          </button>
        </div>

      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function updateResetDbOptionStyles() {
  const selected = document.querySelector('input[name="reset_db_source_option"]:checked')?.value || 'sales';
  
  const lblSales = document.getElementById('labelResetSourceSales');
  const lblRadar = document.getElementById('labelResetSourceRadar');
  const lblAll = document.getElementById('labelResetSourceAll');

  if (lblSales) {
    const isAct = selected === 'sales';
    lblSales.style.borderColor = isAct ? '#d7123a' : '#e2e8f0';
    lblSales.style.background = isAct ? '#fff1f2' : '#ffffff';
  }
  if (lblRadar) {
    const isAct = selected === 'radar';
    lblRadar.style.borderColor = isAct ? '#0284c7' : '#e2e8f0';
    lblRadar.style.background = isAct ? '#f0f9ff' : '#ffffff';
  }
  if (lblAll) {
    const isAct = selected === 'all';
    lblAll.style.borderColor = isAct ? '#ef4444' : '#e2e8f0';
    lblAll.style.background = isAct ? '#fef2f2' : '#ffffff';
  }
}

function closeResetDbModal() {
  document.getElementById('modalResetDb')?.remove();
}

async function executeResetDatabase() {
  const selectedOpt = document.querySelector('input[name="reset_db_source_option"]:checked')?.value || 'sales';
  
  let labelText = 'DATABASE KHUSUS SALES';
  let safeNotice = '\n\n(Database Radar GPS tidak akan terhapus dan tetap aman)';
  if (selectedOpt === 'radar') {
    labelText = 'DATABASE RADAR GPS (PKB EXCEL)';
    safeNotice = '\n\n(Database Khusus Sales tidak akan terhapus dan tetap aman)';
  } else if (selectedOpt === 'all') {
    labelText = 'SELURUH DATABASE GABUNGAN (Sales + Radar GPS)';
    safeNotice = '\n\nPERINGATAN: Seluruh data customer akan hilang total!';
  }

  const confirmMsg = `Konfirmasi Terakhir:\nApakah Anda YAKIN ingin mengosongkan ${labelText}?${safeNotice}\n\nLanjutkan penghapusan?`;

  let isConfirmed = false;
  const modalEl = document.getElementById('modalResetDb');
  if (typeof customConfirm === 'function') {
    if (modalEl) modalEl.style.display = 'none';
    isConfirmed = await customConfirm(confirmMsg);
    if (!isConfirmed && modalEl) modalEl.style.display = 'flex';
  } else {
    isConfirmed = confirm(confirmMsg);
  }

  if (!isConfirmed) return;

  const btn = document.getElementById('btnExecuteResetDb');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menghapus...';
  }

  try {
    const res = await fetch('/api/api_followup.php?action=reset_database', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ db_source: selectedOpt })
    });
    const data = await res.json();
    if (data.success) {
      closeResetDbModal();
      masterState.selectedIds = [];
      updateBulkActionBar();

      const theadCheckboxes = document.querySelectorAll('.followup-table thead input[type="checkbox"]');
      theadCheckboxes.forEach(cb => cb.checked = false);

      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Database Dikosongkan!', data.message, 'success');
      } else {
        alert(data.message);
      }
      await initMasterDashboard();
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal', data.message || 'Terjadi kesalahan saat mereset database', 'error');
      } else {
        alert(data.message || 'Terjadi kesalahan saat mereset database');
      }
    }
  } catch (e) {
    console.error('Reset error', e);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Kosongkan Database Terpilih';
    }
  }
}

function confirmResetDatabase() {
  openResetDatabaseModal();
}

window.openResetDatabaseModal = openResetDatabaseModal;
window.updateResetDbOptionStyles = updateResetDbOptionStyles;
window.closeResetDbModal = closeResetDbModal;
window.executeResetDatabase = executeResetDatabase;
window.confirmResetDatabase = confirmResetDatabase;

// -------------------------------------------------------------
// SMART QUOTA LEADS DISTRIBUTION MATRIX (50 / 100 per Sales)
// -------------------------------------------------------------
let smartDistState = {
  quota: 50,
  category: 'all',
  selectedSales: [],
  searchFilter: '',
  onlyUnassigned: true,
  excludeKeywords: ''
};

function openSmartDistributionModal() {
  if (isKacabPortal()) {
    openSmartSpvDistributionModal();
    return;
  }
  smartDistState.selectedSales = masterState.salesList.map(s => s.id); // Default select all
  smartDistState.quota = 50;
  smartDistState.onlyUnassigned = true;

  // Always recreate with fresh salesList data
  document.getElementById('modalSmartDist')?.remove();
  if (true) {
    const html = `
      <div class="modal-overlay" id="modalSmartDist" onclick="closeSmartDistModal()">
        <div class="modal-content" style="max-width:820px; border-radius:var(--fu-radius-lg); padding:24px; max-height:90vh; overflow-y:auto;" onclick="event.stopPropagation()">

          <!-- Header -->
          <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:16px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
                <i class="fa-solid fa-bolt-lightning"></i> Smart Distribution Matrix
              </div>
              <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">Bagi Kuota Leads ke Wiraniaga</h3>
              <p style="font-size:12px; color:#64748b; margin:3px 0 0 0;">Atur jumlah pembagian data (misal 50 atau 100 leads), prioritaskan data unassigned, dan kecualikan nama/perusahaan tertentu.</p>
            </div>
            <button class="btn-close-modal" onclick="closeSmartDistModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <!-- Proteksi Anti-Double Banner -->
          <div style="background:#ecfdf5; border:1.5px solid #a7f3d0; border-radius:14px; padding:12px 16px; margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width:34px; height:34px; border-radius:50%; background:#059669; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:15px; flex-shrink:0;">
                <i class="fa-solid fa-shield-halved"></i>
              </div>
              <div>
                <div style="font-size:12.5px; font-weight:800; color:#065f46;">
                  Proteksi Anti-Double: Utamakan Data Belum Ditugaskan
                </div>
                <div style="font-size:11px; color:#047857;">
                  Sistem memprioritaskan database yang belum memiliki sales PIC agar tidak ada customer yang terbagi ganda / double.
                </div>
              </div>
            </div>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:12px; font-weight:800; color:#065f46; white-space:nowrap; background:#ffffff; border:1px solid #86efac; padding:5px 10px; border-radius:8px;">
              <input type="checkbox" id="checkOnlyUnassigned" checked style="width:16px; height:16px; accent-color:#059669;" onchange="smartDistState.onlyUnassigned = this.checked; updateSmartDistPreview();">
              Hanya Data Belum Ditugaskan
            </label>
          </div>

          <!-- 1. PENGATURAN KUOTA -->
          <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:16px; margin-bottom:16px;">
            <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:8px; letter-spacing:0.5px;">
              <i class="fa-solid fa-sliders" style="color:#d7123a;"></i> 1. Tentukan Kuota Leads per Wiraniaga:
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:12px;">
              <button type="button" class="category-pill-btn active" id="pillQuota50" onclick="setQuotaPill(50, this)">
                ⚡ 50 Data / Sales
              </button>
              <button type="button" class="category-pill-btn" id="pillQuota100" onclick="setQuotaPill(100, this)">
                🔥 100 Data / Sales
              </button>
              <button type="button" class="category-pill-btn" id="pillQuota25" onclick="setQuotaPill(25, this)">
                ☕ 25 Data / Sales
              </button>
              <button type="button" class="category-pill-btn" id="pillQuotaAll" onclick="setQuotaPill(0, this)">
                ⚖️ Bagi Rata Semua Data
              </button>

              <div style="display:flex; align-items:center; gap:6px; margin-left:auto;">
                <span style="font-size:12px; font-weight:700; color:#475569;">Kustom:</span>
                <input type="number" id="inputCustomQuota" value="50" min="1" max="1000" class="fu-input" style="width:90px; padding:6px 10px; font-size:12px; text-align:center;" oninput="handleCustomQuotaInput(this.value)">
              </div>
            </div>

            <!-- Filter Kategori Leads -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div>
                <label style="font-size:11.5px; font-weight:700; color:#334155; display:block; margin-bottom:4px;">Filter Kategori Repurchase:</label>
                <select id="distCategorySelect" class="fu-select" style="font-size:12px;" onchange="smartDistState.category = this.value; updateSmartDistPreview();">
                  <option value="all">Semua Kategori (${masterState.stats.unassigned || masterState.stats.total || 0} Leads Unassigned)</option>
                  ${Object.keys(masterState.stats.byCategory || {}).map(cat => `<option value="${cat}">${cat} (${masterState.stats.byCategory[cat]})</option>`).join('')}
                </select>
              </div>
              <div style="display:flex; align-items:flex-end;">
                <div style="font-size:11.5px; color:#64748b; background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:8px 12px; width:100%;">
                  Total Leads Siap Dibagikan: <strong style="color:#d7123a; font-size:13px;" id="distPoolCount">0</strong> Data
                </div>
              </div>
            </div>
          </div>

          <!-- 2. PENGECUALIAN DATA / EXCLUDE KEYWORDS -->
          <div style="background:#fff1f2; border:1.5px solid #fecdd3; border-radius:14px; padding:16px; margin-bottom:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <div style="font-size:12px; font-weight:800; color:#9f1239; text-transform:uppercase; letter-spacing:0.5px;">
                <i class="fa-solid fa-ban" style="color:#e11d48;"></i> 2. Pengecualian Data (Tidak Dibagikan ke Sales):
              </div>
              <span style="font-size:10.5px; font-weight:800; color:#be123c; background:#ffe4e6; border:1px solid #fecdd3; padding:2px 8px; border-radius:6px;">
                Fitur Filter Khusus
              </span>
            </div>
            <p style="font-size:11.5px; color:#be123c; margin:0 0 8px 0;">
              Ketik nama customer, PT/Perusahaan (misal: <strong>PT Sudeco</strong>), atau kata kunci yang <strong>TIDAK BOLEH</strong> dibagikan ke sales (pisahkan dengan koma jika lebih dari 1):
            </p>
            <div class="fu-input-with-icon">
              <i class="fa-solid fa-filter-circle-xmark" style="color:#e11d48;"></i>
              <input type="text" id="inputDistExcludeKeywords" class="fu-input" placeholder="Contoh: PT Sudeco, PT Rental, Bpk. Hendra..." value="${escapeHtml(smartDistState.excludeKeywords || '')}" style="font-size:12px; border-color:#fda4af; background:#ffffff;" oninput="handleDistExcludeInput(this.value)">
            </div>
            <div id="distExcludePreviewBadge" style="font-size:11.5px; color:#9f1239; font-weight:700; margin-top:8px; display:none; background:#ffe4e6; padding:6px 12px; border-radius:8px; border:1px solid #fecdd3;">
            </div>
          </div>

          <!-- 3. PILIH WIRANIAGA PENERIMA -->
          <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:14px; padding:16px; margin-bottom:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
              <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px;">
                <i class="fa-solid fa-users-gear" style="color:#10b981;"></i> 3. Pilih Wiraniaga Penerima Leads:
              </div>
              <div style="font-size:12px; font-weight:800; color:#1e40af;">
                <span id="distSelectedSalesCount">0</span> dari ${masterState.salesList.length} Wiraniaga Terpilih
              </div>
            </div>

            <!-- Team Quick Select Buttons -->
            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
              <button type="button" class="btn-fu btn-fu-secondary" style="padding:5px 10px; font-size:11px;" onclick="filterDistSalesByTeam('all')">
                <i class="fa-solid fa-check-double"></i> Pilih Semua (59)
              </button>
              <button type="button" class="btn-fu btn-fu-secondary" style="padding:5px 10px; font-size:11px;" onclick="filterDistSalesByTeam('Pak Ryan')">
                Tim Ryan
              </button>
              <button type="button" class="btn-fu btn-fu-secondary" style="padding:5px 10px; font-size:11px;" onclick="filterDistSalesByTeam('Pak Alvin')">
                Tim Alvin
              </button>
              
              <button type="button" class="btn-fu btn-fu-secondary" style="padding:5px 10px; font-size:11px; color:#ef4444 !important;" onclick="filterDistSalesByTeam('none')">
                <i class="fa-solid fa-xmark"></i> Batal Pilih
              </button>
            </div>

            <!-- Sales Grid with Checkboxes -->
            <div class="fu-input-with-icon" style="margin-bottom:10px;">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" class="fu-input" placeholder="Cari nama sales..." style="padding-top:6px; padding-bottom:6px; font-size:12px;" oninput="handleDistSalesSearch(this.value)">
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:8px; max-height:220px; overflow-y:auto; padding:4px; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc;" id="distSalesGridContainer">
            </div>
          </div>

          <!-- 4. LIVE CALCULATION PREVIEW BOX -->
          <div style="background:linear-gradient(135deg, #0d1b3e 0%, #16305f 100%); color:#ffffff; border-radius:14px; padding:16px; margin-bottom:18px; box-shadow:0 6px 20px rgba(13,27,62,0.2);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                <div style="font-size:11px; text-transform:uppercase; color:#93c5fd; font-weight:800; letter-spacing:0.5px;">Simulasi Pembagian Leads:</div>
                <div style="font-size:15px; font-weight:900; margin-top:2px;" id="distMathFormula">-</div>
              </div>
              <button class="btn-fu btn-fu-crimson" style="padding:12px 24px; font-size:13.5px;" onclick="executeSmartDistribution()">
                <i class="fa-solid fa-paper-plane"></i> Bagikan Leads Sekarang
              </button>
            </div>
          </div>

        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);
  }

  renderDistSalesGrid();
  updateSmartDistPreview();
  document.getElementById('modalSmartDist').classList.add('active');
}

function closeSmartDistModal() {
  const modal = document.getElementById('modalSmartDist');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

function setQuotaPill(val, btn) {
  smartDistState.quota = val;
  document.querySelectorAll('#modalSmartDist .category-pill-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  document.getElementById('inputCustomQuota').value = val === 0 ? 'Semua' : val;
  updateSmartDistPreview();
}

function handleCustomQuotaInput(val) {
  const num = parseInt(val) || 1;
  smartDistState.quota = num;
  document.querySelectorAll('#modalSmartDist .category-pill-btn').forEach(b => b.classList.remove('active'));
  updateSmartDistPreview();
}

function filterDistSalesByTeam(team) {
  if (team === 'all') {
    smartDistState.selectedSales = masterState.salesList.map(s => s.id);
  } else if (team === 'none') {
    smartDistState.selectedSales = [];
  } else {
    smartDistState.selectedSales = masterState.salesList.filter(s => s.spv === team).map(s => s.id);
  }
  renderDistSalesGrid();
  updateSmartDistPreview();
}

function handleDistSalesSearch(query) {
  smartDistState.searchFilter = query.toLowerCase().trim();
  renderDistSalesGrid();
}

function toggleDistSalesCheckbox(id, checked) {
  if (checked) {
    if (!smartDistState.selectedSales.includes(id)) smartDistState.selectedSales.push(id);
  } else {
    smartDistState.selectedSales = smartDistState.selectedSales.filter(x => x !== id);
  }
  updateSmartDistPreview();
}

function renderDistSalesGrid() {
  const container = document.getElementById('distSalesGridContainer');
  if (!container) return;

  let list = masterState.salesList;
  if (smartDistState.searchFilter) {
    list = list.filter(s => s.name.toLowerCase().includes(smartDistState.searchFilter) || (s.spv && s.spv.toLowerCase().includes(smartDistState.searchFilter)));
  }

  let html = '';
  list.forEach(s => {
    const isChecked = smartDistState.selectedSales.includes(s.id);
    html += `
      <label style="display:flex; align-items:center; gap:8px; background:#ffffff; border:1.5px solid ${isChecked ? '#d7123a' : '#e2e8f0'}; border-radius:10px; padding:8px 10px; cursor:pointer; transition:all 0.15s ease;">
        <input type="checkbox" style="width:16px; height:16px; accent-color:#d7123a;" ${isChecked ? 'checked' : ''} onchange="toggleDistSalesCheckbox(${s.id}, this.checked)">
        <div style="flex:1; overflow:hidden;">
          <div style="font-size:12px; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${s.name}</div>
          <div style="font-size:10px; color:#64748b;">${s.spv ? `${s.spv}` : 'Sales'} • <strong>${s.total_customers || 0} Task</strong></div>
        </div>
      </label>
    `;
  });

  container.innerHTML = html;
}

function handleDistExcludeInput(val) {
  smartDistState.excludeKeywords = val;
  updateSmartDistPreview();
}

function updateSmartDistPreview() {
  const selectedCount = smartDistState.selectedSales.length;
  document.getElementById('distSelectedSalesCount').textContent = selectedCount;

  // Unassigned pool count
  const unassignedTotal = masterState.stats.unassigned !== undefined ? masterState.stats.unassigned : (masterState.stats.total || 0);
  document.getElementById('distPoolCount').textContent = unassignedTotal;

  // Live preview for excluded keywords
  const exInput = (smartDistState.excludeKeywords || '').trim();
  const badgeEl = document.getElementById('distExcludePreviewBadge');
  if (exInput && badgeEl) {
    const kws = exInput.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    const matchedCount = (masterState.customers || []).filter(c => {
      const name = (c.name || '').toLowerCase();
      const car = (c.car_model || '').toLowerCase();
      const notes = (c.notes || '').toLowerCase();
      return kws.some(kw => name.includes(kw) || car.includes(kw) || notes.includes(kw));
    }).length;

    badgeEl.style.display = 'block';
    badgeEl.innerHTML = `<i class="fa-solid fa-ban"></i> <strong>${matchedCount} data</strong> customer (${kws.map(k => `<em>"${escapeHtml(k)}"</em>`).join(', ')}) akan otomatis <strong>DIKECUALIKAN</strong> dan tidak akan dibagikan ke sales.`;
  } else if (badgeEl) {
    badgeEl.style.display = 'none';
  }

  const quota = smartDistState.quota;
  let formulaText = '';

  if (selectedCount === 0) {
    formulaText = '⚠️ Silakan centang minimal 1 wiraniaga penerima leads di atas.';
  } else if (quota === 0) {
    const perSales = Math.floor(unassignedTotal / selectedCount);
    formulaText = `⚖️ <strong>${unassignedTotal} Leads</strong> dibagi rata ke <strong>${selectedCount} Sales</strong> ($\approx$ ${perSales} leads per orang). Sisa 0.`;
  } else {
    const totalWillAssign = Math.min(unassignedTotal, selectedCount * quota);
    const remainder = Math.max(0, unassignedTotal - totalWillAssign);
    formulaText = `🎯 <strong>${selectedCount} Sales</strong> &times; <strong>${quota} Leads</strong> = <strong>${totalWillAssign} Leads</strong> akan dibagikan sekarang.<br><span style="font-size:11.5px; color:#bfdbfe; font-weight:600; margin-top:3px; display:inline-block;">📦 Sisa <strong>${remainder} Leads</strong> tetap tersimpan di database unassigned dan siap ditambahkan saat sales selesai follow-up.</span>`;
  }

  document.getElementById('distMathFormula').innerHTML = formulaText;
}

async function executeSmartDistribution() {
  if (smartDistState.selectedSales.length === 0) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Pilih Wiraniaga', 'Harap pilih minimal 1 wiraniaga penerima leads.', 'warning');
    } else {
      alert('Harap pilih minimal 1 wiraniaga penerima.');
    }
    return;
  }

  const quotaVal = smartDistState.quota;
  const salesCount = smartDistState.selectedSales.length;

  // 1. Immediately close and remove the distribution selection modal
  closeSmartDistModal();

  // 2. Show Ultra-Modern Smart Distribution Loader
  showModernOperationLoader({
    tag: 'Smart Distribution Matrix',
    tagColor: 'red',
    icon: 'fa-solid fa-bolt-lightning',
    theme: 'red-theme',
    title: 'Mendistribusikan Leads...',
    subtitle: `Sistem sedang membagi kuota <strong>${quotaVal === 0 ? 'Semua' : quotaVal} leads</strong> ke <strong>${salesCount} wiraniaga</strong> terpilih secara merata.`,
    statusText: 'Menganalisis kuota & mendistribusikan data',
    percent: 60,
    barColor: 'red'
  });

  try {
    updateModernOperationLoader(85, 'Menyimpan alokasi PIC ke database CRM');

    const res = await fetch('/api/api_followup.php?action=distribute_quota', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sales_ids: smartDistState.selectedSales,
        quota_per_sales: smartDistState.quota,
        category: smartDistState.category,
        only_unassigned: smartDistState.onlyUnassigned !== false,
        exclude_keywords: (smartDistState.excludeKeywords || '').trim(),
        db_source: masterState.filters.db_source || 'sales',
        spv: getLoggedInSpvName(),
        role: isKacabPortal() ? 'kacab' : 'spv'
      })
    });
    const data = await res.json();

    updateModernOperationLoader(100, 'Distribusi Selesai');
    setTimeout(() => {
      closeModernOperationLoader();
    }, 400);

    if (data && data.success) {
      await initMasterDashboard();
      showDistSuccessModal(data);
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal', data?.message || 'Gagal membagikan kuota leads.', 'danger');
      } else {
        alert(data?.message || 'Gagal membagikan kuota leads.');
      }
    }
  } catch (e) {
    closeModernOperationLoader();
    console.error('Smart dist error', e);
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Koneksi Terputus', 'Gagal menghubungi server saat membagikan leads.', 'danger');
    }
  }
}

function closeDistSuccessModal() {
  const modal = document.getElementById('modalDistSuccess');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

function showDistSuccessModal(result) {
  closeDistSuccessModal();

  const breakdown = result.breakdown || [];

  let listHtml = '';
  breakdown.forEach(b => {
    listHtml += `
      <div style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 14px; margin-bottom:6px;">
        <div>
          <strong style="font-size:13px; color:#0f172a;">${b.sales_name}</strong>
          <span style="font-size:11.5px; color:#10b981; font-weight:700; margin-left:6px;">+${b.assigned_count} Leads</span>
        </div>
        <a href="${b.wa_url}" target="_blank" class="btn-fu btn-fu-emerald" style="padding:5px 12px; font-size:11px; text-decoration:none;">
          <i class="fa-brands fa-whatsapp"></i> Kirim WA Rekap
        </a>
      </div>
    `;
  });

  const modalHtml = `
    <div class="modal-overlay active" id="modalDistSuccess" style="display:flex; position:fixed; inset:0; z-index:99999; background:rgba(15,23,42,0.7); backdrop-filter:blur(4px); align-items:center; justify-content:center;" onclick="closeDistSuccessModal()">
      <div class="modal-content" style="max-width:650px; border-radius:var(--fu-radius-lg); padding:24px; max-height:90vh; overflow-y:auto;" onclick="event.stopPropagation()">
        <div style="display:flex; justify-content:flex-end; margin-bottom:-10px;">
          <button class="btn-close-modal" onclick="closeDistSuccessModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div style="text-align:center; margin-bottom:16px;">
          <div style="width:56px; height:56px; border-radius:50%; background:#dcfce7; color:#16a34a; display:flex; align-items:center; justify-content:center; font-size:26px; margin:0 auto 10px;">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">Pembagian Leads Berhasil!</h3>
          <p style="font-size:12.5px; color:#64748b; margin:4px 0 0 0;">${result.message}</p>
        </div>

        <div style="font-size:11.5px; font-weight:800; text-transform:uppercase; color:#475569; margin-bottom:8px;">
          Kirim Notifikasi Daftar Tugas ke WhatsApp Sales:
        </div>

        <div style="max-height:300px; overflow-y:auto; margin-bottom:16px;">
          ${listHtml}
        </div>

        <button class="btn-fu btn-fu-navy" style="width:100%; justify-content:center; padding:12px;" onclick="closeDistSuccessModal()">
          <i class="fa-solid fa-check"></i> Selesai &amp; Lihat Tabel
        </button>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

// -------------------------------------------------------------
// VISIT PHOTO PREVIEW MODAL FOR SPV & KACAB
// -------------------------------------------------------------
function openVisitPhotoModal(photoUrl, custName, salesName, dateStr) {
  let modal = document.getElementById('visitPhotoPreviewModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'visitPhotoPreviewModal';
    modal.className = 'modal-overlay';
    modal.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(15,23,42,0.85); backdrop-filter:blur(6px); z-index:999999; display:flex; align-items:center; justify-content:center; padding:16px;';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div style="background:#ffffff; border-radius:20px; max-width:640px; width:100%; overflow:hidden; box-shadow:0 25px 60px rgba(0,0,0,0.4); border:1px solid #e2e8f0;">
      <div style="background:linear-gradient(135deg, #0d1b3e 0%, #1e293b 100%); color:#ffffff; padding:16px 20px; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div style="display:inline-flex; align-items:center; gap:6px; background:rgba(16,185,129,0.2); color:#34d399; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:2px;">
            <i class="fa-solid fa-camera"></i> Bukti Kunjungan Sales
          </div>
          <h3 style="font-size:16px; font-weight:900; margin:0; color:#ffffff;">${escapeHtml(custName || 'Customer')}</h3>
        </div>
        <button onclick="document.getElementById('visitPhotoPreviewModal').style.display='none'" style="background:rgba(255,255,255,0.15); border:none; color:#ffffff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; display:flex; align-items:center; justify-content:center;">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div style="padding:20px; text-align:center; background:#0f172a;">
        <img src="${escapeHtml(photoUrl)}" style="max-width:100%; max-height:68vh; border-radius:12px; box-shadow:0 8px 30px rgba(0,0,0,0.5); border:2px solid #334155; object-fit:contain;">
      </div>
      <div style="padding:14px 20px; background:#f8fafc; border-top:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="font-size:12px; color:#475569; font-weight:700;">
          <span>👤 Sales PIC: <strong style="color:#0f172a;">${escapeHtml(salesName || 'Sales')}</strong></span>
          ${dateStr ? `<span style="margin-left:12px; color:#64748b;"><i class="fa-solid fa-clock"></i> ${escapeHtml(dateStr)}</span>` : ''}
        </div>
        <div style="display:flex; gap:8px;">
          <a href="${escapeHtml(photoUrl)}" target="_blank" class="btn-fu btn-fu-secondary" style="padding:6px 14px; font-size:11.5px; text-decoration:none; display:inline-flex; align-items:center; gap:5px;">
            <i class="fa-solid fa-up-right-from-square"></i> Buka Foto Asli
          </a>
          <button onclick="document.getElementById('visitPhotoPreviewModal').style.display='none'" class="btn-fu btn-fu-crimson" style="padding:6px 16px; font-size:11.5px;">
            Tutup
          </button>
        </div>
      </div>
    </div>
  `;
  modal.style.display = 'flex';
}
window.openVisitPhotoModal = openVisitPhotoModal;

// -------------------------------------------------------------
// KACAB -> SPV DISTRIBUTION & RECALL MODALS
// -------------------------------------------------------------
let spvDistState = {
  quota: 200,
  category: 'all',
  selectedSpvs: [],
  excludeKeywords: ''
};

function openSmartSpvDistributionModal() {
  const spvList = masterState.spvList || [];
  spvDistState.selectedSpvs = spvList.map(s => s.name);
  spvDistState.quota = 200;
  spvDistState.category = 'all';

  document.getElementById('modalSmartSpvDist')?.remove();
  const poolCount = masterState.unassignedSpvCount !== undefined ? masterState.unassignedSpvCount : (masterState.stats.unassigned_spv || 0);

  const html = `
    <div class="modal-overlay active" id="modalSmartSpvDist" onclick="document.getElementById('modalSmartSpvDist')?.remove()">
      <div class="modal-content" style="max-width:760px; max-height:92vh; overflow-y:auto; border-radius:20px; padding:24px;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:18px;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:11px; font-weight:800; padding:3px 10px; border-radius:9999px; margin-bottom:4px; border:1px solid #bfdbfe;">
              <i class="fa-solid fa-sitemap"></i> Distribusi Berjenjang Kacab &rarr; SPV
            </div>
            <h3 style="font-size:18px; font-weight:900; color:#0f172a; margin:0;">Bagikan Kuota Database ke SPV</h3>
            <p style="font-size:12px; color:#64748b; margin:3px 0 0 0;">Kacab membagikan kuota ke tim SPV, lalu masing-masing SPV membagikannya ke tim sales-nya.</p>
          </div>
          <button class="btn-close-modal" onclick="document.getElementById('modalSmartSpvDist')?.remove()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:16px; margin-bottom:16px;">
          <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:10px;">
            1. Kuota Database per SPV:
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:12px;">
            <button type="button" class="category-pill-btn" onclick="setSpvQuotaPill(100, this)">100 Data / SPV</button>
            <button type="button" class="category-pill-btn active" onclick="setSpvQuotaPill(200, this)">200 Data / SPV</button>
            <button type="button" class="category-pill-btn" onclick="setSpvQuotaPill(500, this)">500 Data / SPV</button>
            <button type="button" class="category-pill-btn" onclick="setSpvQuotaPill(0, this)">Bagi Rata Semua</button>
            <div style="display:flex; align-items:center; gap:6px; margin-left:auto;">
              <span style="font-size:12px; font-weight:700; color:#475569;">Kustom:</span>
              <input type="number" id="inputSpvCustomQuota" value="200" min="1" max="20000" class="fu-input" style="width:95px; padding:6px 10px; font-size:12px; text-align:center;" oninput="spvDistState.quota = parseInt(this.value)||1; updateSpvDistPreview();">
            </div>
          </div>
          <div style="font-size:12px; color:#334155; background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:10px 14px;">
            📦 Sisa Pool Pusat Kacab (Belum Dibagi ke SPV): <strong style="color:#d7123a; font-size:14px;">${poolCount.toLocaleString('id-ID')}</strong> Data
          </div>
        </div>

        <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:14px; padding:16px; margin-bottom:16px;">
          <div style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; margin-bottom:10px;">
            2. Pilih SPV Penerima Database:
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:10px;">
            ${spvList.map(spv => `
              <label style="display:flex; align-items:flex-start; gap:10px; background:#f8fafc; border:1.5px solid #bfdbfe; border-radius:12px; padding:12px; cursor:pointer;">
                <input type="checkbox" checked style="width:17px; height:17px; accent-color:#1d4ed8; margin-top:2px;" onchange="toggleSpvDistCheckbox('${escapeJs(spv.name)}', this.checked)">
                <div>
                  <div style="font-size:13.5px; font-weight:800; color:#0f172a;">${escapeHtml(spv.name)}</div>
                  <div style="font-size:11px; color:#64748b; margin-top:2px;">Tim: <strong>${spv.sales_count || 0} Sales</strong></div>
                  <div style="font-size:11px; color:#1d4ed8; font-weight:700; margin-top:2px;">Kuota Aktif: ${(spv.total_allocated || 0).toLocaleString('id-ID')} (Sisa belum dibagi: ${(spv.unassigned_to_sales || 0).toLocaleString('id-ID')})</div>
                </div>
              </label>
            `).join('')}
          </div>
        </div>

        <div style="background:linear-gradient(135deg, #0d1b3e 0%, #16305f 100%); color:#ffffff; border-radius:14px; padding:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div style="font-size:11px; text-transform:uppercase; color:#93c5fd; font-weight:800;">Simulasi Distribusi ke SPV:</div>
            <div style="font-size:14px; font-weight:800; margin-top:2px;" id="spvDistFormula">-</div>
          </div>
          <button class="btn-fu btn-fu-crimson" style="padding:12px 22px; font-size:13.5px;" onclick="executeSmartSpvDistribution()">
            <i class="fa-solid fa-paper-plane"></i> Bagikan ke SPV Sekarang
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
  updateSpvDistPreview();
}

function setSpvQuotaPill(val, btn) {
  spvDistState.quota = val;
  document.querySelectorAll('#modalSmartSpvDist .category-pill-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const inp = document.getElementById('inputSpvCustomQuota');
  if (inp) inp.value = val === 0 ? '' : val;
  updateSpvDistPreview();
}

function toggleSpvDistCheckbox(name, checked) {
  if (checked) {
    if (!spvDistState.selectedSpvs.includes(name)) spvDistState.selectedSpvs.push(name);
  } else {
    spvDistState.selectedSpvs = spvDistState.selectedSpvs.filter(x => x !== name);
  }
  updateSpvDistPreview();
}

function updateSpvDistPreview() {
  const el = document.getElementById('spvDistFormula');
  if (!el) return;
  const poolCount = masterState.unassignedSpvCount !== undefined ? masterState.unassignedSpvCount : 0;
  const n = spvDistState.selectedSpvs.length;
  if (n === 0) {
    el.innerHTML = '⚠️ Pilih minimal 1 SPV penerima database.';
    return;
  }
  if (spvDistState.quota === 0) {
    el.innerHTML = `⚖️ <strong>${poolCount.toLocaleString('id-ID')} Data</strong> dibagi rata ke <strong>${n} SPV</strong> (&approx; ${Math.floor(poolCount / n).toLocaleString('id-ID')} / SPV).`;
  } else {
    const total = Math.min(poolCount, n * spvDistState.quota);
    el.innerHTML = `🎯 <strong>${n} SPV</strong> &times; <strong>${spvDistState.quota} Data</strong> = <strong>${total.toLocaleString('id-ID')} Data</strong> akan dialokasikan ke SPV.`;
  }
}

async function executeSmartSpvDistribution() {
  if (spvDistState.selectedSpvs.length === 0) {
    if (typeof showCustomAlert === 'function') showCustomAlert('Pilih SPV', 'Pilih minimal 1 SPV penerima.', 'warning');
    return;
  }
  document.getElementById('modalSmartSpvDist')?.remove();
  try {
    const res = await fetch('/api/api_followup.php?action=distribute_to_spv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        spv_names: spvDistState.selectedSpvs,
        quota_per_spv: spvDistState.quota,
        category: spvDistState.category
      })
    });
    const data = await res.json();
    if (data && data.success) {
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') showCustomAlert('Berhasil Dibagikan ke SPV!', data.message, 'success');
    } else {
      if (typeof showCustomAlert === 'function') showCustomAlert('Gagal', data?.message || 'Gagal membagikan kuota ke SPV.', 'danger');
    }
  } catch (e) {
    console.error('SPV dist error', e);
  }
}

function openRecallBySpvModal() {
  document.getElementById('modalRecallBySpv')?.remove();
  const spvList = masterState.spvList || [];
  const html = `
    <div class="modal-overlay active" id="modalRecallBySpv" onclick="document.getElementById('modalRecallBySpv')?.remove()">
      <div class="modal-content" style="max-width:520px; border-radius:20px; padding:24px;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:14px; margin-bottom:18px;">
          <div>
            <h3 style="font-size:17px; font-weight:900; color:#0f172a; margin:0;">Tarik Database dari SPV</h3>
            <p style="font-size:12px; color:#64748b; margin:3px 0 0 0;">Tarik alokasi database milik SPV kembali ke Pool Pusat Kacab.</p>
          </div>
          <button class="btn-close-modal" onclick="document.getElementById('modalRecallBySpv')?.remove()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div style="margin-bottom:14px;">
          <label style="font-size:12px; font-weight:800; color:#334155; display:block; margin-bottom:6px;">Pilih SPV Target:</label>
          <select id="recallSpvSelect" class="fu-select" style="width:100%;">
            <option value="">-- Pilih SPV --</option>
            ${spvList.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} (${s.total_allocated || 0} Total • ${s.unassigned_to_sales || 0} Belum dibagi ke Sales)</option>`).join('')}
          </select>
        </div>
        <div style="margin-bottom:18px;">
          <label style="font-size:12px; font-weight:800; color:#334155; display:block; margin-bottom:6px;">Mode Penarikan:</label>
          <select id="recallSpvMode" class="fu-select" style="width:100%;">
            <option value="unassigned_only">Hanya yang belum dibagi SPV ke Sales (Aman)</option>
            <option value="uncontacted_all">Semua yang Belum Di-Follow Up (Belum Dihubungi)</option>
          </select>
        </div>
        <div style="display:flex; gap:10px;">
          <button class="btn-fu btn-fu-crimson" style="flex:1; justify-content:center;" onclick="executeRecallBySpv()">
            <i class="fa-solid fa-rotate-left"></i> Tarik ke Pool Kacab
          </button>
          <button class="btn-fu btn-fu-secondary" onclick="document.getElementById('modalRecallBySpv')?.remove()">Batal</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
}

async function executeRecallBySpv() {
  const spvName = document.getElementById('recallSpvSelect')?.value;
  const mode = document.getElementById('recallSpvMode')?.value || 'unassigned_only';
  if (!spvName) {
    if (typeof showCustomAlert === 'function') showCustomAlert('Pilih SPV', 'Pilih SPV terlebih dahulu.', 'warning');
    return;
  }
  document.getElementById('modalRecallBySpv')?.remove();
  try {
    const res = await fetch('/api/api_followup.php?action=recall_by_spv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spv_name: spvName, mode: mode })
    });
    const data = await res.json();
    if (data && data.success) {
      await initMasterDashboard();
      if (typeof showCustomAlert === 'function') showCustomAlert('Berhasil Ditarik!', data.message, 'success');
    } else {
      if (typeof showCustomAlert === 'function') showCustomAlert('Gagal', data?.message || 'Gagal menarik database SPV.', 'danger');
    }
  } catch (e) { console.error('Recall SPV error', e); }
}

window.openSmartSpvDistributionModal = openSmartSpvDistributionModal;
window.setSpvQuotaPill = setSpvQuotaPill;
window.toggleSpvDistCheckbox = toggleSpvDistCheckbox;
window.executeSmartSpvDistribution = executeSmartSpvDistribution;
window.openRecallBySpvModal = openRecallBySpvModal;
window.executeRecallBySpv = executeRecallBySpv;




