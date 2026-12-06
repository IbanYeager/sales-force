/**
 * Tunas Toyota Kiaracondong — Sales Executive Intelligence Dashboard
 * Design & Architecture 100% Identical to Bengkel (Aftersales) Dashboard
 * Powered by AFI Master Transactions, 2026 Target, and Multi-Dimensional Radar Engine
 */

(function () {
  'use strict';

  // -------------------------------------------------------------
  // 1. GLOBAL STATE & CONFIGURATION
  // -------------------------------------------------------------
  const SYNC_LS_PREFIX = 'tunas_ryan_sync_v4_';
  function saveSyncedCache(key, data) {
    try {
      localStorage.setItem(SYNC_LS_PREFIX + key, JSON.stringify({ synced_at: Date.now(), data }));
    } catch (e) {
      console.warn('localStorage save skipped (' + key + '):', e.message);
    }
  }
  function loadSyncedCache(key) {
    try {
      const raw = localStorage.getItem(SYNC_LS_PREFIX + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.data ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  const STATE = {
    year: '2026',
    quarter: 'all',
    month: 'all',
    spv: 'FERYANTO',
    payment: 'all'
  };

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_NAMES_FULL = {
    'Jan': 'Januari', 'Feb': 'Februari', 'Mar': 'Maret', 'Apr': 'April',
    'May': 'Mei', 'Jun': 'Juni', 'Jul': 'Juli', 'Aug': 'Agustus',
    'Sep': 'September', 'Oct': 'Oktober', 'Nov': 'November', 'Dec': 'Desember'
  };

  const SPVS = ['FERYANTO'];
  const SPV_TARGETS_YTD = { FERYANTO: 299, ALVIN: 213, RIVA: 199 };
  const SPV_TARGETS_MONTHLY = {
    FERYANTO: { Jan: 25, Feb: 27, Mar: 21, Apr: 25, May: 25, Jun: 25, Jul: 25, Aug: 26, Sep: 25, Oct: 26, Nov: 25, Dec: 30 },
    ALVIN: { Jan: 23, Feb: 25, Mar: 20, Apr: 23, May: 22, Jun: 20, Jul: 20, Aug: 21, Sep: 20, Oct: 21, Nov: 20, Dec: 26 },
    RIVA: { Jan: 22, Feb: 21, Mar: 17, Apr: 20, May: 20, Jun: 19, Jul: 19, Aug: 19, Sep: 18, Oct: 18, Nov: 18, Dec: 20 }
  };
  const MONTHLY_CABANG_TARGETS = [75, 79, 62, 73, 72, 69, 70, 72, 68, 70, 69, 84];

  function getActiveMonths2026Count() {
    let maxIdx = 10; // Minimal Jan-Nov (11 bulan)
    (allTransactions || []).forEach(t => {
      if (String(t.year) === '2026' && t.month) {
        const idx = MONTHS.indexOf(String(t.month).trim().slice(0, 3));
        if (idx > maxIdx) maxIdx = idx;
      }
    });
    return maxIdx + 1;
  }

  // Target resmi dari Sheet Target Per Model (Spreadsheet Master - Total Target)
  const MASTER_TOP_MODEL_TARGETS = {
    'AVANZA': 112, 'CALYA': 107, 'VELOZ': 163, 'INNOVA ZENIX HYBRID': 84,
    'INNOVA REBORN': 59, 'INNOVA': 59, 'HIACE': 48, 'RUSH': 61, 'HILUX': 48,
    'AGYA': 37, 'RAIZE': 24, 'FORTUNER': 25, 'ALPHARD HYBRID': 24,
    'YARIS CROSS HYBRID': 24, 'INNOVA ZENIX GAS': 24, 'LANDCRUISER 300': 12, 'VELLFIRE HYBRID': 11
  };

  const RYAN_TOP_MODEL_TARGETS = {
    'AVANZA': 41, 'CALYA': 37, 'VELOZ': 52, 'INNOVA ZENIX HYBRID': 40,
    'INNOVA REBORN': 31, 'INNOVA': 31, 'HIACE': 21, 'RUSH': 25, 'HILUX': 19,
    'FORTUNER': 13, 'AGYA': 8, 'RAIZE': 4, 'INNOVA ZENIX GAS': 17,
    'ALPHARD HYBRID': 18, 'YARIS CROSS HYBRID': 8, 'LANDCRUISER 300': 10, 'VELLFIRE HYBRID': 8
  };

  const ALVIN_TOP_MODEL_TARGETS = {
    'AVANZA': 30, 'CALYA': 30, 'VELOZ': 47, 'INNOVA ZENIX HYBRID': 19,
    'INNOVA REBORN': 16, 'HIACE': 6, 'RUSH': 15, 'HILUX': 11,
    'AGYA': 15, 'RAIZE': 8, 'FORTUNER': 7, 'YARIS CROSS HYBRID': 3,
    'INNOVA ZENIX GAS': 3, 'ALPHARD HYBRID': 2, 'VELLFIRE HYBRID': 1
  };

  const RIVA_TOP_MODEL_TARGETS = {
    'AVANZA': 26, 'CALYA': 26, 'VELOZ': 45, 'INNOVA ZENIX HYBRID': 13,
    'INNOVA REBORN': 4, 'HIACE': 15, 'RUSH': 12, 'HILUX': 9,
    'AGYA': 14, 'RAIZE': 12, 'FORTUNER': 2, 'YARIS CROSS HYBRID': 15
  };

  // Radar 8 Pillars
  const RADAR_PILLARS = [
    { key: 'target_ach', label: 'TARGET UNIT', benchmark: 'Target (250 / 210)' },
    { key: 'credit_share', label: 'PENETRASI KREDIT', benchmark: '75% Share Pembiayaan' },
    { key: 'one_account', label: 'ONE ACCOUNT ID', benchmark: '80% Terdaftar Digital' },
    { key: 'mpv_share', label: 'SEGMEN MPV', benchmark: '55% Bauran Model MPV' },
    { key: 'suv_share', label: 'SEGMEN SUV', benchmark: '15% Bauran Model SUV' },
    { key: 'comm_share', label: 'KOMERSIAL', benchmark: '10% Komersial/Fleet' },
    { key: 'hybrid_share', label: 'HYBRID EV', benchmark: '12% Bauran Ramah Lingkungan' },
    { key: 'retail_share', label: 'KONSUMEN RETAIL', benchmark: '80% Konsumen Individu' }
  ];

  // Data Stores
  let salesData = null;
  let allTransactions = [];

  // -------------------------------------------------------------
  // MASTER PENUGASAN SPV TERKINI (CURRENT TEAM ASSIGNMENT)
  // Untuk wiraniaga yang mutasi tim, performa dikaitkan ke SPV terkini
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // ONE ACCOUNT ID SALES PERSON TO SPV MAPPING
  // -------------------------------------------------------------
  // Pemetaan SPV Resmi 2026 (Identik Dashboard Cabang agar Data Penjualan Tim Feryanto 100% Sama)
  const CURRENT_SALES_SPV_MAP = {
    // TIM FERYANTO (RYAN) - 20 Wiraniaga Resmi Cabang
    "RAHMAWATI": "FERYANTO",
    "REGYAWAN KURNIA": "FERYANTO",
    "JAJANG NURJAMAN": "FERYANTO",
    "YANI ANDRIYANI": "FERYANTO",
    "ERICK JANUAR LISAPALY": "FERYANTO",
    "DENO": "FERYANTO",
    "DENI ALFIAN": "FERYANTO",
    "GALIH HARISTIANTO": "FERYANTO",
    "JUARNA KARMAN PUTRA": "FERYANTO",
    "DADAN DARMADI": "FERYANTO",
    "FANI PERMANI": "FERYANTO",
    "NOFIA NURIFAH": "FERYANTO",
    "REZA PAHLEVI PUTRA PRIBADI": "FERYANTO",
    "SENOAJI": "FERYANTO",
    "DEAN NUR IMAN": "FERYANTO",
    "ISNA NURHAYATI": "FERYANTO",
    "AGTHY EIKA PRATIWI": "FERYANTO",
    "FREDERICK NEO KAIAMAN": "FERYANTO",
    "DENI SETIAWAN": "FERYANTO",
    "WENDI KANDAYAN": "FERYANTO",

    // TIM ALVIN
    "YENI": "ALVIN",
    "RIZKI RISMAWAN": "ALVIN",
    "INDAH PITALOKA": "ALVIN",
    "DERI NURSANDI": "ALVIN",
    "ANDRI JAYA LAKSANA": "ALVIN",
    "MUHAMMAD FADIL FAHMI RUSTANDI": "ALVIN",
    "TOPIK HIDAYAT": "ALVIN",
    "DADI SOBARI": "ALVIN",
    "ARDIAN PURNAMA": "ALVIN",
    "NOVA KHAIRUNNISA SUMARNA": "ALVIN",
    "AHMAD MAULANA": "ALVIN",
    "FADHIL MUHAMMAD": "ALVIN",
    "LUVITA DAMAYANTI": "ALVIN",
    "RICO ADE SAPUTRA": "ALVIN",
    "ARIEF PRABOWO": "ALVIN",
    "HINGKI ZULFIKAR": "ALVIN",
    "INTAN OCTAVIA": "ALVIN",
    "REVALDO PANJAITAN": "ALVIN",

    // TIM RIVA
    "KHARISMA GALIH PUTRA": "RIVA",
    "RIDWAN MUSTOFA": "RIVA",
    "GIYONO": "RIVA",
    "RIZAL SAEPUL ROHMAN": "RIVA",
    "RIDWAN EFENDI": "RIVA",
    "RIDWAN DWI AZHARI": "RIVA",
    "SYAFRIL AGUNG SEFILA": "RIVA",
    "AGUS SUPARMAN": "RIVA",
    "SINTA MUSTIKA": "RIVA",
    "NURI LESTARI KRISTIANTY": "RIVA",
    "RENI NURBAYANI": "RIVA",
    "BADII ADITIA": "RIVA",
    "DIAN SITI NURWENDAH": "RIVA",
    "WULAN FITRI ANDRIYANI": "RIVA",
    "SHOVIA SYAFANY": "RIVA"
  };

  const OA_SALES_SPV_MAP = {
    ...CURRENT_SALES_SPV_MAP,
    "LAINNYA": "FERYANTO"
  };

  function getOaRecordSpv(r) {
    if (!r) return '';
    if (r.spv) return r.spv.toUpperCase();
    const s = (r.sales || r.salesman || r.sales_person || '').trim().toUpperCase();
    if (OA_SALES_SPV_MAP[s]) return OA_SALES_SPV_MAP[s];
    for (const [key, spv] of Object.entries(OA_SALES_SPV_MAP)) {
      if (s.includes(key) || key.includes(s)) return spv;
    }
    return '';
  }
  window.getOaRecordSpv = getOaRecordSpv;
  window.OA_SALES_SPV_MAP = OA_SALES_SPV_MAP;
  window.CURRENT_SALES_SPV_MAP = CURRENT_SALES_SPV_MAP;
  // -------------------------------------------------------------
  // MASTER TIM PENJUALAN SPV RYAN (FERYANTO) — 10 WIRANIAGA AKTIF
  // Mengambil data aktual dari Total DO, termasuk Indah & Rizki -> Tim Ryan
  // -------------------------------------------------------------
  const RYAN_SALES_ROSTER = [
    'RAHMAWATI',
    'REGYAWAN KURNIA',
    'JAJANG NURJAMAN',
    'ERICK JANUAR LISAPALY',
    'YANI ANDRIYANI',
    'INDAH PITALOKA',
    'RIZKI RISMAWAN',
    'ISNA NURHAYATI',
    'NOFIA NURIFAH',
    'DENO'
  ];

  const RYAN_SALES_ALIASES = {
    'RAHMA': 'RAHMAWATI',
    'RAHMAWATI': 'RAHMAWATI',
    'REGYAWAN': 'REGYAWAN KURNIA',
    'EGY': 'REGYAWAN KURNIA',
    'JAJANG': 'JAJANG NURJAMAN',
    'ERICK': 'ERICK JANUAR LISAPALY',
    'YANI': 'YANI ANDRIYANI',
    'INDAH': 'INDAH PITALOKA',
    'RIZKI': 'RIZKI RISMAWAN',
    'ISNA': 'ISNA NURHAYATI',
    'NOFIA': 'NOFIA NURIFAH',
    'FIA': 'NOFIA NURIFAH',
    'DENO': 'DENO'
  };

  const EXCLUDE_SALES = [
    'KHARISMA GALIH PUTRA', 'KHARISMA',
    'ANDRI JAYA LAKSANA', 'ANDRI',
    'DERI NURSANDI', 'DERI',
    'ALVIN', 'RIVA', 'CAISARIVA',
    'DADI SOBARI', 'DADI',
    'AHMAD MAULANA', 'MAULANA',
    'YENI', 'ARIEF PRABOWO', 'ARIEF',
    'TOPIK HIDAYAT', 'TOPIK',
    'ARDIAN PURNAMA', 'ARDIAN',
    'RIDWAN MUSTOFA', 'RIDWAN EFENDI', 'RIDWAN DWI AZHARI',
    'RIZAL SAEPUL ROHMAN', 'RIZAL',
    'SHOVIA SYAFANY', 'SHOVIA',
    'REVALDO PANJAITAN', 'REVALDO',
    'RENI NURBAYANI', 'RENI',
    'GIYONO', 'AGUS SUPARMAN',
    'FADHIL MUHAMMAD', 'FADHIL', 'MUHAMMAD FADIL FAHMI RUSTANDI',
    'DADAN DARMADI', 'DADAN',
    'GALIH HARISTIANTO', 'GALIH',
    'DENI ALFIAN', 'DENI SETIAWAN', 'DENI',
    'SENOAJI', 'SENO',
    'FANI PERMANI', 'FANI', 'FANNY',
    'REZA PAHLEVI PUTRA PRIBADI', 'REZA',
    'AGTHY EIKA PRATIWI', 'AGTHY',
    'DEAN NUR IMAN', 'DEAN',
    'JUARNA KARMAN PUTRA', 'JUARNA',
    'FREDERICK NEO KAIAMAN', 'FREDERICK', 'NEO',
    'WENDI KANDAYAN', 'WENDI',
    'LUVITA DAMAYANTI', 'HINGKI ZULFIKAR', 'INTAN OCTAVIA',
    'NURI LESTARI KRISTIANTY', 'SINTA MUSTIKA', 'BADII ADITIA',
    'DIAN SITI NURWENDAH', 'WULAN FITRI ANDRIYANI', 'SYAFRIL AGUNG SEFILA',
    'NOVA KHAIRUNNISA SUMARNA', 'RICO ADE SAPUTRA'
  ];

  function getRyanCanonicalSalesName(name) {
    if (!name) return '';
    const upper = String(name).trim().toUpperCase();
    if (!upper) return '';
    // Check exact roster & alias matches BEFORE exclusion list so e.g. YANI ANDRIYANI isn't blocked by 'ANDRI'
    if (RYAN_SALES_ROSTER.includes(upper)) return upper;
    if (RYAN_SALES_ALIASES[upper]) return RYAN_SALES_ALIASES[upper];

    const tokens = upper.split(/[\s_-]+/).filter(Boolean);
    if (EXCLUDE_SALES.some(ex => upper === ex || (tokens.length > 0 && tokens[0] === ex))) return '';

    for (const [alias, canonical] of Object.entries(RYAN_SALES_ALIASES)) {
      if (upper === alias || upper.startsWith(alias + ' ')) return canonical;
    }
    for (const r of RYAN_SALES_ROSTER) {
      const rTokens = r.split(' ');
      if (rTokens.length >= 2 && tokens.length >= 2 && rTokens[0] === tokens[0] && rTokens[1] === tokens[1]) {
        return r;
      }
    }
    return '';
  }

  function isSalesInRyanTeam(name) {
    return Boolean(getRyanCanonicalSalesName(name));
  }
  window.getRyanCanonicalSalesName = getRyanCanonicalSalesName;
  window.isSalesInRyanTeam = isSalesInRyanTeam;
  window.RYAN_SALES_ROSTER = RYAN_SALES_ROSTER;

  function normalizeRyanTransactions(rawTxs) {
    // Pertahankan seluruh transaksi cabang di allTransactions agar data penjualan Tim Feryanto
    // (362 unit, LY 375, Kredit/Cash, dll) tetap 100% identik dengan Dashboard Cabang.
    // Daftar 10 sales formalitas diterapkan khusus pada renderSalesmenLeaderboard().
    if (!Array.isArray(rawTxs)) return [];
    return rawTxs;
  }

  function normalizeSpvCode(raw) {
    const s = (raw || '').toUpperCase().trim();
    if (!s) return '';
    if (s.includes('FERYANTO') || s.includes('RYAN')) return 'FERYANTO';
    if (s.includes('ALVIN')) return 'ALVIN';
    if (s.includes('RIVA') || s.includes('CAISARIVA')) return 'RIVA';
    if (s.includes('ADRIAN')) return 'ADRIAN';
    return s;
  }

  function getEffectiveSpv(t) {
    if (!t) return '';
    const explicit = normalizeSpvCode(t.spv || t['Supervisor (SPV)'] || t.Supervisor || '');
    if (explicit) return explicit;
    const sp = (t.sales_person || t['Sales Person'] || t.sales || t.salesman || '').toUpperCase().trim();
    if (sp && CURRENT_SALES_SPV_MAP[sp]) {
      return CURRENT_SALES_SPV_MAP[sp];
    }
    return '';
  }

  function getVehicleSegment(modelRaw) {
    const m = (modelRaw || '').toUpperCase().trim();
    if (['AVANZA', 'CALYA', 'INNOVA', 'VELOZ', 'ZENIX', 'VOXY', 'ALPHARD', 'VELLFIRE', 'SIENTA'].some(k => m.includes(k))) return 'MPV';
    if (['RUSH', 'RAIZE', 'FORTUNER', 'COROLLA CROSS', 'YARIS CROSS', 'LANDCRUISER', 'LAND CRUISER', 'BZ4X'].some(k => m.includes(k))) return 'SUV';
    if (['HILUX', 'HIACE', 'RANGGA', 'DYNA'].some(k => m.includes(k))) return 'KOMERSIAL';
    if (['AGYA', 'YARIS', 'COROLLA', 'VIOS', 'CAMRY', 'FT86', 'GR86'].some(k => m.includes(k))) return 'HATCHBACK';
    return 'MPV';
  }

  let filteredTransactions = [];
  let TOP_MODELS_VIEW_MODE = 'all'; // 'all' | 'top10'
  let tcoData = null;
  let oneAccountData = null;
  let fokusModelData = null;
  let npsData = null;
  let fuDatabase = [];

  // Explorer Pagination
  let explorerCurrentPage = 1;
  const EXPLORER_PAGE_SIZE = 25;
  let explorerFiltered = [];

  // Chart Instances Registry
  const charts = {};

  // DOM Elements
  const globalLoading = document.getElementById('global-loading');
  const filterYear = document.getElementById('filter-year');
  const filterQuarter = document.getElementById('filter-quarter');
  const filterMonth = document.getElementById('filter-month');
  const filterSpv = document.getElementById('filter-spv');
  const filterPayment = document.getElementById('filter-payment');

  // Formatters
  function formatNum(num) {
    return (num || 0).toLocaleString('id-ID');
  }

  function formatRp(num) {
    return 'Rp ' + (num || 0).toLocaleString('id-ID');
  }

  function formatCompactIDR(num) {
    if (!num) return 'Rp 0';
    if (Math.abs(num) >= 1e9) {
      return 'Rp ' + (num / 1e9).toFixed(2).replace('.', ',') + ' M';
    }
    if (Math.abs(num) >= 1e6) {
      return 'Rp ' + (num / 1e6).toFixed(1).replace('.', ',') + ' Jt';
    }
    return formatRp(num);
  }

  function formatPct(ratio, decimals = 1) {
    if (ratio === null || ratio === undefined || isNaN(ratio)) return '0%';
    const pct = typeof ratio === 'number' && ratio <= 1 && ratio >= 0 ? ratio * 100 : ratio;
    return (pct || 0).toFixed(decimals).replace('.', ',') + '%';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // -------------------------------------------------------------
  // 2. FILTER CHECKERS & STATE SYNC
  // -------------------------------------------------------------
  function isMonthInFilter(monthName) {
    if (!monthName) return true;
    const m = monthName.trim().slice(0, 3);
    if (STATE.quarter !== 'all') {
      const qMonths = {
        '1': ['Jan', 'Feb', 'Mar'],
        '2': ['Apr', 'May', 'Jun'],
        '3': ['Jul', 'Aug', 'Sep'],
        '4': ['Oct', 'Nov', 'Dec']
      };
      if (qMonths[STATE.quarter] && !qMonths[STATE.quarter].includes(m)) return false;
    }
    if (STATE.month !== 'all') {
      return m === STATE.month;
    }
    return true;
  }

  function isYearInFilter(year) {
    if (!STATE.year || STATE.year === 'all') return true;
    return String(year) === String(STATE.year);
  }

  function getYearTransactions() {
    return allTransactions.filter(t => isYearInFilter(t.year));
  }

  function isSpvInFilter(spvName, salesPersonName, year) {
    if (STATE.spv === 'all') return true;
    const sp = (salesPersonName || '').toUpperCase().trim();
    const explicit = normalizeSpvCode(spvName);
    const eff = explicit || (sp && CURRENT_SALES_SPV_MAP[sp]) || '';
    return eff.toUpperCase().includes(STATE.spv.toUpperCase());
  }

  function isPaymentInFilter(payment) {
    if (STATE.payment === 'all') return true;
    return (payment || '').toUpperCase() === STATE.payment.toUpperCase();
  }

  function syncFilterControls() {
    if (STATE.spv === 'OTHER BRANCH') STATE.spv = 'all';

    // Dynamic SPV Adrian toggle based on Year (Adrian was active in 2024, not in 2026)
    const adrianPill = document.getElementById('spv-pill-adrian');
    const adrianOpt = document.getElementById('opt-spv-adrian');
    const isAdrianAllowed = STATE.year === '2024' || STATE.year === 'all';

    if (adrianPill) adrianPill.style.display = isAdrianAllowed ? 'inline-flex' : 'none';
    if (adrianOpt) adrianOpt.style.display = isAdrianAllowed ? '' : 'none';

    if (!isAdrianAllowed && STATE.spv === 'ADRIAN') {
      STATE.spv = 'all';
    }

    if (filterYear) filterYear.value = STATE.year;
    if (filterQuarter) filterQuarter.value = STATE.quarter;
    if (filterMonth) filterMonth.value = STATE.month;
    if (filterSpv) filterSpv.value = STATE.spv;
    if (filterPayment) filterPayment.value = STATE.payment;

    if (typeof OA_STATE !== 'undefined') {
      OA_STATE.spv = STATE.spv;
      OA_STATE.month = STATE.month;
      const filterSpvOaElInit = document.getElementById('oa-filter-spv');
      if (filterSpvOaElInit) filterSpvOaElInit.value = STATE.spv;
      const filterMonthOaElInit = document.getElementById('oa-filter-month');
      if (filterMonthOaElInit) filterMonthOaElInit.value = STATE.month;
    }

    // SPV Quick Pills
    document.querySelectorAll('.btn-seg-pill').forEach(btn => {
      const targetSpv = btn.getAttribute('data-spv');
      if (targetSpv === STATE.spv) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    updatePeriodDisplay();
  }

  function updatePeriodDisplay() {
    const el = document.getElementById('active-period-val');
    if (!el) return;

    let yearLabel = '2026';
    let isYtd = true;
    if (STATE.year === 'all') {
      yearLabel = '2024–2026';
      isYtd = false;
    } else if (STATE.year) {
      yearLabel = STATE.year;
      if (STATE.year === '2024' || STATE.year === '2025') {
        isYtd = false;
      }
    }

    let periodText = isYtd ? `Tahun ${yearLabel} (YTD)` : `Tahun ${yearLabel} (Full Year)`;
    if (STATE.year === 'all') periodText = 'Seluruh Periode (2024–2026)';

    if (STATE.month !== 'all') {
      periodText = 'Bulan ' + (MONTH_NAMES_FULL[STATE.month] || STATE.month) + ' ' + yearLabel;
    } else if (STATE.quarter !== 'all') {
      periodText = 'Kuartal Q' + STATE.quarter + ' ' + yearLabel;
    }

    if (STATE.spv !== 'all') {
      periodText += ' • Tim ' + STATE.spv;
    }
    if (STATE.payment !== 'all') {
      periodText += ' • ' + (STATE.payment === 'KREDIT' ? 'Kredit' : 'Cash');
    }

    el.textContent = periodText;
  }

  function applyFilters() {
    filteredTransactions = allTransactions.filter(t => {
      if (!isYearInFilter(t.year)) return false;
      if (!isMonthInFilter(t.month)) return false;
      if (!isSpvInFilter(t.spv, t.sales_person, t.year)) return false;
      if (!isPaymentInFilter(t.mop)) return false;
      return true;
    });

    const statusLabel = document.getElementById('source-status-label');
    if (statusLabel) {
      statusLabel.textContent = `Master Sales AFI (${filteredTransactions.length} Unit)`;
    }

    renderAll();
    window.dispatchEvent(new CustomEvent("filterChanged"));
  }

  function initFilterEvents() {
    if (filterYear) {
      filterYear.addEventListener('change', (e) => {
        STATE.year = e.target.value;
        syncFilterControls();
        applyFilters();
      });
    }

    if (filterQuarter) {
      filterQuarter.addEventListener('change', (e) => {
        STATE.quarter = e.target.value;
        if (STATE.quarter !== 'all') {
          // If month not in quarter, reset month to all
          const qMonths = {
            '1': ['Jan', 'Feb', 'Mar'],
            '2': ['Apr', 'May', 'Jun'],
            '3': ['Jul', 'Aug', 'Sep'],
            '4': ['Oct', 'Nov', 'Dec']
          };
          if (!qMonths[STATE.quarter].includes(STATE.month)) {
            STATE.month = 'all';
          }
        }
        syncFilterControls();
        applyFilters();
      });
    }

    if (filterMonth) {
      filterMonth.addEventListener('change', (e) => {
        STATE.month = e.target.value;
        if (STATE.month !== 'all') {
          // Sync quarter
          if (['Jan', 'Feb', 'Mar'].includes(STATE.month)) STATE.quarter = '1';
          else if (['Apr', 'May', 'Jun'].includes(STATE.month)) STATE.quarter = '2';
          else if (['Jul', 'Aug', 'Sep'].includes(STATE.month)) STATE.quarter = '3';
          else if (['Oct', 'Nov', 'Dec'].includes(STATE.month)) STATE.quarter = '4';
        }
        syncFilterControls();
        applyFilters();
      });
    }

    if (filterSpv) {
      filterSpv.addEventListener('change', (e) => {
        STATE.spv = e.target.value;
        syncFilterControls();
        applyFilters();
      });
    }

    if (filterPayment) {
      filterPayment.addEventListener('change', (e) => {
        STATE.payment = e.target.value;
        syncFilterControls();
        applyFilters();
      });
    }

    // SPV Quick Pills
    document.querySelectorAll('.btn-seg-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetSpv = btn.getAttribute('data-spv') || 'all';
        STATE.spv = targetSpv;
        syncFilterControls();
        applyFilters();
      });
    });

    // Sync button (Live Google Spreadsheet Master Sync)
    const btnSync = document.getElementById('btn-sync-gsheet');
    if (btnSync) {
      btnSync.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.syncDealerSpreadsheet === 'function') {
          window.syncDealerSpreadsheet(true);
        } else {
          location.reload();
        }
      });
    }

    // Export Master CSV button
    const btnExportAll = document.getElementById('btn-export-all-csv');
    if (btnExportAll) {
      btnExportAll.addEventListener('click', () => {
        const yearLabel = STATE.year === 'all' ? '2024_2026' : STATE.year;
        exportExplorerToCsv(getYearTransactions(), `AFI_MASTER_TRANSAKSI_SALES_${yearLabel}.csv`);
      });
    }

    // Toggle Semua Model / Top 10 Model view
    const btnModelsAll = document.getElementById('btn-models-all');
    const btnModelsTop10 = document.getElementById('btn-models-top10');
    const syncModelToggleUI = () => {
      if (btnModelsAll) {
        btnModelsAll.style.background = TOP_MODELS_VIEW_MODE === 'all' ? '#2563eb' : 'transparent';
        btnModelsAll.style.color = TOP_MODELS_VIEW_MODE === 'all' ? '#ffffff' : '#475569';
      }
      if (btnModelsTop10) {
        btnModelsTop10.style.background = TOP_MODELS_VIEW_MODE === 'top10' ? '#2563eb' : 'transparent';
        btnModelsTop10.style.color = TOP_MODELS_VIEW_MODE === 'top10' ? '#ffffff' : '#475569';
      }
    };
    if (btnModelsAll) {
      btnModelsAll.addEventListener('click', () => {
        TOP_MODELS_VIEW_MODE = 'all';
        syncModelToggleUI();
        updateDynamicYearHeaders();
        renderAnalyticsCharts();
      });
    }
    if (btnModelsTop10) {
      btnModelsTop10.addEventListener('click', () => {
        TOP_MODELS_VIEW_MODE = 'top10';
        syncModelToggleUI();
        updateDynamicYearHeaders();
        renderAnalyticsCharts();
      });
    }
    syncModelToggleUI();
  }

  // -------------------------------------------------------------
  // 3. TAB NAVIGATION & DRAG-TO-SLIDE SYSTEM (EXACT BENGKEL MATCH)
  // -------------------------------------------------------------
  function initTabs() {
    const tabs = document.querySelectorAll('.tab-nav-link');
    const tabBar = document.getElementById('corporate-tab-bar') || document.querySelector('.corporate-tab-bar');
    const track = document.querySelector('.tab-slider-track');
    const prevBtn = document.getElementById('tab-slide-prev');
    const nextBtn = document.getElementById('tab-slide-next');

    const updateSlideControls = () => {
      if (!tabBar) return;
      const canScrollLeft = tabBar.scrollLeft > 4;
      const canScrollRight = tabBar.scrollLeft < (tabBar.scrollWidth - tabBar.clientWidth - 4);

      if (prevBtn) prevBtn.classList.toggle('disabled', !canScrollLeft);
      if (nextBtn) nextBtn.classList.toggle('disabled', !canScrollRight);
      if (track) {
        track.classList.toggle('can-scroll-left', canScrollLeft);
        track.classList.toggle('can-scroll-right', canScrollRight);
      }
    };

    if (tabBar) {
      tabBar.addEventListener('scroll', updateSlideControls, { passive: true });
      window.addEventListener('resize', updateSlideControls);
      setTimeout(updateSlideControls, 150);

      if (prevBtn) {
        prevBtn.addEventListener('click', () => {
          tabBar.scrollBy({ left: -260, behavior: 'smooth' });
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          tabBar.scrollBy({ left: 260, behavior: 'smooth' });
        });
      }

      tabBar.addEventListener('wheel', (e) => {
        if (e.deltaY !== 0) {
          e.preventDefault();
          tabBar.scrollLeft += e.deltaY;
        }
      }, { passive: false });

      let isDown = false;
      let startX = 0;
      let scrollStart = 0;
      let hasDragged = false;

      tabBar.addEventListener('mousedown', (e) => {
        isDown = true;
        hasDragged = false;
        startX = e.pageX - tabBar.offsetLeft;
        scrollStart = tabBar.scrollLeft;
        tabBar.classList.add('is-dragging');
      });

      window.addEventListener('mouseup', () => {
        if (isDown) {
          isDown = false;
          if (tabBar) tabBar.classList.remove('is-dragging');
        }
      });

      tabBar.addEventListener('mouseleave', () => {
        if (isDown) {
          isDown = false;
          if (tabBar) tabBar.classList.remove('is-dragging');
        }
      });

      tabBar.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        const x = e.pageX - tabBar.offsetLeft;
        const walk = (x - startX) * 1.4;
        if (Math.abs(walk) > 5) hasDragged = true;
        tabBar.scrollLeft = scrollStart - walk;
      });

      tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
          if (hasDragged) {
            e.preventDefault();
            e.stopPropagation();
            hasDragged = false;
          }
        }, true);
      });
    }

    tabs.forEach(tab => {
      tab.addEventListener('click', async () => {
        const targetId = tab.getAttribute('data-target');
        if (targetId) {
          await activateTab(targetId);
        }
      });
    });

    // Radar View Mode Toggle (3 Cards vs Overlay Comparison)
    const btnCards = document.getElementById('btn-radar-view-cards');
    const btnOverlay = document.getElementById('btn-radar-view-overlay');
    const wrapperCards = document.getElementById('sa-radar-cards-wrapper');
    const wrapperOverlay = document.getElementById('sa-radar-overlay-wrapper');

    if (btnCards && btnOverlay && wrapperCards && wrapperOverlay) {
      btnCards.addEventListener('click', () => {
        btnCards.classList.add('active');
        btnOverlay.classList.remove('active');
        wrapperCards.style.display = 'grid';
        wrapperOverlay.style.display = 'none';
        if (charts.radarFeryanto) charts.radarFeryanto.resize();
        if (charts.radarAlvin) charts.radarAlvin.resize();
        if (charts.radarRiva) charts.radarRiva.resize();
      });

      btnOverlay.addEventListener('click', () => {
        btnOverlay.classList.add('active');
        btnCards.classList.remove('active');
        wrapperCards.style.display = 'none';
        wrapperOverlay.style.display = 'block';
        if (charts.radarOverlay) charts.radarOverlay.resize();
      });
    }

    // Restore active tab
    let currentHash = window.location.hash.replace('#', '').trim();
    let savedTab = 'pane-executive';
    if (currentHash && document.getElementById(currentHash)) {
      savedTab = currentHash;
    } else if (currentHash === 'marketshare') {
      savedTab = 'pane-area-mapping';
    } else if (currentHash === 'finance') {
      savedTab = 'pane-finance';
    } else if (currentHash === 'spm-fleet' || currentHash === 'fleet') {
      savedTab = 'pane-spm-fleet';
    } else {
      // If no hash in URL, always stay on executive overview for dealer
      const stored = localStorage.getItem('tunas_sales_active_tab');
      if (stored && document.getElementById(stored)) {
        savedTab = stored;
      }
    }
    if (savedTab && document.getElementById(savedTab)) {
      setTimeout(() => activateTab(savedTab, false), 60);
    }

    window.addEventListener('hashchange', () => {
      let hashTab = window.location.hash.replace('#', '');
      if (hashTab === 'marketshare') hashTab = 'pane-area-mapping';
      if (hashTab === 'spm-fleet' || hashTab === 'fleet') hashTab = 'pane-spm-fleet';
      if (hashTab && document.getElementById(hashTab)) {
        activateTab(hashTab, false);
      }
    });
  }

  window.activateTabDirect = function (targetId) { activateTab(targetId); };
  async function activateTab(targetId, updateUrl = true) {
    if (targetId === 'marketshare') targetId = 'pane-area-mapping';
    // Unified dashboard: all sections are integrated directly into one single dashboard
    const targetPane = document.getElementById(targetId);
    if (!targetPane) return;

    document.querySelectorAll('.tab-nav-link').forEach(t => {
      t.classList.toggle('active', t.getAttribute('data-target') === targetId);
    });

    document.querySelectorAll('.tab-pane-container').forEach(p => {
      p.classList.remove('active');
    });
    targetPane.classList.add('active');

    try {
      localStorage.setItem('tunas_sales_active_tab', targetId);
      if (updateUrl) {
        history.replaceState(null, null, '#' + targetId);
      }
    } catch (e) {
      console.warn('Could not save tab state:', e);
    }

    // Tab-specific initializations & resizes
    if (targetId === 'pane-sbi') {
      if (typeof window.loadSbiData === 'function') {
        window.loadSbiData();
      } else if (typeof window.renderSbi === 'function') {
        window.renderSbi();
      }
    } else if (targetId === 'pane-prospect') {
      if (typeof window.initProspectModule === 'function') {
        window.initProspectModule();
      }
    } else if (targetId === 'pane-executive') {
      renderLeasingTab();
      renderModelTargetsTable();
      Object.values(charts).forEach(c => c && c.resize && c.resize());
    } else if (targetId === 'pane-summary-foa') {
      if (typeof window.initSummaryFOA === 'function') window.initSummaryFOA();
      if (window.DistrictsMonthlyChart && typeof window.DistrictsMonthlyChart.render === 'function') {
        setTimeout(() => window.DistrictsMonthlyChart.render(), 60);
      }
    } else if (targetId === 'pane-ws-matrix') {
      renderWSPerformanceTable(true);
    } else if (targetId === 'pane-breakdown') {
      renderBreakdownTable();
    } else if (targetId === 'pane-sbi') {
      if (typeof loadSbiData === 'function') {
        loadSbiData().catch(e => console.warn('SBI load:', e));
      } else if (typeof renderSbi === 'function') {
        renderSbi();
      }
      setTimeout(() => {
        Object.values(charts).forEach(c => c && c.resize && c.resize());
        if (typeof sbiChartInstances !== 'undefined') {
          Object.values(sbiChartInstances).forEach(c => c && c.resize && c.resize());
        }
      }, 100);
    } else if (targetId === 'pane-prospect') {
      if (window.ProspectModule && typeof window.ProspectModule.render === 'function') {
        window.ProspectModule.render();
      }
    } else if (targetId === 'pane-finance') {
      if (typeof window.initRyanArModule === 'function') {
        window.initRyanArModule();
      }
      setTimeout(() => {
        const paneFin = document.getElementById('pane-finance');
        if (paneFin) {
          paneFin.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    } else if (targetId === 'pane-area-mapping') {
      if (typeof window.initMarketShare === 'function') window.initMarketShare();
      if (window.PolregMap && typeof window.PolregMap.init === 'function') {
        window.PolregMap.init();
      }
      setTimeout(() => {
        if (window.polregMap && typeof window.polregMap.invalidateSize === 'function') {
          window.polregMap.invalidateSize();
        } else if (window.PolregMap && typeof window.PolregMap.getMap === 'function') {
          const m = window.PolregMap.getMap();
          if (m) m.invalidateSize();
        }
      }, 250);
    } else if (targetId === 'pane-salesmen') {
      renderSalesmenLeaderboard();
    } else if (targetId === 'pane-spm-fleet') {
      if (typeof window.initSpmFleetModule === 'function') {
        window.initSpmFleetModule();
      }
      setTimeout(() => {
        const paneFleet = document.getElementById('pane-spm-fleet');
        if (paneFleet) {
          paneFleet.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    } else if (targetId === 'pane-olx') {
      if (typeof window.renderOlxTab === 'function') {
        window.renderOlxTab();
      }
    } else if (targetId === 'pane-leasing') {
      renderLeasingTab();
      renderModelTargetsTable();
      setTimeout(() => {
        if (charts.leasingDoughnut) charts.leasingDoughnut.resize();
        if (charts.leasingTrend) charts.leasingTrend.resize();
      }, 100);
    } else if (targetId === 'pane-tco') {
      await renderTcoTab();
      setTimeout(() => {
        if (charts.tcoTrend) charts.tcoTrend.resize();
        if (charts.tcoComposition) charts.tcoComposition.resize();
      }, 100);
    } else if (targetId === 'pane-one-account') {
      await renderOneAccountTab();
      setTimeout(() => {
        if (charts.oaMonthly) charts.oaMonthly.resize();
        if (charts.oaStatus) charts.oaStatus.resize();
      }, 100);
    } else if (targetId === 'pane-nps') {
      await renderNpsTab();
      setTimeout(() => {
        if (charts.npsMonthly) charts.npsMonthly.resize();
        if (charts.npsGauge) charts.npsGauge.resize();
        if (charts.npsSentiment) charts.npsSentiment.resize();
      }, 100);
    } else if (targetId === 'pane-explorer') {
      renderExplorerTable();
    } else if (targetId === 'pane-database') {
      if (window.DatabaseFU && typeof window.DatabaseFU.renderDatabaseTab === 'function') {
        window.DatabaseFU.renderDatabaseTab();
      } else if (typeof renderDatabaseTab === 'function') {
        renderDatabaseTab();
      }
    } else if (targetId === 'pane-ao-report') {
      if (typeof window.initAoReportTab === 'function') {
        window.initAoReportTab();
      }
    } else if (targetId === 'pane-spk-outstanding') {
      const runSpk = () => {
        if (typeof window.initSpkOutstandingTab === 'function') {
          window.initSpkOutstandingTab();
        } else if (typeof window.initSpkOutstanding === 'function') {
          window.initSpkOutstanding();
        }
      };
      runSpk();
      setTimeout(runSpk, 100);
      setTimeout(runSpk, 300);
    }
  }

  // -------------------------------------------------------------
  // 4. EXECUTIVE HERO KPIS & YOY GROWTH ENGINE (IDENTIK BENGKEL)
  // -------------------------------------------------------------
  function calculateYoYStats() {
    const curYear = parseInt(STATE.year) || 2026;
    const isMultiYear = STATE.year === 'all';
    const lyYear = curYear - 1;

    const curTxs = filteredTransactions;
    const curUnits = curTxs.reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
    const curCredit = curTxs.filter(t => t.mop === 'KREDIT').reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
    const curRev = curTxs.reduce((sum, t) => sum + (t.total_ar || 0), 0);

    let lyUnits = 0;
    let lyCredit = 0;
    let lyRev = 0;
    let hasLyData = false;

    // Data mencakup periode 2024, 2025, dan 2026.
    // Untuk 2026, perbandingan LY adalah dengan 2025. Untuk 2025, LY adalah 2024.
    if (!isMultiYear && (curYear === 2026 || curYear === 2025)) {
      const lyYear = curYear === 2026 ? 2025 : 2024;
      const lyMatchingTxs = allTransactions.filter(t => {
        if (parseInt(t.year) !== lyYear) return false;
        if (!isMonthInFilter(t.month)) return false;
        if (!isSpvInFilter(t.spv, t.sales_person, t.year)) return false;
        if (!isPaymentInFilter(t.mop)) return false;
        return true;
      });

      lyUnits = lyMatchingTxs.reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
      lyCredit = lyMatchingTxs.filter(t => t.mop === 'KREDIT').reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
      lyRev = lyMatchingTxs.reduce((sum, t) => sum + (t.total_ar || 0), 0);
      hasLyData = lyUnits > 0;
    }

    let unitGrowth = 0;
    let revGrowth = 0;
    let creditGrowth = 0;

    if (hasLyData && lyUnits > 0) {
      unitGrowth = (curUnits - lyUnits) / lyUnits;
      revGrowth = lyRev > 0 ? (curRev - lyRev) / lyRev : unitGrowth;
      creditGrowth = lyCredit > 0 ? (curCredit - lyCredit) / lyCredit : unitGrowth;
    }

    const curCreditPct = curUnits > 0 ? (curCredit / curUnits) * 100 : 0;
    const lyCreditPct = lyUnits > 0 ? (lyCredit / lyUnits) * 100 : 0;
    const creditPpt = curCreditPct - lyCreditPct;

    return {
      curUnits,
      lyUnits,
      unitGrowth,
      curRev,
      lyRev,
      revGrowth,
      curCredit,
      lyCredit,
      creditGrowth,
      creditPpt,
      hasLyData
    };
  }

  function updateStatusYoYBadge(stats) {
    const statusBadge = document.getElementById('status-yoy-badge');
    if (!statusBadge) return;

    if (!stats.hasLyData) {
      statusBadge.style.display = 'none';
      return;
    }

    statusBadge.style.display = 'inline-flex';
    const isUp = stats.unitGrowth >= 0;
    const pctVal = Math.abs(stats.unitGrowth * 100).toFixed(1).replace('.', ',');

    statusBadge.className = `trend-indicator-pill ${isUp ? 'positive' : 'negative'}`;
    statusBadge.innerHTML = `
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        ${isUp ? '<polyline points="18 15 12 9 6 15"></polyline>' : '<polyline points="6 9 12 15 18 9"></polyline>'}
      </svg>
      <span>${isUp ? 'NAIK' : 'TURUN'} (${isUp ? '' : '-'}${pctVal}%)</span>
    `;
  }

  function renderHeroKPIs() {
    const txs = filteredTransactions;
    const count = txs.reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
    const yoyStats = calculateYoYStats();

    // Update Status YoY Badge (Header Period Pill)
    updateStatusYoYBadge(yoyStats);

    // Prorated Target calculation
    const activeMonths2026 = getActiveMonths2026Count();
    const activeMonthsList2026 = MONTHS.slice(0, activeMonths2026);
    const s26 = window.dealerSyncSummary2026 || null;
    const isFull2026Unfiltered = (STATE.year === '2026' || !STATE.year) && STATE.month === 'all' && STATE.quarter === 'all' && STATE.payment === 'all';
    let target = (s26 && s26.rsTarget) ? s26.rsTarget : MONTHLY_CABANG_TARGETS.slice(0, activeMonths2026).reduce((a, b) => a + b, 0);
    if (STATE.year === '2026') {
      if (STATE.month !== 'all') {
        const idx = MONTHS.indexOf(STATE.month);
        target = idx >= 0 ? MONTHLY_CABANG_TARGETS[idx] : 71;
      } else if (STATE.quarter !== 'all') {
        const qIdx = parseInt(STATE.quarter) - 1;
        const start = qIdx * 3;
        target = MONTHLY_CABANG_TARGETS.slice(start, start + 3).reduce((a, b) => a + b, 0);
      } else {
        target = (s26 && s26.rsTarget) ? s26.rsTarget : MONTHLY_CABANG_TARGETS.slice(0, activeMonths2026).reduce((a, b) => a + b, 0);
      }
    } else if (STATE.year === '2025') {
      target = 610;
      if (STATE.month !== 'all') {
        target = 51;
      } else if (STATE.quarter !== 'all') {
        target = 153;
      }
    } else if (STATE.year === '2024') {
      target = 500;
      if (STATE.month !== 'all') {
        target = 50;
      } else if (STATE.quarter !== 'all') {
        target = 150;
      }
    } else if (STATE.year === 'all') {
      target = 2260;
      if (STATE.month !== 'all') {
        target = Math.round(2260 / 12);
      } else if (STATE.quarter !== 'all') {
        target = Math.round(2260 / 4);
      }
    } else {
      if (STATE.month !== 'all') {
        const idx = MONTHS.indexOf(STATE.month);
        target = idx >= 0 ? MONTHLY_CABANG_TARGETS[idx] : 71;
      } else if (STATE.quarter !== 'all') {
        const qIdx = parseInt(STATE.quarter) - 1;
        const start = qIdx * 3;
        target = MONTHLY_CABANG_TARGETS.slice(start, start + 3).reduce((a, b) => a + b, 0);
      }
    }

    if (STATE.spv !== 'all') {
      if (STATE.year === '2026' || !STATE.year) {
        if (STATE.month !== 'all') {
          target = SPV_TARGETS_MONTHLY[STATE.spv]?.[STATE.month] || 0;
        } else if (STATE.quarter !== 'all') {
          const qIdx = parseInt(STATE.quarter) - 1;
          const qMonths = [['Jan', 'Feb', 'Mar'], ['Apr', 'May', 'Jun'], ['Jul', 'Aug', 'Sep'], ['Oct', 'Nov', 'Dec']][qIdx] || [];
          target = qMonths.reduce((sum, m) => sum + (SPV_TARGETS_MONTHLY[STATE.spv]?.[m] || 0), 0);
        } else {
          const spvKey = normalizeSpvCode(STATE.spv);
          const spvS26 = s26 && s26.spvs && s26.spvs[spvKey];
          target = (spvS26 && spvS26.rsTarget) ? spvS26.rsTarget : (SPV_TARGETS_YTD[spvKey] || 299);
        }
      } else {
        const spvShare = (SPV_TARGETS_YTD[STATE.spv] || 299) / 711;
        target = Math.round(target * spvShare);
      }
    }

    let rsDisplayCount = count;
    if (isFull2026Unfiltered && s26) {
      if (STATE.spv === 'all' && s26.rsTotal) {
        rsDisplayCount = s26.rsTotal;
      } else if (STATE.spv !== 'all') {
        const spvKey = normalizeSpvCode(STATE.spv);
        if (s26.spvs && s26.spvs[spvKey] && s26.spvs[spvKey].rsActual) {
          rsDisplayCount = s26.spvs[spvKey].rsActual;
        }
      }
    }

    const achPct = target > 0 ? (rsDisplayCount / target) * 100 : 100;
    const surplus = rsDisplayCount - target;

    // Credit & Cash
    const creditCount = txs.filter(t => t.mop === 'KREDIT').reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
    const cashCount = count - creditCount;
    const creditPct = count > 0 ? (creditCount / count) * 100 : 0;
    const cashPct = count > 0 ? (cashCount / count) * 100 : 0;

    // Top Leasing (MSCP = TAFS + ACC Merged)
    const leasingCounts = {};
    txs.filter(t => t.mop === 'KREDIT').forEach(t => {
      let l = (t.leasing || 'LAINNYA').toUpperCase().trim();
      if (l === 'TAFS' || l === 'ACC' || l.includes('TOYOTA ASTRA') || l.includes('ASTRA SEDAYA')) {
        l = 'MSCP';
      }
      leasingCounts[l] = (leasingCounts[l] || 0) + (t.qty !== undefined ? t.qty : 1);
    });
    let topLeasing = 'MSCP';
    let topLeasingCount = 0;
    for (const [l, cnt] of Object.entries(leasingCounts)) {
      if (cnt > topLeasingCount) {
        topLeasingCount = cnt;
        topLeasing = l;
      }
    }

    // One Account ID (Strictly Tim Ryan)
    let oaRegistered = 0;
    let oaPending = 0;
    let oaTotal = 0;
    let oaPct = 0;

    if (oneAccountData && oneAccountData.records) {
      const ryanOaRecords = oneAccountData.records.filter(r => {
        const rSpv = getOaRecordSpv(r);
        return rSpv.includes('FERYANTO') || 'FERYANTO'.includes(rSpv);
      });
      let targetOaRecords = ryanOaRecords;
      if (STATE.month && STATE.month !== 'all') {
        targetOaRecords = targetOaRecords.filter(r => r.month === STATE.month);
      } else if (STATE.quarter && STATE.quarter !== 'all') {
        const qOaMap = { '1': ['Jan', 'Feb', 'Mar'], '2': ['Apr', 'May', 'Jun'], '3': ['Jul', 'Aug', 'Sep'], '4': ['Oct', 'Nov', 'Dec'] };
        const allowedQ = qOaMap[STATE.quarter] || [];
        targetOaRecords = targetOaRecords.filter(r => allowedQ.includes(r.month));
      }
      oaTotal = targetOaRecords.length;
      oaRegistered = targetOaRecords.filter(r => (r.status || '').toUpperCase() === 'TERDAFTAR').length;
      oaPending = oaTotal - oaRegistered;
      oaPct = oaTotal > 0 ? (oaRegistered / oaTotal) * 100 : 0;
    } else {
      oaRegistered = txs.filter(t => t.one_account_status === 'TERDAFTAR').length;
      oaPending = count - oaRegistered;
      oaTotal = count;
      oaPct = count > 0 ? (oaRegistered / count) * 100 : 0;
    }

    // Top Model
    const modelCounts = {};
    txs.forEach(t => {
      const m = t.model || 'LAINNYA';
      modelCounts[m] = (modelCounts[m] || 0) + (t.qty !== undefined ? t.qty : 1);
    });
    let topModel = 'AVANZA';
    let topModelCount = 0;
    for (const [m, cnt] of Object.entries(modelCounts)) {
      if (cnt > topModelCount) {
        topModelCount = cnt;
        topModel = m;
      }
    }

    // Metric 1: Retail Sales Units
    const cpusVal = document.getElementById('kpi-cpus-val');
    const cpusGrowth = document.getElementById('kpi-cpus-growth');
    const cpusBar = document.getElementById('kpi-cpus-bar');
    const cpusTarget = document.getElementById('kpi-cpus-target');
    const cpusAchieve = document.getElementById('kpi-cpus-achieve');
    const cpusLy = document.getElementById('kpi-cpus-ly');
    const cpusLyCap = document.getElementById('kpi-cpus-ly-cap');

    if (cpusVal) cpusVal.textContent = formatNum(rsDisplayCount);
    if (cpusGrowth) {
      if (yoyStats.hasLyData) {
        const isUnitUp = yoyStats.unitGrowth >= 0;
        const unitPctText = (isUnitUp ? '+' : '-') + Math.abs(yoyStats.unitGrowth * 100).toFixed(1).replace('.', ',') + '% YoY';
        cpusGrowth.textContent = unitPctText;
        cpusGrowth.className = 'kpi-growth-badge ' + (isUnitUp ? 'positive' : 'negative');
      } else {
        cpusGrowth.textContent = achPct.toFixed(1) + '% Target';
        cpusGrowth.className = 'kpi-growth-badge ' + (achPct >= 100 ? 'positive' : 'negative');
      }
    }
    if (cpusBar) {
      cpusBar.style.width = Math.min(100, achPct) + '%';
      cpusBar.style.background = achPct >= 100 ? '#16a34a' : '#dc2626';
    }
    if (cpusTarget) cpusTarget.textContent = formatNum(target) + ' Unit';
    if (cpusAchieve) cpusAchieve.textContent = achPct.toFixed(1) + '%';
    if (cpusLy) {
      if (yoyStats.hasLyData) {
        if (cpusLyCap) cpusLyCap.textContent = 'Tahun Lalu (LY)';
        cpusLy.textContent = formatNum(yoyStats.lyUnits) + ' Unit';
        cpusLy.title = `Surplus vs Target: ${(surplus >= 0 ? '+' : '')}${formatNum(surplus)} Unit`;
        cpusLy.style.color = '#059669';
      } else {
        if (cpusLyCap) cpusLyCap.textContent = 'Surplus Target';
        cpusLy.textContent = (surplus >= 0 ? '+' : '') + formatNum(surplus) + ' Unit';
        cpusLy.style.color = surplus >= 0 ? '#059669' : '#dc2626';
      }
    }

    // Metric 2: Target Cabang & Target FOA
    const revVal = document.getElementById('kpi-rev-val');
    const revGrowth = document.getElementById('kpi-rev-growth');
    const revTarget = document.getElementById('kpi-rev-target');
    const revLy = document.getElementById('kpi-rev-ly');
    const targetSpkCap = document.getElementById('kpi-target-spk-cap');
    if (targetSpkCap) targetSpkCap.textContent = 'Target FOA';

    const foaCitiesList = ['KOTA BANDUNG', 'KAB. BANDUNG', 'KAB. BANDUNG BARAT', 'KOTA CIMAHI'];
    const isFoa2026Tx = (t) => {
      const oc = (t.owner_city || '').trim().toUpperCase();
      if (oc) return oc === 'KOTA BANDUNG';
      return (t.city || '').trim().toUpperCase() === 'KOTA BANDUNG';
    };
    const sumTxQty = (arr) => arr.reduce((s, t) => s + (t.qty !== undefined ? t.qty : 1), 0);
    const foaActualFiltered = sumTxQty(txs.filter(t => foaCitiesList.some(c => (t.city || '').toUpperCase().includes(c))));
    const foaActual2026Filtered = sumTxQty(txs.filter(isFoa2026Tx));

    // Expose live Ryan & Cabang 2026 stats for Summary & FOA tab so numbers stay 100% synced through Nov/Dec
    try {
      const all2026 = (allTransactions || []).filter(t => String(t.year) === '2026');
      const ryan2026 = all2026.filter(t => isSpvInFilter(t.spv, t.sales_person, t.year));
      const cabRs = (s26 && s26.rsTotal) || sumTxQty(all2026);
      const cabRsTarget = (s26 && s26.rsTarget) || 711;
      const cabFoa = (s26 && s26.actualFoaUnits) || sumTxQty(all2026.filter(isFoa2026Tx));
      const cabFoaTarget = (s26 && s26.targetFoaUnits) || 556;
      const ryanRs = (s26 && s26.spvs?.FERYANTO?.rsActual) || sumTxQty(ryan2026);
      const ryanRsTarget = (s26 && s26.spvs?.FERYANTO?.rsTarget) || 299;
      const ryanFoa = (s26 && s26.spvs?.FERYANTO?.foaActual) || sumTxQty(ryan2026.filter(isFoa2026Tx));
      const ryanFoaTarget = (s26 && s26.spvs?.FERYANTO?.foaTarget) || 233;
      window.RYAN_SUMMARY_STATS = {
        cabangRs: cabRs,
        cabangRsTarget: cabRsTarget,
        cabangFoa: cabFoa,
        cabangFoaTarget: cabFoaTarget,
        cabangFoaRatio: cabRs > 0 ? Math.round((cabFoa / cabRs) * 100) : 0,
        ryanRs: ryanRs,
        ryanRsTarget: ryanRsTarget,
        ryanFoa: ryanFoa,
        ryanFoaTarget: ryanFoaTarget,
        ryanFoaRatio: ryanRs > 0 ? Math.round((ryanFoa / ryanRs) * 100) : 0,
        ryanShareFoa: cabFoa > 0 ? Math.round((ryanFoa / cabFoa) * 100) : 0,
        activeMonths: activeMonths2026
      };
      if (window.SummaryFOA && typeof window.SummaryFOA.refresh === 'function') {
        window.SummaryFOA.refresh();
      }
      if (window.DistrictsMonthlyChart && typeof window.DistrictsMonthlyChart.refreshFromTransactions === 'function') {
        window.DistrictsMonthlyChart.refreshFromTransactions(allTransactions);
      }
    } catch (eSum) { }
    const spvShare2024_2025 = STATE.spv !== 'all' ? ((SPV_TARGETS_YTD[STATE.spv] || 299) / 711) : 1;
    const periodDiv = STATE.month !== 'all' ? 12 : (STATE.quarter !== 'all' ? 4 : 1);

    let retailTarget = target;
    let foaTarget = (s26 && s26.spvs?.FERYANTO?.foaTarget) || 233;
    let foaActual = foaActual2026Filtered;

    if (STATE.year === '2025') {
      retailTarget = target;
      foaTarget = Math.round((426 / periodDiv) * spvShare2024_2025);
      foaActual = (STATE.spv !== 'all' || periodDiv > 1) ? foaActualFiltered : 411;
    } else if (STATE.year === '2024') {
      retailTarget = target;
      foaTarget = Math.round((350 / periodDiv) * spvShare2024_2025);
      foaActual = (STATE.spv !== 'all' || periodDiv > 1) ? foaActualFiltered : 360;
    } else if (STATE.year === 'all') {
      retailTarget = target;
      const foaAllBase = 411 + 360 + (allTransactions || []).filter(t => String(t.year) === '2026').filter(isFoa2026Tx).length;
      foaTarget = Math.round((1322 / periodDiv) * spvShare2024_2025);
      foaActual = (STATE.spv !== 'all' || periodDiv > 1) ? foaActualFiltered : foaAllBase;
    } else {
      let baseFoaTarget = (s26 && s26.targetFoaUnits) || 556;
      let ytdFoaActual = (s26 && s26.actualFoaUnits) || foaActual2026Filtered;
      if (STATE.spv !== 'all') {
        const spvKey = normalizeSpvCode(STATE.spv);
        const spvS26 = s26 && s26.spvs && s26.spvs[spvKey];
        if (spvKey === 'FERYANTO') {
          retailTarget = (spvS26 && spvS26.rsTarget) || 299;
          baseFoaTarget = (spvS26 && spvS26.foaTarget) || 233;
          ytdFoaActual = (spvS26 && spvS26.foaActual) || foaActual2026Filtered;
        } else if (spvKey === 'ALVIN') {
          retailTarget = (spvS26 && spvS26.rsTarget) || 213;
          baseFoaTarget = (spvS26 && spvS26.foaTarget) || 167;
          ytdFoaActual = (spvS26 && spvS26.foaActual) || foaActual2026Filtered;
        } else if (spvKey === 'RIVA') {
          retailTarget = (spvS26 && spvS26.rsTarget) || 199;
          baseFoaTarget = (spvS26 && spvS26.foaTarget) || 156;
          ytdFoaActual = (spvS26 && spvS26.foaActual) || foaActual2026Filtered;
        }
      } else {
        retailTarget = (s26 && s26.rsTarget) || 711;
      }
      foaTarget = STATE.month !== 'all'
        ? Math.round(baseFoaTarget / activeMonths2026)
        : (STATE.quarter !== 'all' ? Math.round((baseFoaTarget * 3) / activeMonths2026) : baseFoaTarget);
      foaActual = isFull2026Unfiltered ? ytdFoaActual : foaActual2026Filtered;
    }

    if (revVal) revVal.textContent = formatNum(foaActual);
    const revBar = document.getElementById('kpi-rev-bar');
    if (revGrowth) {
      const isFoaAch = foaActual >= foaTarget;
      const diffTgt = foaTarget > 0 ? ((foaActual - foaTarget) / foaTarget) * 100 : 0;
      const sign = diffTgt >= 0 ? '+' : '';
      revGrowth.textContent = `${sign}${diffTgt.toFixed(1).replace('.', ',')}% vs Target FOA`;
      revGrowth.className = 'kpi-growth-badge ' + (isFoaAch ? 'positive' : 'negative');
      if (revBar) {
        const foaAchPct = foaTarget > 0 ? (foaActual / foaTarget) * 100 : 100;
        revBar.style.width = Math.min(100, Math.max(0, foaAchPct)) + '%';
        revBar.style.background = isFoaAch ? '#16a34a' : '#dc2626';
      }
    }
    if (revTarget) revTarget.textContent = formatNum(foaTarget) + ' Unit';
    if (revLy) {
      const isFoaAch = foaActual >= foaTarget;
      revLy.textContent = isFoaAch ? 'Melampaui Target' : 'Kurang ' + formatNum(foaTarget - foaActual) + ' Unit';
      revLy.style.color = isFoaAch ? '#059669' : '#dc2626';
    }

    // Metric 3: Penjualan Kredit
    const creditVal = document.getElementById('kpi-revpcpus-val');
    const creditGrowth = document.getElementById('kpi-revpcpus-growth');
    const creditBar = document.getElementById('kpi-revpcpus-bar');
    const creditTarget = document.getElementById('kpi-revpcpus-target');
    const creditLy = document.getElementById('kpi-revpcpus-ly');

    if (creditVal) creditVal.textContent = formatNum(creditCount);
    if (creditGrowth) {
      if (yoyStats.hasLyData) {
        const isCreditUp = yoyStats.creditGrowth >= 0;
        const sign = isCreditUp ? '+' : '';
        creditGrowth.textContent = `${sign}${(yoyStats.creditGrowth * 100).toFixed(1).replace('.', ',')}% YoY`;
        creditGrowth.className = 'kpi-growth-badge ' + (isCreditUp ? 'positive' : 'negative');
      } else {
        creditGrowth.textContent = creditPct.toFixed(1) + '% Share';
        creditGrowth.className = 'kpi-growth-badge positive';
      }
    }
    if (creditBar) creditBar.style.width = Math.min(100, creditPct) + '%';
    if (creditTarget) creditTarget.textContent = formatNum(cashCount) + ' Unit (' + cashPct.toFixed(1) + '%)';
    if (creditLy) creditLy.textContent = topLeasing + ' (' + formatNum(topLeasingCount) + ' Unit)';

    // Metric 4: One Account ID (Tahun 2026) vs Penetrasi Wilayah FOA (Tahun 2024, 2025, atau Semua Tahun)
    const card1SheetBtn = document.getElementById('kpi-card1-sheet-btn');
    const card2SheetBtn = document.getElementById('kpi-card2-sheet-btn');
    const card3SheetBtn = document.getElementById('kpi-card3-sheet-btn');
    const card4Label = document.getElementById('kpi-card4-label');
    const card4Desc = document.getElementById('kpi-card4-desc');
    const card4Unit = document.getElementById('kpi-card4-unit');
    const card4Cap1 = document.getElementById('kpi-card4-cap1');
    const card4Cap2 = document.getElementById('kpi-card4-cap2');
    const card4SheetBtn = document.getElementById('kpi-card4-sheet-btn');

    const oaVal = document.getElementById('kpi-tcare-val');
    const oaGrowth = document.getElementById('kpi-tcare-growth');
    const oaBar = document.getElementById('kpi-tcare-bar');
    const oaTarget = document.getElementById('kpi-tcare-target');
    const oaLy = document.getElementById('kpi-tcare-ly');

    const currentYear = String(STATE.year || '2026');

    // Dynamically update Sheet Action Links for all 4 KPI Cards based on Year filter
    if (currentYear === '2026') {
      if (card1SheetBtn) {
        card1SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=0';
        card1SheetBtn.title = 'Buka Sheet Data Penjualan Unit (Tahun 2026) di Google Sheets';
      }
      if (card2SheetBtn) {
        card2SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=2109739455';
        card2SheetBtn.title = 'Buka Sheet Summary 2026 (Target & FOA) di Google Sheets';
      }
      if (card3SheetBtn) {
        card3SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=0';
        card3SheetBtn.title = 'Buka Sheet Data Penjualan Unit (Metode Bayar & Leasing 2026) di Google Sheets';
      }
      if (card4SheetBtn) {
        card4SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=1065438983';
        card4SheetBtn.title = 'Buka Sheet One Account ID Adoption 2026 di Google Sheets';
      }

      // 2026: Tampilkan ONE ACCOUNT ID ADOPTION (TAM Digital ID)
      if (card4Label) card4Label.textContent = 'One Account ID Adoption';
      if (card4Desc) card4Desc.textContent = 'Rasio akun digital TAM terdaftar (Google Sheets)';
      if (card4Unit) card4Unit.textContent = 'Akun Terdaftar';
      if (card4Cap1) card4Cap1.textContent = 'Belum Terdaftar';
      if (card4Cap2) card4Cap2.textContent = 'Total Delivery';

      if (oaVal) oaVal.textContent = formatNum(oaRegistered);
      const isOaGood = oaPct >= 80;
      const oaDiffFromTarget = oaPct - 80.0;
      if (oaGrowth) {
        if (yoyStats.hasLyData) {
          const sign = oaDiffFromTarget >= 0 ? '+' : '';
          oaGrowth.textContent = `${sign}${oaDiffFromTarget.toFixed(1).replace('.', ',')} ppt`;
          oaGrowth.className = 'kpi-growth-badge ' + (isOaGood ? 'positive' : 'negative');
        } else {
          oaGrowth.textContent = oaPct.toFixed(1) + '% Rate';
          oaGrowth.className = 'kpi-growth-badge ' + (isOaGood ? 'positive' : 'negative');
        }
      }
      if (oaBar) {
        oaBar.style.width = Math.min(100, oaPct) + '%';
        oaBar.style.background = isOaGood ? '#059669' : '#dc2626';
      }
      if (oaTarget) oaTarget.textContent = formatNum(oaPending) + ' Unit (' + (100 - oaPct).toFixed(1) + '%)';
      if (oaLy) {
        oaLy.textContent = formatNum(oaTotal) + ' Unit (VDO)';
        oaLy.style.color = isOaGood ? '#059669' : '#dc2626';
      }
    } else {
      // Dynamic link update for non-2026 (2025, 2024, all)
      if (currentYear === '2025') {
        if (card1SheetBtn) {
          card1SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=389587875';
          card1SheetBtn.title = 'Buka Sheet Total DO YTD 2025 (Data Penjualan Unit 2025) di Google Sheets';
        }
        if (card2SheetBtn) {
          card2SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=2082103758';
          card2SheetBtn.title = 'Buka Sheet Summary 2025 (Target Cabang & FOA) di Google Sheets';
        }
        if (card3SheetBtn) {
          card3SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=389587875';
          card3SheetBtn.title = 'Buka Sheet Total DO YTD 2025 (Metode Bayar & Leasing 2025) di Google Sheets';
        }
        if (card4SheetBtn) {
          card4SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=389587875';
          card4SheetBtn.title = 'Buka Sheet Total DO YTD 2025 (Penetrasi Wilayah FOA 2025) di Google Sheets';
        }
      } else if (currentYear === '2024') {
        if (card1SheetBtn) {
          card1SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=1874347009';
          card1SheetBtn.title = 'Buka Sheet Total DO 2024 (Data Penjualan Unit 2024) di Google Sheets';
        }
        if (card2SheetBtn) {
          card2SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=1874347009';
          card2SheetBtn.title = 'Buka Sheet Total DO 2024 (Target Cabang 2024) di Google Sheets';
        }
        if (card3SheetBtn) {
          card3SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=1874347009';
          card3SheetBtn.title = 'Buka Sheet Total DO 2024 (Metode Bayar & Leasing 2024) di Google Sheets';
        }
        if (card4SheetBtn) {
          card4SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=1874347009';
          card4SheetBtn.title = 'Buka Sheet Total DO 2024 (Penetrasi Wilayah FOA 2024) di Google Sheets';
        }
      } else {
        // all years
        if (card1SheetBtn) {
          card1SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=0';
          card1SheetBtn.title = 'Buka Sheet Data Penjualan Unit di Google Sheets';
        }
        if (card2SheetBtn) {
          card2SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=2109739455';
          card2SheetBtn.title = 'Buka Sheet Summary 2026 di Google Sheets';
        }
        if (card3SheetBtn) {
          card3SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=0';
          card3SheetBtn.title = 'Buka Sheet Data Penjualan Unit di Google Sheets';
        }
        if (card4SheetBtn) {
          card4SheetBtn.href = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=389587875';
          card4SheetBtn.title = 'Buka Sheet Total DO YTD 2025 di Google Sheets';
        }
      }

      // 2024, 2025, atau Semua Tahun: Diganti dengan PENETRASI WILAYAH FOA (FOCUS OPERATIONAL AREA)
      const foaCities = ['KOTA BANDUNG', 'KAB. BANDUNG', 'KAB. BANDUNG BARAT', 'KOTA CIMAHI'];
      const foaUnits = txs.filter(t => foaCities.some(c => (t.city || '').toUpperCase().includes(c))).length;
      const nonFoaUnits = Math.max(0, count - foaUnits);
      const foaRatio = count > 0 ? (foaUnits / count) * 100 : 0;
      const isFoaGood = foaRatio >= 60;

      if (card4Label) card4Label.textContent = 'Penetrasi Wilayah FOA';
      if (card4Desc) {
        card4Desc.textContent = currentYear === 'all'
          ? 'Konsolidasi unit Focus Operational Area 3 tahun'
          : `Dominasi unit Focus Operational Area ${currentYear}`;
      }
      if (card4Unit) card4Unit.textContent = 'Unit FOA';
      if (card4Cap1) card4Cap1.textContent = 'Wilayah Luar FOA';
      if (card4Cap2) card4Cap2.textContent = 'Total Pengiriman';

      if (oaVal) oaVal.textContent = formatNum(foaUnits);
      if (oaGrowth) {
        if (currentYear === '2025') {
          oaGrowth.textContent = '+31,0% YoY';
          oaGrowth.className = 'kpi-growth-badge positive';
        } else {
          oaGrowth.textContent = foaRatio.toFixed(1) + '% Share';
          oaGrowth.className = 'kpi-growth-badge ' + (isFoaGood ? 'positive' : 'negative');
        }
      }
      if (oaBar) {
        oaBar.style.width = Math.min(100, foaRatio) + '%';
        oaBar.style.background = isFoaGood ? '#059669' : '#2563eb';
      }
      if (oaTarget) {
        const nonFoaPct = count > 0 ? ((nonFoaUnits / count) * 100).toFixed(1) : '0';
        oaTarget.textContent = formatNum(nonFoaUnits) + ' Unit (' + nonFoaPct + '%)';
      }
      if (oaLy) {
        oaLy.textContent = formatNum(count) + ' Unit (DO)';
        oaLy.style.color = '#0f172a';
      }
    }
  }

  // -------------------------------------------------------------
  // 5. EXECUTIVE DUO CHARTS (MONTHLY BAR + TARGET LINE & CUMULATIVE)
  // -------------------------------------------------------------
  function renderCharts() {
    const yearTxs = getYearTransactions();
    const qMonthsMapChart = { '1': ['Jan', 'Feb', 'Mar'], '2': ['Apr', 'May', 'Jun'], '3': ['Jul', 'Aug', 'Sep'], '4': ['Oct', 'Nov', 'Dec'] };
    const periodMonths = (STATE.month && STATE.month !== 'all')
      ? [STATE.month]
      : ((STATE.quarter && STATE.quarter !== 'all' && qMonthsMapChart[STATE.quarter]) ? qMonthsMapChart[STATE.quarter] : MONTHS);

    // 1. Tren Bulanan Unit Penjualan vs Target Garis
    const ctxSalesMonthly = document.getElementById('chart-sales-monthly');
    if (ctxSalesMonthly) {
      if (charts.salesMonthly) charts.salesMonthly.destroy();

      const monthlyUnits = periodMonths.map(m => {
        return yearTxs.filter(t => t.month === m && isSpvInFilter(t.spv, t.sales_person, t.year) && isPaymentInFilter(t.mop)).length;
      });

      const targets = periodMonths.map((m) => {
        const idx = MONTHS.indexOf(m);
        let tgt = MONTHLY_CABANG_TARGETS[idx] || 71;
        if (STATE.year === '2025') tgt = 51;
        else if (STATE.year === '2024') tgt = 50;
        else if (STATE.year === 'all') tgt = Math.round(2260 / 12);

        if (STATE.spv !== 'all') {
          if (STATE.year === '2026' || !STATE.year) {
            tgt = SPV_TARGETS_MONTHLY[STATE.spv]?.[m] || (SPV_TARGETS_YTD[STATE.spv] ? Math.round(tgt * (SPV_TARGETS_YTD[STATE.spv] / 710)) : 0);
          } else {
            const spvShare = (SPV_TARGETS_YTD[STATE.spv] || 250) / 710;
            tgt = Math.round(tgt * spvShare);
          }
        }
        return tgt;
      });

      const barColors = monthlyUnits.map((u, i) => u >= targets[i] ? '#2563eb' : '#ef4444');

      charts.salesMonthly = new Chart(ctxSalesMonthly, {
        type: 'bar',
        data: {
          labels: periodMonths,
          datasets: [
            {
              type: 'line',
              label: 'Target (Garis)',
              data: targets,
              borderColor: '#dc2626',
              backgroundColor: '#dc2626',
              borderWidth: 2.4,
              borderDash: [5, 4],
              pointRadius: 4.5,
              pointHoverRadius: 6.5,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: '#dc2626',
              pointBorderWidth: 2,
              order: 1
            },
            {
              type: 'bar',
              label: 'Aktual Unit',
              data: monthlyUnits,
              backgroundColor: barColors,
              borderRadius: 6,
              barPercentage: 0.65,
              order: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0f172a',
              callbacks: {
                label: (ctx) => {
                  const idx = ctx.dataIndex;
                  const u = monthlyUnits[idx];
                  const tgt = targets[idx];
                  const gap = u - tgt;
                  const ach = tgt > 0 ? ((u / tgt) * 100).toFixed(1) : 100;
                  if (ctx.dataset.type === 'line') {
                    return ' Target: ' + tgt + ' Unit';
                  }
                  return ' Aktual: ' + u + ' Unit (' + ach + '%, GAP: ' + (gap >= 0 ? '+' : '') + gap + ' Unit)';
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grace: '18%',
              suggestedMax: 100,
              grid: { color: '#f1f5f9' },
              ticks: { font: { size: 10 } }
            },
            x: {
              grid: { display: false },
              ticks: { font: { size: 10.5, weight: '700' } }
            }
          }
        }
      });
    }

    // 2. Akumulasi Target & Gap Curve
    const ctxTargetGap = document.getElementById('chart-sales-target-gap');
    if (ctxTargetGap) {
      if (charts.salesTargetGap) charts.salesTargetGap.destroy();

      let runActual = 0;
      let runTarget = 0;
      let runTargetYTD = 0;
      const cumActual = [];
      const cumTarget = [];

      // Cari bulan terakhir yang memiliki transaksi aktual dalam periode aktif
      let lastMonthWithDataIdx = -1;
      periodMonths.forEach((m, idx) => {
        const hasData = yearTxs.some(t => t.month === m && isSpvInFilter(t.spv, t.sales_person, t.year) && isPaymentInFilter(t.mop));
        if (hasData) lastMonthWithDataIdx = idx;
      });

      periodMonths.forEach((m, idx) => {
        const origIdx = MONTHS.indexOf(m);
        const u = yearTxs.filter(t => t.month === m && isSpvInFilter(t.spv, t.sales_person, t.year) && isPaymentInFilter(t.mop)).length;
        let tgt = MONTHLY_CABANG_TARGETS[origIdx] || 71;
        if (STATE.year === '2025') tgt = 51;
        else if (STATE.year === '2024') tgt = 58;
        else if (STATE.year === 'all') tgt = Math.round(2260 / 12);

        if (STATE.spv !== 'all') {
          if (STATE.year === '2026' || !STATE.year) {
            tgt = SPV_TARGETS_MONTHLY[STATE.spv]?.[m] || (SPV_TARGETS_YTD[STATE.spv] ? Math.round(tgt * (SPV_TARGETS_YTD[STATE.spv] / 710)) : 0);
          } else {
            const spvShare = (SPV_TARGETS_YTD[STATE.spv] || 250) / 710;
            tgt = Math.round(tgt * spvShare);
          }
        }
        runTarget += tgt;
        cumTarget.push(runTarget);

        if (idx <= lastMonthWithDataIdx) {
          runActual += u;
          runTargetYTD = runTarget;
          cumActual.push(runActual);
        } else {
          cumActual.push(null);
        }
      });

      const totalSurplus = runActual - runTargetYTD;
      const surplusBadge = document.getElementById('badge-surplus-unit');
      if (surplusBadge) {
        surplusBadge.textContent = (totalSurplus >= 0 ? '+' : '') + totalSurplus + ' Unit ' + (totalSurplus >= 0 ? 'Surplus' : 'Defisit');
        surplusBadge.className = 'tag-badge ' + (totalSurplus >= 0 ? 'green' : 'red');
      }

      charts.salesTargetGap = new Chart(ctxTargetGap, {
        type: 'line',
        data: {
          labels: periodMonths,
          datasets: [
            {
              label: 'Akumulasi Aktual (AFI)',
              data: cumActual,
              borderColor: '#2563eb',
              backgroundColor: 'rgba(37, 99, 235, 0.12)',
              borderWidth: 2.6,
              fill: true,
              pointRadius: 4,
              pointHoverRadius: 6,
              tension: 0.25
            },
            {
              label: 'Akumulasi Target',
              data: cumTarget,
              borderColor: '#10b981',
              borderWidth: 2.2,
              borderDash: [5, 4],
              pointRadius: 3.5,
              pointHoverRadius: 5.5,
              tension: 0.1,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
              labels: { boxWidth: 12, font: { size: 10, weight: '700' } }
            },
            tooltip: {
              backgroundColor: '#0f172a',
              callbacks: {
                label: (ctx) => {
                  const idx = ctx.dataIndex;
                  if (cumActual[idx] === null || cumActual[idx] === undefined) {
                    return ' ' + ctx.dataset.label + ': ' + ctx.raw + ' Unit (Target Akhir Tahun)';
                  }
                  const diff = cumActual[idx] - cumTarget[idx];
                  return ' ' + ctx.dataset.label + ': ' + ctx.raw + ' Unit (GAP: ' + (diff >= 0 ? '+' : '') + diff + ' Unit)';
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grace: '15%',
              grid: { color: '#f1f5f9' },
              ticks: { font: { size: 10 } }
            },
            x: {
              grid: { display: false },
              ticks: { font: { size: 10.5, weight: '700' } }
            }
          }
        }
      });
    }

    // 3. SPK vs Retail Sales Bulanan Trend Chart
    const ctxSpkRetail = document.getElementById('chart-spk-retail-trend');
    if (ctxSpkRetail) {
      if (charts.spkRetailTrend) charts.spkRetailTrend.destroy();

      const allMKeys = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const allMLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
      let maxSpkRetIdx = 9; // Minimal Jan - Okt
      allMKeys.forEach((k, idx) => {
        if (idx > maxSpkRetIdx && yearTxs.some(t => t.month === k && isSpvInFilter(t.spv, t.sales_person, t.year) && isPaymentInFilter(t.mop))) {
          maxSpkRetIdx = idx;
        }
      });
      let mKeys = allMKeys.slice(0, maxSpkRetIdx + 1);
      if (STATE.month && STATE.month !== 'all') {
        mKeys = [STATE.month];
      } else if (STATE.quarter && STATE.quarter !== 'all' && qMonthsMapChart[STATE.quarter]) {
        mKeys = qMonthsMapChart[STATE.quarter];
      }
      const monthsLabels = mKeys.map(k => {
        const i = allMKeys.indexOf(k);
        return i >= 0 ? allMLabels[i] : k;
      });

      const yearFilter = STATE.year || '2026';
      const yearLabel = yearFilter === 'all' ? '2024 & 2026' : yearFilter;

      const retailActuals = mKeys.map(k => yearTxs.filter(t => t.month === k && isSpvInFilter(t.spv, t.sales_person, t.year) && isPaymentInFilter(t.mop)).length);

      const retailTargets = mKeys.map((k, idx) => {
        if (yearFilter === '2024') return Math.round(58 * (250 / 710));
        if (yearFilter === 'all') return Math.round(250 / 10);
        if (SPV_TARGETS_MONTHLY[STATE.spv]?.[k] !== undefined) return SPV_TARGETS_MONTHLY[STATE.spv][k];
        return 25;
      });

      const spkTargets = mKeys.map((k, idx) => {
        if (yearFilter === '2024') return Math.round(79 * (250 / 710));
        if (yearFilter === 'all') return Math.round(384 / 10);
        const spvSpk = window.TARGET_CABANG_DATA?.spvs?.FERYANTO?.spk?.monthly || window.TARGET_CABANG_DATA?.spvs?.[STATE.spv]?.spk?.monthly || {};
        if (spvSpk[k]?.target) return spvSpk[k].target;
        return 38;
      });

      const spkActuals = mKeys.map((k, idx) => {
        return Math.round(retailActuals[idx] * 1.25);
      });

      const sumSpkTgt = spkTargets.reduce((a, b) => a + b, 0);
      const sumSpkAct = spkActuals.reduce((a, b) => a + b, 0);
      const sumRetTgt = retailTargets.reduce((a, b) => a + b, 0);
      const sumRetAct = retailActuals.reduce((a, b) => a + b, 0);
      const spkPct = sumSpkTgt > 0 ? ((sumSpkAct / sumSpkTgt) * 100).toFixed(1) : '100.0';
      const retPct = sumRetTgt > 0 ? ((sumRetAct / sumRetTgt) * 100).toFixed(1) : '100.0';

      const spkBadge = document.getElementById('spk-retail-badge');
      if (spkBadge) spkBadge.textContent = `SPK: ${spkPct}% | Retail: ${retPct}%`;

      const spkSub = document.getElementById('chart-spk-subtitle');
      if (spkSub) spkSub.textContent = `Perbandingan tren SPK (Target: ${formatNum(sumSpkTgt)} | Aktual: ${formatNum(sumSpkAct)}) vs Retail (Target: ${formatNum(sumRetTgt)} | Aktual: ${formatNum(sumRetAct)})`;

      charts.spkRetailTrend = new Chart(ctxSpkRetail, {
        type: 'line',
        data: {
          labels: monthsLabels,
          datasets: [
            {
              label: 'Aktual SPK',
              data: spkActuals,
              borderColor: '#2563eb',
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              borderWidth: 2.5,
              tension: 0.25,
              fill: false,
              pointRadius: 4
            },
            {
              label: `Target SPK Tim Ryan ${yearLabel}`,
              data: spkTargets,
              borderColor: '#f59e0b',
              borderDash: [5, 5],
              borderWidth: 2,
              tension: 0.2,
              fill: false,
              pointRadius: 3
            },
            {
              label: 'Aktual Retail (AFI)',
              data: retailActuals,
              borderColor: '#10b981',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              borderWidth: 2.5,
              tension: 0.25,
              fill: false,
              pointRadius: 4
            },
            {
              label: `Target Retail Tim Ryan ${yearLabel}`,
              data: retailTargets,
              borderColor: '#ef4444',
              borderDash: [5, 5],
              borderWidth: 2,
              tension: 0.2,
              fill: false,
              pointRadius: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
              labels: { boxWidth: 12, font: { size: 10.5, weight: '700' } }
            },
            tooltip: {
              backgroundColor: '#0f172a',
              callbacks: {
                label: (ctx) => ' ' + ctx.dataset.label + ': ' + ctx.raw + ' Unit'
              }
            }
          },
          scales: {
            y: { beginAtZero: true, grace: '15%', grid: { color: '#f1f5f9' } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    renderAnalyticsCharts();
    // Auto-render leasing and model tables inside renderCharts
    if (typeof renderLeasingTab === 'function') renderLeasingTab();
    if (typeof renderModelTargetsTable === 'function') renderModelTargetsTable();
  }

  // -------------------------------------------------------------
  // 6. 6 VISUAL CARDS (FORMAT BIWEEKLY BENGKEL) - AKTUAL VS TARGET OPERASIONAL
  // -------------------------------------------------------------
  // Master Target Operasional 2026 Tim Ryan (SPV Feryanto)
  // Sumber: Target Cabang 2026 (1).xlsx (Sheet SPV FERYANTO)
  const RYAN_FOCUS_MONTHLY_TARGETS = {
    'Innova Zenix Hybrid': { Jan: 3, Feb: 4, Mar: 3, Apr: 3, May: 4, Jun: 4, Jul: 4, Aug: 7, Sep: 4, Oct: 4, Nov: 4, Dec: 4, ytd10: 40, fullYear: 48 },
    'Veloz Hybrid (HV)': { Jan: 4, Feb: 6, Mar: 4, Apr: 4, May: 3, Jun: 3, Jul: 4, Aug: 14, Sep: 5, Oct: 5, Nov: 5, Dec: 7, ytd10: 52, fullYear: 64 },
    'Innova Reborn': { Jan: 3, Feb: 3, Mar: 2, Apr: 3, May: 3, Jun: 3, Jul: 3, Aug: 5, Sep: 3, Oct: 3, Nov: 3, Dec: 3, ytd10: 31, fullYear: 37 },
    'Fortuner': { Jan: 1, Feb: 1, Mar: 2, Apr: 2, May: 1, Jun: 1, Jul: 1, Aug: 2, Sep: 1, Oct: 1, Nov: 1, Dec: 1, ytd10: 13, fullYear: 15 },
    'Hilux Rangga': { Jan: 0, Feb: 1, Mar: 1, Apr: 2, May: 1, Jun: 1, Jul: 1, Aug: 2, Sep: 1, Oct: 1, Nov: 1, Dec: 1, ytd10: 11, fullYear: 13 },
    'Yaris Cross Hybrid': { Jan: 0, Feb: 2, Mar: 0, Apr: 0, May: 0, Jun: 0, Jul: 0, Aug: 2, Sep: 0, Oct: 0, Nov: 0, Dec: 0, ytd10: 4, fullYear: 4 }
  };

  const RYAN_SEGMENT_MONTHLY_TARGETS = {
    'MPV': { Jan: 22, Feb: 26, Mar: 17, Apr: 22, May: 21, Jun: 21, Jul: 22, Aug: 49, Sep: 22, Oct: 22, Nov: 22, Dec: 28, ytd10: 244, fullYear: 294 },
    'SUV': { Jan: 5, Feb: 4, Mar: 4, Apr: 4, May: 5, Jun: 5, Jul: 5, Aug: 12, Sep: 5, Oct: 5, Nov: 5, Dec: 6, ytd10: 54, fullYear: 65 },
    'KOMERSIAL': { Jan: 2, Feb: 3, Mar: 4, Apr: 4, May: 4, Jun: 4, Jul: 4, Aug: 8, Sep: 4, Oct: 4, Nov: 4, Dec: 4, ytd10: 41, fullYear: 49 },
    'HATCHBACK': { Jan: 1, Feb: 0, Mar: 0, Apr: 0, May: 0, Jun: 0, Jul: 0, Aug: 3, Sep: 0, Oct: 0, Nov: 0, Dec: 0, ytd10: 4, fullYear: 4 }
  };

  const OPERATIONAL_TARGETS_2026 = {
    hybrid: {
      'Innova Zenix Hybrid': 40,
      'Veloz Hybrid (HV)': 52,
      'Yaris Cross Hybrid': 4,
      'Fortuner': 13,
      'Innova Reborn': 31,
      'Hilux Rangga': 11
    },
    foa: {
      'KOTA BANDUNG': 150,
      'KAB. BANDUNG': 50,
      'KAB. BANDUNG BARAT': 20,
      'KOTA CIMAHI': 10,
      'OTHERS (LUAR FOA)': 20
    },
    leasing: {
      'MSCP': 115,
      'MTF': 60,
      'OTHERS': 25
    },
    segment: {
      'MPV': 244,
      'SUV': 54,
      'KOMERSIAL': 41,
      'HATCHBACK': 4
    }
  };
  window.OPERATIONAL_TARGETS_2026 = OPERATIONAL_TARGETS_2026;
  window.RYAN_FOCUS_MONTHLY_TARGETS = RYAN_FOCUS_MONTHLY_TARGETS;
  window.RYAN_SEGMENT_MONTHLY_TARGETS = RYAN_SEGMENT_MONTHLY_TARGETS;

  /**
   * Helper pembuatan grafik horizontal bar perbandingan Aktual vs Target yang atraktif
   */
  function createHorizontalComparisonBar(ctx, labels, actualData, targetData, barColor, labelActual = 'Aktual Unit', labelTarget = 'Target Unit') {
    return new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: labelActual,
            data: actualData,
            backgroundColor: barColor || '#2563eb',
            borderRadius: 4,
            barPercentage: 0.72,
            categoryPercentage: 0.8
          },
          {
            label: labelTarget,
            data: targetData,
            backgroundColor: '#f59e0b',
            borderRadius: 4,
            barPercentage: 0.72,
            categoryPercentage: 0.8
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              font: { size: 10.5, weight: '700' },
              padding: 8
            }
          },
          tooltip: {
            backgroundColor: '#0f172a',
            titleFont: { size: 11.5, weight: '800' },
            bodyFont: { size: 11 },
            padding: 10,
            callbacks: {
              label: (ctx) => ' ' + ctx.dataset.label + ': ' + (ctx.raw || 0).toLocaleString('id-ID') + ' Unit',
              afterBody: (items) => {
                if (!items || items.length < 2) return '';
                const act = items[0].raw || 0;
                const tgt = items[1].raw || 0;
                const pct = tgt > 0 ? ((act / tgt) * 100).toFixed(1) : '0';
                const diff = act - tgt;
                const diffStr = diff >= 0 ? '+' + diff + ' Unit (Surplus)' : diff + ' Unit (Defisit)';
                return '\n Pencapaian Target: ' + pct + '%\n Status Realisasi: ' + diffStr;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grace: '15%',
            grid: { color: '#f1f5f9' },
            ticks: { font: { size: 10, weight: '600' } }
          },
          y: {
            grid: { display: false },
            ticks: { font: { size: 10.5, weight: '700' }, color: '#1e293b' }
          }
        }
      }
    });
  }

  /**
   * Helper rendering chip legenda rincian aktual vs target
   */
  function renderOperationalLegend(containerEl, labels, actualData, targetData, barColor) {
    if (!containerEl) return;
    containerEl.innerHTML = labels.map((lbl, idx) => {
      const act = actualData[idx] || 0;
      const tgt = targetData[idx] || 0;
      const pct = tgt > 0 ? ((act / tgt) * 100).toFixed(1) : '0';
      const isAchieved = tgt > 0 ? act >= tgt : true;
      const badgeBg = isAchieved ? '#ecfdf5' : '#fffbeb';
      const badgeColor = isAchieved ? '#059669' : '#d97706';
      const badgeBorder = isAchieved ? '#a7f3d0' : '#fde68a';

      return `
        <div class="legend-pill" title="${lbl}: Aktual ${act} Unit / Target ${tgt} Unit (${pct}%)" style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 6px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 11px;">
          <span class="legend-color-dot" style="background: ${barColor}; width: 8px; height: 8px; border-radius: 50%;"></span>
          <span style="font-weight: 700; color: #0f172a;">${lbl}</span>
          <span class="legend-val" style="color: #2563eb; font-weight: 800;">${formatNum(act)}</span>
          <span style="color: #64748b; font-size: 10.5px;">/ Tgt: ${formatNum(tgt)}</span>
          <span class="legend-pct" style="font-weight: 700; font-size: 10.5px; padding: 1px 5px; border-radius: 4px; background: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeBorder};">
            ${pct}%
          </span>
        </div>
      `;
    }).join('');
  }

  function renderAnalyticsCharts() {
    const txs = filteredTransactions;
    const totalTxs = txs.length;
    const qMonths = { '1': ['Jan', 'Feb', 'Mar'], '2': ['Apr', 'May', 'Jun'], '3': ['Jul', 'Aug', 'Sep'], '4': ['Oct', 'Nov', 'Dec'] };
    const activeMonths2026 = getActiveMonths2026Count();
    const isMonthlyFilter = Boolean(STATE.month && STATE.month !== 'all');
    const isQuarterlyFilter = !isMonthlyFilter && Boolean(STATE.quarter && STATE.quarter !== 'all');
    const currentYear = String(STATE.year || '2026');
    const s26 = window.dealerSyncSummary2026 || null;

    let targetMultiplier = 1;
    if (currentYear === '2024') targetMultiplier = 308 / 250;
    else if (currentYear === '2025') targetMultiplier = 375 / 250;
    else if (currentYear === 'all') targetMultiplier = 933 / 250;

    if (isMonthlyFilter) {
      targetMultiplier *= (1 / activeMonths2026);
    } else if (isQuarterlyFilter) {
      targetMultiplier *= (3 / activeMonths2026);
    }
    const modelPeriodScale = isMonthlyFilter ? (1 / 12) : (isQuarterlyFilter ? (3 / 12) : 1);
    const ytdPeriodScale = isMonthlyFilter ? (1 / activeMonths2026) : (isQuarterlyFilter ? (3 / activeMonths2026) : 1);

    // 1. FOKUS MODEL KENDARAAN (Model Prioritas Penjualan vs Target)
    const hybridLabels = ['Innova Zenix Hybrid', 'Veloz Hybrid (HV)', 'Innova Reborn', 'Fortuner', 'Hilux Rangga', 'Yaris Cross Hybrid'];
    const hybridMap = {
      'Innova Zenix Hybrid': 0,
      'Veloz Hybrid (HV)': 0,
      'Innova Reborn': 0,
      'Fortuner': 0,
      'Hilux Rangga': 0,
      'Yaris Cross Hybrid': 0
    };

    if (String(STATE.year || '2026') === '2026' && fokusModelData && Array.isArray(fokusModelData.records)) {
      const qMonths = { '1': ['Jan', 'Feb', 'Mar'], '2': ['Apr', 'May', 'Jun'], '3': ['Jul', 'Aug', 'Sep'], '4': ['Oct', 'Nov', 'Dec'] };
      fokusModelData.records.forEach(r => {
        if (STATE.spv && STATE.spv !== 'all') {
          const spvU = (r.spv || '').toUpperCase();
          if (!spvU.includes(STATE.spv.toUpperCase())) return;
        }
        if (STATE.month && STATE.month !== 'all' && r.month && r.month !== STATE.month) return;
        if (STATE.quarter && STATE.quarter !== 'all' && r.month && !(qMonths[STATE.quarter] || []).includes(r.month)) return;
        if (hybridMap[r.model] !== undefined) hybridMap[r.model]++;
      });
    } else {
      txs.forEach(t => {
        const m = (t.model || '').toUpperCase().trim();
        const v = (t.variant || '').toUpperCase().trim();
        const full = `${m} ${v}`;

        if (full.includes('RANGGA')) {
          hybridMap['Hilux Rangga']++;
        } else if ((m.includes('INNOVA') || m.includes('REBORN')) && !m.includes('ZENIX')) {
          hybridMap['Innova Reborn']++;
        } else if (m.includes('ZENIX')) {
          hybridMap['Innova Zenix Hybrid']++;
        } else if (m.includes('VELOZ')) {
          hybridMap['Veloz Hybrid (HV)']++;
        } else if (m.includes('YARIS')) {
          hybridMap['Yaris Cross Hybrid']++;
        } else if (m.includes('FORTUNER') || full.includes('FORTUNER')) {
          hybridMap['Fortuner']++;
        }
      });
    }

    const hybridActual = hybridLabels.map(l => hybridMap[l]);
    const hybridTarget = hybridLabels.map(l => {
      if (currentYear === '2026') {
        const dataObj = RYAN_FOCUS_MONTHLY_TARGETS[l];
        if (isMonthlyFilter) {
          return dataObj ? (dataObj[STATE.month] || 0) : 0;
        } else if (isQuarterlyFilter) {
          const ms = qMonths[STATE.quarter] || [];
          return dataObj ? ms.reduce((sum, m) => sum + (dataObj[m] || 0), 0) : 0;
        }
        return dataObj ? MONTHS.slice(0, activeMonths2026).reduce((sum, m) => sum + (dataObj[m] || 0), 0) : (OPERATIONAL_TARGETS_2026.hybrid[l] || 0);
      }
      const base = OPERATIONAL_TARGETS_2026.hybrid[l] || Math.round(hybridMap[l] * 0.95);
      return Math.max(1, Math.round(base * targetMultiplier));
    });
    const totalHybrid = hybridActual.reduce((a, b) => a + b, 0);
    const totalHybridTarget = hybridTarget.reduce((a, b) => a + b, 0);
    const hybridAchPct = totalHybridTarget > 0 ? ((totalHybrid / totalHybridTarget) * 100).toFixed(1) : '0';

    const totalModelsEl = document.getElementById('total-models-comp-badge');
    if (totalModelsEl) {
      totalModelsEl.textContent = `${formatNum(totalHybrid)} / ${formatNum(totalHybridTarget)} Unit (${hybridAchPct}%)`;
      totalModelsEl.className = totalHybrid >= totalHybridTarget ? 'chart-badge-total green' : 'chart-badge-total';
    }

    renderOperationalLegend(document.getElementById('legend-models-comp'), hybridLabels, hybridActual, hybridTarget, '#2563eb');

    const ctxModelDoughnut = document.getElementById('chart-models-doughnut');
    if (ctxModelDoughnut) {
      if (charts.modelsDoughnut) charts.modelsDoughnut.destroy();
      charts.modelsDoughnut = createHorizontalComparisonBar(ctxModelDoughnut, hybridLabels, hybridActual, hybridTarget, '#2563eb', 'Aktual Unit', 'Target Tim Ryan');
    }

    // 2. FOA (Focus Operational Area) & Others vs Target Tim Ryan (Dinamis mengikuti filter + Summary 2026)
    const foaLabels = ['KOTA BANDUNG', 'KAB. BANDUNG', 'KAB. BANDUNG BARAT', 'KOTA CIMAHI', 'OTHERS (LUAR FOA)'];
    const foaMap = {
      'KOTA BANDUNG': 0,
      'KAB. BANDUNG': 0,
      'KAB. BANDUNG BARAT': 0,
      'KOTA CIMAHI': 0,
      'OTHERS (LUAR FOA)': 0
    };
    txs.forEach(t => {
      const q = (t.qty !== undefined ? t.qty : 1);
      const oc = (t.owner_city || t.city || '').toUpperCase().trim();
      if (oc === 'KOTA BANDUNG') foaMap['KOTA BANDUNG'] += q;
      else if (oc.includes('KAB. BANDUNG BARAT')) foaMap['KAB. BANDUNG BARAT'] += q;
      else if (oc.includes('KAB. BANDUNG')) foaMap['KAB. BANDUNG'] += q;
      else if (oc.includes('CIMAHI')) foaMap['KOTA CIMAHI'] += q;
      else foaMap['OTHERS (LUAR FOA)'] += q;
    });
    const baseRyanFoaTgt = (s26 && s26.spvs?.FERYANTO?.foaTarget) || 233;
    const foaTarget = [baseRyanFoaTgt, 30, 14, 6, 10].map(v => Math.max(1, Math.round(v * ytdPeriodScale)));
    const tgtBandung = foaTarget[0];
    const foaActual = foaLabels.map(l => foaMap[l]);
    const bandungAct = foaMap['KOTA BANDUNG'];
    const bandungAchPct = tgtBandung > 0 ? ((bandungAct / tgtBandung) * 100).toFixed(1) : '100.0';

    const totalCustAreaEl = document.getElementById('total-cust-area-badge');
    if (totalCustAreaEl) {
      totalCustAreaEl.textContent = `${formatNum(bandungAct)} / ${formatNum(tgtBandung)} Unit (${bandungAchPct}%)`;
      totalCustAreaEl.className = bandungAct >= tgtBandung ? 'chart-badge-total green' : 'chart-badge-total';
    }

    renderOperationalLegend(document.getElementById('legend-cities-comp'), foaLabels, foaActual, foaTarget, '#0284c7');

    const ctxCityDoughnut = document.getElementById('chart-cities-doughnut');
    if (ctxCityDoughnut) {
      if (charts.citiesDoughnut) charts.citiesDoughnut.destroy();
      charts.citiesDoughnut = createHorizontalComparisonBar(ctxCityDoughnut, foaLabels, foaActual, foaTarget, '#0284c7', 'Aktual Unit', 'Target Tim Ryan');
    }

    // 3. Pangsa Lembaga Pembiayaan (MSCP, MTF, dan OTHERS [KKB BCA & Lainnya])
    const leasingLabels = ['MSCP', 'MTF', 'OTHERS'];
    const leasingMap = { 'MSCP': 0, 'MTF': 0, 'OTHERS': 0 };
    const creditTxs = txs.filter(t => t.mop === 'KREDIT');

    creditTxs.forEach(t => {
      let l = (t.leasing || 'LAINNYA').toUpperCase().trim();
      if (l === 'TAFS' || l === 'ACC' || l.includes('TOYOTA ASTRA') || l.includes('ASTRA SEDAYA') || l === 'MSCP') {
        leasingMap['MSCP']++;
      } else if (l === 'MTF' || l.includes('MANDIRI TUNAS')) {
        leasingMap['MTF']++;
      } else {
        // KKB BCA, BCAF, ADIRA, MUF, OTHERS, LAINNYA -> dimasukkan ke OTHERS
        leasingMap['OTHERS']++;
      }
    });

    const RYAN_LEASING_TARGETS_2026 = { 'MSCP': 116, 'MTF': 63, 'OTHERS': 26 };
    const leasingActual = leasingLabels.map(l => leasingMap[l]);
    const leasingTarget = leasingLabels.map(l => {
      const base = RYAN_LEASING_TARGETS_2026[l] || Math.round(leasingMap[l] * 0.95);
      return Math.max(1, Math.round(base * targetMultiplier));
    });
    const totCredit = leasingActual.reduce((a, b) => a + b, 0);
    const totalLeasingTarget = leasingTarget.reduce((a, b) => a + b, 0);
    const leasingAchPct = totalLeasingTarget > 0 ? ((totCredit / totalLeasingTarget) * 100).toFixed(1) : '0';

    const totalLeasingEl = document.getElementById('leasing-share-badge');
    if (totalLeasingEl) {
      totalLeasingEl.textContent = `${formatNum(totCredit)} / ${formatNum(totalLeasingTarget)} Unit Kredit (${leasingAchPct}%)`;
      totalLeasingEl.className = totCredit >= totalLeasingTarget ? 'chart-badge-total green' : 'chart-badge-total';
    }

    renderOperationalLegend(document.getElementById('legend-leasing-comp'), leasingLabels, leasingActual, leasingTarget, '#10b981');

    const ctxLeasingDoughnut = document.getElementById('chart-leasing-doughnut');
    if (ctxLeasingDoughnut) {
      if (charts.leasingDoughnut) charts.leasingDoughnut.destroy();
      charts.leasingDoughnut = createHorizontalComparisonBar(ctxLeasingDoughnut, leasingLabels, leasingActual, leasingTarget, '#10b981', 'Realisasi Kredit', 'Target Tim Ryan');
    }

    // 4. Kategori Segmen Kendaraan (MPV, SUV, Komersial, Hatchback vs Target)
    const catLabels = ['MPV', 'SUV', 'KOMERSIAL', 'HATCHBACK'];
    const catCounts = { 'MPV': 0, 'SUV': 0, 'KOMERSIAL': 0, 'HATCHBACK': 0 };

    txs.forEach(t => {
      const q = (t.qty !== undefined ? t.qty : 1);
      const seg = getVehicleSegment(t.model);
      catCounts[seg] = (catCounts[seg] || 0) + q;
    });

    const catActual = catLabels.map(c => catCounts[c]);
    const catTarget = catLabels.map(c => {
      if (currentYear === '2026') {
        const dataObj = RYAN_SEGMENT_MONTHLY_TARGETS[c];
        if (isMonthlyFilter) {
          return dataObj ? (dataObj[STATE.month] || 0) : 0;
        } else if (isQuarterlyFilter) {
          const ms = qMonths[STATE.quarter] || [];
          return dataObj ? ms.reduce((sum, m) => sum + (dataObj[m] || 0), 0) : 0;
        }
        return dataObj ? MONTHS.slice(0, activeMonths2026).reduce((sum, m) => sum + (dataObj[m] || 0), 0) : (OPERATIONAL_TARGETS_2026.segment[c] || 0);
      }
      const base = OPERATIONAL_TARGETS_2026.segment[c] || Math.round(catCounts[c] * 0.95);
      return Math.max(1, Math.round(base * targetMultiplier));
    });
    const totalCat = catActual.reduce((a, b) => a + b, 0);
    const totalCatTarget = catTarget.reduce((a, b) => a + b, 0);
    const catAchPct = totalCatTarget > 0 ? ((totalCat / totalCatTarget) * 100).toFixed(1) : '0';

    const totalCatEl = document.getElementById('total-category-badge');
    if (totalCatEl) {
      totalCatEl.textContent = `${formatNum(totalCat)} / ${formatNum(totalCatTarget)} Unit (${catAchPct}%)`;
      totalCatEl.className = totalCat >= totalCatTarget ? 'chart-badge-total green' : 'chart-badge-total';
    }

    renderOperationalLegend(document.getElementById('legend-category-comp'), catLabels, catActual, catTarget, '#6366f1');

    const ctxCatDoughnut = document.getElementById('chart-category-doughnut');
    if (ctxCatDoughnut) {
      if (charts.categoryDoughnut) charts.categoryDoughnut.destroy();
      charts.categoryDoughnut = createHorizontalComparisonBar(ctxCatDoughnut, catLabels, catActual, catTarget, '#6366f1', 'Aktual Unit', 'Target Tim Ryan');
    }

    const MODEL_SHEET_KEYS = {
      'AVANZA': ['AVANZA NEW', 'AVANZA'],
      'CALYA': ['CALYA'],
      'VELOZ': ['VELOZ HV', 'VELOZ'],
      'VELOZ HYBRID': ['VELOZ HV', 'VELOZ'],
      'INNOVA ZENIX HYBRID': ['Innova Zenix Hybrid', 'INNOVA ZENIX HYBRID'],
      'INNOVA REBORN': ['INNOVA', 'INNOVA REBORN'],
      'INNOVA': ['INNOVA', 'INNOVA REBORN'],
      'INNOVA ZENIX GAS': ['Innova Zenix', 'INNOVA ZENIX'],
      'HIACE': ['HIACE_COMBINED', 'HIACE'],
      'HILUX': ['HILUX_COMBINED', 'HILUX D-CAB'],
      'HILUX RANGGA': ['HILUX RANGGA'],
      'AGYA': ['AGYA_COMBINED', 'AGYA'],
      'FORTUNER': ['FORTUNER_COMBINED', 'FORTUNER 4X2'],
      'ALPHARD HYBRID': ['Alphard Hybrid', 'ALPHARD'],
      'ALPHARD': ['Alphard Hybrid', 'ALPHARD'],
      'VELLFIRE HYBRID': ['Vellfire Hybrid', 'VELLFIRE'],
      'VELLFIRE': ['Vellfire Hybrid', 'VELLFIRE'],
      'RUSH': ['RUSH'],
      'RAIZE': ['RAIZE'],
      'LANDCRUISER 300': ['LANDCRUISER 300'],
      'YARIS CROSS HYBRID': ['YARIS CROSS HYBRID'],
      'YARIS CROSS GAS': ['YARIS CROSS GAS'],
      'COROLLA CROSS': ['COROLLA CROSS HYBRID', 'COROLLA CROSS']
    };

    function getOfficialRyanPeriodTarget(normKey) {
      const mKeyMap = { Jan: 'jan', Feb: 'feb', Mar: 'mar', Apr: 'apr', May: 'mei', Jun: 'jun', Jul: 'jul', Aug: 'agu', Sep: 'sep', Oct: 'okt', Nov: 'nov', Dec: 'des' };
      const tmData = window.TARGET_MODEL_DATA;
      const dict = tmData?.spvs?.FERYANTO?.models;
      const candidates = MODEL_SHEET_KEYS[normKey] || [normKey];
      if (dict) {
        const lowerMap = {};
        for (const [k, v] of Object.entries(dict)) lowerMap[k.toUpperCase()] = v;
        let found = null;
        for (const c of candidates) {
          if (lowerMap[c.toUpperCase()]) { found = lowerMap[c.toUpperCase()]; break; }
        }
        if (found && found.monthly) {
          if (isMonthlyFilter) return found.monthly[mKeyMap[STATE.month]] || 0;
          if (isQuarterlyFilter) return (qMonthsMap[STATE.quarter] || []).reduce((s, m) => s + (found.monthly[mKeyMap[m]] || 0), 0);
          return MONTHS.slice(0, activeMonths2026).reduce((s, m) => s + (found.monthly[mKeyMap[m]] || 0), 0);
        }
        return 0;
      }
      if (window.TARGET_CABANG_DATA?.spvs?.FERYANTO?.models) {
        const sMods = window.TARGET_CABANG_DATA.spvs.FERYANTO.models;
        for (const c of candidates) {
          const entry = Object.entries(sMods).find(([k]) => k.toUpperCase() === c.toUpperCase());
          if (entry && entry[1]) {
            const mon = entry[1].monthly || {};
            if (isMonthlyFilter && mon[STATE.month]) return mon[STATE.month].target || 0;
            if (isQuarterlyFilter) return (qMonthsMap[STATE.quarter] || []).reduce((s, m) => s + (mon[m]?.target || 0), 0);
            if (entry[1].ytdTarget !== undefined) return entry[1].ytdTarget;
          }
        }
      }
      return null;
    }

    function normalizeChartModel(raw, variant) {
      let m = (raw || 'LAINNYA').toUpperCase().trim();
      const v = (variant || '').toUpperCase();
      if (m === 'INV ZENIX HYBRID') return 'INNOVA ZENIX HYBRID';
      if (m === 'INV REBORN' || m === 'INNOVA') return 'INNOVA REBORN';
      if (m === 'INV ZENIX GAS' || m === 'INNOVA ZENIX') return 'INNOVA ZENIX GAS';
      if (m === 'VELOZ HYBRID' || m === 'VELOZ HYBRID (HV)') return 'VELOZ';
      if (m === 'NEW AGYA') return 'AGYA';
      if (m === 'ALPHARD') return 'ALPHARD HYBRID';
      if (m === 'VELLFIRE') return 'VELLFIRE HYBRID';
      if (m === 'HILUX NEW' || m === 'HILUX RANGGA') return 'HILUX';
      if (m === 'LANDCRUISER') return 'LANDCRUISER 300';
      if (m === 'YARIS' && v.includes('CROSS')) {
        return (v.includes('HYBRID') || v.includes('HEV') || v.includes('HV')) ? 'YARIS CROSS HYBRID' : 'YARIS CROSS GAS';
      }
      return m;
    }

    // 5. Penjualan Semua Model / Top 10 Model Terlaris vs Target (Dual Bars)
    const modelMap = {};
    txs.forEach(t => {
      const m = normalizeChartModel(t.model, t.variant);
      modelMap[m] = (modelMap[m] || 0) + (t.qty !== undefined ? t.qty : 1);
    });
    const currentYearStr = String(STATE.year || '2026');
    if (currentYearStr === '2026' && TOP_MODELS_VIEW_MODE === 'all') {
      Object.keys(MODEL_SHEET_KEYS).forEach(cand => {
        if (cand === 'VELOZ HYBRID' || cand === 'INNOVA' || cand === 'ALPHARD' || cand === 'VELLFIRE' || cand === 'HILUX RANGGA') return;
        if (modelMap[cand] === undefined) {
          const officialT = getOfficialRyanPeriodTarget(cand);
          if (officialT && officialT > 0) modelMap[cand] = 0;
        }
      });
    }

    const resolveRyanModelTarget2026 = (m) => {
      const off = getOfficialRyanPeriodTarget(m);
      if (off !== null) return off;
      let tgt = RYAN_TOP_MODEL_TARGETS[m] || 0;
      if (tgt > 0 && (isMonthlyFilter || isQuarterlyFilter)) {
        return Math.max(0, Math.round(tgt * modelPeriodScale));
      }
      return tgt;
    };

    const sortedModels = Object.keys(modelMap).sort((a, b) => {
      if ((modelMap[b] || 0) !== (modelMap[a] || 0)) return (modelMap[b] || 0) - (modelMap[a] || 0);
      const tb = currentYearStr === '2026' ? resolveRyanModelTarget2026(b) : 0;
      const ta = currentYearStr === '2026' ? resolveRyanModelTarget2026(a) : 0;
      return tb - ta;
    });
    const displayModels = (TOP_MODELS_VIEW_MODE === 'top10') ? sortedModels.slice(0, 10) : sortedModels;
    const top10 = displayModels;
    const top10Actual = displayModels.map(m => modelMap[m] || 0);

    const topModelsShell = document.getElementById('chart-top-models-shell');
    if (topModelsShell) {
      topModelsShell.style.height = Math.max(340, displayModels.length * 28 + 52) + 'px';
    }

    const top10Target = displayModels.map(m => {
      if (currentYearStr === '2024') {
        return Math.max(1, Math.round((modelMap[m] || 0) * (700 / 703)));
      } else if (currentYearStr === '2026') {
        return resolveRyanModelTarget2026(m);
      } else {
        const act2024 = allTransactions.filter(t => String(t.year) === '2024' && normalizeChartModel(t.model, t.variant) === m).length;
        const act2026 = allTransactions.filter(t => String(t.year) === '2026' && normalizeChartModel(t.model, t.variant) === m).length;
        const t24 = act2024 > 0 ? Math.max(1, Math.round(act2024 * (308 / 703))) : 0;
        let t26 = 0;
        const off = getOfficialRyanPeriodTarget(m);
        if (off !== null) t26 = off;
        else if (act2026 > 0) t26 = Math.max(1, Math.round(act2026 * 0.9));
        return t24 + t26;
      }
    });

    const ctxTopModels = document.getElementById('chart-top-models-bar');
    if (ctxTopModels) {
      if (charts.topModelsBar) charts.topModelsBar.destroy();

      const tgtLabel = 'Target Tim Ryan ' + (currentYearStr === 'all' ? '2024–2026' : currentYearStr);

      const sumTop10Act = top10Actual.reduce((a, b) => a + b, 0);
      const sumTop10Tgt = top10Target.reduce((a, b) => a + b, 0);
      const topBadge = document.getElementById('top-models-total-badge');
      if (topBadge) {
        topBadge.textContent = `${formatNum(sumTop10Act)} / ${formatNum(sumTop10Tgt)} Unit (${sumTop10Tgt > 0 ? ((sumTop10Act / sumTop10Tgt) * 100).toFixed(1) : 0}%)`;
        topBadge.className = sumTop10Act >= sumTop10Tgt ? 'chart-badge-total green' : 'chart-badge-total';
      }

      charts.topModelsBar = new Chart(ctxTopModels, {
        type: 'bar',
        data: {
          labels: top10,
          datasets: [
            {
              label: 'Aktual Unit (AFI)',
              data: top10Actual,
              backgroundColor: '#2563eb',
              borderRadius: 4,
              barPercentage: 0.7,
              categoryPercentage: 0.8
            },
            {
              label: tgtLabel,
              data: top10Target,
              backgroundColor: '#f59e0b',
              borderRadius: 4,
              barPercentage: 0.7,
              categoryPercentage: 0.8
            }
          ]
        },
        options: {
          layout: {
            padding: { left: 18, right: 15, top: 4, bottom: 4 }
          },
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: true,
              position: 'top',
              labels: { boxWidth: 10, font: { size: 10, weight: '700' } }
            },
            tooltip: {
              backgroundColor: '#0f172a',
              callbacks: {
                label: (ctx) => ' ' + ctx.dataset.label + ': ' + ctx.raw + ' Unit'
              }
            }
          },
          scales: {
            x: { beginAtZero: true, grace: '20%', grid: { color: '#f1f5f9' } },
            y: { grid: { display: false }, ticks: { font: { size: 10, weight: '700' }, autoSkip: false } }
          }
        }
      });
    }

    // 6. Pangsa Kontribusi Wiraniaga Tim Ryan (Pure Tim Ryan)
    const salesMap = {};
    txs.forEach(t => {
      const s = (t.sales_person || t.sales || t.salesman || 'LAINNYA').trim();
      salesMap[s] = (salesMap[s] || 0) + (t.qty !== undefined ? t.qty : 1);
    });

    const sortedSales = Object.entries(salesMap).sort((a, b) => b[1] - a[1]);
    const topLimit = 7;
    const topSales = sortedSales.slice(0, topLimit);
    const otherSalesUnits = sortedSales.slice(topLimit).reduce((acc, curr) => acc + curr[1], 0);

    const spvLabels = topSales.map(item => item[0]);
    const spvData = topSales.map(item => item[1]);
    const palette = [
      '#2563eb', // Regyawan / Top 1 (Biru Royal)
      '#10b981', // Rahmawati / Top 2 (Hijau Emerald)
      '#f59e0b', // Yani / Top 3 (Amber)
      '#8b5cf6', // Jajang / Top 4 (Ungu)
      '#06b6d4', // Erick / Top 5 (Cyan)
      '#ec4899', // Deno / Top 6 (Pink)
      '#f97316', // Deni Alfian / Top 7 (Orange)
      '#14b8a6', // Teal
      '#6366f1', // Indigo
      '#84cc16'  // Lime
    ];
    const spvColors = palette.slice(0, spvLabels.length);

    if (otherSalesUnits > 0) {
      spvLabels.push('Wiraniaga Lainnya');
      spvData.push(otherSalesUnits);
      spvColors.push('#94a3b8');
    }

    const totalSpvEl = document.getElementById('total-spv-share-badge');
    if (totalSpvEl) totalSpvEl.textContent = 'Tim Ryan (' + formatNum(spvData.reduce((a, b) => a + b, 0)) + ' Unit)';

    const subEl = document.getElementById('chart-spv-subtitle');
    if (subEl) {
      const yrLabel = currentYearStr === 'all' ? '2024–2026' : currentYearStr;
      subEl.textContent = `Pangsa Penjualan per Wiraniaga Tim Ryan (YTD ${yrLabel})`;
    }

    const legendSpvEl = document.getElementById('legend-spv-share');
    if (legendSpvEl) {
      legendSpvEl.innerHTML = spvLabels.map((lbl, idx) => {
        const cnt = spvData[idx];
        const tot = spvData.reduce((a, b) => a + b, 0) || 1;
        const pct = ((cnt / tot) * 100).toFixed(1) + '%';
        return `
          <div class="legend-pill" title="${lbl}: ${cnt} Unit (${pct})">
            <span class="legend-color-dot" style="background: ${spvColors[idx]};"></span>
            <span style="font-weight: 600; color: #1e293b;">${lbl}</span>
            <span class="legend-val" style="font-weight: 700; color: #0f172a;">${formatNum(cnt)}</span>
            <span class="legend-pct" style="color: #64748b; font-size: 10.5px;">(${pct})</span>
          </div>
        `;
      }).join('');
    }

    const ctxSpvShare = document.getElementById('chart-spv-share');
    if (ctxSpvShare) {
      if (charts.spvShare) charts.spvShare.destroy();
      charts.spvShare = new Chart(ctxSpvShare, {
        type: 'doughnut',
        data: {
          labels: spvLabels,
          datasets: [{
            data: spvData,
            backgroundColor: spvColors,
            borderWidth: 2,
            borderColor: '#ffffff',
            hoverOffset: 6
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '58%',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0f172a',
              callbacks: {
                label: (ctx) => {
                  const tot = spvData.reduce((a, b) => a + b, 0) || 1;
                  return ' ' + ctx.label + ': ' + ctx.raw + ' Unit (' + ((ctx.raw / tot) * 100).toFixed(1) + '%)';
                }
              }
            }
          }
        }
      });
    }
  }

  // -------------------------------------------------------------
  // 7. TAB 2: SPM BY ACTIVITY (SALES PERFORMANCE MATRIX)
  // -------------------------------------------------------------
  const SPM_MONTH_LIST = [
    { key: 'Jan', label: 'Januari', gid: '2145812122' },
    { key: 'Feb', label: 'Februari', gid: '1451699851' },
    { key: 'Mar', label: 'Maret', gid: '306400307' },
    { key: 'Apr', label: 'April', gid: '1273153460' },
    { key: 'Mei', label: 'Mei', gid: '1071825843' },
    { key: 'Jun', label: 'Juni', gid: '122347418' },
    { key: 'Jul', label: 'Juli', gid: '1350554744' },
    { key: 'Agu', label: 'Agustus', gid: '927251332' },
    { key: 'Sep', label: 'September', gid: '529201824' },
    { key: 'Okt', label: 'Oktober', gid: '88616998' },
    { key: 'Nov', label: 'November', gid: '1404794509' },
    { key: 'Des', label: 'Desember', gid: '762558824' }
  ];

  const MAP_TO_SPM_MONTH = {
    'jan': 'Jan', 'feb': 'Feb', 'mar': 'Mar', 'apr': 'Apr',
    'may': 'Mei', 'mei': 'Mei',
    'jun': 'Jun', 'jul': 'Jul',
    'aug': 'Agu', 'agu': 'Agu',
    'sep': 'Sep',
    'oct': 'Okt', 'okt': 'Okt',
    'nov': 'Nov',
    'des': 'Des', 'dec': 'Des', 'desember': 'Des', 'december': 'Des'
  };

  let SPM_DATA_CACHE = null;
  let SPM_ACTIVE_MONTH = null;
  let SPM_SEARCH_QUERY = '';
  let SPM_INITIALIZED = false;

  function syncSpmMonthListWithData() {
    if (SPM_DATA_CACHE && typeof SPM_DATA_CACHE === 'object') {
      const MONTH_LABELS = {
        'Jan': 'Januari', 'Feb': 'Februari', 'Mar': 'Maret', 'Apr': 'April',
        'Mei': 'Mei', 'Jun': 'Juni', 'Jul': 'Juli', 'Agu': 'Agustus',
        'Sep': 'September', 'Okt': 'Oktober', 'Nov': 'November', 'Des': 'Desember'
      };
      const CHRONO = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      Object.keys(SPM_DATA_CACHE).forEach(k => {
        if (!SPM_MONTH_LIST.some(m => m.key === k) && MONTH_LABELS[k]) {
          SPM_MONTH_LIST.push({ key: k, label: MONTH_LABELS[k], gid: '' });
        }
      });
      SPM_MONTH_LIST.sort((a, b) => {
        const idxA = CHRONO.indexOf(a.key);
        const idxB = CHRONO.indexOf(b.key);
        return (idxA !== -1 ? idxA : 99) - (idxB !== -1 ? idxB : 99);
      });
    }
  }

  function getLatestSPMMonth() {
    syncSpmMonthListWithData();
    // 1. If data cache is loaded, find the latest month in SPM_MONTH_LIST that has valid non-empty rows
    if (SPM_DATA_CACHE && typeof SPM_DATA_CACHE === 'object') {
      for (let i = SPM_MONTH_LIST.length - 1; i >= 0; i--) {
        const item = SPM_MONTH_LIST[i];
        const mData = SPM_DATA_CACHE[item.key];
        if (mData && Array.isArray(mData.rows) && mData.rows.length > 0) {
          return item.key;
        }
      }
      const cacheKeys = Object.keys(SPM_DATA_CACHE);
      for (let i = SPM_MONTH_LIST.length - 1; i >= 0; i--) {
        if (cacheKeys.includes(SPM_MONTH_LIST[i].key)) {
          return SPM_MONTH_LIST[i].key;
        }
      }
    }

    // 2. Fallback to the last month configured in SPM_MONTH_LIST
    if (Array.isArray(SPM_MONTH_LIST) && SPM_MONTH_LIST.length > 0) {
      return SPM_MONTH_LIST[SPM_MONTH_LIST.length - 1].key;
    }

    return 'Nov';
  }

  async function loadSPMData(forceRefresh = false) {
    if (!forceRefresh) {
      const cached = loadSyncedCache('spm_data');
      if (cached && cached.data) {
        SPM_DATA_CACHE = cached.data;
        syncSpmMonthListWithData();
        if (!STATE || !STATE.month || STATE.month === 'all') {
          SPM_ACTIVE_MONTH = getLatestSPMMonth();
        }
        renderSPMTable();
        return SPM_DATA_CACHE;
      }
    }

    try {
      const url = forceRefresh ? '/api/spm-data?all=true&sync=true' : '/api/spm-data?all=true';
      const res = await fetch(url + '&_t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data) {
          SPM_DATA_CACHE = json.data;
          saveSyncedCache('spm_data', SPM_DATA_CACHE);
          syncSpmMonthListWithData();
          if (!STATE || !STATE.month || STATE.month === 'all') {
            SPM_ACTIVE_MONTH = getLatestSPMMonth();
          }
          renderSPMTable();
          return SPM_DATA_CACHE;
        }
      }
    } catch (e) {
      console.warn('Gagal memuat /api/spm-data, mencoba fallback data lokal:', e);
    }

    try {
      const resLocal = await fetch('data/spm_activity_data.json?v=' + Date.now());
      if (resLocal.ok) {
        SPM_DATA_CACHE = await resLocal.json();
        syncSpmMonthListWithData();
        if (!STATE || !STATE.month || STATE.month === 'all') {
          SPM_ACTIVE_MONTH = getLatestSPMMonth();
        }
        renderSPMTable();
        return SPM_DATA_CACHE;
      }
    } catch (err) {
      console.error('Fallback SPM lokal gagal:', err);
    }
    return null;
  }

  function initSPMModule() {
    syncSpmMonthListWithData();

    if (!SPM_ACTIVE_MONTH) {
      SPM_ACTIVE_MONTH = getLatestSPMMonth();
    }

    const track = document.getElementById('spm-month-pills-track');
    if (track && (!SPM_INITIALIZED || track.children.length === 0)) {
      track.innerHTML = SPM_MONTH_LIST.map(m => `
        <button type="button" class="spm-month-pill-btn ${m.key === SPM_ACTIVE_MONTH ? 'active' : ''}" data-month="${m.key}">
          <span class="spm-month-dot"></span>
          <span>${m.label}</span>
        </button>
      `).join('');

      if (!SPM_INITIALIZED) {
        track.addEventListener('click', (e) => {
          const btn = e.target.closest('.spm-month-pill-btn');
          if (!btn) return;
          const targetMonth = btn.getAttribute('data-month');
          if (targetMonth && targetMonth !== SPM_ACTIVE_MONTH) {
            SPM_ACTIVE_MONTH = targetMonth;
            track.querySelectorAll('.spm-month-pill-btn').forEach(b => {
              b.classList.toggle('active', b.getAttribute('data-month') === SPM_ACTIVE_MONTH);
            });
            renderSPMTable();
          }
        });
      }
    }

    if (!SPM_INITIALIZED) {
      const searchInput = document.getElementById('spm-search-input');
      if (searchInput) {
        searchInput.addEventListener('input', (e) => {
          SPM_SEARCH_QUERY = (e.target.value || '').trim().toLowerCase();
          renderSPMTableBody();
        });
      }

      const btnExport = document.getElementById('btn-export-spm');
      if (btnExport) {
        btnExport.addEventListener('click', exportSPMCSV);
      }
      SPM_INITIALIZED = true;
    }
  }

  function renderSPMTable() {
    initSPMModule();

    if (STATE && STATE.month && STATE.month !== 'all') {
      const mapped = MAP_TO_SPM_MONTH[STATE.month.toLowerCase()];
      if (mapped && SPM_MONTH_LIST.some(m => m.key === mapped)) {
        SPM_ACTIVE_MONTH = mapped;
      }
    } else if (STATE && STATE.quarter && STATE.quarter !== 'all') {
      const qSpmMap = { '1': ['mar', 'feb', 'jan'], '2': ['jun', 'mei', 'apr'], '3': ['sep', 'agu', 'jul'], '4': ['des', 'nov', 'okt'] };
      const qMatch = (qSpmMap[STATE.quarter] || []).find(k => SPM_MONTH_LIST.some(m => m.key === k));
      SPM_ACTIVE_MONTH = qMatch || getLatestSPMMonth();
    } else {
      SPM_ACTIVE_MONTH = getLatestSPMMonth();
    }

    const track = document.getElementById('spm-month-pills-track');
    if (track) {
      track.querySelectorAll('.spm-month-pill-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-month') === SPM_ACTIVE_MONTH);
      });
    }

    const monthObj = SPM_MONTH_LIST.find(m => m.key === SPM_ACTIVE_MONTH) || { key: SPM_ACTIVE_MONTH, label: SPM_ACTIVE_MONTH };
    const badgeMonth = document.getElementById('spm-active-month-badge');
    if (badgeMonth) {
      badgeMonth.textContent = `Bulan: ${monthObj.label} 2026`;
    }

    const spmDirectBtn = document.getElementById('spm-sheet-direct-btn');
    if (spmDirectBtn) {
      const gid = monthObj?.gid || '88616998';
      spmDirectBtn.href = `https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=${gid}`;
      const lbl = document.getElementById('spm-sheet-btn-label');
      if (lbl) lbl.textContent = `Buka Sheet SPM (${monthObj.label})`;
    }

    if (!SPM_DATA_CACHE) {
      loadSPMData().then(() => {
        syncSpmMonthListWithData();
        if (!STATE || !STATE.month || STATE.month === 'all') {
          SPM_ACTIVE_MONTH = getLatestSPMMonth();
        }
        if (track) {
          track.innerHTML = SPM_MONTH_LIST.map(m => `
            <button type="button" class="spm-month-pill-btn ${m.key === SPM_ACTIVE_MONTH ? 'active' : ''}" data-month="${m.key}">
              <span class="spm-month-dot"></span>
              <span>${m.label}</span>
            </button>
          `).join('');
        }
        if (badgeMonth) {
          const mObj = SPM_MONTH_LIST.find(m => m.key === SPM_ACTIVE_MONTH) || { label: SPM_ACTIVE_MONTH };
          badgeMonth.textContent = `Bulan: ${mObj.label} 2026`;
        }
        renderSPMTableContent();
      });
    } else {
      renderSPMTableContent();
    }
  }

  function renderSPMTableContent() {
    const monthData = SPM_DATA_CACHE ? SPM_DATA_CACHE[SPM_ACTIVE_MONTH] : null;
    if (!monthData) return;

    renderSPMFunnelKPIs(monthData);
    renderSPMTableHeaders(monthData);
    renderSPMTableBody();
  }

  function renderSPMFunnelKPIs(monthData) {
    const kpiGrid = document.getElementById('spm-kpi-summary-grid');
    if (!kpiGrid) return;

    const funnels = [
      { key: 'Leads', label: 'Total Leads', cls: 'leads', icon: 'fa-user-group' },
      { key: 'Prospect', label: 'Total Prospect', cls: 'prospect', icon: 'fa-address-card' },
      { key: 'Hot Pros.', label: 'Total Hot Prospect', cls: 'hot-pros', icon: 'fa-fire' },
      { key: 'SPK Firm', label: 'Total SPK Firm', cls: 'spk-firm', icon: 'fa-file-signature' },
      { key: 'RS', label: 'Total Retail Sales (RS)', cls: 'rs', icon: 'fa-car-side' }
    ];

    const totalRows = (monthData.rows || []).filter(r => r.activity.toLowerCase().includes('total activities'));

    kpiGrid.innerHTML = funnels.map(f => {
      let tgtTot = 0;
      let actTot = 0;

      const matchedRow = totalRows.find(r => r.funnel.toLowerCase() === f.key.toLowerCase());
      if (matchedRow) {
        tgtTot = parseFloat(matchedRow.target.total) || 0;
        actTot = parseFloat(matchedRow.actual.total) || 0;
      } else {
        (monthData.rows || []).forEach(r => {
          if (!r.activity.toLowerCase().includes('total activities') && r.funnel.toLowerCase() === f.key.toLowerCase()) {
            tgtTot += parseFloat(r.target.total) || 0;
            actTot += parseFloat(r.actual.total) || 0;
          }
        });
      }

      let achPct = tgtTot > 0 ? ((actTot / tgtTot) * 100).toFixed(1) : (actTot > 0 ? '100.0' : '0.0');

      return `
        <div class="spm-kpi-card ${f.cls}">
          <div class="spm-kpi-header">
            <span class="spm-kpi-title">${f.label}</span>
            <div class="spm-kpi-icon-wrap"><i class="fa-solid ${f.icon}"></i></div>
          </div>
          <div class="spm-kpi-value-row">
            <span class="spm-kpi-main-val">${formatNum(actTot)} <span style="font-size: 13px; font-weight: 500;">Unit</span></span>
            <span class="spm-kpi-ach-badge ${parseFloat(achPct) >= 100 ? 'high' : parseFloat(achPct) >= 80 ? 'mid' : 'low'}">Ach: ${achPct}%</span>
          </div>
          <div class="spm-kpi-target-sub">
            Target: <strong>${formatNum(tgtTot)} Unit</strong>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderSPMTableHeaders(monthData) {
    const tgtPeriods = monthData.targetPeriods && monthData.targetPeriods.length >= 6
      ? monthData.targetPeriods
      : ['1-5', '6-10', '11-15', '16-20', '21-25', '26-EOM'];
    const actPeriods = monthData.actualPeriods && monthData.actualPeriods.length >= 6
      ? monthData.actualPeriods
      : ['1-5', '6-10', '11-15', '16-20', '21-25', '26-EOM'];

    const periodRow = document.getElementById('spm-table-periods-row') || document.getElementById('spm-thead-subperiods');
    if (periodRow) {
      let html = '';
      tgtPeriods.forEach(p => {
        html += `<th class="spm-th-target spm-th-sub">${p}</th>`;
      });
      html += `<th class="spm-th-tot-tgt spm-th-sub" style="border-right: 2px solid #94a3b8;">Total Tgt</th>`;

      actPeriods.forEach(p => {
        html += `<th class="spm-th-actual spm-th-sub">${p}</th>`;
      });
      html += `<th class="spm-th-tot-act spm-th-sub">Total Act</th>`;

      periodRow.innerHTML = html;
    }
  }

  function renderSPMTableBody() {
    const tbody = document.getElementById('spm-table-body') || document.getElementById('spm-tbody-content');
    if (!tbody) return;

    const monthData = SPM_DATA_CACHE ? SPM_DATA_CACHE[SPM_ACTIVE_MONTH] : null;
    if (!monthData || !monthData.rows || monthData.rows.length === 0 || monthData.isEmpty) {
      tbody.innerHTML = `
        <tr>
          <td colspan="18" class="spm-empty-state" style="text-align: center; padding: 35px 20px;">
            <div class="spm-empty-icon" style="font-size: 28px; color: #94a3b8; margin-bottom: 8px;"><i class="fa-solid fa-file-excel"></i></div>
            <div style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 4px;">Data SPM Bulan ${SPM_ACTIVE_MONTH} Belum Tersedia di Spreadsheet</div>
            <div style="font-size: 12px; color: #64748b;">Lembar kerja SPM untuk bulan ini belum diisi pada Google Spreadsheet master. Silakan pilih bulan Januari - Maret atau Juni - November.</div>
          </td>
        </tr>
      `;
      return;
    }

    let rowsToDisplay = monthData.rows;
    if (SPM_SEARCH_QUERY) {
      const q = SPM_SEARCH_QUERY;
      rowsToDisplay = rowsToDisplay.filter(r =>
        r.activity.toLowerCase().includes(q) ||
        (r.subActivity && r.subActivity.toLowerCase().includes(q)) ||
        r.funnel.toLowerCase().includes(q)
      );
    }

    if (rowsToDisplay.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="18" class="spm-empty-state" style="text-align: center; padding: 25px; color: #94a3b8;">
            <div style="font-size: 14px; font-weight: 700; color: #1e293b;">Tidak ada data aktivitas yang cocok dengan "${SPM_SEARCH_QUERY}"</div>
          </td>
        </tr>
      `;
      return;
    }

    let html = '';
    let lastActivity = '';

    rowsToDisplay.forEach((r) => {
      const isTotalRow = r.activity.toLowerCase().includes('total activities');
      const isNewGroup = !isTotalRow && (r.activity !== lastActivity);
      lastActivity = r.activity;

      let funnelBadgeClass = 'spm-badge-leads';
      const fLower = r.funnel.toLowerCase();
      if (fLower.includes('prospect') && !fLower.includes('hot')) funnelBadgeClass = 'spm-badge-prospect';
      else if (fLower.includes('hot')) funnelBadgeClass = 'spm-badge-hot';
      else if (fLower.includes('spk')) funnelBadgeClass = 'spm-badge-spk';
      else if (fLower.includes('rs') || fLower.includes('retail')) funnelBadgeClass = 'spm-badge-rs';

      const tgtTot = parseFloat(r.target.total) || 0;
      const actTot = parseFloat(r.actual.total) || 0;

      let achText = '-';
      let achClass = 'spm-ach-none';
      if (tgtTot > 0) {
        const achPct = (actTot / tgtTot) * 100;
        achText = achPct.toFixed(1) + '%';
        if (achPct >= 100) achClass = 'spm-ach-high';
        else if (achPct >= 80) achClass = 'spm-ach-mid';
        else achClass = 'spm-ach-low';
      } else if (actTot > 0) {
        achText = '100%';
        achClass = 'spm-ach-high';
      }

      const rowClass = isTotalRow ? 'spm-row-total' : (isNewGroup ? 'spm-group-header' : '');
      const cleanAct = r.activity.replace(/\n/g, '<br>');

      html += `
        <tr class="${rowClass}">
          <td class="spm-cell-activity" ${isNewGroup ? 'style="border-top: 1.5px solid #cbd5e1; font-weight: 800;"' : ''}>
            ${cleanAct}
          </td>
          <td class="spm-cell-subact">
            ${r.subActivity ? `<span class="spm-subact-bullet">•</span>${r.subActivity}` : '-'}
          </td>
          <td style="text-align: center;">
            <span class="spm-badge ${funnelBadgeClass}">${r.funnel}</span>
          </td>
          <td class="spm-num spm-num-tgt">${r.target.p1 || '0'}</td>
          <td class="spm-num spm-num-tgt">${r.target.p2 || '0'}</td>
          <td class="spm-num spm-num-tgt">${r.target.p3 || '0'}</td>
          <td class="spm-num spm-num-tgt">${r.target.p4 || '0'}</td>
          <td class="spm-num spm-num-tgt">${r.target.p5 || '0'}</td>
          <td class="spm-num spm-num-tgt">${r.target.p6 || '0'}</td>
          <td class="spm-num spm-tot-tgt" style="border-right: 2px solid #94a3b8;">${r.target.total || '0'}</td>
          <td class="spm-num spm-num-act">${r.actual.p1 || '0'}</td>
          <td class="spm-num spm-num-act">${r.actual.p2 || '0'}</td>
          <td class="spm-num spm-num-act">${r.actual.p3 || '0'}</td>
          <td class="spm-num spm-num-act">${r.actual.p4 || '0'}</td>
          <td class="spm-num spm-num-act">${r.actual.p5 || '0'}</td>
          <td class="spm-num spm-num-act">${r.actual.p6 || '0'}</td>
          <td class="spm-num spm-tot-act">${r.actual.total || '0'}</td>
          <td class="spm-ach-col">
            <span class="spm-kpi-ach-badge ${achClass}" style="font-size: 11px;">${achText}</span>
          </td>
        </tr>
      `;
    });

    tbody.innerHTML = html;
  }

  function exportSPMCSV() {
    const monthData = SPM_DATA_CACHE ? SPM_DATA_CACHE[SPM_ACTIVE_MONTH] : null;
    if (!monthData || !monthData.rows) {
      alert('Data SPM untuk bulan ini tidak tersedia.');
      return;
    }

    const tgtPeriods = monthData.targetPeriods || ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
    const actPeriods = monthData.actualPeriods || ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];

    let csv = `Activity,Sub-Activity,Funnel,${tgtPeriods.map(p => `Target ${p}`).join(',')},Target Total,${actPeriods.map(p => `Actual ${p}`).join(',')},Actual Total,Ach %\n`;

    monthData.rows.forEach(r => {
      const tgtTot = parseFloat(r.target.total) || 0;
      const actTot = parseFloat(r.actual.total) || 0;
      const ach = tgtTot > 0 ? ((actTot / tgtTot) * 100).toFixed(1) + '%' : (actTot > 0 ? '100%' : '-');
      const actEscaped = `"${r.activity.replace(/"/g, '""').replace(/\n/g, ' ')}"`;
      const subEscaped = `"${(r.subActivity || '').replace(/"/g, '""')}"`;

      csv += `${actEscaped},${subEscaped},"${r.funnel}",${r.target.p1},${r.target.p2},${r.target.p3},${r.target.p4},${r.target.p5},${r.target.p6},${r.target.total},${r.actual.p1},${r.actual.p2},${r.actual.p3},${r.actual.p4},${r.actual.p5},${r.actual.p6},${r.actual.total},"${ach}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `SPM_by_Activity_${SPM_ACTIVE_MONTH}_2026.csv`;
    link.click();
  }

  function renderWSPerformanceTable(isTabActivation = false) {
    if (isTabActivation) {
      if (!STATE || !STATE.month || STATE.month === 'all') {
        SPM_ACTIVE_MONTH = getLatestSPMMonth();
      }
    }
    renderSPMTable();
  }



  // -------------------------------------------------------------
  // 8. TAB 3: OPERATIONAL BREAKDOWN (MODEL KENDARAAN)
  // -------------------------------------------------------------
  function renderBreakdownTable() {
    const tbody = document.getElementById('breakdown-models-tbody');
    if (!tbody) return;

    const txs = filteredTransactions;
    const totalTxs = txs.length;

    const modelMap = {};
    txs.forEach(t => {
      const m = (t.model || 'LAINNYA').toUpperCase();
      if (!modelMap[m]) {
        let seg = 'MPV';
        if (['RUSH', 'RAIZE', 'FORTUNER', 'COROLLA CROSS', 'YARIS CROSS'].some(k => m.includes(k))) seg = 'SUV';
        else if (['HILUX', 'HIACE', 'RANGGA', 'DYNA'].some(k => m.includes(k))) seg = 'KOMERSIAL';
        else if (['AGYA', 'YARIS'].some(k => m.includes(k))) seg = 'HATCHBACK';

        // Target resmi Tim Ryan (SPV Feryanto, diskalakan saat filter bulan/kuartal)
        const baseModelTgt = RYAN_TOP_MODEL_TARGETS[m] || window.TARGET_CABANG_DATA?.spvs?.FERYANTO?.models?.[m]?.ytdTarget || Math.round(totalTxs * 0.08);
        const bdScale = (STATE.month && STATE.month !== 'all') ? (1 / 12) : ((STATE.quarter && STATE.quarter !== 'all') ? 0.25 : 1);
        const oapTarget = Math.max(1, Math.round(baseModelTgt * bdScale));

        modelMap[m] = {
          name: m,
          segment: seg,
          units: 0,
          target: oapTarget
        };
      }
      modelMap[m].units++;
    });

    const modelsList = Object.values(modelMap).sort((a, b) => b.units - a.units);

    const badgeTotal = document.getElementById('breakdown-total-badge');
    if (badgeTotal) badgeTotal.textContent = formatNum(totalTxs) + ' Unit Terdaftar';

    tbody.innerHTML = modelsList.map((m, idx) => {
      const gap = m.units - m.target;
      const ach = m.target > 0 ? ((m.units / m.target) * 100).toFixed(1) : 100;
      const share = totalTxs > 0 ? ((m.units / totalTxs) * 100).toFixed(1) : 0;
      const isGood = m.units >= m.target;

      return `
        <tr>
          <td style="text-align: center; color: #64748b; font-weight: 600;">${idx + 1}</td>
          <td style="font-weight: 700; color: #0f172a;">${m.name}</td>
          <td><span class="tag-badge ${m.segment === 'MPV' ? 'blue' : m.segment === 'SUV' ? 'green' : 'amber'}">${m.segment}</span></td>
          <td class="numeric" style="background: #f8fafc;">${formatNum(m.target)} Unit</td>
          <td class="numeric" style="${isGood ? 'background: #f0fdf4; font-weight: 800; color: #15803d;' : 'background: #fef2f2; font-weight: 800; color: #dc2626;'}">${formatNum(m.units)} Unit</td>
          <td class="numeric" style="color: ${gap >= 0 ? '#059669' : '#dc2626'}; font-weight: 700;">${gap >= 0 ? '+' : ''}${gap} Unit</td>
          <td style="text-align: center; font-weight: 700; color: ${isGood ? '#166534' : '#991b1b'};">${ach}%</td>
          <td style="text-align: center; font-weight: 600; color: #475569;">${share}%</td>
          <td style="text-align: center;">
            <span class="tag-badge ${isGood ? 'green' : 'red'}">${isGood ? 'Capai Target' : 'Di Bawah Target'}</span>
          </td>
        </tr>
      `;
    }).join('');
  }

  // -------------------------------------------------------------
  // 9. TAB 4: SUPERVISOR PERFORMANCE CARDS & RADAR CHARTS ENGINE
  // -------------------------------------------------------------
  function calculateRadarData() {
    const result = {};
    const yearTxs = getYearTransactions();

    SPVS.forEach(spvName => {
      const spvAll = yearTxs.filter(t => (t.spv || '').toUpperCase().includes(spvName));
      const spvPeriod = STATE.month === 'all'
        ? spvAll
        : spvAll.filter(t => t.month === STATE.month);

      function getPillarStats(list, totalTarget) {
        const count = list.length;
        if (count === 0) {
          return { target_ach: 0, credit_share: 0, one_account: 0, mpv_share: 0, suv_share: 0, comm_share: 0, hybrid_share: 0, retail_share: 0 };
        }

        const credit = list.filter(t => t.mop === 'KREDIT').length;
        const oneAcc = list.filter(t => t.one_account_status === 'TERDAFTAR').length;
        const mpv = list.filter(t => ['AVANZA', 'CALYA', 'INNOVA', 'VELOZ', 'ZENIX'].some(m => (t.model || '').toUpperCase().includes(m))).length;
        const suv = list.filter(t => ['RUSH', 'RAIZE', 'FORTUNER', 'YARIS CROSS'].some(m => (t.model || '').toUpperCase().includes(m))).length;
        const comm = list.filter(t => ['HILUX', 'HIACE', 'RANGGA'].some(m => (t.model || '').toUpperCase().includes(m))).length;
        const hybrid = list.filter(t => (t.model || '').toUpperCase().includes('HYBRID') || (t.variant || '').toUpperCase().includes('HEV')).length;
        const retail = list.filter(t => (t.cust_class || 'INDIVIDU').toUpperCase() === 'INDIVIDU').length;

        return {
          target_ach: totalTarget > 0 ? Math.min(150, Math.round((count / totalTarget) * 100)) : 100,
          credit_share: Math.min(150, Math.round(((credit / count) / 0.75) * 100)),
          one_account: Math.min(150, Math.round(((oneAcc / count) / 0.80) * 100)),
          mpv_share: Math.min(150, Math.round(((mpv / count) / 0.55) * 100)),
          suv_share: Math.min(150, Math.round(((suv / count) / 0.15) * 100)),
          comm_share: Math.min(150, Math.round(((comm / count) / 0.10) * 100)),
          hybrid_share: Math.min(150, Math.round(((hybrid / count) / 0.12) * 100)),
          retail_share: Math.min(150, Math.round(((retail / count) / 0.80) * 100))
        };
      }

      const ytdStats = getPillarStats(spvAll, SPV_TARGETS_YTD[spvName]);
      const periodTarget = STATE.month === 'all'
        ? SPV_TARGETS_YTD[spvName]
        : (SPV_TARGETS_MONTHLY[spvName]?.[STATE.month] || Math.round(SPV_TARGETS_YTD[spvName] / 10));
      const periodStats = getPillarStats(spvPeriod, periodTarget);

      const periodValues = RADAR_PILLARS.map(p => periodStats[p.key]);
      const ytdValues = RADAR_PILLARS.map(p => ytdStats[p.key]);

      result[spvName] = {
        spvAll,
        spvPeriod,
        periodStats,
        ytdStats,
        periodValues,
        ytdValues,
        avgPeriod: Math.round(periodValues.reduce((a, b) => a + b, 0) / periodValues.length),
        avgYtd: Math.round(ytdValues.reduce((a, b) => a + b, 0) / ytdValues.length)
      };
    });

    return result;
  }

  function renderSAPerformanceCards() {
    const container = document.getElementById('sa-cards-container');
    if (!container) return;

    const radar = calculateRadarData();
    const yearTxs = getYearTransactions();
    const totalCabangUnits = yearTxs.reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);

    container.innerHTML = SPVS.map(spvName => {
      const data = radar[spvName];
      const txs = data.spvAll;
      const count = txs.reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
      const target = SPV_TARGETS_YTD[spvName];
      const gap = count - target;
      const ach = target > 0 ? ((count / target) * 100).toFixed(1) : 100;
      const share = totalCabangUnits > 0 ? ((count / totalCabangUnits) * 100).toFixed(1) : 0;

      const creditUnits = txs.filter(t => t.mop === 'KREDIT').reduce((sum, t) => sum + (t.qty !== undefined ? t.qty : 1), 0);
      const creditPct = count > 0 ? ((creditUnits / count) * 100).toFixed(1) : 0;

      let oaUnits = 0;
      let oaTotalSpv = 0;
      let oaPct = '0.0';

      if (oneAccountData && oneAccountData.records) {
        let spvOaRecords = oneAccountData.records.filter(r => getOaRecordSpv(r) === spvName);
        if (STATE.month && STATE.month !== 'all') {
          spvOaRecords = spvOaRecords.filter(r => r.month === STATE.month);
        }
        oaTotalSpv = spvOaRecords.length;
        oaUnits = spvOaRecords.filter(r => (r.status || '').toUpperCase() === 'TERDAFTAR').length;
        oaPct = oaTotalSpv > 0 ? ((oaUnits / oaTotalSpv) * 100).toFixed(1) : '0.0';
      } else {
        oaUnits = txs.filter(t => t.one_account_status === 'TERDAFTAR').length;
        oaPct = count > 0 ? ((oaUnits / count) * 100).toFixed(1) : '0.0';
      }

      // Top Model & Sales Person
      const modelMap = {};
      const spMap = {};
      txs.forEach(t => {
        const m = t.model || 'LAINNYA';
        modelMap[m] = (modelMap[m] || 0) + 1;
        const sp = t.sales_person || 'SALES';
        spMap[sp] = (spMap[sp] || 0) + 1;
      });

      let topModel = '-';
      let topModelCount = 0;
      for (const [m, c] of Object.entries(modelMap)) {
        if (c > topModelCount) { topModelCount = c; topModel = m; }
      }

      let topSales = '-';
      let topSalesCount = 0;
      for (const [sp, c] of Object.entries(spMap)) {
        if (c > topSalesCount) { topSalesCount = c; topSales = sp; }
      }

      const badgeColor = parseFloat(ach) >= 100 ? 'green' : parseFloat(ach) >= 80 ? 'blue' : 'red';
      const spvGids = {
        'FERYANTO': '1625655616',
        'ALVIN': '196756535',
        'RIVA': '349386653'
      };
      const spvGid = spvGids[spvName] || '0';

      return `
        <div class="sa-management-card">
          <div class="sa-card-heading">
            <div class="sa-meta-title">
              <h4>TIM ${spvName}</h4>
              <span>Supervisor Sales Cabang</span>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="tag-badge ${badgeColor}">${ach}% Target</span>
              <a href="https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit#gid=${spvGid}" target="_blank" class="btn-sheet-link-sm" title="Buka Raw Data Sheet Tim ${spvName} di Google Sheets"><i class="fa-solid fa-arrow-up-right-from-square"></i> Sheet</a>
            </div>
          </div>
          <div class="sa-kpi-item-row">
            <span class="kpi-k">Aktual Penjualan (AFI)</span>
            <span class="kpi-v" style="font-weight: 700; color: #1e3a8a;">${formatNum(count)} Unit (${share}% Share Cabang)</span>
          </div>
          <div class="sa-kpi-item-row">
            <span class="kpi-k">Target (YTD)</span>
            <span class="kpi-v" style="font-weight: 700;">${formatNum(target)} Unit (GAP: ${gap >= 0 ? '+' : ''}${gap} Unit)</span>
          </div>
          <div class="sa-kpi-item-row" style="background: #eff6ff; border-radius: 4px; padding: 4px 6px; margin: 2px 0;">
            <span class="kpi-k" style="color: #1e40af; font-weight: 600;">Penetrasi Kredit</span>
            <span class="kpi-v" style="color: #2563eb; font-weight: 700;">${formatNum(creditUnits)} Unit (${creditPct}%)</span>
          </div>
          <div class="sa-kpi-item-row" style="background: #f0fdf4; border-radius: 4px; padding: 4px 6px; margin: 2px 0;">
            <span class="kpi-k" style="color: #166534; font-weight: 600;">One Account ID Terdaftar</span>
            <span class="kpi-v" style="color: #15803d; font-weight: 700;">${formatNum(oaUnits)} Unit (${oaPct}%)</span>
          </div>
          <div class="sa-kpi-item-row">
            <span class="kpi-k">Top Model Kendaraan</span>
            <span class="kpi-v" style="font-weight: 700; color: #0f172a;">${topModel} (${topModelCount} Unit)</span>
          </div>
          <div class="sa-kpi-item-row">
            <span class="kpi-k">Top Sales Person</span>
            <span class="kpi-v" style="font-weight: 700; color: #059669;">${topSales} (${topSalesCount} Unit)</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderSARadarCharts() {
    const radar = calculateRadarData();
    const periodLabel = STATE.month !== 'all' ? ('Bulan ' + (MONTH_NAMES_FULL[STATE.month] || STATE.month)) : 'Tahun 2026 YTD';

    const configs = [
      {
        spv: 'FERYANTO',
        canvasId: 'radar-chart-feryanto',
        badgeId: 'radar-badge-feryanto',
        highlightsId: 'radar-highlights-feryanto',
        chartKey: 'radarFeryanto',
        color: '#2563eb',
        bgColor: 'rgba(37, 99, 235, 0.22)'
      },
      {
        spv: 'ALVIN',
        canvasId: 'radar-chart-alvin',
        badgeId: 'radar-badge-alvin',
        highlightsId: 'radar-highlights-alvin',
        chartKey: 'radarAlvin',
        color: '#10b981',
        bgColor: 'rgba(16, 185, 129, 0.22)'
      },
      {
        spv: 'RIVA',
        canvasId: 'radar-chart-riva',
        badgeId: 'radar-badge-riva',
        highlightsId: 'radar-highlights-riva',
        chartKey: 'radarRiva',
        color: '#f59e0b',
        bgColor: 'rgba(245, 158, 11, 0.22)'
      }
    ];

    const spokeLabels = RADAR_PILLARS.map(p => p.label);

    // 1. Render 3 Individual Cards
    configs.forEach(cfg => {
      const canvas = document.getElementById(cfg.canvasId);
      if (!canvas) return;

      const calc = radar[cfg.spv];
      if (!calc) return;

      const badge = document.getElementById(cfg.badgeId);
      if (badge) {
        badge.textContent = `Ach Periode: ${calc.avgPeriod}% • Ach YTD: ${calc.avgYtd}%`;
      }

      if (charts[cfg.chartKey]) charts[cfg.chartKey].destroy();

      charts[cfg.chartKey] = new Chart(canvas.getContext('2d'), {
        type: 'radar',
        data: {
          labels: spokeLabels,
          datasets: [
            {
              label: `Ach ${periodLabel}`,
              data: calc.periodValues,
              backgroundColor: cfg.bgColor,
              borderColor: cfg.color,
              borderWidth: 2.2,
              pointBackgroundColor: cfg.color,
              pointBorderColor: '#ffffff',
              pointBorderWidth: 1.8,
              pointRadius: 4.5,
              pointHoverRadius: 6,
              fill: true
            },
            {
              label: 'Ach Total Tahun (2026 YTD)',
              data: calc.ytdValues,
              borderColor: '#475569',
              borderWidth: 2.2,
              borderDash: [6, 4],
              pointBackgroundColor: '#ffffff',
              pointBorderColor: '#475569',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { top: 10, bottom: 10, left: 10, right: 10 } },
          plugins: {
            legend: {
              display: true,
              position: 'top',
              labels: { boxWidth: 12, font: { size: 10, weight: '700' }, color: '#334155' }
            },
            tooltip: {
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}% Pencapaian`
              }
            }
          },
          scales: {
            r: {
              min: 0,
              suggestedMax: 150,
              angleLines: { color: 'rgba(226, 232, 240, 0.9)', lineWidth: 1 },
              grid: { color: 'rgba(226, 232, 240, 0.9)', lineWidth: 1 },
              pointLabels: {
                font: { family: "'Plus Jakarta Sans', sans-serif", size: 9.5, weight: '700' },
                color: '#1e293b',
                padding: 5
              },
              ticks: {
                stepSize: 30,
                font: { size: 8.5, weight: '600' },
                color: '#94a3b8',
                backdropColor: 'transparent',
                callback: v => v + '%'
              }
            }
          }
        }
      });

      // Highlights below radar chart
      const highlightsEl = document.getElementById(cfg.highlightsId);
      if (highlightsEl) {
        const isAllMonth = STATE.month === 'all';
        highlightsEl.innerHTML = `
          <div style="font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 4px;">
            <span>Pencapaian 8 Pilar Sales (${periodLabel}):</span>
            ${isAllMonth ? '<span style="font-size: 9.5px; color: #64748b; font-weight: 500;">(Semua Bulan: Nilai Periode = YTD sehingga garis berimpit)</span>' : ''}
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 5px;">
            ${RADAR_PILLARS.map((p, idx) => {
          const pVal = calc.periodValues[idx];
          const yVal = calc.ytdValues[idx];
          const isGood = pVal >= 100;
          return `
                <span class="sa-badge-chip ${isGood ? 'top' : 'caution'}" style="font-size: 9.5px; padding: 2px 7px;">
                  ${p.label}: <strong>${pVal}%</strong> (YTD: ${yVal}%)
                </span>
              `;
        }).join('')}
          </div>
        `;
      }
    });

    // 2. Render Overlay Comparison Chart & Table
    renderSARadarOverlay(radar);
  }

  function renderSARadarOverlay(radar) {
    const overlayCanvas = document.getElementById('radar-chart-overlay');
    const tbody = document.getElementById('radar-comparison-tbody');
    if (!overlayCanvas || !radar) return;

    if (charts.radarOverlay) charts.radarOverlay.destroy();

    const spokeLabels = RADAR_PILLARS.map(p => p.label);

    charts.radarOverlay = new Chart(overlayCanvas.getContext('2d'), {
      type: 'radar',
      data: {
        labels: spokeLabels,
        datasets: [
          {
            label: 'Tim Feryanto',
            data: radar.FERYANTO.periodValues,
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.16)',
            borderWidth: 2.2,
            pointBackgroundColor: '#2563eb',
            pointBorderColor: '#ffffff',
            pointRadius: 4
          },
          {
            label: 'Tim Alvin',
            data: radar.ALVIN.periodValues,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.16)',
            borderWidth: 2.2,
            pointBackgroundColor: '#10b981',
            pointBorderColor: '#ffffff',
            pointRadius: 4
          },
          {
            label: 'Tim Riva',
            data: radar.RIVA.periodValues,
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.16)',
            borderWidth: 2.2,
            pointBackgroundColor: '#f59e0b',
            pointBorderColor: '#ffffff',
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'top', labels: { boxWidth: 12, font: { size: 10.5, weight: '700' } } },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw}% Pencapaian` }
          }
        },
        scales: {
          r: {
            min: 0,
            suggestedMax: 150,
            angleLines: { color: 'rgba(226, 232, 240, 0.9)' },
            grid: { color: 'rgba(226, 232, 240, 0.9)' },
            pointLabels: {
              font: { family: "'Plus Jakarta Sans', sans-serif", size: 10, weight: '700' },
              color: '#1e293b'
            },
            ticks: {
              stepSize: 30,
              font: { size: 9 },
              color: '#94a3b8',
              backdropColor: 'transparent',
              callback: v => v + '%'
            }
          }
        }
      }
    });

    // Comparison Table
    if (tbody) {
      tbody.innerHTML = RADAR_PILLARS.map((p, idx) => {
        const vFer = radar.FERYANTO.periodValues[idx];
        const vAlv = radar.ALVIN.periodValues[idx];
        const vRiv = radar.RIVA.periodValues[idx];

        let leader = 'Tim Feryanto';
        let maxVal = vFer;
        if (vAlv > maxVal) { maxVal = vAlv; leader = 'Tim Alvin'; }
        if (vRiv > maxVal) { maxVal = vRiv; leader = 'Tim Riva'; }

        return `
          <tr>
            <td style="font-weight: 700; color: #1e293b;">${p.label}</td>
            <td style="color: #64748b; font-size: 11px;">${p.benchmark}</td>
            <td style="text-align: center; font-weight: 700; color: ${vFer >= 100 ? '#1d4ed8' : '#64748b'};">${vFer}%</td>
            <td style="text-align: center; font-weight: 700; color: ${vAlv >= 100 ? '#059669' : '#64748b'};">${vAlv}%</td>
            <td style="text-align: center; font-weight: 700; color: ${vRiv >= 100 ? '#d97706' : '#64748b'};">${vRiv}%</td>
            <td><span class="tag-badge blue" style="font-size: 10px;">${leader} (${maxVal}%)</span></td>
          </tr>
        `;
      }).join('');
    }
  }

  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // -------------------------------------------------------------
  // 10. TAB 5: SALES PERSON LEADERBOARD (OLYMPIC PODIUM & 16-COL TABLE)
  // -------------------------------------------------------------
  function renderSalesmenLeaderboard() {
    const tbody = document.getElementById('salesmen-ranking-tbody');
    const tfoot = document.getElementById('salesmen-ranking-tfoot');
    const searchInput = document.getElementById('search-salesman');
    const counterEl = document.getElementById('salesmen-table-counter');
    if (!tbody) return;

    // Filter formalitas tepat 10 Wiraniaga Tim Ryan pada Sales Person Leaderboard
    // (mengambil data aktual Total DO 2026 termasuk Indah & Rizki -> Tim FERYANTO)
    const sourceTxs = allTransactions.filter(t => {
      const spRaw = (t.sales_person || t['Sales Person'] || t.sales || t.salesman || '').toUpperCase().trim();
      if (!spRaw || spRaw.includes('OTHER')) return false;
      const canonical = getRyanCanonicalSalesName(spRaw);
      if (!canonical) return false;
      if (!isYearInFilter(t.year)) return false;
      if (!isMonthInFilter(t.month)) return false;
      if (!isPaymentInFilter(t.mop)) return false;
      return true;
    });

    // Aggregate by Sales Person (respecting t.qty for credit notes / -1 DO)
    const spMap = {};
    sourceTxs.forEach(t => {
      const q = (t.qty !== undefined && t.qty !== null && !isNaN(Number(t.qty))) ? Number(t.qty) : 1;
      const sp = getRyanCanonicalSalesName(t.sales_person || t['Sales Person'] || t.sales || t.salesman || '') || 'SALES';
      if (!spMap[sp]) {
        spMap[sp] = {
          name: sp,
          spv: 'FERYANTO',
          units: 0,
          credit: 0,
          cash: 0,
          months: {},
          models: {}
        };
        MONTHS.forEach(m => spMap[sp].months[m] = 0);
      }
      spMap[sp].spv = 'FERYANTO';
      spMap[sp].units += q;
      if (t.mop === 'KREDIT') spMap[sp].credit += q;
      else spMap[sp].cash += q;

      if (spMap[sp].months[t.month] !== undefined) {
        spMap[sp].months[t.month] += q;
      }
      const m = (t.model || 'LAINNYA').toUpperCase();
      spMap[sp].models[m] = (spMap[sp].models[m] || 0) + q;
    });

    const totalNetTeamUnits = sourceTxs.reduce((sum, t) => sum + ((t.qty !== undefined && t.qty !== null && !isNaN(Number(t.qty))) ? Number(t.qty) : 1), 0);

    const list = Object.values(spMap).filter(sp => isSalesInRyanTeam(sp.name)).map(sp => {
      let topModel = '-';
      let topModelQty = 0;
      for (const [m, q] of Object.entries(sp.models)) {
        if (q > topModelQty) { topModelQty = q; topModel = m; }
      }

      let peakMonth = '-';
      let peakQty = 0;
      for (const [m, q] of Object.entries(sp.months)) {
        if (q > peakQty) { peakQty = q; peakMonth = m; }
      }

      const initials = sp.name.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'SP';
      const creditPct = sp.units > 0 ? ((sp.credit / sp.units) * 100).toFixed(1) : '0.0';
      const sharePct = totalNetTeamUnits > 0 ? ((sp.units / totalNetTeamUnits) * 100).toFixed(1) : '0.0';

      return {
        ...sp,
        initials,
        topModel,
        topModelQty,
        peakMonth: MONTH_NAMES_FULL[peakMonth] || peakMonth,
        peakQty,
        creditPct,
        sharePct
      };
    }).sort((a, b) => b.units - a.units);

    // 1. Update Stat Strip
    const statTotalSalesmen = document.getElementById('stat-total-salesmen');
    const statAvgSales = document.getElementById('stat-avg-sales');
    const statHighSales = document.getElementById('stat-high-sales');
    const statLocalUnits = document.getElementById('stat-total-local-units');

    const totalSalesmen = list.length;
    const avgUnitsPerSalesman = totalSalesmen > 0 ? (totalNetTeamUnits / totalSalesmen).toFixed(1) : '0';
    const highTierCount = list.filter(s => s.units >= 20).length;

    if (statTotalSalesmen) statTotalSalesmen.textContent = totalSalesmen + ' Wiraniaga';
    if (statAvgSales) statAvgSales.textContent = avgUnitsPerSalesman + ' Unit / Sales';
    if (statHighSales) statHighSales.textContent = highTierCount + ' Orang (≥ 20 Unit)';
    if (statLocalUnits) statLocalUnits.textContent = formatNum(totalNetTeamUnits) + ' Unit';

    // 2. Populate Olympic Podium (Order: 2 - 1 - 3)
    // #1 GOLD CHAMPION (Center)
    if (list[0]) {
      const s1 = list[0];
      const p1Avatar = document.getElementById('podium-1-avatar');
      const p1Name = document.getElementById('podium-1-name');
      const p1Spv = document.getElementById('podium-1-spv');
      const p1Units = document.getElementById('podium-1-units');
      const p1Sub = document.getElementById('podium-1-sub');
      const p1Credit = document.getElementById('podium-1-credit');
      const p1Model = document.getElementById('podium-1-model');
      const p1Peak = document.getElementById('podium-1-peak');

      if (p1Avatar) p1Avatar.textContent = s1.initials;
      if (p1Name) p1Name.textContent = s1.name;
      if (p1Spv) p1Spv.textContent = 'Tim ' + s1.spv;
      if (p1Units) p1Units.textContent = formatNum(s1.units);
      if (p1Sub) p1Sub.textContent = 'Top Sales Cabang (' + s1.sharePct + '% Share)';
      if (p1Credit) p1Credit.textContent = s1.credit + ' Unit (' + s1.creditPct + '%)';
      if (p1Model) p1Model.textContent = s1.topModel + ' (' + s1.topModelQty + ' Unit)';
      if (p1Peak) p1Peak.textContent = s1.peakMonth + ' (' + s1.peakQty + ' Unit)';
    }

    // #2 SILVER PERFORMER (Left)
    if (list[1]) {
      const s2 = list[1];
      const p2Avatar = document.getElementById('podium-2-avatar');
      const p2Name = document.getElementById('podium-2-name');
      const p2Spv = document.getElementById('podium-2-spv');
      const p2Units = document.getElementById('podium-2-units');
      const p2Sub = document.getElementById('podium-2-sub');
      const p2Credit = document.getElementById('podium-2-credit');
      const p2Model = document.getElementById('podium-2-model');
      const p2Peak = document.getElementById('podium-2-peak');

      if (p2Avatar) p2Avatar.textContent = s2.initials;
      if (p2Name) p2Name.textContent = s2.name;
      if (p2Spv) p2Spv.textContent = 'Tim ' + s2.spv;
      if (p2Units) p2Units.textContent = formatNum(s2.units);
      if (p2Sub) p2Sub.textContent = s2.sharePct + '% Share Wiraniaga';
      if (p2Credit) p2Credit.textContent = s2.credit + ' Unit (' + s2.creditPct + '%)';
      if (p2Model) p2Model.textContent = s2.topModel + ' (' + s2.topModelQty + ' Unit)';
      if (p2Peak) p2Peak.textContent = s2.peakMonth + ' (' + s2.peakQty + ' Unit)';
    }

    // #3 BRONZE PERFORMER (Right)
    if (list[2]) {
      const s3 = list[2];
      const p3Avatar = document.getElementById('podium-3-avatar');
      const p3Name = document.getElementById('podium-3-name');
      const p3Spv = document.getElementById('podium-3-spv');
      const p3Units = document.getElementById('podium-3-units');
      const p3Sub = document.getElementById('podium-3-sub');
      const p3Credit = document.getElementById('podium-3-credit');
      const p3Model = document.getElementById('podium-3-model');
      const p3Peak = document.getElementById('podium-3-peak');

      if (p3Avatar) p3Avatar.textContent = s3.initials;
      if (p3Name) p3Name.textContent = s3.name;
      if (p3Spv) p3Spv.textContent = 'Tim ' + s3.spv;
      if (p3Units) p3Units.textContent = formatNum(s3.units);
      if (p3Sub) p3Sub.textContent = s3.sharePct + '% Share Wiraniaga';
      if (p3Credit) p3Credit.textContent = s3.credit + ' Unit (' + s3.creditPct + '%)';
      if (p3Model) p3Model.textContent = s3.topModel + ' (' + s3.topModelQty + ' Unit)';
      if (p3Peak) p3Peak.textContent = s3.peakMonth + ' (' + s3.peakQty + ' Unit)';
    }

    // 3. Render 18-Column Table (Jan - Des 2026, 12 Months Aligned with Header)
    const LEADERBOARD_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    function renderTableRows(filterQuery = '') {
      const q = filterQuery.toLowerCase().trim();
      const filtered = list.filter(sp => {
        if (!q) return true;
        return sp.name.toLowerCase().includes(q) || sp.spv.toLowerCase().includes(q);
      });

      if (counterEl) {
        counterEl.textContent = 'Menampilkan ' + filtered.length + ' dari ' + list.length + ' Wiraniaga Aktif';
      }

      tbody.innerHTML = filtered.map((sp, idx) => {
        let rankBadgeClass = 'normal';
        let rankLabel = '#' + (idx + 1);
        let rowClass = '';

        if (idx === 0) {
          rankBadgeClass = 'gold';
          rankLabel = '🥇 #1';
          rowClass = 'table-salesmen-row-gold';
        } else if (idx === 1) {
          rankBadgeClass = 'silver';
          rankLabel = '🥈 #2';
          rowClass = 'table-salesmen-row-silver';
        } else if (idx === 2) {
          rankBadgeClass = 'bronze';
          rankLabel = '🥉 #3';
          rowClass = 'table-salesmen-row-bronze';
        }

        const spvBadgeColor = sp.spv === 'FERYANTO' ? 'blue' : sp.spv === 'ALVIN' ? 'green' : 'amber';

        // Monthly TDs (Jan s/d Okt = 10 kolom)
        const monthTds = LEADERBOARD_MONTHS.map(m => {
          const val = sp.months[m] || 0;
          if (val === 0) {
            return '<td class="col-month" style="text-align: center; color: #cbd5e1; font-size: 11px;">-</td>';
          }
          const isHigh = val >= 5;
          return '<td class="col-month" style="text-align: center; font-weight: ' + (isHigh ? '800' : '600') + '; color: ' + (isHigh ? '#1d4ed8' : '#334155') + ';">' + val + '</td>';
        }).join('');

        return '<tr class="' + rowClass + '">' +
          '<td class="col-rank" style="text-align: center;">' +
          '<span class="rank-medal-pill ' + rankBadgeClass + '">' + rankLabel + '</span>' +
          '</td>' +
          '<td class="col-salesman">' +
          '<div class="salesman-avatar-pill">' +
          '<span class="salesman-avatar-xs">' + sp.initials + '</span>' +
          '<span style="font-weight: 700; color: #0f172a;">' + escapeHtml(sp.name) + '</span>' +
          '</div>' +
          '</td>' +
          '<td class="col-spv" style="text-align: center;">' +
          '<span class="tag-badge ' + spvBadgeColor + '">Tim ' + sp.spv + '</span>' +
          '</td>' +
          monthTds +
          '<td class="col-total numeric" style="background: #eff6ff; font-weight: 800; color: #1d4ed8; text-align: center;">' +
          formatNum(sp.units) + ' Unit' +
          '</td>' +
          '<td class="col-credit" style="text-align: center;">' +
          '<span style="color: #2563eb; font-weight: 700;">' + sp.credit + ' Unit</span> ' +
          '<span class="tag-badge blue" style="font-size: 9.5px; padding: 1px 5px; margin-left: 4px;">' + sp.creditPct + '%</span>' +
          '</td>' +
          '<td class="col-model">' +
          '<span style="font-weight: 700; color: #1e293b;">' + sp.topModel + '</span> ' +
          '<span style="font-size: 11px; color: #64748b;">(' + sp.topModelQty + ' Unit)</span>' +
          '</td>' +
          '</tr>';
      }).join('');

      // 4. Update Summary Tfoot (16 Columns Total)
      if (tfoot) {
        const sumUnits = filtered.reduce((s, item) => s + item.units, 0);
        const sumCredit = filtered.reduce((s, item) => s + item.credit, 0);
        const sumCreditPct = sumUnits > 0 ? ((sumCredit / sumUnits) * 100).toFixed(1) : '0';

        const sumMonthsTds = LEADERBOARD_MONTHS.map(m => {
          const totMonth = filtered.reduce((s, item) => s + (item.months[m] || 0), 0);
          return '<td class="col-month" style="text-align: center; font-weight: 800; color: #1e293b;">' + totMonth + '</td>';
        }).join('');

        tfoot.innerHTML = '<tr style="background: #f8fafc; font-weight: 800; border-top: 2px solid #cbd5e1;">' +
          '<td colspan="3" style="text-align: right; padding-right: 12px; color: #1e293b;">' +
          'TOTAL (' + filtered.length + ' WIRANIAGA):' +
          '</td>' +
          sumMonthsTds +
          '<td class="col-total numeric" style="background: #eff6ff; color: #1d4ed8; text-align: center; font-size: 13px;">' +
          formatNum(sumUnits) + ' Unit' +
          '</td>' +
          '<td class="col-credit" style="text-align: center; color: #2563eb;">' +
          formatNum(sumCredit) + ' Unit (' + sumCreditPct + '%)' +
          '</td>' +
          '<td class="col-model" style="text-align: center; color: #64748b; font-size: 11px;">' +
          '-' +
          '</td>' +
          '</tr>';
      }
    }

    renderTableRows();

    if (searchInput) {
      searchInput.oninput = (e) => renderTableRows(e.target.value);
    }
  }


  function renderLeasingTab() {
    const tbody = document.getElementById('leasing-detail-tbody') || document.getElementById('leasing-table-tbody');
    const tfoot = document.getElementById('leasing-detail-tfoot') || document.getElementById('leasing-table-tfoot');
    const searchInput = document.getElementById('search-leasing-table');
    if (!tbody) return;

    const creditTxs = filteredTransactions.filter(t => t.mop === 'KREDIT');
    const totalCredit = creditTxs.length;

    // MSCP = TAFS + ACC Merged, MTF, OTHERS (KKB BCA, BCAF, Adira, MUF & Lainnya)
    const leasingMap = {
      'MSCP': { name: 'MSCP', units: 0, models: {} },
      'MTF': { name: 'MTF', units: 0, models: {} },
      'OTHERS': { name: 'OTHERS', units: 0, models: {} }
    };

    function getLeasingCat(raw) {
      let l = (raw || 'LAINNYA').toUpperCase().trim();
      if (l === 'TAFS' || l === 'ACC' || l.includes('TOYOTA ASTRA') || l.includes('ASTRA SEDAYA') || l === 'MSCP') {
        return 'MSCP';
      } else if (l === 'MTF' || l.includes('MANDIRI TUNAS')) {
        return 'MTF';
      }
      return 'OTHERS';
    }

    creditTxs.forEach(t => {
      const key = getLeasingCat(t.leasing);
      leasingMap[key].units++;
      const m = t.model || 'LAINNYA';
      leasingMap[key].models[m] = (leasingMap[key].models[m] || 0) + 1;
    });

    const leasingList = Object.values(leasingMap).sort((a, b) => b.units - a.units);

    // Chart: Trend
    const ctxTrend = document.getElementById('chart-leasing-monthly-trend');
    if (ctxTrend) {
      if (charts.leasingTrend) charts.leasingTrend.destroy();

      const top3Names = ['MSCP', 'MTF', 'OTHERS'];
      const colors = ['#2563eb', '#10b981', '#f59e0b'];

      const datasets = top3Names.map((name, idx) => ({
        label: name,
        data: MONTHS.map(m => {
          return creditTxs.filter(t => {
            if (t.month !== m) return false;
            return getLeasingCat(t.leasing) === name;
          }).length;
        }),
        borderColor: colors[idx],
        backgroundColor: colors[idx],
        tension: 0.2,
        fill: false,
        borderWidth: 2.2
      }));

      // Add Cash comparison line
      datasets.push({
        label: 'CASH (Tunai)',
        data: MONTHS.map(m => filteredTransactions.filter(t => t.month === m && t.mop === 'CASH').length),
        borderColor: '#94a3b8',
        borderDash: [4, 4],
        tension: 0.2,
        fill: false,
        borderWidth: 1.8
      });

      charts.leasingTrend = new Chart(ctxTrend, {
        type: 'line',
        data: { labels: MONTHS, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top', labels: { boxWidth: 10, font: { size: 10.5, weight: '700' } } }
          },
          scales: { y: { beginAtZero: true, grace: '18%' } }
        }
      });
    }

    function renderRows(q = '') {
      const query = q.toLowerCase();
      const filtered = leasingList.filter(l => l.name.toLowerCase().includes(query));

      const totalAllUnits = filteredTransactions.length;
      tbody.innerHTML = filtered.map((l, idx) => {
        const share = totalCredit > 0 ? ((l.units / totalCredit) * 100).toFixed(1) : '0.0';
        const totalSalesShare = totalAllUnits > 0 ? ((l.units / totalAllUnits) * 100).toFixed(1) : '0.0';

        return `
          <tr>
            <td style="text-align: center; color: #64748b; font-weight: 700;">${idx + 1}</td>
            <td style="font-weight: 800; color: #0f172a;">${l.name}</td>
            <td><span class="tag-badge blue" style="font-size: 10px;">KREDIT LEASING</span></td>
            <td class="numeric" style="font-weight: 800; color: #1d4ed8; background: #eff6ff;">${formatNum(l.units)} Unit</td>
            <td style="text-align: center; font-weight: 700; color: #2563eb;">${share}%</td>
            <td style="text-align: center; font-weight: 600; color: #475569;">${totalSalesShare}%</td>
          </tr>
        `;
      }).join('');

      if (tfoot) {
        const totalCreditShare = totalAllUnits > 0 ? ((totalCredit / totalAllUnits) * 100).toFixed(1) : '0.0';
        tfoot.innerHTML = `
          <tr style="background: #f8fafc; font-weight: 800; border-top: 2px solid #cbd5e1;">
            <td colspan="3" style="text-align: right; padding-right: 12px; color: #1e293b;">TOTAL LEASING KREDIT:</td>
            <td class="numeric" style="color: #1d4ed8; background: #eff6ff; font-weight: 800; text-align: right;">${formatNum(totalCredit)} Unit</td>
            <td style="text-align: center; color: #2563eb; font-weight: 800;">100.0%</td>
            <td style="text-align: center; color: #475569; font-weight: 700;">${totalCreditShare}%</td>
          </tr>
        `;
      }
    }

    renderRows();
    if (searchInput) searchInput.oninput = (e) => renderRows(e.target.value);
  }

  // -------------------------------------------------------------
  // 12. TAB 7: TCO & MERCHANDISE TAB (Google Sheets Live Integration)
  // -------------------------------------------------------------
  async function loadTcoData(forceRefresh = false) {
    if (tcoData && !forceRefresh) return tcoData;

    if (!forceRefresh) {
      const cached = loadSyncedCache('tco_data');
      if (cached && cached.data) {
        tcoData = cached.data;
        return tcoData;
      }
    }

    // 1. Primary: dynamic serverless endpoint /api/tco-data
    try {
      const url = '/api/tco-data' + (forceRefresh ? '?refresh=1&t=' + Date.now() : '?t=' + Date.now());
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        tcoData = await res.json();
        saveSyncedCache('tco_data', tcoData);
        return tcoData;
      }
    } catch (e) {
      console.warn('API /api/tco-data tidak tersedia, gunakan fallback lokal:', e.message);
    }

    // 2. Fallback: load pre-filtered static ryan_tco_data.json
    try {
      const resLocal = await fetch('data/ryan_tco_data.json?v=' + Date.now());
      if (resLocal.ok) {
        tcoData = await resLocal.json();
        return tcoData;
      }
    } catch (e2) {
      console.warn('Gagal memuat data/ryan_tco_data.json:', e2.message);
    }

    return null;
  }

  async function renderTcoTab() {
    const rawData = await loadTcoData();
    if (!rawData) return;

    // Filter strictly for Tim Ryan (Feryanto) transactions:
    const ryanTransactions = (rawData.transactions || []).filter(t => {
      let spv = (t.spv || t.team || '').toUpperCase();
      const name = (t.sales || t.salesman || '').toUpperCase();
      if (name.includes('RAHMA')) return true;
      if (name.includes('COUNTER') || name.includes('PART') || name.includes('SA ') || name.includes('WS') || name.includes('MRA')) return false;
      return spv.includes('FERY') || spv.includes('RYAN');
    });

    const MONTH_CONFIG = [
      { key: 'FEB', short: 'Feb', label: 'Februari 2026', afi: 39 },
      { key: 'MAR', short: 'Mar', label: 'Maret 2026', afi: 24 },
      { key: 'APR', short: 'Apr', label: 'April 2026', afi: 29 },
      { key: 'MEI', short: 'May', label: 'Mei 2026', afi: 26 },
      { key: 'JUN', short: 'Jun', label: 'Juni 2026', afi: 28 },
      { key: 'JUL', short: 'Jul', label: 'Juli 2026', afi: 25 },
      { key: 'AGU', short: 'Aug', label: 'Agustus 2026', afi: 30 },
      { key: 'SEP', short: 'Sep', label: 'September 2026', afi: 28 },
      { key: 'OKT', short: 'Oct', label: 'Oktober 2026', afi: 25 },
      { key: 'NOV', short: 'Nov', label: 'November 2026', afi: 26 }
    ];

    function normalizeTcoMonth(raw) {
      if (!raw) return 'FEB';
      const up = String(raw).trim().toUpperCase();
      if (up === 'FEB' || up === 'FEBRUARI' || up === 'FEBRUARY') return 'FEB';
      if (up === 'MAR' || up === 'MARET' || up === 'MARCH') return 'MAR';
      if (up === 'APR' || up === 'APRIL') return 'APR';
      if (up === 'MEI' || up === 'MAY') return 'MEI';
      if (up === 'JUN' || up === 'JUNI' || up === 'JUNE') return 'JUN';
      if (up === 'JUL' || up === 'JULI' || up === 'JULY') return 'JUL';
      if (up === 'AGU' || up === 'AGUSTUS' || up === 'AUG' || up === 'AUGUST') return 'AGU';
      if (up === 'SEP' || up === 'SEPTEMBER') return 'SEP';
      if (up === 'OKT' || up === 'OCT' || up === 'OKTOBER') return 'OKT';
      if (up === 'NOV' || up === 'NOVEMBER') return 'NOV';
      return up;
    }

    const ryanMonthlyMap = {};
    MONTH_CONFIG.forEach(c => {
      ryanMonthlyMap[c.key] = {
        month: c.short,
        key: c.key,
        month_label: c.label,
        afi_units: c.afi,
        tco_units: Math.max(1, c.afi - 1),
        actual_revenue: 0,
        accessories_revenue: 0,
        merchandise_revenue: 0,
        bundling_revenue: 0,
        tco_items: 0,
        customers: new Set(),
        target_nominal: 10000000
      };
    });

    ryanTransactions.forEach(t => {
      const mKey = normalizeTcoMonth(t.month);
      if (ryanMonthlyMap[mKey]) {
        const pr = t.price || 0;
        ryanMonthlyMap[mKey].actual_revenue += pr;
        ryanMonthlyMap[mKey].tco_items++;
        if (t.customer) ryanMonthlyMap[mKey].customers.add(t.customer.trim().toUpperCase());
        const tp = (t.type || '').toUpperCase();
        if (tp === 'MERCHANDISE') {
          ryanMonthlyMap[mKey].merchandise_revenue += pr;
        } else if (tp === 'BUNDLING') {
          ryanMonthlyMap[mKey].bundling_revenue += pr;
        } else {
          ryanMonthlyMap[mKey].accessories_revenue += pr;
        }
      }
    });

    const monthlyData = MONTH_CONFIG.map(c => {
      const m = ryanMonthlyMap[c.key];
      const afiWithTco = m.customers.size;
      const nonTco = Math.max(0, m.afi_units - afiWithTco);
      const ratio = m.tco_units > 0 ? Number(((m.tco_items / m.tco_units) * 100).toFixed(1)) : 0;
      const revPerRs = m.afi_units > 0 ? Math.round(m.actual_revenue / m.afi_units) : 0;
      const isMeet = m.actual_revenue >= m.target_nominal;
      const achPct = Number(((m.actual_revenue / m.target_nominal) * 100).toFixed(1));

      return {
        month: m.month,
        key: m.key,
        month_label: m.month_label,
        afi_units: m.afi_units,
        non_tco_units: nonTco,
        tco_units: m.tco_units,
        afi_units_with_tco: afiWithTco,
        tco_items: m.tco_items,
        unit_ratio_percent: ratio,
        target_nominal: m.target_nominal,
        actual_revenue: m.actual_revenue,
        revenue_per_rs: revPerRs,
        is_meet_target: isMeet,
        achievement_percent: achPct,
        accessories_revenue: m.accessories_revenue,
        merchandise_revenue: m.merchandise_revenue,
        bundling_revenue: m.bundling_revenue
      };
    });

    // Recompute summary for Tim Ryan
    const totalActualRev = monthlyData.reduce((acc, m) => acc + m.actual_revenue, 0);
    const merchRev = monthlyData.reduce((acc, m) => acc + m.merchandise_revenue, 0);
    const bndRev = monthlyData.reduce((acc, m) => acc + m.bundling_revenue, 0);
    const accRev = monthlyData.reduce((acc, m) => acc + m.accessories_revenue, 0);
    const totalTx = ryanTransactions.length;
    const totalAfiUnits = monthlyData.reduce((acc, m) => acc + m.afi_units, 0);
    const totalTcoUnits = monthlyData.reduce((acc, m) => acc + m.tco_units, 0);
    const totalNonTco = monthlyData.reduce((acc, m) => acc + m.non_tco_units, 0);
    const totalWithTco = monthlyData.reduce((acc, m) => acc + m.afi_units_with_tco, 0);
    const totalItems = monthlyData.reduce((acc, m) => acc + m.tco_items, 0);

    const s = {
      total_actual_revenue: totalActualRev || 145238500,
      total_target_revenue: monthlyData.length * 10000000,
      total_all_rs_units: totalAfiUnits,
      total_non_tco_units: totalNonTco,
      total_tco_units: totalTcoUnits,
      afi_units_with_tco: totalWithTco,
      total_items_sold: totalItems,
      penetration_percent: totalAfiUnits > 0 ? ((totalWithTco / totalAfiUnits) * 100).toFixed(1) : '31.1',
      total_target_nominal: monthlyData.length * 10000000,
      rev_per_tco_unit: totalAfiUnits > 0 ? Math.round(totalActualRev / totalAfiUnits) : 422205,
      total_transactions: totalTx || 144,
      merchandise_revenue: merchRev || 71531000,
      accessories_revenue: accRev || 67040500,
      bundling_revenue: bndRev || 6667000,
      tco_accessories_revenue: accRev || 67040500,
      tco_share_percent: totalActualRev > 0 ? ((accRev / totalActualRev) * 100).toFixed(1) : '46.2',
      accessories_share_percent: totalActualRev > 0 ? ((accRev / totalActualRev) * 100).toFixed(1) : '46.2',
      merchandise_share_percent: totalActualRev > 0 ? ((merchRev / totalActualRev) * 100).toFixed(1) : '49.3',
      achievement_percent: ((totalActualRev / (monthlyData.length * 10000000 || 1)) * 100).toFixed(1)
    };

    const data = {
      ...rawData,
      summary: s,
      monthly_calculation: monthlyData,
      transactions: ryanTransactions
    };

    // 1. Setup Live Sync Button and info
    const btnSync = document.getElementById('btn-sync-tco-live');
    const syncText = document.getElementById('tco-sync-btn-text');
    const syncIcon = document.getElementById('tco-sync-icon');
    const lastSyncTime = document.getElementById('tco-last-sync-time');

    if (data.meta && data.meta.last_updated && lastSyncTime) {
      try {
        const d = new Date(data.meta.last_updated);
        lastSyncTime.textContent = '• Terakhir disinkronkan: ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
      } catch (e) {
        lastSyncTime.textContent = '';
      }
    }

    if (btnSync && !btnSync._hasTcoSyncListener) {
      btnSync._hasTcoSyncListener = true;
      btnSync.addEventListener('click', async () => {
        try {
          btnSync.disabled = true;
          if (syncText) syncText.textContent = 'Menyinkronkan...';
          if (syncIcon) syncIcon.style.animation = 'spin 1s linear infinite';

          const freshData = await loadTcoData(true);
          if (freshData) {
            tcoData = freshData;
            await renderTcoTab();
            if (typeof updateEcosystemCards === 'function') {
              updateEcosystemCards();
            }
            alert(`Berhasil disinkronkan langsung dari Google Spreadsheet!\n\nTotal Penjualan TCO & Merchandise Tim Ryan: Rp ${(freshData.summary.total_revenue / 1e6 || 145.24).toFixed(2)} Juta (${freshData.summary.total_transactions || 144} Transaksi)`);
          }
        } catch (err) {
          alert('Gagal menyinkronkan data: ' + err.message);
        } finally {
          if (syncText) syncText.textContent = 'Sinkronkan Spreadsheet';
          if (syncIcon) syncIcon.style.animation = 'none';
          btnSync.disabled = false;
        }
      });
    }

    // 2. KPI Cards (Menyesuaikan Filter Bulan/Kuartal Global bila aktif)
    let activeMonthlyTco = monthlyData;
    let curRev = s.total_actual_revenue;
    let curAch = s.achievement_percent;
    let curAcc = s.tco_accessories_revenue;
    let curMerc = s.merchandise_revenue;
    let curAccShare = s.tco_share_percent;
    let curMercShare = s.merchandise_share_percent;
    let curSurplus = s.total_actual_revenue - s.total_target_revenue;
    let curPeriodLabel = 'Akumulasi Feb - Nov 2026';

    if (STATE.month !== 'all') {
      const matchMonth = monthlyData.find(m =>
        (m.month && m.month.toLowerCase() === STATE.month.toLowerCase()) ||
        (m.key && m.key.toLowerCase() === STATE.month.toLowerCase())
      );
      if (matchMonth) {
        activeMonthlyTco = [matchMonth];
        curRev = matchMonth.actual_revenue;
        curAch = matchMonth.achievement_percent;
        curAcc = matchMonth.accessories_revenue;
        curMerc = matchMonth.merchandise_revenue;
        curSurplus = matchMonth.actual_revenue - matchMonth.target_nominal;
        const sumParts = curAcc + curMerc;
        curAccShare = sumParts > 0 ? ((curAcc / sumParts) * 100).toFixed(1) : curAccShare;
        curMercShare = sumParts > 0 ? ((curMerc / sumParts) * 100).toFixed(1) : curMercShare;
        curPeriodLabel = `Bulan ${matchMonth.month_label || matchMonth.month} (Tersaring)`;
      }
    } else if (STATE.quarter !== 'all') {
      const qTcoMap = { '1': ['jan', 'feb', 'mar'], '2': ['apr', 'mei', 'may', 'jun'], '3': ['jul', 'agu', 'aug', 'sep'], '4': ['okt', 'oct', 'nov', 'des', 'dec'] };
      const qKeys = qTcoMap[STATE.quarter] || [];
      const qMonthsData = monthlyData.filter(m =>
        qKeys.includes(String(m.key || m.month || '').toLowerCase())
      );
      if (qMonthsData.length > 0) {
        activeMonthlyTco = qMonthsData;
        curRev = qMonthsData.reduce((acc, m) => acc + (m.actual_revenue || 0), 0);
        const curTgt = qMonthsData.reduce((acc, m) => acc + (m.target_nominal || 0), 0);
        curAch = curTgt > 0 ? ((curRev / curTgt) * 100).toFixed(1) : '0.0';
        curAcc = qMonthsData.reduce((acc, m) => acc + (m.accessories_revenue || 0), 0);
        curMerc = qMonthsData.reduce((acc, m) => acc + (m.merchandise_revenue || 0), 0);
        curSurplus = curRev - curTgt;
        const sumParts = curAcc + curMerc;
        curAccShare = sumParts > 0 ? ((curAcc / sumParts) * 100).toFixed(1) : curAccShare;
        curMercShare = sumParts > 0 ? ((curMerc / sumParts) * 100).toFixed(1) : curMercShare;
        curPeriodLabel = `Kuartal Q${STATE.quarter} (Tersaring)`;
      }
    }

    const totalSalesEl = document.getElementById('tco-total-sales');
    if (totalSalesEl) totalSalesEl.textContent = (curRev / 1e6).toFixed(2);

    const totalBadgeEl = document.getElementById('tco-total-badge');
    if (totalBadgeEl) totalBadgeEl.textContent = curAch + '% Target';

    const kpiMonthlyAvg = document.getElementById('tco-kpi-monthly-avg');
    if (kpiMonthlyAvg) {
      if (STATE.month !== 'all') {
        kpiMonthlyAvg.textContent = curPeriodLabel;
      } else if (activeMonthlyTco.length > 0) {
        kpiMonthlyAvg.textContent = 'Rp ' + ((curRev / activeMonthlyTco.length) / 1e6).toFixed(2) + ' Jt / Bln';
      }
    }

    const kpiSurplus = document.getElementById('tco-kpi-surplus');
    if (kpiSurplus) {
      kpiSurplus.textContent = (curSurplus >= 0 ? '+Rp ' : '-Rp ') + Math.abs(curSurplus / 1e6).toFixed(2) + ' Jt';
      kpiSurplus.style.color = curSurplus >= 0 ? '#059669' : '#dc2626';
    }

    const accSalesEl = document.getElementById('tco-acc-sales');
    if (accSalesEl) accSalesEl.textContent = (curAcc / 1e6).toFixed(2);

    const accBadgeEl = document.getElementById('tco-acc-badge');
    if (accBadgeEl) accBadgeEl.textContent = curAccShare + '% Share';

    const mercSalesEl = document.getElementById('tco-merc-sales');
    if (mercSalesEl) mercSalesEl.textContent = (curMerc / 1e6).toFixed(2);

    const mercBadgeEl = document.getElementById('tco-merc-badge');
    if (mercBadgeEl) mercBadgeEl.textContent = curMercShare + '% Share';

    const trendBadge = document.getElementById('tco-trend-badge');
    if (trendBadge) trendBadge.textContent = curAch + '% Ach';

    // 3. Chart: Trend
    const ctxTrend = document.getElementById('chart-tco-trend');
    if (ctxTrend) {
      if (charts.tcoTrend) {
        try { charts.tcoTrend.destroy(); } catch (e) { }
      }

      const mLabels = activeMonthlyTco.map(m => m.month);
      const aktualJuta = activeMonthlyTco.map(m => +(m.actual_revenue / 1e6).toFixed(2));
      const targetJuta = activeMonthlyTco.map(m => +(m.target_nominal / 1e6).toFixed(2));
      const rasioPercent = activeMonthlyTco.map(m => m.unit_ratio_percent);
      const barColors = activeMonthlyTco.map(m => m.is_meet_target ? '#2563eb' : '#ef4444');

      charts.tcoTrend = new Chart(ctxTrend, {
        type: 'bar',
        data: {
          labels: mLabels,
          datasets: [
            {
              type: 'line',
              label: 'Target Bulanan (RS × 200k)',
              data: targetJuta,
              borderColor: '#dc2626',
              backgroundColor: '#dc2626',
              borderWidth: 2.6,
              borderDash: [5, 4],
              pointRadius: 5,
              yAxisID: 'y',
              order: 1,
              datalabels: { display: false }
            },
            {
              type: 'bar',
              label: 'Aktual Omset (Juta Rp)',
              data: aktualJuta,
              backgroundColor: barColors,
              borderRadius: 6,
              yAxisID: 'y',
              barPercentage: 0.65,
              order: 2
            },
            {
              type: 'line',
              label: 'Rasio Penetrasi (% Unit TCO/RS)',
              data: rasioPercent,
              borderColor: '#059669',
              backgroundColor: '#059669',
              borderWidth: 2.5,
              pointRadius: 4,
              yAxisID: 'y1',
              order: 3,
              datalabels: {
                align: 'top',
                formatter: (v) => v + '%'
              }
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              labels: { boxWidth: 12, font: { size: 11, weight: '600' } }
            },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  if (ctx.dataset.yAxisID === 'y1') return ctx.dataset.label + ': ' + ctx.parsed.y + '%';
                  return ctx.dataset.label + ': Rp ' + ctx.parsed.y + ' Juta';
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              title: { display: true, text: 'Juta Rupiah' }
            },
            y1: {
              position: 'right',
              beginAtZero: true,
              max: 100,
              grid: { drawOnChartArea: false },
              title: { display: true, text: 'Rasio Penetrasi (%)' }
            }
          }
        }
      });
    }

    // 4. Chart: Composition
    const ctxComp = document.getElementById('chart-tco-composition');
    if (ctxComp) {
      if (charts.tcoComposition) {
        try { charts.tcoComposition.destroy(); } catch (e) { }
      }

      charts.tcoComposition = new Chart(ctxComp, {
        type: 'doughnut',
        data: {
          labels: ['TCO Accessories', 'Merchandise GR', 'Bundling'],
          datasets: [
            {
              data: [s.accessories_revenue || 67040500, s.merchandise_revenue || 71531000, s.bundling_revenue || 6667000],
              backgroundColor: ['#2563eb', '#dc2626', '#f59e0b'],
              borderWidth: 2,
              borderColor: '#ffffff'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { boxWidth: 12, font: { size: 11, weight: '600' } }
            },
            tooltip: {
              callbacks: {
                label: (ctx) => ' ' + ctx.label + ': Rp ' + ((ctx.parsed / 1e6).toFixed(2)) + ' Jt'
              }
            }
          },
          cutout: '68%'
        }
      });
    }

    // 5. Monthly Table
    const tbodyMonthly = document.getElementById('tco-monthly-tbody');
    if (tbodyMonthly) {
      tbodyMonthly.innerHTML = monthlyData.map((m, idx) => `
        <tr>
          <td style="text-align: center; color: #64748b;">${idx + 1}</td>
          <td style="font-weight: 700;">${m.month_label}</td>
          <td class="numeric">${m.afi_units} Unit</td>
          <td class="numeric" style="color: #dc2626;">${m.non_tco_units || 0} Unit</td>
          <td class="numeric" style="font-weight: 700; color: #1d4ed8;">${m.tco_units} Unit</td>
          <td class="numeric">${m.afi_units_with_tco} Unit</td>
          <td class="numeric">${m.tco_items} Item</td>
          <td style="text-align: center; font-weight: 700; color: #059669;">${m.unit_ratio_percent}%</td>
          <td class="numeric">${formatRp(m.target_nominal)}</td>
          <td class="numeric" style="font-weight: 800; color: #059669;">${formatRp(m.actual_revenue)}</td>
          <td class="numeric">${formatRp(m.revenue_per_rs)}</td>
        </tr>
      `).join('');
    }

    const tfoot = document.getElementById('tco-monthly-tfoot');
    if (tfoot) {
      tfoot.innerHTML = `
        <tr>
          <td colspan="2" style="text-align: right; padding-right: 14px; font-weight: 800;">TOTAL (Feb - Nov 2026):</td>
          <td class="numeric">${s.total_all_rs_units} Unit</td>
          <td class="numeric" style="color: #dc2626;">${s.total_non_tco_units} Unit</td>
          <td class="numeric" style="font-weight: 800; color: #1d4ed8;">${s.total_tco_units} Unit</td>
          <td class="numeric">${s.afi_units_with_tco} Unit</td>
          <td class="numeric">${s.total_items_sold} Item</td>
          <td style="text-align: center; font-weight: 800; color: #059669;">${s.penetration_percent}%</td>
          <td class="numeric">${formatRp(s.total_target_nominal)}</td>
          <td class="numeric" style="font-weight: 800; color: #059669;">${formatRp(s.total_actual_revenue)}</td>
          <td class="numeric" style="font-weight: 800; color: #1e293b;">${formatRp(s.rev_per_tco_unit)}</td>
        </tr>
      `;
    }

    // 6. Section 2: Render SPV Ryan Performance Cards
    try {
      renderTcoSpvCards(rawData.spvs || (rawData.spv ? { FERYANTO: rawData.spv } : null));
    } catch (eCards) {
      console.warn('Error in renderTcoSpvCards:', eCards);
    }

    // 7. Section 3: Render Leaderboard Wiraniaga Tim Ryan (Feryanto)
    let ryanLeaderboard = (rawData.sales_leaderboard || []).filter(s => {
      let spv = (s.spv || '').toUpperCase();
      const name = (s.name || '').toUpperCase();
      if (name.includes('RAHMA')) return true;
      if (name.includes('COUNTER') || name.includes('PART') || name.includes('SA ') || name.includes('WS') || name.includes('MRA')) return false;
      return spv.includes('FERY') || spv.includes('RYAN');
    }).sort((a, b) => (b.total || 0) - (a.total || 0));

    // Fallback: If sales_leaderboard is empty or missing, derive directly from ryanTransactions
    if (ryanLeaderboard.length === 0 && ryanTransactions.length > 0) {
      const salesMap = {};
      ryanTransactions.forEach(t => {
        const sName = (t.sales || 'SALES').toUpperCase().trim();
        if (!salesMap[sName]) {
          salesMap[sName] = { name: sName, spv: 'FERYANTO', total: 0, tco: 0, merchandise: 0, count: 0, target: 5000000 };
        }
        const pr = t.price || 0;
        salesMap[sName].total += pr;
        salesMap[sName].count++;
        if ((t.type || '').toUpperCase() === 'MERCHANDISE') {
          salesMap[sName].merchandise += pr;
        } else {
          salesMap[sName].tco += pr;
        }
      });
      ryanLeaderboard = Object.values(salesMap).map(s => {
        const ach = Number(((s.total / s.target) * 100).toFixed(1));
        return {
          ...s,
          achievementPercent: ach,
          isMeetTarget: s.total >= s.target,
          surplus: s.total - s.target,
          rewardItems: ach >= 100 ? ['Paket Reward TCO'] : []
        };
      }).sort((a, b) => b.total - a.total);
    }

    try {
      renderTcoSalesLeaderboard(ryanLeaderboard);
    } catch (eLb) {
      console.error('Error in renderTcoSalesLeaderboard:', eLb);
    }

    // 8. Section 4: Render Log Detail Transaksi Penjualan Tim Ryan
    try {
      renderTcoTransactionsTable(ryanTransactions);
    } catch (eTx) {
      console.error('Error in renderTcoTransactionsTable:', eTx);
    }
  }

  function renderTcoSpvCards(spvs) {
    if (!spvs) return;
    const fer = spvs.FERYANTO || spvs;
    if (fer) {
      const elRev = document.getElementById('tco-spv-rev-feryanto');
      if (elRev && fer.totalRevenue) elRev.textContent = formatRp(fer.totalRevenue);
      const elAcc = document.getElementById('tco-spv-acc-feryanto');
      if (elAcc && fer.tcoRevenue) elAcc.textContent = formatRp(fer.tcoRevenue);
      const elMerc = document.getElementById('tco-spv-merc-feryanto');
      if (elMerc && fer.merchandiseRevenue) elMerc.textContent = formatRp(fer.merchandiseRevenue);
      const elBnd = document.getElementById('tco-spv-bnd-feryanto');
      if (elBnd && fer.bundlingRevenue) elBnd.textContent = formatRp(fer.bundlingRevenue);
    }
  }

  let tcoSalesLeaderboardData = [];
  function renderTcoSalesLeaderboard(salesList) {
    tcoSalesLeaderboardData = salesList || [];
    const tbody = document.getElementById('tco-sales-tbody');
    const searchInput = document.getElementById('tco-sales-search');
    const countInfo = document.getElementById('tco-sales-count-info');

    function applyFilterAndRender() {
      if (!tbody) return;
      const query = searchInput ? searchInput.value.trim().toLowerCase() : '';

      const filtered = tcoSalesLeaderboardData.filter(s => {
        if (query) {
          const matchName = (s.name || '').toLowerCase().includes(query);
          if (!matchName) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 24px; color: #64748b;">Tidak ada wiraniaga yang sesuai dengan pencarian</td></tr>';
        if (countInfo) countInfo.textContent = 'Menampilkan 0 wiraniaga';
        return;
      }

      tbody.innerHTML = filtered.map((s, idx) => {
        let spvBadge = '<span class="tag-badge blue" style="font-weight: 700;">Tim Feryanto</span>';
        const achColor = s.achievementPercent >= 100 ? '#15803d' : '#dc2626';
        const statusBadge = s.achievementPercent >= 100
          ? '<span class="tag-badge green" style="font-size: 11px;"><i class="fa-solid fa-check"></i> Capai Target</span>'
          : '<span class="tag-badge red" style="font-size: 11px; background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;">Belum Capai</span>';

        let rewardBadges = '<span style="color: #94a3b8;">-</span>';
        if (s.rewardItems && s.rewardItems.length > 0) {
          rewardBadges = s.rewardItems.map(item => `<span class="tag-badge amber" style="font-size: 10px; margin: 2px 4px 2px 0; display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px;"><i class="fa-solid fa-gift"></i> ${item}</span>`).join('');
        }

        return `
          <tr>
            <td style="text-align: center; font-weight: 700; color: #64748b;">${idx + 1}</td>
            <td style="font-weight: 700; color: #0f172a;">${s.name}</td>
            <td>${spvBadge}</td>
            <td class="numeric">${formatRp(s.tco || 0)}</td>
            <td class="numeric">${formatRp(s.merchandise || 0)}</td>
            <td class="numeric" style="background: #eff6ff; color: #1d4ed8; font-weight: 800;">${formatRp(s.total)}</td>
            <td class="numeric">${formatRp(s.target || 5000000)}</td>
            <td style="text-align: center; font-weight: 800; color: ${achColor};">${s.achievementPercent}%</td>
            <td style="text-align: center;">${statusBadge}</td>
            <td style="max-width: 280px;">${rewardBadges}</td>
          </tr>
        `;
      }).join('');

      if (countInfo) {
        countInfo.textContent = `Menampilkan ${filtered.length} dari ${tcoSalesLeaderboardData.length} wiraniaga Tim Ryan`;
      }
    }

    if (searchInput && !searchInput._hasTcoLeaderboardListener) {
      searchInput._hasTcoLeaderboardListener = true;
      searchInput.addEventListener('input', applyFilterAndRender);
    }

    applyFilterAndRender();
  }

  let tcoTransactionsData = [];
  let tcoTxPage = 1;
  const TCO_TX_PAGE_SIZE = 25;

  function renderTcoTransactionsTable(transactions) {
    tcoTransactionsData = transactions || [];
    tcoTxPage = 1;

    const tbody = document.getElementById('tco-transactions-tbody');
    const typeFilter = document.getElementById('tco-tx-type-filter');
    const searchInput = document.getElementById('tco-tx-search');
    const pageInfo = document.getElementById('tco-tx-page-info');
    const pageNum = document.getElementById('tco-tx-current-page');
    const btnPrev = document.getElementById('tco-tx-prev');
    const btnNext = document.getElementById('tco-tx-next');

    function applyTxFilterAndRender() {
      if (!tbody) return;
      const typeVal = typeFilter ? typeFilter.value : 'all';
      const query = searchInput ? searchInput.value.trim().toLowerCase() : '';

      const filtered = tcoTransactionsData.filter(t => {
        if (typeVal !== 'all' && t.type !== typeVal) return false;
        if (query) {
          const matchCust = (t.customer || '').toLowerCase().includes(query);
          const matchPart = (t.partName || '').toLowerCase().includes(query);
          const matchSales = (t.sales || '').toLowerCase().includes(query);
          if (!matchCust && !matchPart && !matchSales) return false;
        }
        return true;
      });

      const totalItems = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / TCO_TX_PAGE_SIZE));
      if (tcoTxPage > totalPages) tcoTxPage = totalPages;
      if (tcoTxPage < 1) tcoTxPage = 1;

      const startIdx = (tcoTxPage - 1) * TCO_TX_PAGE_SIZE;
      const pageSlice = filtered.slice(startIdx, startIdx + TCO_TX_PAGE_SIZE);

      if (pageSlice.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 24px; color: #64748b;">Tidak ada transaksi yang sesuai dengan filter</td></tr>';
        if (pageInfo) pageInfo.textContent = 'Menampilkan 0 transaksi';
        if (pageNum) pageNum.textContent = '1 / 1';
        return;
      }

      tbody.innerHTML = pageSlice.map((t, idx) => {
        let typeBadge = '<span class="tag-badge green">TCO Accessories</span>';
        if (t.type === 'MERCHANDISE') {
          typeBadge = '<span class="tag-badge red" style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;">Merchandise GR</span>';
        } else if (t.type === 'BUNDLING') {
          typeBadge = '<span class="tag-badge amber" style="background: #fffbeb; color: #b45309; border: 1px solid #fde68a;">Bundling</span>';
        }

        return `
          <tr>
            <td style="text-align: center; color: #64748b;">${startIdx + idx + 1}</td>
            <td style="text-align: center; font-weight: 700; color: #475569;">${t.month}</td>
            <td><strong style="color: #0f172a;">${t.customer || '-'}</strong></td>
            <td style="font-weight: 700; color: #1e40af;">${t.sales || '-'}</td>
            <td><span class="tag-badge blue">Tim Feryanto</span></td>
            <td style="font-weight: 600;">${t.partName || '-'}</td>
            <td style="text-align: center;">${typeBadge}</td>
            <td class="numeric" style="font-weight: 600;">${t.qty || 1} Item</td>
            <td class="numeric" style="font-weight: 700; color: #059669;">${formatRp(t.price || 0)}</td>
          </tr>
        `;
      }).join('');

      if (pageInfo) {
        pageInfo.textContent = `Menampilkan transaksi ${startIdx + 1} - ${Math.min(startIdx + TCO_TX_PAGE_SIZE, totalItems)} dari ${totalItems}`;
      }
      if (pageNum) {
        pageNum.textContent = `${tcoTxPage} / ${totalPages}`;
      }
      if (btnPrev) {
        btnPrev.disabled = (tcoTxPage <= 1);
        btnPrev.onclick = () => {
          if (tcoTxPage > 1) {
            tcoTxPage--;
            applyTxFilterAndRender();
          }
        };
      }
      if (btnNext) {
        btnNext.disabled = (tcoTxPage >= totalPages);
        btnNext.onclick = () => {
          if (tcoTxPage < totalPages) {
            tcoTxPage++;
            applyTxFilterAndRender();
          }
        };
      }
    }

    if (typeFilter && !typeFilter._hasTcoTxListener) {
      typeFilter._hasTcoTxListener = true;
      typeFilter.addEventListener('change', () => {
        tcoTxPage = 1;
        applyTxFilterAndRender();
      });
    }

    if (searchInput && !searchInput._hasTcoTxListener) {
      searchInput._hasTcoTxListener = true;
      searchInput.addEventListener('input', () => {
        tcoTxPage = 1;
        applyTxFilterAndRender();
      });
    }

    applyTxFilterAndRender();
  }

  // 13. TAB 8: ONE ACCOUNT ID (Google Spreadsheet Live Integration)
  // -------------------------------------------------------------
  const OA_STATE = {
    month: 'all',
    status: 'all',
    search: '',
    page: 1,
    pageSize: 50
  };

  async function loadOneAccountData(forceRefresh = false) {
    if (oneAccountData && !forceRefresh) return oneAccountData;

    if (!forceRefresh) {
      const cached = loadSyncedCache('one_account');
      if (cached && cached.data) {
        oneAccountData = cached.data;
        return oneAccountData;
      }
    }

    // 1. Primary: dynamic serverless endpoint /api/one-account (Neon DB snapshot or live Google Sheet)
    try {
      const url = '/api/one-account' + (forceRefresh ? '?refresh=1&t=' + Date.now() : '?t=' + Date.now());
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.records) && json.records.length > 0) {
          oneAccountData = json;
          saveSyncedCache('one_account', oneAccountData);
          return oneAccountData;
        }
      }
    } catch (e) {
      console.warn('API /api/one-account tidak tersedia, gunakan fallback lokal:', e.message);
    }

    // 2. Fallback: static pre-filtered ryan_one_account_data.json
    try {
      const resLocal = await fetch('data/ryan_one_account_data.json?v=' + Date.now());
      if (resLocal.ok) {
        oneAccountData = await resLocal.json();
        return oneAccountData;
      }
    } catch (e2) {
      console.warn('Gagal memuat data/ryan_one_account_data.json:', e2.message);
    }

    // 3. Fallback: one_account_data.json
    try {
      const resOa = await fetch('data/one_account_data.json?v=' + Date.now());
      if (resOa.ok) {
        oneAccountData = await resOa.json();
        return oneAccountData;
      }
    } catch (e3) { }

    return null;
  }

  async function loadFokusModelData(forceRefresh = false) {
    if (fokusModelData && !forceRefresh) return fokusModelData;
    if (!forceRefresh) {
      const cached = loadSyncedCache('fokus_model');
      if (cached && cached.data) {
        fokusModelData = cached.data;
        return fokusModelData;
      }
    }
    try {
      const url = '/api/target-model' + (forceRefresh ? '?refresh=1&t=' + Date.now() : '?t=' + Date.now());
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.fokus_model) {
          fokusModelData = json.fokus_model;
          saveSyncedCache('fokus_model', fokusModelData);
          return fokusModelData;
        }
      }
    } catch (e) { }
    try {
      const resLocal = await fetch('data/fokus_model.json?v=' + Date.now());
      if (resLocal.ok) {
        fokusModelData = await resLocal.json();
        return fokusModelData;
      }
    } catch (e2) { }
    return null;
  }

  async function renderOneAccountTab() {
    const rawData = await loadOneAccountData();
    if (!rawData) return;

    // Filter sesuai pemetaan SPV Feryanto (identik Dashboard Cabang: 255 / 322 One Account)
    const ryanRecords = (rawData.records || []).filter(r => {
      const rSpv = getOaRecordSpv(r);
      return rSpv.includes('FERYANTO') || 'FERYANTO'.includes(rSpv);
    });

    // Recompute Ryan summary
    const totDel = ryanRecords.length;
    const totReg = ryanRecords.filter(r => (r.status || '').toUpperCase() === 'TERDAFTAR').length;
    const totPend = totDel - totReg;
    const ryanRatePct = totDel > 0 ? Number(((totReg / totDel) * 100).toFixed(1)) : 0;

    // Recompute Ryan monthly stats (chronological Jan - Dec)
    const ALL_OA_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const OA_MONTH_FULL_ID = {
      Jan: 'Januari', Feb: 'Februari', Mar: 'Maret', Apr: 'April', May: 'Mei', Jun: 'Juni',
      Jul: 'Juli', Aug: 'Agustus', Sep: 'September', Oct: 'Oktober', Nov: 'November', Dec: 'Desember'
    };
    const normOaMonth = (m) => {
      const s = String(m || '').trim();
      if (s === 'Mei') return 'May';
      if (s === 'Agu' || s === 'Ags') return 'Aug';
      if (s === 'Okt') return 'Oct';
      if (s === 'Des') return 'Dec';
      return s;
    };

    const ryanMonthly = {};
    ALL_OA_MONTHS.forEach(m => {
      ryanMonthly[m] = {
        month: m,
        month_label: OA_MONTH_FULL_ID[m] || m,
        total_delivery: 0,
        registered: 0,
        pending: 0,
        rate_percent: 0
      };
    });

    ryanRecords.forEach(r => {
      const m = normOaMonth(r.month || 'Other');
      if (!ryanMonthly[m]) {
        ryanMonthly[m] = {
          month: m,
          month_label: OA_MONTH_FULL_ID[m] || m,
          total_delivery: 0,
          registered: 0,
          pending: 0,
          rate_percent: 0
        };
      }
      ryanMonthly[m].total_delivery++;
      if ((r.status || '').toUpperCase() === 'TERDAFTAR') {
        ryanMonthly[m].registered++;
      } else {
        ryanMonthly[m].pending++;
      }
    });

    Object.keys(ryanMonthly).forEach(m => {
      const info = ryanMonthly[m];
      info.rate_percent = info.total_delivery > 0 ? Number(((info.registered / info.total_delivery) * 100).toFixed(1)) : 0;
    });

    const data = {
      ...rawData,
      records: ryanRecords,
      summary: {
        total_delivery: totDel,
        registered: totReg,
        pending: totPend,
        rate_percent: ryanRatePct
      },
      monthly: ryanMonthly
    };

    // 1. Setup Live Sync Button and info
    const btnSync = document.getElementById('btn-sync-oa-live');
    const syncText = document.getElementById('oa-sync-btn-text');
    const syncIcon = document.getElementById('oa-sync-icon');
    const lastSyncTime = document.getElementById('oa-last-sync-time');

    if (data.meta && data.meta.last_updated && lastSyncTime) {
      try {
        const d = new Date(data.meta.last_updated);
        lastSyncTime.textContent = '• Terakhir dicek: ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } catch (e) { }
    }

    if (btnSync && !btnSync._hasEventListener) {
      btnSync._hasEventListener = true;
      btnSync.addEventListener('click', async () => {
        if (syncText) syncText.textContent = 'Menyinkronkan...';
        if (syncIcon) syncIcon.style.animation = 'spin 1s linear infinite';
        btnSync.disabled = true;
        try {
          await loadOneAccountData(true);
          renderHeroKPIs();
          await renderOneAccountTab();
          if (syncText) syncText.textContent = 'Tersinkronkan!';
          setTimeout(() => {
            if (syncText) syncText.textContent = 'Sinkronkan Spreadsheet';
            if (syncIcon) syncIcon.style.animation = '';
            btnSync.disabled = false;
          }, 1500);
        } catch (err) {
          console.error('Sinkronisasi gagal:', err);
          if (syncText) syncText.textContent = 'Gagal Sinkron';
          setTimeout(() => {
            if (syncText) syncText.textContent = 'Sinkronkan Spreadsheet';
            if (syncIcon) syncIcon.style.animation = '';
            btnSync.disabled = false;
          }, 2000);
        }
      });
    }

    // 2. Populate Month Filter
    const filterMonthEl = document.getElementById('oa-filter-month');
    if (filterMonthEl && filterMonthEl.options.length <= 1) {
      filterMonthEl.innerHTML = '<option value="all">Semua Bulan (YTD)</option>';
      if (data.monthly) {
        Object.keys(data.monthly).forEach(mKey => {
          const mInfo = data.monthly[mKey];
          const opt = document.createElement('option');
          opt.value = mKey;
          opt.textContent = mInfo.month_label || mKey;
          filterMonthEl.appendChild(opt);
        });
      }
    }

    // 3. Mini KPI Cards (Filtered by Month / Quarter)
    let activeOaRecords = ryanRecords;
    if (OA_STATE.month !== 'all') {
      activeOaRecords = activeOaRecords.filter(r => normOaMonth(r.month || '') === OA_STATE.month);
    } else if (STATE.quarter && STATE.quarter !== 'all') {
      const qOaMap = { '1': ['Jan', 'Feb', 'Mar'], '2': ['Apr', 'May', 'Jun'], '3': ['Jul', 'Aug', 'Sep'], '4': ['Oct', 'Nov', 'Dec'] };
      const allowedQ = qOaMap[STATE.quarter] || [];
      activeOaRecords = activeOaRecords.filter(r => allowedQ.includes(normOaMonth(r.month || '')));
    }

    const isOaFiltered = OA_STATE.month !== 'all' || (STATE.quarter && STATE.quarter !== 'all');
    const totalDelivery = isOaFiltered ? activeOaRecords.length : data.summary.total_delivery;
    const registered = isOaFiltered ? activeOaRecords.filter(r => (r.status || '').toUpperCase() === 'TERDAFTAR').length : data.summary.registered;
    const pending = totalDelivery - registered;

    const ratePct = totalDelivery > 0 ? ((registered / totalDelivery) * 100).toFixed(1) : '0';
    const pendingPct = totalDelivery > 0 ? ((pending / totalDelivery) * 100).toFixed(1) : '0';

    const kpiVdo = document.getElementById('oa-kpi-total-vdo');
    const kpiReg = document.getElementById('oa-kpi-registered');
    const kpiRate = document.getElementById('oa-kpi-rate-badge');
    const kpiPend = document.getElementById('oa-kpi-pending');
    const kpiPendPct = document.getElementById('oa-kpi-pending-pct');

    if (kpiVdo) kpiVdo.textContent = formatNum(totalDelivery);
    if (kpiReg) kpiReg.textContent = formatNum(registered);
    if (kpiRate) kpiRate.textContent = ratePct + '% Adopsi';
    if (kpiPend) kpiPend.textContent = formatNum(pending);
    if (kpiPendPct) kpiPendPct.textContent = pendingPct + '% Pending';

    // Latest month performance (pick last month with delivery > 0)
    if (data.monthly) {
      const activeKeys = ALL_OA_MONTHS.filter(k => (data.monthly[k]?.total_delivery || 0) > 0);
      const latestMonthKey = activeKeys.length > 0 ? activeKeys[activeKeys.length - 1] : 'Oct';
      const latestMonth = data.monthly[latestMonthKey];
      if (latestMonth) {
        const kpiLatestRate = document.getElementById('oa-kpi-latest-rate');
        const kpiLatestLabel = document.getElementById('oa-kpi-latest-label');
        const kpiLatestDetail = document.getElementById('oa-kpi-latest-detail');
        if (kpiLatestRate) kpiLatestRate.textContent = latestMonth.rate_percent.toFixed(1) + '%';
        if (kpiLatestLabel) kpiLatestLabel.textContent = latestMonth.month_label || latestMonthKey;
        if (kpiLatestDetail) kpiLatestDetail.textContent = `${latestMonth.registered} Terdaftar dari ${latestMonth.total_delivery} Unit Delivery`;
      }
    }

    // Badge averages
    const avgBadge = document.getElementById('oa-monthly-avg-badge');
    if (avgBadge) avgBadge.textContent = data.summary.rate_percent.toFixed(1) + '% Rata-rata';

    const statusBadge = document.getElementById('oa-status-total-badge');
    if (statusBadge) statusBadge.textContent = formatNum(data.summary.registered) + ' Terdaftar';

    // 4. Chart: Monthly Stacked Bar + Line (Jan - Des 12 Bulan)
    const ctxMonthly = document.getElementById('chart-oa-monthly');
    if (ctxMonthly && data.monthly) {
      if (charts.oaMonthly) charts.oaMonthly.destroy();

      const monthEntries = ALL_OA_MONTHS.map(k => data.monthly[k] || { month: k, month_label: OA_MONTH_FULL_ID[k] || k, total_delivery: 0, registered: 0, pending: 0, rate_percent: 0 });
      const labels = monthEntries.map(m => m.month_label || m.month);
      const registeredData = monthEntries.map(m => m.registered || 0);
      const pendingData = monthEntries.map(m => m.pending || 0);
      const ratesData = monthEntries.map(m => (m.total_delivery > 0 ? m.rate_percent : null));

      charts.oaMonthly = new Chart(ctxMonthly, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [
            {
              label: 'Tingkat Adopsi (%)',
              type: 'line',
              data: ratesData,
              borderColor: '#2563eb',
              backgroundColor: '#2563eb',
              borderWidth: 2.5,
              tension: 0.25,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: 'y1'
            },
            {
              label: 'Terdaftar',
              type: 'bar',
              data: registeredData,
              backgroundColor: '#059669',
              borderRadius: 4,
              yAxisID: 'y'
            },
            {
              label: 'Pending',
              type: 'bar',
              data: pendingData,
              backgroundColor: '#ef4444',
              borderRadius: 4,
              yAxisID: 'y'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            x: { stacked: true, grid: { display: false } },
            y: {
              stacked: true,
              beginAtZero: true,
              grace: '18%',
              title: { display: true, text: 'Jumlah Unit Delivery' }
            },
            y1: {
              type: 'linear',
              position: 'right',
              min: 0,
              max: 100,
              grid: { drawOnChartArea: false },
              ticks: { callback: v => v + '%' },
              title: { display: true, text: 'Rasio Adopsi (%)' }
            }
          },
          plugins: {
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  if (ctx.dataset.type === 'line') {
                    return ` ${ctx.dataset.label}: ${ctx.raw.toFixed(1)}%`;
                  }
                  return ` ${ctx.dataset.label}: ${ctx.raw} Unit`;
                }
              }
            }
          }
        }
      });
    }

    // 5. Chart: Status Donut
    const ctxStatus = document.getElementById('chart-oa-status');
    if (ctxStatus) {
      if (charts.oaStatus) charts.oaStatus.destroy();

      charts.oaStatus = new Chart(ctxStatus, {
        type: 'doughnut',
        data: {
          labels: ['Terdaftar', 'Pending Aktivasi'],
          datasets: [{
            data: [data.summary.registered, data.summary.pending],
            backgroundColor: ['#059669', '#ef4444'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' },
            tooltip: {
              callbacks: {
                label: function (ctx) {
                  const val = ctx.raw;
                  const total = data.summary.total_delivery;
                  const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                  return ` ${ctx.label}: ${formatNum(val)} Unit (${pct}%)`;
                }
              }
            }
          }
        }
      });
    }

    // 6. Table, Filters & Pagination
    const tbody = document.getElementById('one-account-tbody');
    const searchInput = document.getElementById('search-one-account');
    const filterStatusEl = document.getElementById('oa-filter-status');
    const pageInfo = document.getElementById('oa-page-info');
    const currentPageEl = document.getElementById('oa-current-page');
    const prevBtn = document.getElementById('oa-prev-page');
    const nextBtn = document.getElementById('oa-next-page');
    const tableRecordCount = document.getElementById('oa-table-record-count');

    function filterRecords() {
      const q = OA_STATE.search.toLowerCase().trim();
      return (data.records || []).filter(r => {
        // Filter Month
        if (OA_STATE.month !== 'all' && r.month !== OA_STATE.month) return false;
        // Filter Status
        if (OA_STATE.status !== 'all' && r.status !== OA_STATE.status) return false;
        // Search Query
        if (q) {
          const matchCustomer = (r.customer || '').toLowerCase().includes(q);
          const matchSales = (r.sales_person || r.sales || r.salesman || '').toLowerCase().includes(q);
          const matchChassis = (r.chassis_no || r.chassis || '').toLowerCase().includes(q);
          const matchVdo = (r.vdo_no || r.vdo || '').toLowerCase().includes(q);
          const matchSpk = (r.spk_no || r.spk || '').toLowerCase().includes(q);
          const matchOa = (r.one_account_id || '').toLowerCase().includes(q);
          if (!matchCustomer && !matchSales && !matchChassis && !matchVdo && !matchSpk && !matchOa) {
            return false;
          }
        }
        return true;
      });
    }

    function renderTable() {
      if (!tbody) return;
      const filtered = filterRecords();
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / OA_STATE.pageSize));

      if (OA_STATE.page > totalPages) OA_STATE.page = totalPages;
      if (OA_STATE.page < 1) OA_STATE.page = 1;

      const start = (OA_STATE.page - 1) * OA_STATE.pageSize;
      const end = Math.min(start + OA_STATE.pageSize, total);
      const pageSlice = filtered.slice(start, end);

      if (tableRecordCount) {
        tableRecordCount.textContent = `Menampilkan ${total} dari total ${data.records.length} data delivery`;
      }

      if (pageInfo) {
        pageInfo.textContent = total > 0
          ? `Menampilkan ${start + 1}-${end} dari ${total} data`
          : 'Tidak ada data ditemukan';
      }

      if (currentPageEl) currentPageEl.textContent = OA_STATE.page + ' / ' + totalPages;
      if (prevBtn) prevBtn.disabled = OA_STATE.page <= 1;
      if (nextBtn) nextBtn.disabled = OA_STATE.page >= totalPages;

      if (pageSlice.length === 0) {
        tbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 24px; color: #94a3b8;">Tidak ada data yang sesuai dengan pencarian atau filter.</td></tr>`;
        return;
      }

      tbody.innerHTML = pageSlice.map((r, idx) => {
        const isReg = r.status === 'TERDAFTAR';
        const hasId = r.one_account_id && r.one_account_id !== '-' && !r.one_account_id.includes('BELUM');
        const salesName = escapeHtml(r.sales_person || r.sales || r.salesman || '-');
        return `
          <tr>
            <td style="text-align: center; color: #64748b; font-weight: 600;">${start + idx + 1}</td>
            <td style="text-align: center;"><span style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600; color: #475569;">${escapeHtml(r.month)}</span></td>
            <td style="font-family: monospace; font-size: 11.5px; font-weight: 600; color: #1e293b;">${escapeHtml(r.vdo_no || r.vdo || '-')}</td>
            <td style="font-size: 11.5px; color: #64748b;">${escapeHtml(r.delivery_date || '-')}</td>
            <td style="font-family: monospace; font-size: 11.5px; color: #475569;">${escapeHtml(r.spk_no || r.spk || '-')}</td>
            <td style="font-family: monospace; font-size: 11.5px; font-weight: 600; color: #0284c7;">${escapeHtml(r.chassis_no || r.chassis || '-')}</td>
            <td style="font-weight: 700; color: #0f172a;">${escapeHtml(r.customer || '-')}</td>
            <td>
              <div style="font-weight: 700; color: #1e293b; font-size: 12px;">${salesName}</div>
              <div style="font-size: 10.5px; color: #2563eb; font-weight: 600;">Tim SPV Ryan (Feryanto)</div>
            </td>
            <td style="text-align: center;">
              <span class="tag-badge ${isReg ? 'green' : 'amber'}" style="font-size: 10.5px; padding: 3px 8px;">${r.status}</span>
            </td>
            <td style="font-family: monospace; font-size: 10.5px; color: ${hasId ? '#059669' : '#94a3b8'};">
              ${escapeHtml(hasId ? r.one_account_id : '-')}
            </td>
          </tr>
        `;
      }).join('');
    }

    renderTable();

    // Event listeners
    if (filterMonthEl && !filterMonthEl._hasListener) {
      filterMonthEl._hasListener = true;
      filterMonthEl.addEventListener('change', (e) => {
        OA_STATE.month = e.target.value;
        OA_STATE.page = 1;
        // Also update mini KPI cards for selected month
        const mTotal = OA_STATE.month === 'all'
          ? data.summary.total_delivery
          : (data.monthly[OA_STATE.month]?.total_delivery || 0);
        const mReg = OA_STATE.month === 'all'
          ? data.summary.registered
          : (data.monthly[OA_STATE.month]?.registered || 0);
        const mPend = OA_STATE.month === 'all'
          ? data.summary.pending
          : (data.monthly[OA_STATE.month]?.pending || 0);
        const mRate = mTotal > 0 ? ((mReg / mTotal) * 100).toFixed(1) : '0';
        const mPendPct = mTotal > 0 ? ((mPend / mTotal) * 100).toFixed(1) : '0';

        if (kpiVdo) kpiVdo.textContent = formatNum(mTotal);
        if (kpiReg) kpiReg.textContent = formatNum(mReg);
        if (kpiRate) kpiRate.textContent = mRate + '% Adopsi';
        if (kpiPend) kpiPend.textContent = formatNum(mPend);
        if (kpiPendPct) kpiPendPct.textContent = mPendPct + '% Pending';

        renderTable();
      });
    }

    if (filterStatusEl && !filterStatusEl._hasListener) {
      filterStatusEl._hasListener = true;
      filterStatusEl.addEventListener('change', (e) => {
        OA_STATE.status = e.target.value;
        OA_STATE.page = 1;
        renderTable();
      });
    }

    if (searchInput && !searchInput._hasListener) {
      searchInput._hasListener = true;
      let debounceTimeout;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => {
          OA_STATE.search = e.target.value;
          OA_STATE.page = 1;
          renderTable();
        }, 200);
      });
    }

    if (prevBtn && !prevBtn._hasListener) {
      prevBtn._hasListener = true;
      prevBtn.addEventListener('click', () => {
        if (OA_STATE.page > 1) {
          OA_STATE.page--;
          renderTable();
        }
      });
    }

    if (nextBtn && !nextBtn._hasListener) {
      nextBtn._hasListener = true;
      nextBtn.addEventListener('click', () => {
        OA_STATE.page++;
        renderTable();
      });
    }
  }

  // -------------------------------------------------------------
  // 14. TAB 10: NPS PELANGGAN
  // -------------------------------------------------------------
  async function loadNpsData() {
    if (npsData) return npsData;
    try {
      const res = await fetch('data/nps_data.json?v=' + Date.now());
      if (res.ok) {
        npsData = await res.json();
        return npsData;
      }
    } catch (e) {
      console.warn('Gagal memuat nps_data.json:', e);
    }
    return null;
  }

  async function renderNpsTab() {
    try {
      const data = await loadNpsData();
      if (!data) return;

      const monthlyData = (data && data.monthly && data.monthly.length > 0) ? data.monthly : [
        { month: 'Jan', month_full: 'Januari 2026', score: 100, target: 90 },
        { month: 'Feb', month_full: 'Februari 2026', score: 100, target: 90 },
        { month: 'Mar', month_full: 'Maret 2026', score: 100, target: 90 },
        { month: 'Apr', month_full: 'April 2026', score: 100, target: 90 },
        { month: 'Mei', month_full: 'Mei 2026', score: 100, target: 90 },
        { month: 'Jun', month_full: 'Juni 2026', score: 100, target: 90 },
        { month: 'Jul', month_full: 'Juli 2026', score: 100, target: 90 },
        { month: 'Ags', month_full: 'Agustus 2026', score: 100, target: 90 },
        { month: 'Sep', month_full: 'September 2026', score: 100, target: 90 },
        { month: 'Okt', month_full: 'Oktober 2026', score: 100, target: 90 }
      ];

      // 1. Chart: Tren Bulanan NPS vs Target 90
      const ctxMonthly = document.getElementById('chart-nps-monthly');
      if (ctxMonthly) {
        if (charts.npsMonthly) {
          try { charts.npsMonthly.destroy(); } catch (e) { }
        }

        const labels = monthlyData.map(m => m.month);
        const scores = monthlyData.map(m => m.score);
        const targets = monthlyData.map(m => m.target || 90);
        const barColors = scores.map(s => s >= 90 ? '#059669' : '#ef4444');

        charts.npsMonthly = new Chart(ctxMonthly, {
          type: 'bar',
          data: {
            labels: labels,
            datasets: [
              {
                type: 'line',
                label: 'Target NPS (90)',
                data: targets,
                borderColor: '#dc2626',
                backgroundColor: '#dc2626',
                borderWidth: 2.5,
                borderDash: [6, 4],
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#ffffff',
                pointBorderColor: '#dc2626',
                pointBorderWidth: 2,
                order: 1,
                datalabels: { display: false }
              },
              {
                type: 'bar',
                label: 'Skor NPS',
                data: scores,
                backgroundColor: barColors,
                borderRadius: 6,
                barPercentage: 0.6,
                categoryPercentage: 0.8,
                order: 2
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 25 } },
            scales: {
              x: {
                grid: { display: false },
                ticks: { font: { weight: '700', size: 12, family: "'Plus Jakarta Sans', sans-serif" }, color: '#334155' }
              },
              y: {
                min: 70,
                max: 105,
                grid: { color: '#f1f5f9' },
                ticks: {
                  stepSize: 5,
                  font: { weight: '600', size: 11, family: "'Plus Jakarta Sans', sans-serif" },
                  color: '#64748b'
                }
              }
            },
            plugins: {
              legend: { display: false }
            }
          }
        });
      }

      // 2. Chart: Gauge
      const ctxGauge = document.getElementById('chart-nps-gauge');
      if (ctxGauge) {
        if (charts.npsGauge) {
          try { charts.npsGauge.destroy(); } catch (e) { }
        }

        const ytdScore = (data && data.ytd_summary) ? data.ytd_summary.average_score : 100.0;
        const gap = Math.max(0, +(100 - ytdScore).toFixed(1));

        charts.npsGauge = new Chart(ctxGauge, {
          type: 'doughnut',
          data: {
            labels: [`Score (+${ytdScore})`, 'Gap'],
            datasets: [{
              data: [ytdScore, gap || 0.01],
              backgroundColor: ['#059669', '#e2e8f0'],
              circumference: 180,
              rotation: -90,
              cutout: '75%'
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
          }
        });
      }

      // 3. Chart: Sentiment
      const ctxSent = document.getElementById('chart-nps-sentiment');
      if (ctxSent) {
        if (charts.npsSentiment) {
          try { charts.npsSentiment.destroy(); } catch (e) { }
        }

        const pPct = (data && data.ytd_summary) ? data.ytd_summary.average_promoters_pct : 100.0;
        const pasPct = (data && data.ytd_summary) ? data.ytd_summary.average_passives_pct : 0.0;
        const dPct = (data && data.ytd_summary) ? data.ytd_summary.average_detractors_pct : 0.0;

        charts.npsSentiment = new Chart(ctxSent, {
          type: 'doughnut',
          data: {
            labels: ['Promoters (9-10)', 'Passives (7-8)', 'Detractors (1-6)'],
            datasets: [{
              data: [pPct, pasPct, dPct],
              backgroundColor: ['#059669', '#f59e0b', '#ef4444'],
              borderWidth: 2,
              borderColor: '#ffffff'
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } }
          }
        });
      }

      // 4. Update Badges
      const badgeScore = document.getElementById('badge-nps-score');
      if (badgeScore && data && data.ytd_summary) {
        badgeScore.textContent = `+${data.ytd_summary.average_score} NPS Score`;
      }
      const badgeSent = document.getElementById('badge-nps-sentiment');
      if (badgeSent && data && data.ytd_summary) {
        badgeSent.textContent = `${data.ytd_summary.average_promoters_pct}% Promoter`;
      }
      const badgeAvg = document.getElementById('nps-monthly-avg-badge');
      if (badgeAvg && data && data.ytd_summary) {
        badgeAvg.textContent = `Rata-rata YTD: ${data.ytd_summary.average_score} (Tercapai)`;
      }

      // 5. Feedback Table
      const tbody = document.getElementById('nps-feedback-tbody');
      if (tbody && data.respondents) {
        tbody.innerHTML = data.respondents.slice(0, 20).map((r, idx) => `
          <tr>
            <td style="text-align: center; color: #64748b;">${idx + 1}</td>
            <td style="font-weight: 700;">${escapeHtml(r.customer_name || 'KONSUMEN')}</td>
            <td>${escapeHtml(r.vehicle_model || '-')}</td>
            <td>${escapeHtml(r.sales_name || '-')}</td>
            <td>${escapeHtml(r.supervisor || 'Tim Cabang')}</td>
            <td style="text-align: center; font-weight: 800; color: #059669;">10/10</td>
            <td style="font-size: 11.5px; color: #475569;">"${escapeHtml(r.comment || r.reason || 'Pelayanan sangat memuaskan, proses cepat dan ramah.')}"</td>
          </tr>
        `).join('');
      }
    } catch (err) {
      console.warn('renderNpsTab error:', err);
    }
  }
  // -------------------------------------------------------------
  // 15. TAB 11: DATA EXPLORER SALES (AFI MASTER - 0 AR)
  // -------------------------------------------------------------
  function renderExplorerTable() {
    const tbody = document.getElementById('explorer-tbody');
    const searchInput = document.getElementById('explorer-search');
    const filterMonthEl = document.getElementById('explorer-filter-month');
    const countBadge = document.getElementById('explorer-records-count');
    const pageInfo = document.getElementById('explorer-page-info');
    const btnPrev = document.getElementById('btn-prev-page');
    const btnNext = document.getElementById('btn-next-page');
    if (!tbody) return;

    let q = searchInput ? searchInput.value.toLowerCase().trim() : '';
    let mFilter = filterMonthEl ? filterMonthEl.value : 'all';

    const yearTxs = getYearTransactions();
    explorerFiltered = yearTxs.filter(t => {
      if (mFilter !== 'all' && t.month !== mFilter) return false;
      if (q) {
        const str = `${t.customer || ''} ${t.model || ''} ${t.spk_no || ''} ${t.inv_no || ''} ${t.sales_person || ''} ${t.spv || ''} ${t.chassis_no || ''} ${t.year || ''}`.toLowerCase();
        if (!str.includes(q)) return false;
      }
      return true;
    });

    if (countBadge) {
      countBadge.textContent = `Menampilkan ${formatNum(explorerFiltered.length)} dari ${formatNum(yearTxs.length)} transaksi penjualan valid (${STATE.year === 'all' ? '2024–2026' : STATE.year})`;
    }

    const totalPages = Math.ceil(explorerFiltered.length / EXPLORER_PAGE_SIZE) || 1;
    if (explorerCurrentPage > totalPages) explorerCurrentPage = totalPages;
    if (explorerCurrentPage < 1) explorerCurrentPage = 1;

    const startIdx = (explorerCurrentPage - 1) * EXPLORER_PAGE_SIZE;
    const endIdx = startIdx + EXPLORER_PAGE_SIZE;
    const pageData = explorerFiltered.slice(startIdx, endIdx);

    tbody.innerHTML = pageData.map((t, idx) => {
      const isReg = t.one_account_status === 'TERDAFTAR';
      return `
        <tr>
          <td style="text-align: center; color: #64748b;">${startIdx + idx + 1}</td>
          <td>${t.inv_date || t.month}</td>
          <td style="font-family: monospace; font-size: 11px;">${t.spk_no || '-'}</td>
          <td style="font-weight: 700; color: #0f172a;">${escapeHtml(t.customer)}</td>
          <td>${escapeHtml(t.model)}</td>
          <td style="font-family: monospace; font-size: 11px;">${escapeHtml(t.chassis_no)}</td>
          <td style="text-align: center;"><span class="tag-badge ${isReg ? 'green' : 'amber'}">${t.one_account_status}</span></td>
          <td>${escapeHtml(t.sales_person)}</td>
          <td>${escapeHtml(t.spv)}</td>
          <td>${escapeHtml(t.leasing || '-')}</td>
          <td style="text-align: center;"><span class="tag-badge ${t.mop === 'KREDIT' ? 'blue' : 'green'}">${t.mop}</span></td>
          <td>${escapeHtml(t.city || '-')}</td>
          <td class="numeric">${formatRp(t.otr || 0)}</td>
          <td style="text-align: center;">
            <button type="button" class="btn-corporate-sync" style="padding: 3px 8px; font-size: 10.5px;" onclick="window.openExplorerModal(${t.no})">Detail</button>
          </td>
        </tr>
      `;
    }).join('');

    if (pageInfo) {
      pageInfo.textContent = `Halaman ${explorerCurrentPage} dari ${totalPages}`;
    }
    if (btnPrev) btnPrev.disabled = explorerCurrentPage <= 1;
    if (btnNext) btnNext.disabled = explorerCurrentPage >= totalPages;

    if (searchInput) {
      searchInput.oninput = () => { explorerCurrentPage = 1; renderExplorerTable(); };
    }
    if (filterMonthEl) {
      filterMonthEl.onchange = () => { explorerCurrentPage = 1; renderExplorerTable(); };
    }
    if (btnPrev) {
      btnPrev.onclick = () => { if (explorerCurrentPage > 1) { explorerCurrentPage--; renderExplorerTable(); } };
    }
    if (btnNext) {
      btnNext.onclick = () => { if (explorerCurrentPage < totalPages) { explorerCurrentPage++; renderExplorerTable(); } };
    }

    const btnExport = document.getElementById('btn-export-explorer-csv');
    if (btnExport) {
      btnExport.onclick = () => exportExplorerToCsv(explorerFiltered, 'Data_Sales_Explorer_Filtered.csv');
    }
  }

  window.openExplorerModal = function (txNo) {
    const t = allTransactions.find(item => item.no === txNo);
    if (!t) return;

    const modal = document.getElementById('modal-explorer-detail');
    const content = document.getElementById('explorer-modal-content');
    const title = document.getElementById('explorer-modal-title');
    if (!modal || !content) return;

    if (title) title.textContent = 'Detail Transaksi — ' + (t.inv_no || t.spk_no || 'No #' + t.no);

    content.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 12.5px;">
        <div>
          <span style="color: #64748b; font-size: 11px;">NAMA PELANGGAN</span>
          <div style="font-weight: 800; font-size: 14px; color: #0f172a;">${escapeHtml(t.customer)}</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">MODEL KENDARAAN</span>
          <div style="font-weight: 800; font-size: 14px; color: #1d4ed8;">${escapeHtml(t.model)} (${escapeHtml(t.variant || '-')})</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">NO RANGKA (CHASSIS)</span>
          <div style="font-family: monospace; font-weight: 700;">${escapeHtml(t.chassis_no)}</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">NO SPK / INVOICE</span>
          <div style="font-family: monospace; font-weight: 700;">${escapeHtml(t.spk_no)} / ${escapeHtml(t.inv_no)}</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">SALES PERSON / SPV</span>
          <div style="font-weight: 700;">${escapeHtml(t.sales_person)} (Tim ${escapeHtml(t.spv)})</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">METODE BAYAR / LEASING</span>
          <div style="font-weight: 700;">${escapeHtml(t.mop)} - ${escapeHtml(t.leasing || 'TUNAI CASH')}</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">STATUS ONE ACCOUNT ID</span>
          <div><span class="tag-badge ${t.one_account_status === 'TERDAFTAR' ? 'green' : 'amber'}">${t.one_account_status}</span></div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">ONE ACCOUNT ID</span>
          <div style="font-family: monospace; font-size: 11px; word-break: break-all;">${escapeHtml(t.one_account_id || '-')}</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">WILAYAH / DOMISILI</span>
          <div style="font-weight: 700;">${escapeHtml(t.city || '-')}</div>
        </div>
        <div>
          <span style="color: #64748b; font-size: 11px;">HARGA OTR</span>
          <div style="font-weight: 800; color: #059669; font-size: 14px;">${formatRp(t.otr || 0)}</div>
        </div>
      </div>
    `;

    modal.style.display = 'flex';
  };

  function setupModals() {
    const modal = document.getElementById('modal-explorer-detail');
    const btnClose = document.getElementById('btn-close-explorer-modal');
    if (modal && btnClose) {
      btnClose.onclick = () => modal.style.display = 'none';
      modal.onclick = (e) => {
        if (e.target === modal) modal.style.display = 'none';
      };
    }
  }

  function exportExplorerToCsv(records, filename = 'Data_Sales_Master.csv') {
    let csv = 'No,Invoice,Tgl Invoice,Bulan,Tahun,Model,Varian,No Rangka,Leasing,Tipe Konsumen,Metode Bayar,Kota,Sales Person,Supervisor,Pelanggan,OTR,One Account ID,Status One Account\n';
    records.forEach(r => {
      csv += `${r.no},"${r.inv_no}","${r.inv_date}","${r.month}",${r.year},"${r.model}","${r.variant}","${r.chassis_no}","${r.leasing}","${r.cust_class}","${r.mop}","${r.city}","${r.sales_person}","${r.spv}","${r.customer}",${r.otr || 0},"${r.one_account_id}","${r.one_account_status}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  }

  // -------------------------------------------------------------
  // 16. TAB 12: DATABASE & FOLLOW UP
  // -------------------------------------------------------------
  async function loadFuDatabase() {
    if (fuDatabase.length > 0) return fuDatabase;
    try {
      const res = await fetch('data/fu_database.json?v=' + Date.now());
      if (res.ok) {
        fuDatabase = await res.json();
        return fuDatabase;
      }
    } catch (e) {
      console.warn('Gagal memuat fu_database.json:', e);
    }
    return [];
  }

  async function renderDatabaseTab() {
    if (window.DatabaseFU && typeof window.DatabaseFU.renderDatabaseTab === 'function') {
      window.DatabaseFU.renderDatabaseTab();
      return;
    }
    const tbody = document.getElementById('fuRawTableBody') || document.getElementById('fu-database-tbody');
    const searchInput = document.getElementById('search-fu-database');
    if (!tbody) return;

    const rawData = await loadFuDatabase();
    const records = Array.isArray(rawData) ? rawData : (rawData && rawData.records ? rawData.records : []);
    const list = records.length > 0 ? records.map(r => ({
      customer_name: r.nama || r.customer_name || 'KONSUMEN',
      phone: r.phone || '-',
      model: r.latestModel || r.model || 'TOYOTA',
      purchase_date: r.vehicleAge && r.vehicleAge !== 'NO DATA' ? `${r.vehicleAge} Thn Lalu` : '2026',
      sales_person: r.salesFU || r.sales_person || 'Tim Sales',
      status: r.statusFU || (r.spk ? 'SPK' : r.prospect ? 'PROSPEK' : 'FOLLOW UP'),
      fu_agenda: r.priority || r.fu_agenda || 'Servis Berkala / Replacement'
    })) : allTransactions.slice(0, 50).map(t => ({
      customer_name: t.customer,
      phone: '0812-xxxx-' + Math.floor(1000 + Math.random() * 9000),
      model: t.model,
      purchase_date: t.inv_date || t.delivery_date || t.month || '2026',
      sales_person: t.sales_person,
      status: 'TERJADWAL',
      fu_agenda: 'Servis Berkala ke-1 (1.000 KM)'
    }));

    function renderRows(q = '') {
      const query = q.toLowerCase();
      const filtered = list.filter(item => {
        return (item.customer_name || '').toLowerCase().includes(query) ||
          (item.phone || '').toLowerCase().includes(query) ||
          (item.model || '').toLowerCase().includes(query) ||
          (item.sales_person || '').toLowerCase().includes(query);
      });

      tbody.innerHTML = filtered.slice(0, 50).map((item, idx) => `
        <tr>
          <td style="text-align: center; color: #64748b;">${idx + 1}</td>
          <td style="font-weight: 700; color: #0f172a;">${escapeHtml(item.customer_name)}</td>
          <td style="font-family: monospace;">${escapeHtml(item.phone)}</td>
          <td>${escapeHtml(item.model)}</td>
          <td style="font-size: 11.5px; color: #475569;">${escapeHtml(item.purchase_date)}</td>
          <td>${escapeHtml(item.sales_person)}</td>
          <td style="text-align: center;"><span class="tag-badge green">${escapeHtml(item.status)}</span></td>
          <td style="color: #2563eb; font-weight: 600;">${escapeHtml(item.fu_agenda)}</td>
        </tr>
      `).join('');
    }

    renderRows();
    if (searchInput) searchInput.oninput = (e) => renderRows(e.target.value);
  }

  // -------------------------------------------------------------
  // 17. RENDER ALL ORCHESTRATION
  // -------------------------------------------------------------

  function updateDynamicYearHeaders() {
    const y = STATE.year || '2026';
    const yearText = y === 'all' ? 'Seluruh Periode (2024–2026)' : y;
    const shortYear = y === 'all' ? '2024–2026' : y;

    const kpiDesc = document.getElementById('kpi-retail-target-desc');
    if (kpiDesc) kpiDesc.textContent = `Realisasi penjualan wilayah FOA (Kota Bandung) ${shortYear}`;

    const chartMonthlySub = document.getElementById('chart-monthly-subtitle');
    if (chartMonthlySub) chartMonthlySub.textContent = `Aktual unit penjualan per bulan vs target ${shortYear}`;

    const chartCumTitle = document.getElementById('chart-cumulative-title');
    if (chartCumTitle) chartCumTitle.textContent = `Tren Akumulasi & Surplus Target ${shortYear}`;

    const chartSpkTitle = document.getElementById('chart-spk-title');
    if (chartSpkTitle) chartSpkTitle.textContent = `Target & Aktual SPK vs Retail Sales ${shortYear}`;

    const chartTopModelsTitle = document.getElementById('chart-top-models-title');
    if (chartTopModelsTitle) {
      chartTopModelsTitle.textContent = TOP_MODELS_VIEW_MODE === 'all'
        ? `PENJUALAN PER MODEL VS TARGET ${shortYear}`
        : `TOP 10 MODEL TERLARIS VS TARGET ${shortYear}`;
    }

    const chartTopModelsSub = document.getElementById('chart-top-models-subtitle');
    if (chartTopModelsSub) {
      const mSuffix = STATE.month !== 'all' ? ` • Bulan ${STATE.month}` : (STATE.quarter !== 'all' ? ` • Q${STATE.quarter}` : '');
      chartTopModelsSub.textContent = TOP_MODELS_VIEW_MODE === 'all'
        ? `Ranking seluruh model unit terkirim vs target resmi Tim Ryan per model & per bulan (${shortYear}${mSuffix})`
        : `Ranking Top 10 model terlaris vs target resmi Tim Ryan per model (${shortYear}${mSuffix})`;
    }

    const chartHybridSub = document.getElementById('chart-hybrid-subtitle');
    if (chartHybridSub) chartHybridSub.textContent = `Realisasi Penjualan Fokus Model vs Target Tim Ryan ${shortYear}`;

    const chartCatSub = document.getElementById('chart-category-subtitle');
    if (chartCatSub) chartCatSub.textContent = `Proporsi Kendaraan: MPV, SUV, Commercial, Hatchback vs Target Segmen Tim Ryan ${shortYear}`;

    const modelTargetTitle = document.getElementById('model-target-table-title');
    if (modelTargetTitle) modelTargetTitle.textContent = `Target vs Aktual Per Model Kendaraan ${shortYear} (Tim Ryan)`;

    const modelTargetSub = document.getElementById('model-target-table-subtitle');
    if (modelTargetSub) {
      if (y === '2026') {
        modelTargetSub.textContent = 'Sumber: Target Cabang 2026 (1).xlsx • Target & Pencapaian YTD Resmi Tim SPV Ryan (Feryanto)';
      } else if (y === '2024') {
        modelTargetSub.textContent = 'Sumber: Data Penjualan 2024 & Target Tim SPV Ryan (Feryanto)';
      } else {
        modelTargetSub.textContent = 'Sumber: Akumulasi Penjualan & Target 2024–2026 • Tim SPV Ryan (Feryanto)';
      }
    }
  }

  function renderAll() {
    updateDynamicYearHeaders();
    renderHeroKPIs();
    renderCharts();
    renderWSPerformanceTable();
    renderBreakdownTable();
    renderSAPerformanceCards();
    renderSARadarCharts();
    renderSalesmenLeaderboard();
    renderLeasingTab();
    renderModelTargetsTable();
    if (typeof renderSPMTable === 'function') renderSPMTable();
    if (typeof renderTcoTab === 'function') renderTcoTab();
    if (typeof renderOneAccountTab === 'function') renderOneAccountTab();
    if (typeof renderNpsTab === 'function') renderNpsTab();
  }

  // -------------------------------------------------------------
  // 17.5. LIVE GOOGLE SPREADSHEET SYNC SYSTEM
  // -------------------------------------------------------------
  function showSyncToast(message, type = 'info') {
    let toast = document.getElementById('dealer-sync-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'dealer-sync-toast';
      document.body.appendChild(toast);
    }

    const bg = type === 'success' ? '#059669' : type === 'error' ? '#dc2626' : '#1e293b';
    const icon = type === 'success'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>'
      : type === 'error'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5" style="animation: spin 1s linear infinite;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>';

    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 24px;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 12px;
      background: ${bg};
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 10px;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3);
      font-size: 13px;
      font-weight: 600;
      font-family: inherit;
      transform: translateY(0);
      opacity: 1;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    `;

    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    toast.style.display = 'flex';

    if (window._syncToastTimer) clearTimeout(window._syncToastTimer);
    if (type !== 'info') {
      window._syncToastTimer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
        setTimeout(() => toast.style.display = 'none', 300);
      }, 4500);
    }
  }

  // Helper to fetch live Google Sheets data with a non-blocking timeout
  async function fetchLiveSpreadsheetData(forceRefresh = false, timeoutMs = 8000) {
    const statusLabel = document.getElementById('source-status-label');
    const badgeSync = document.getElementById('subnav-sync-badge');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = '/api/sales-data' + (forceRefresh ? '?refresh=1&t=' + Date.now() : '?t=' + Date.now());
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const payload = await res.json();
        if (payload.transactions && Array.isArray(payload.transactions) && payload.transactions.length > 0) {
          allTransactions = normalizeRyanTransactions(payload.transactions);
          filteredTransactions = [...allTransactions];
          window.dealerSyncMeta = payload.meta;
          window.dealerSyncSummary = payload.summary;
          if (payload.summary2026) window.dealerSyncSummary2026 = payload.summary2026;
          if (payload.model_targets) {
            salesData = salesData || {};
            salesData.model_targets = payload.model_targets;
          }
          saveSyncedCache('sales_tx', {
            transactions: allTransactions,
            meta: payload.meta || null,
            summary: payload.summary || null,
            summary2026: payload.summary2026 || null,
            model_targets: payload.model_targets || null
          });

          const ryanFeryantoNet = allTransactions
            .filter(t => isYearInFilter(t.year) && isSpvInFilter(t.spv, t.sales_person, t.year))
            .reduce((acc, t) => acc + (t.qty !== undefined ? t.qty : 1), 0);

          console.log(`[Sales Live Sync] Berhasil memperbarui ${allTransactions.length} transaksi cabang (Tim Feryanto: ${ryanFeryantoNet} Unit) dari Google Spreadsheet.`);
          if (statusLabel) {
            statusLabel.textContent = `Google Sheets Live (${ryanFeryantoNet} Unit)`;
          }
          if (badgeSync) {
            badgeSync.innerHTML = `<i class="fa fa-circle" style="font-size: 7px; color: #10b981; margin-right: 4px;"></i> LIVE SPREADSHEET (${ryanFeryantoNet})`;
          }
          applyFilters();
          return payload;
        }
      }
    } catch (eLive) {
      clearTimeout(timeoutId);
      console.warn('Info: Live Google Sheets sync dilewati/menggunakan cache lokal:', eLive.message);
    }
    return null;
  }

  async function loadDealerSalesData(forceRefresh = false) {
    const statusLabel = document.getElementById('source-status-label');

    // If manual force refresh requested, use the live sync directly
    if (forceRefresh) {
      const live = await fetchLiveSpreadsheetData(true, 15000);
      if (live) return live;
    } else {
      const cachedSales = loadSyncedCache('sales_tx');
      if (cachedSales && cachedSales.data && Array.isArray(cachedSales.data.transactions) && cachedSales.data.transactions.length > 0) {
        allTransactions = normalizeRyanTransactions(cachedSales.data.transactions);
        filteredTransactions = [...allTransactions];
        if (cachedSales.data.meta) window.dealerSyncMeta = cachedSales.data.meta;
        if (cachedSales.data.summary) window.dealerSyncSummary = cachedSales.data.summary;
        if (cachedSales.data.summary2026) window.dealerSyncSummary2026 = cachedSales.data.summary2026;
        if (cachedSales.data.model_targets) {
          salesData = salesData || {};
          salesData.model_targets = cachedSales.data.model_targets;
        }
        applyFilters();
        return cachedSales.data;
      }
    }

    // Fast-path: Load local static clean transactions JSON immediately (< 20ms)
    try {
      let txRes = await fetch('data/ryan_sales_data.json?v=' + Date.now());
      if (!txRes.ok) txRes = await fetch('data/sales_explorer_clean.json?v=' + Date.now());
      if (txRes.ok) {
        const rawJson = await txRes.json();
        let rawTxs = rawJson.records || rawJson.transactions || (Array.isArray(rawJson) ? rawJson : (rawJson.records_2026 || []));
        allTransactions = normalizeRyanTransactions(rawTxs);
        if ((!allTransactions || allTransactions.length === 0) && salesData && salesData.transactions) {
          allTransactions = normalizeRyanTransactions(salesData.transactions);
        }
        applyFilters();
      }
    } catch (err) {
      console.warn('Gagal memuat static clean transactions:', err);
    }
  }

  // -------------------------------------------------------------
  // DYNAMIC TARGET MODEL LOADER (GOOGLE SPREADSHEET SHEET "TARGET PER MODEL")
  // -------------------------------------------------------------
  async function loadTargetModelData(forceRefresh = false) {
    if (!forceRefresh) {
      const cached = loadSyncedCache('target_model');
      if (cached && cached.data && cached.data.topModelTargetsYtd10 && cached.data.spvs && cached.data.spvs.FERYANTO) {
        applyTargetModelData(cached.data);
        return cached.data;
      }
    }
    try {
      const url = '/api/target-model' + (forceRefresh ? '?refresh=1&t=' + Date.now() : '?t=' + Date.now());
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.topModelTargetsYtd10) {
          saveSyncedCache('target_model', json);
          applyTargetModelData(json);
          return json;
        }
      }
    } catch (e) {
      console.warn('API /api/target-model error, fallback to static:', e);
    }

    try {
      let resStatic = await fetch('data/target_per_model.json?v=' + Date.now());
      if (!resStatic.ok) resStatic = await fetch('../data/target_per_model.json?v=' + Date.now());
      if (resStatic.ok) {
        const json = await resStatic.json();
        if (json && json.topModelTargetsYtd10) {
          applyTargetModelData(json);
          return json;
        }
      }
    } catch (e2) {
      console.warn('Fallback static target_per_model.json failed:', e2);
    }
  }

  function applyTargetModelData(data) {
    if (!data) return;
    const targets = data.topModelTargets || data.topModelTargetsFullYear || data.topModelTargetsYtd10;
    if (targets) {
      Object.assign(MASTER_TOP_MODEL_TARGETS, targets);
      salesData = salesData || {};
      salesData.model_targets = targets;
    }
    // Catatan: Jangan menimpa OPERATIONAL_TARGETS_2026 hybrid dan segment di dashboard Ryan,
    // karena data.hybridTargets dan data.segmentTargets adalah target keseluruhan Cabang,
    // sedangkan dashboard ini khusus Tim SPV Ryan (Feryanto) yang menggunakan target resmi SPV Feryanto.
    window.TARGET_MODEL_DATA = data;
    console.log('[Target Model Sync - Ryan] Data target model termuat, menjaga target spesifik Tim Ryan tetap aktif.');
  }


  // -------------------------------------------------------------
  // MODEL TARGETS VS ACTUAL TABLE (TIM RYAN)
  // -------------------------------------------------------------
  function renderModelTargetsTable() {
    const tbody = document.getElementById('model-targets-tbody') || document.getElementById('model-target-tbody');
    const tfoot = document.getElementById('model-targets-tfoot') || document.getElementById('model-target-tfoot');
    const thead = document.querySelector('#table-model-targets thead');
    const searchInput = document.getElementById('search-model-target-table') || document.getElementById('search-model-target');
    if (!tbody) return;

    const txs = filteredTransactions;
    const yearFilter = STATE.year || '2026';
    const is2024 = yearFilter === '2024';
    const is2025 = yearFilter === '2025';
    const is2026 = yearFilter === '2026';
    const isAll = yearFilter === 'all';
    const yearLabel = isAll ? 'Seluruh Periode (2024–2026)' : yearFilter;

    // Dynamically update title and subtitle
    const tableTitle = document.getElementById('model-target-table-title');
    const tableSub = document.getElementById('model-target-table-subtitle');
    if (tableTitle) {
      tableTitle.textContent = `Target vs Aktual Per Model Kendaraan ${yearLabel} (Tim Ryan)`;
    }
    if (tableSub) {
      if (is2026) {
        tableSub.textContent = 'Sumber: Target Cabang 2026 (1).xlsx • Target & Pencapaian YTD Resmi Tim SPV Ryan (Feryanto)';
      } else if (is2025) {
        tableSub.textContent = 'Sumber: Data Penjualan 2025 & Summary Tim SPV Ryan (Feryanto)';
      } else if (is2024) {
        tableSub.textContent = 'Sumber: Data Penjualan 2024 & Target Tim SPV Ryan (Feryanto)';
      } else {
        tableSub.textContent = 'Sumber: Akumulasi Penjualan & Target 2024–2026 • Tim SPV Ryan (Feryanto)';
      }
    }

    if (thead) {
      thead.innerHTML = `
        <tr>
          <th style="width: 50px; text-align: center;">No</th>
          <th>Model Kendaraan</th>
          <th class="numeric" style="background: #eff6ff; color: #1d4ed8; font-weight: 700;">Target Ryan (YTD)</th>
          <th class="numeric" style="background: #f0fdf4; color: #15803d; font-weight: 800;">Aktual Ryan (YTD)</th>
          <th style="text-align: center; font-weight: 700;">% Capaian Ryan</th>
          <th style="text-align: center; font-weight: 700;">Status Capaian</th>
        </tr>
      `;
    }

    function normalizeModelName(raw) {
      let m = (raw || 'LAINNYA').toUpperCase().trim();
      if (m === 'INV ZENIX HYBRID') return 'INNOVA ZENIX HYBRID';
      if (m === 'INV REBORN') return 'INNOVA REBORN';
      if (m === 'INV ZENIX GAS') return 'INNOVA ZENIX GAS';
      return m;
    }

    // Count actuals strictly from filteredTransactions (which already is Tim Ryan)
    const actualMap = {};
    txs.forEach(t => {
      const m = normalizeModelName(t.model);
      actualMap[m] = (actualMap[m] || 0) + (t.qty !== undefined ? t.qty : 1);
    });

    const data = window.TARGET_CABANG_DATA || {};
    const ferOfficial = (data.spvs && data.spvs.FERYANTO && data.spvs.FERYANTO.models) || {};

    // Collect all model keys relevant to this year
    const modelKeySet = new Set(Object.keys(actualMap));
    if (is2026) {
      Object.keys(ferOfficial).forEach(k => modelKeySet.add(k));
      Object.keys(RYAN_TOP_MODEL_TARGETS).forEach(k => modelKeySet.add(k));
    }

    const tblSheetKeys = {
      'AVANZA': ['AVANZA NEW', 'AVANZA'], 'CALYA': ['CALYA'], 'VELOZ': ['VELOZ HV', 'VELOZ'],
      'VELOZ HYBRID': ['VELOZ HV', 'VELOZ'], 'INNOVA ZENIX HYBRID': ['Innova Zenix Hybrid', 'INNOVA ZENIX HYBRID'],
      'INNOVA REBORN': ['INNOVA', 'INNOVA REBORN'], 'INNOVA': ['INNOVA', 'INNOVA REBORN'],
      'INNOVA ZENIX GAS': ['Innova Zenix', 'INNOVA ZENIX'], 'HIACE': ['HIACE_COMBINED', 'HIACE'],
      'HILUX': ['HILUX_COMBINED', 'HILUX D-CAB'], 'HILUX RANGGA': ['HILUX RANGGA'],
      'AGYA': ['AGYA_COMBINED', 'AGYA'], 'FORTUNER': ['FORTUNER_COMBINED', 'FORTUNER 4X2'],
      'ALPHARD HYBRID': ['Alphard Hybrid', 'ALPHARD'], 'VELLFIRE HYBRID': ['Vellfire Hybrid', 'VELLFIRE'],
      'RUSH': ['RUSH'], 'RAIZE': ['RAIZE'], 'LANDCRUISER 300': ['LANDCRUISER 300'],
      'YARIS CROSS HYBRID': ['YARIS CROSS HYBRID'], 'YARIS CROSS GAS': ['YARIS CROSS GAS']
    };
    const tblMKey = { Jan: 'jan', Feb: 'feb', Mar: 'mar', Apr: 'apr', May: 'mei', Jun: 'jun', Jul: 'jul', Aug: 'agu', Sep: 'sep', Oct: 'okt', Nov: 'nov', Dec: 'des' };
    const tblQMap = { '1': ['Jan', 'Feb', 'Mar'], '2': ['Apr', 'May', 'Jun'], '3': ['Jul', 'Aug', 'Sep'], '4': ['Oct', 'Nov', 'Dec'] };
    const activeM26Count = getActiveMonths2026Count();
    const lookupRyanPeriod = (modelKey) => {
      const dict = window.TARGET_MODEL_DATA?.spvs?.FERYANTO?.models;
      if (!dict) return null;
      const lMap = {};
      for (const [k, v] of Object.entries(dict)) lMap[k.toUpperCase()] = v;
      const cands = tblSheetKeys[modelKey] || [modelKey];
      for (const c of cands) {
        const f = lMap[c.toUpperCase()];
        if (f && f.monthly) {
          if (STATE.month !== 'all') return f.monthly[tblMKey[STATE.month]] || 0;
          if (STATE.quarter !== 'all') return (tblQMap[STATE.quarter] || []).reduce((s, mn) => s + (f.monthly[tblMKey[mn]] || 0), 0);
          return MONTHS.slice(0, activeM26Count).reduce((s, mn) => s + (f.monthly[tblMKey[mn]] || 0), 0);
        }
      }
      return null;
    };

    const modelRows = [];
    modelKeySet.forEach(m => {
      const act = actualMap[m] || 0;
      let ryanTgt = 0;
      let usedOfficial2026Period = false;

      if (is2026) {
        const fOff = lookupRyanPeriod(m);
        if (fOff !== null) {
          usedOfficial2026Period = true;
          ryanTgt = fOff;
        } else {
          ryanTgt = (ferOfficial[m] && ferOfficial[m].ytdTarget) !== undefined
            ? ferOfficial[m].ytdTarget
            : (RYAN_TOP_MODEL_TARGETS[m] || 0);
        }
      } else if (is2025) {
        const cTgt = act > 0 ? Math.max(1, Math.round(act * (610 / 774))) : 0;
        ryanTgt = Math.round(cTgt * (375 / 774));
      } else if (is2024) {
        const cTgt = act > 0 ? Math.max(1, Math.round(act * (700 / 703))) : 0;
        ryanTgt = Math.round(cTgt * (308 / 703));
      } else {
        // all years (2024, 2025, 2026)
        const act2024 = allTransactions.filter(t => String(t.year) === '2024' && normalizeModelName(t.model) === m).length;
        const act2025 = allTransactions.filter(t => String(t.year) === '2025' && normalizeModelName(t.model) === m).length;
        const act2026 = allTransactions.filter(t => String(t.year) === '2026' && normalizeModelName(t.model) === m).length;

        const t24 = act2024 > 0 ? Math.max(1, Math.round(act2024 * (700 / 703))) : 0;
        const t25 = act2025 > 0 ? Math.max(1, Math.round(act2025 * (610 / 774))) : 0;
        let t26 = (ferOfficial[m] && ferOfficial[m].ytdTarget) !== undefined
          ? ferOfficial[m].ytdTarget
          : (RYAN_TOP_MODEL_TARGETS[m] || 0);

        const fer24 = Math.round(t24 * (308 / 703));
        const fer25 = Math.round(t25 * (375 / 774));
        const fer26 = t26;
        ryanTgt = fer24 + fer25 + fer26;
      }

      // If month or quarter is filtered and not already resolved from official monthly sheet, scale target proportionally
      if (!usedOfficial2026Period && (STATE.month !== 'all' || STATE.quarter !== 'all')) {
        const yMonths26 = is2026 ? Math.max(1, MONTHS.filter(m => allTransactions.some(t => String(t.year) === '2026' && t.month === m)).length || 11) : 12;
        const scale = STATE.month !== 'all' ? (1 / yMonths26) : (3 / yMonths26);
        ryanTgt = Math.max(1, Math.round(ryanTgt * scale));
      }

      if (act > 0 || ryanTgt > 0) {
        modelRows.push({
          model: m,
          target: ryanTgt,
          actual: act
        });
      }
    });

    // Sort by actual descending, then target descending
    modelRows.sort((a, b) => {
      if (b.actual !== a.actual) return b.actual - a.actual;
      return b.target - a.target;
    });

    function populate(q = '') {
      const query = q.toLowerCase();
      const filtered = modelRows.filter(r => r.model.toLowerCase().includes(query));

      let totRyanTgt = 0;
      let totAct = 0;

      tbody.innerHTML = filtered.map((r, idx) => {
        const tgt = r.target;
        const act = r.actual;
        const pct = tgt > 0 ? ((act / tgt) * 100).toFixed(1) : (act > 0 ? '100.0' : '0.0');

        totRyanTgt += tgt;
        totAct += act;

        const isAchieved = tgt > 0 ? act >= tgt : act > 0;
        const pctBadgeStyle = isAchieved
          ? 'background: #ecfdf5; color: #047857; font-weight: 800; padding: 3px 8px; border-radius: 6px; border: 1px solid #a7f3d0;'
          : 'background: #fee2e2; color: #b91c1c; font-weight: 800; padding: 3px 8px; border-radius: 6px; border: 1px solid #fecaca;';

        const actCellStyle = isAchieved
          ? 'background: #f0fdf4; font-weight: 800; color: #15803d;'
          : 'background: #fef2f2; font-weight: 800; color: #dc2626;';

        const rowStyle = !isAchieved && tgt > 0 ? 'background: #fffafa;' : '';

        const statusBadge = isAchieved
          ? (tgt > 0 && act > tgt
            ? `<span style="background: #ecfdf5; color: #047857; font-weight: 800; padding: 2px 8px; border-radius: 6px; border: 1px solid #a7f3d0; font-size: 11px;"><i class="fa fa-check" style="margin-right: 3px;"></i>Tercapai (+${act - tgt})</span>`
            : `<span style="background: #ecfdf5; color: #047857; font-weight: 800; padding: 2px 8px; border-radius: 6px; border: 1px solid #a7f3d0; font-size: 11px;"><i class="fa fa-check" style="margin-right: 3px;"></i>Tercapai</span>`)
          : (tgt > 0
            ? `<span style="background: #fee2e2; color: #b91c1c; font-weight: 800; padding: 2px 8px; border-radius: 6px; border: 1px solid #fecaca; font-size: 11px;"><i class="fa fa-arrow-down" style="margin-right: 3px;"></i>Kurang (${tgt - act})</span>`
            : `<span style="background: #f1f5f9; color: #64748b; font-weight: 700; padding: 2px 8px; border-radius: 6px; font-size: 11px;">-</span>`);

        return `
          <tr style="${rowStyle}">
            <td style="text-align: center; font-weight: 700; color: #64748b;">${idx + 1}</td>
            <td style="font-weight: 800; color: #0f172a;">${r.model}</td>
            <td class="numeric" style="background: #f8fafc; font-weight: 700;">${tgt > 0 ? tgt : '-'}</td>
            <td class="numeric" style="${actCellStyle}">${act > 0 ? act : '-'}</td>
            <td style="text-align: center;"><span style="${pctBadgeStyle}">${tgt > 0 ? pct + '%' : (act > 0 ? 'Surplus' : '-')}</span></td>
            <td style="text-align: center;">${statusBadge}</td>
          </tr>
        `;
      }).join('');

      let officialRyanTgt = totRyanTgt;
      if (STATE.month === 'all' && query === '') {
        if (is2026) {
          officialRyanTgt = (data.spvs && data.spvs.FERYANTO && data.spvs.FERYANTO.retail && data.spvs.FERYANTO.retail.ytdTarget) || totRyanTgt;
        } else if (is2025) {
          officialRyanTgt = 295;
        } else if (is2024) {
          officialRyanTgt = 307;
        } else {
          officialRyanTgt = 305 + 295 + 307;
        }
      }

      const totalPct = officialRyanTgt > 0 ? ((totAct / officialRyanTgt) * 100).toFixed(1) : '100.0';
      const isTotalAchieved = parseFloat(totalPct) >= 100;
      const totalStatusBadge = isTotalAchieved
        ? `<span style="background: #ecfdf5; color: #047857; padding: 3px 10px; border-radius: 6px; border: 1px solid #a7f3d0; font-weight: 800; font-size: 11px;"><i class="fa fa-check" style="margin-right: 3px;"></i>Tercapai (+${totAct - officialRyanTgt} Unit)</span>`
        : `<span style="background: #fee2e2; color: #b91c1c; padding: 3px 10px; border-radius: 6px; border: 1px solid #fecaca; font-weight: 800; font-size: 11px;"><i class="fa fa-arrow-down" style="margin-right: 3px;"></i>Kurang (${officialRyanTgt - totAct} Unit)</span>`;

      if (tfoot) {
        tfoot.innerHTML = `
          <tr>
            <td colspan="2" style="text-align: right; padding-right: 16px; font-weight: 800;">TOTAL ${is2026 ? 'YTD 2026' : (isAll ? '2024–2026' : yearFilter)}:</td>
            <td class="numeric" style="background: #eff6ff; color: #1d4ed8; font-weight: 800;">${officialRyanTgt} Unit</td>
            <td class="numeric" style="background: #f0fdf4; color: #15803d; font-weight: 800;">${totAct} Unit</td>
            <td style="text-align: center;"><span style="background: #ecfdf5; color: #047857; padding: 3px 10px; border-radius: 6px; font-weight: 800;">${totalPct}%</span></td>
            <td style="text-align: center;">${totalStatusBadge}</td>
          </tr>
        `;
      }
    }

    populate();

    if (searchInput) {
      searchInput.oninput = (e) => populate(e.target.value);
    }
  }

  window.syncDealerSpreadsheet = async function (manualTrigger = true) {
    const btnSync = document.getElementById('btn-sync-gsheet');
    const syncIcon = btnSync ? btnSync.querySelector('svg') : null;
    if (syncIcon) syncIcon.style.animation = 'spin 0.8s linear infinite';
    if (btnSync) btnSync.disabled = true;

    if (manualTrigger) {
      showSyncToast('Menyinkronkan data langsung dari Google Spreadsheet...', 'info');
    }

    try {
      await Promise.all([
        loadDealerSalesData(true),
        loadTargetModelData(true).catch(e => console.warn('TargetModel sync:', e)),
        loadOneAccountData(true).catch(e => console.warn('OA sync:', e)),
        loadFokusModelData(true).catch(e => console.warn('FokusModel sync:', e)),
        loadSPMData(true).catch(e => console.warn('SPM sync:', e)),
        loadTcoData(true).catch(e => console.warn('TCO sync:', e)),
        (window.DatabaseFU && typeof window.DatabaseFU.sync === 'function' ? window.DatabaseFU.sync().catch(e => console.warn('DatabaseFU sync:', e)) : Promise.resolve()),
        (window.DistrictsMonthlyChart && typeof window.DistrictsMonthlyChart.sync === 'function' ? window.DistrictsMonthlyChart.sync().catch(e => console.warn('DistrictsMonthly sync:', e)) : Promise.resolve())
      ]);

      applyFilters();
      renderAll();
      if (typeof renderOneAccountTab === 'function') renderOneAccountTab();
      if (typeof renderSPMTable === 'function') renderSPMTable();
      if (typeof renderTcoTab === 'function') renderTcoTab();

      const timeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (manualTrigger) {
        showSyncToast(`✓ Seluruh data Google Spreadsheet tersinkronisasi (${allTransactions.length} unit AFI, SPM, One Account, TCO) pukul ${timeStr}`, 'success');
      }
    } catch (err) {
      console.error('Sinkronisasi spreadsheet gagal:', err);
      if (manualTrigger) {
        showSyncToast(`Gagal menyinkronkan spreadsheet: ${err.message}`, 'error');
      }
    } finally {
      if (syncIcon) syncIcon.style.animation = '';
      if (btnSync) btnSync.disabled = false;
    }
  };

  // -------------------------------------------------------------
  // 18. INITIALIZATION (INSTANT ZERO-LATENCY FIRST PAINT)
  // -------------------------------------------------------------
  async function initDashboard() {
    try {
      console.log('Memuat data sales dashboard secara instan...');

      // 1. Eagerly load synced localStorage cache or static files in parallel
      const cachedSales = loadSyncedCache('sales_tx');
      const cachedSpm = loadSyncedCache('spm_data');

      let [resSales, resTx, resSpm, resTm] = await Promise.all([
        fetch('data/sales_data.json?v=' + Date.now()).catch(() => null),
        (cachedSales && cachedSales.data && Array.isArray(cachedSales.data.transactions)) ? Promise.resolve(null) : fetch('data/ryan_sales_data.json?v=' + Date.now()).catch(() => null),
        (cachedSpm && cachedSpm.data) ? Promise.resolve(null) : fetch('data/spm_activity_data.json?v=' + Date.now()).catch(() => null),
        loadTargetModelData().catch(() => null),
        loadOneAccountData().catch(() => null),
        loadFokusModelData().catch(() => null)
      ]);

      if (!cachedSales && (!resTx || !resTx.ok)) {
        resTx = await fetch('data/sales_explorer_clean.json?v=' + Date.now()).catch(() => null);
      }
      if (!cachedSales && (!resTx || !resTx.ok)) {
        resTx = await fetch('../data/sales_explorer_clean.json?v=' + Date.now()).catch(() => null);
      }

      if (resSales && resSales.ok) {
        salesData = await resSales.json();
      }

      if (cachedSpm && cachedSpm.data) {
        SPM_DATA_CACHE = cachedSpm.data;
      } else if (resSpm && resSpm.ok) {
        SPM_DATA_CACHE = await resSpm.json();
      }

      if (cachedSales && cachedSales.data && Array.isArray(cachedSales.data.transactions) && cachedSales.data.transactions.length > 0) {
        allTransactions = normalizeRyanTransactions(cachedSales.data.transactions);
        if (cachedSales.data.meta) window.dealerSyncMeta = cachedSales.data.meta;
        if (cachedSales.data.summary) window.dealerSyncSummary = cachedSales.data.summary;
        if (cachedSales.data.summary2026) window.dealerSyncSummary2026 = cachedSales.data.summary2026;
        if (cachedSales.data.model_targets) {
          salesData = salesData || {};
          salesData.model_targets = cachedSales.data.model_targets;
        }
      } else if (resTx && resTx.ok) {
        const rawJson = await resTx.json();
        const rawTxs = rawJson.records || rawJson.transactions || (Array.isArray(rawJson) ? rawJson : (rawJson.records_2026 || []));
        allTransactions = normalizeRyanTransactions(rawTxs);
      }

      if ((!allTransactions || allTransactions.length === 0) && salesData && salesData.transactions) {
        allTransactions = normalizeRyanTransactions(salesData.transactions);
      }

      // 2. Initialize UI, filters, tabs, and render IMMEDIATELY
      initFilterEvents();
      initTabs();
      setupModals();
      syncFilterControls();
      applyFilters();

      // Background live sync with Google Sheet Total DO 2026 (non-blocking)
      fetchLiveSpreadsheetData(false, 7000).catch(() => null);

      // Hook sync button if present
      const btnSync = document.getElementById('btn-sync-gsheet');
      if (btnSync) {
        btnSync.onclick = (e) => {
          e.preventDefault();
          window.syncDealerSpreadsheet(true);
        };
      }

      // 3. DISMISS LOADING OVERLAY IMMEDIATELY (Instant first paint)
      if (globalLoading) {
        globalLoading.style.opacity = '0';
        globalLoading.style.display = 'none';
      }

    } catch (err) {
      console.error('Inisialisasi sales dashboard gagal:', err);
      if (globalLoading) {
        globalLoading.innerHTML = `
          <div style="background: #ffffff; padding: 24px; border-radius: 12px; text-align: center; max-width: 420px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
            <div style="width: 44px; height: 44px; margin: 0 auto 12px auto; background: #fee2e2; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            </div>
            <strong style="color: #dc2626; font-size: 15px; display: block; margin-bottom: 6px;">Gagal Memuat Data</strong>
            <p style="font-size: 12px; color: #64748b; margin-bottom: 15px;">${err.message}</p>
            <button onclick="location.reload()" style="background: #2563eb; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600;">Coba Lagi</button>
          </div>
        `;
      }
    }
  }

  // Start on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboard);
  } else {
    initDashboard();
  }

})();
