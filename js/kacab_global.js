// kacab_global.js — Fungsi bersama seluruh halaman Kacab:
// guard login, render user, drawer mobile, dan pengambilan data hierarki cabang.

if (typeof window !== 'undefined') {
  if (document.head && !document.getElementById('officialAppThemeCss')) {
    const link = document.createElement('link');
    link.id = 'officialAppThemeCss';
    link.rel = 'stylesheet';
    link.href = '../css/official_app_theme.css?v=20261209_v5';
    document.head.appendChild(link);
  }
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);
  window.addEventListener('pageshow', () => { window.scrollTo(0, 0); });

  // Guard: Ensure Font Awesome is always loaded for sidebar icons
  if (!document.querySelector('link[href*="font-awesome"]')) {
    const faLink = document.createElement('link');
    faLink.rel = 'stylesheet';
    faLink.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
    document.head.appendChild(faLink);
  }
}

// ── Sidebar Scroll Position Persistence across Navigation ───────────
function initSidebarScrollPersistence() {
  const sidebar = document.querySelector('.kcb-sidebar, aside.desktop-sidebar');
  if (!sidebar) return;

  const SCROLL_KEY = 'kcb_sidebar_scroll_top';

  function applyScroll() {
    try {
      const saved = sessionStorage.getItem(SCROLL_KEY);
      if (saved !== null && !isNaN(saved)) {
        const targetVal = parseInt(saved, 10);
        if (Math.abs(sidebar.scrollTop - targetVal) > 2) {
          sidebar.scrollTop = targetVal;
        }
      } else {
        // Jika belum ada posisi tersimpan, pastikan menu aktif terlihat (scrollIntoView)
        const activeItem = sidebar.querySelector('.kcb-nav a.active, .kcb-sidebar a.active, .sidebar-nav-link.active');
        if (activeItem) {
          activeItem.scrollIntoView({ block: 'nearest', behavior: 'instant' });
          sessionStorage.setItem(SCROLL_KEY, sidebar.scrollTop);
        }
      }
    } catch (e) {}
  }

  // Terapkan sesegera mungkin
  applyScroll();

  // Jalankan kembali saat font dan DOM layout sudah stabil
  requestAnimationFrame(applyScroll);
  setTimeout(applyScroll, 60);
  setTimeout(applyScroll, 250);

  // Hindari duplikasi listener jika fungsi dipanggil ulang
  if (sidebar.dataset.scrollBound === 'true') return;
  sidebar.dataset.scrollBound = 'true';

  let scrollThrottle = null;
  sidebar.addEventListener('scroll', () => {
    if (scrollThrottle) return;
    scrollThrottle = setTimeout(() => {
      scrollThrottle = null;
      try {
        sessionStorage.setItem(SCROLL_KEY, sidebar.scrollTop);
      } catch (e) {}
    }, 70);
  }, { passive: true });

  // Simpan seketika posisi scroll saat user mengklik tautan menu di sidebar
  sidebar.addEventListener('click', (e) => {
    const targetLink = e.target.closest('a, button');
    if (targetLink) {
      try {
        sessionStorage.setItem(SCROLL_KEY, sidebar.scrollTop);
      } catch (err) {}
    }
  }, { capture: true });

  window.addEventListener('beforeunload', () => {
    try {
      sessionStorage.setItem(SCROLL_KEY, sidebar.scrollTop);
    } catch (e) {}
  });

  window.addEventListener('pagehide', () => {
    try {
      sessionStorage.setItem(SCROLL_KEY, sidebar.scrollTop);
    } catch (e) {}
  });
}
window.initSidebarScrollPersistence = initSidebarScrollPersistence;

// Jalankan persistensi scroll sidebar segera, saat DOMContentLoaded, dan saat pageshow
initSidebarScrollPersistence();
document.addEventListener('DOMContentLoaded', initSidebarScrollPersistence);
window.addEventListener('pageshow', initSidebarScrollPersistence);

function logoutUser() {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch (e) {
    console.error('Logout error', e);
  }
  window.location.replace('/pages/login_kacab');
}
window.logoutUser = logoutUser;

function guardKacab() {
  const loggedIn = localStorage.getItem('loggedIn') === 'true';
  const peran = localStorage.getItem('peranSales');
  if (!loggedIn) {
    window.location.replace('/pages/login_kacab');
    return;
  }
  if (peran === 'Supervisor' || peran === 'SPV') {
    window.location.replace('/pages_spv/index.html');
    return;
  }
  if (peran !== 'Kepala Cabang' && peran !== 'Kacab') {
    window.location.replace('/index');
    return;
  }
}

// Jalankan guard secara instan saat script dimuat
guardKacab();

function renderKacabUser() {
  let nama = localStorage.getItem('namaSales') || 'Dendi Holius';
  const peran = localStorage.getItem('peranSales') || 'Kepala Cabang';
  let foto = localStorage.getItem('fotoSales');
  if (foto && foto.startsWith('http://') && !foto.includes('localhost')) {
    foto = 'https://' + foto.substring(7);
    localStorage.setItem('fotoSales', foto);
  }

  // Update all possible header/topbar name elements
  const namaEls = document.querySelectorAll('#kcbNama, #kacabNama, .kcb-user .name, .kcb-topbar .name, .meta .name');
  namaEls.forEach(el => {
    if (el) el.textContent = nama;
  });

  const roleEls = document.querySelectorAll('#kcbRole, #kacabRole, .kcb-user .role, .kcb-topbar .role, .meta .role');
  roleEls.forEach(el => {
    if (el) el.textContent = peran;
  });

  const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(nama)}&background=0f172a&color=ffffff&bold=true`;

  const avatarEls = document.querySelectorAll('#kcbAvatar, #kacabAvatar, #mhAvatar, .kcb-user img, .kcb-topbar img, .avatar-status img');
  avatarEls.forEach(img => {
    if (img) {
      img.onerror = function() { this.onerror = null; this.src = defaultAvatar; };
      img.src = (foto && foto.trim() !== '') ? foto : defaultAvatar;
    }
  });

  const sidebarBrandRole = document.querySelector('.kcb-brand .role, .sidebar-brand .role');
  if (sidebarBrandRole) sidebarBrandRole.textContent = `Kepala Cabang - ${nama}`;
}

// Jalankan langsung dan saat DOM siap
renderKacabUser();
document.addEventListener('DOMContentLoaded', renderKacabUser);
window.addEventListener('pageshow', renderKacabUser);

// ── Loader live daftar Wiraniaga & DO dari Google Sheet "Target  Sales" (gid=1262824378) ──
const TARGET_SALES_CSV_URL = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/export?format=csv&gid=1262824378';
const SHEET_MONTH_NAMES_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseSheetCsvFull(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (inQ && text[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (c === ',' && !inQ) {
      row.push(cur.trim());
      cur = '';
    } else if ((c === '\n' || c === '\r') && !inQ) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur.trim());
      if (row.some(cell => cell !== '')) rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += c;
    }
  }
  row.push(cur.trim());
  if (row.some(cell => cell !== '')) rows.push(row);
  return rows;
}

function normalizeSpvToSft(raw) {
  const s = (raw || '').toLowerCase().trim();
  if (s.includes('alvin')) return 'Pak Alvin';
  if (s.includes('feryanto') || s.includes('ryan')) return 'Pak Ryan';
  if (s.includes('riva')) return 'Pak Riva';
  return raw ? raw.trim() : 'Pak Ryan';
}

async function fetchTargetSalesSheetRoster(forceFresh = false) {
  try {
    const url = TARGET_SALES_CSV_URL + (forceFresh ? '&t=' + Date.now() : '');
    const res = await fetch(url);
    if (!res.ok) return null;
    const text = await res.text();
    if (!text || /^\s*<!doctype|^\s*<html/i.test(text)) return null;

    const rows = parseSheetCsvFull(text);
    const startIdx = rows.findIndex(r => String(r[1] || '').toUpperCase().includes('RAHMAWATI') || String(r[0] || '').toUpperCase().includes('RAHMAWATI'));
    if (startIdx < 0) return null;

    const isShifted = String(rows[startIdx][1] || '').toUpperCase().includes('RAHMAWATI');
    const nameIdx = isShifted ? 1 : 0;
    const spvIdx = isShifted ? 0 : -1;
    const catIdx = isShifted ? 2 : -1;
    const janTgtIdx = isShifted ? 3 : 1;

    const out = [];
    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i];
      const nama = String(r[nameIdx] || '').trim();
      if (!nama || nama.toUpperCase() === 'TTL') continue;

      const spv = spvIdx >= 0 ? normalizeSpvToSft(r[spvIdx]) : 'Pak Ryan';
      const category = catIdx >= 0 ? String(r[catIdx] || '').trim() : '';
      if (/resign|keluar|nonaktif|alumni/i.test(category)) continue;

      const months = [];
      let firstTgtIdx = -1;
      let firstActIdx = -1;

      for (let mi = 0; mi < 12; mi++) {
        const rawT = String(r[janTgtIdx + mi * 2] ?? '').trim();
        const rawA = String(r[janTgtIdx + 1 + mi * 2] ?? '').trim();
        const tVal = rawT === '' ? null : (parseInt(rawT.replace(/[^\d-]/g, ''), 10) || 0);
        const aVal = rawA === '' ? 0 : (parseInt(rawA.replace(/[^\d-]/g, ''), 10) || 0);
        if (tVal !== null && firstTgtIdx === -1) firstTgtIdx = mi;
        if (aVal > 0 && firstActIdx === -1) firstActIdx = mi;
        months.push({ target: tVal ?? 0, actual: aVal });
      }

      const joinMonthIdx = firstTgtIdx !== -1 ? firstTgtIdx : (firstActIdx !== -1 ? firstActIdx : 0);
      const curMonthIdx = new Date().getMonth();
      const curMonthData = months[curMonthIdx] || { target: 0, actual: 0 };

      out.push({
        nama: nama.toUpperCase(),
        spv,
        category,
        join_month_idx: joinMonthIdx,
        join_month_label: joinMonthIdx > 0 ? SHEET_MONTH_NAMES_ID[joinMonthIdx] : '',
        months,
        target_do: curMonthData.target,
        real_do: curMonthData.actual
      });
    }
    return out;
  } catch (e) {
    console.warn('Gagal memuat Target Sales Sheet:', e);
    return null;
  }
}

// ── Loader live SPK & DO Harian Desember dari Google Sheet Controlling Harian (gid=827320635 & 1924433398) ──
const DEC_DAILY_SPREADSHEET_ID = '1mYMEPVXSJidgDAf7no-k5Nm-yMwhDtLwiWCgKIk88UA';
const DEC_DAILY_GIDS = ['827320635', '1924433398']; // spv feryanto, SPV ALVIN

async function fetchDecemberDailySpkDo(forceFresh = false) {
  try {
    const map = {};
    await Promise.all(DEC_DAILY_GIDS.map(async gid => {
      const url = `https://docs.google.com/spreadsheets/d/${DEC_DAILY_SPREADSHEET_ID}/export?format=csv&gid=${gid}` + (forceFresh ? `&t=${Date.now()}` : '');
      const res = await fetch(url);
      if (!res.ok) return;
      const text = await res.text();
      if (!text || /^\s*<!doctype|^\s*<html/i.test(text)) return;
      const rows = parseSheetCsvFull(text);
      rows.forEach(r => {
        const no = String(r[0] || '').trim();
        const nama = String(r[1] || '').trim();
        if (!no || !/^\d+$/.test(no) || !nama) return;
        let norm = nama.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (norm === 'SHOVIA') norm = 'SHOVIASYAFANY';
        map[norm] = {
          tgt_spk: parseInt(String(r[3] || '0').replace(/[^\d-]/g, ''), 10) || 0,
          akt_spk: parseInt(String(r[4] || '0').replace(/[^\d-]/g, ''), 10) || 0,
          gap_spk: parseInt(String(r[5] || '0').replace(/[^\d-]/g, ''), 10) || 0,
          tgt_do: parseInt(String(r[6] || '0').replace(/[^\d-]/g, ''), 10) || 0,
          akt_do: parseInt(String(r[7] || '0').replace(/[^\d-]/g, ''), 10) || 0,
          gap_do: parseInt(String(r[8] || '0').replace(/[^\d-]/g, ''), 10) || 0,
          rating: String(r[9] || '').trim().toUpperCase(),
          review: String(r[10] || '').trim()
        };
      });
    }));
    return Object.keys(map).length > 0 ? map : null;
  } catch (e) {
    console.warn('Gagal memuat SPK/DO Harian Desember:', e);
    return null;
  }
}

// ── Data hierarki cabang: SPV → Sales (dengan target & realisasi) ──
// Sumber utama roster & DO: Google Sheet Target Sales (gid=1262824378),
// diperkaya dengan status online/SPK dari api_wiraniaga.php & api_target_all.php.
async function fetchBranchHierarchy(forceFresh = false) {
  const cacheKey = 'kacab_hierarchy_cache_v5';
  const cacheTimeKey = 'kacab_hierarchy_cache_v5_time';

  if (!forceFresh) {
    try {
      const cached = sessionStorage.getItem(cacheKey);
      const cacheTime = parseInt(sessionStorage.getItem(cacheTimeKey) || '0');
      if (cached && (Date.now() - cacheTime < 25000)) { // 25s cache
        return JSON.parse(cached);
      }
    } catch(e) {}
  }

  const ts = forceFresh ? `?t=${Date.now()}` : '';
  const isDec = (new Date().getMonth() === 11);
  const [spvRes, wirRes, tgtRes, sheetRoster, decDailyMap] = await Promise.all([
    fetch(`../api/api_spv_list.php${ts}`),
    fetch(`../api/api_wiraniaga.php${ts}`),
    fetch(`../api/api_target_all.php${ts}`),
    fetchTargetSalesSheetRoster(forceFresh),
    isDec ? fetchDecemberDailySpkDo(forceFresh) : Promise.resolve(null)
  ]);
  const spvJson = await spvRes.json();
  const wirJson = await wirRes.json();
  const tgtJson = await tgtRes.json();

  const spvNames = (spvJson.ok && Array.isArray(spvJson.data)) ? spvJson.data : [];
  const spvDetails = (spvJson.ok && Array.isArray(spvJson.details)) ? spvJson.details : [];
  const salesList = (wirJson.status === 'success' && Array.isArray(wirJson.data)) ? wirJson.data : [];
  const targetList = (tgtJson.status === 'success' && Array.isArray(tgtJson.data)) ? tgtJson.data : [];

  // Map SPV details (is_online, last_active, etc.)
  const spvDetailMap = {};
  spvDetails.forEach(d => {
    spvDetailMap[d.nama_lengkap] = d;
  });

  // Index target per sales_account_id
  const targetById = {};
  targetList.forEach(t => { targetById[String(t.sales_account_id)] = t; });

  // Kelompokkan sales di bawah SPV masing-masing (SPV resmi: Pak Ryan, Pak Alvin)
  const groups = {};
  spvNames.forEach(nm => {
    if (!nm.toLowerCase().includes('rahma') && !nm.toLowerCase().includes('riva')) {
      groups[nm] = [];
    }
  });
  if (!groups['Pak Ryan']) groups['Pak Ryan'] = [];
  if (!groups['Pak Alvin']) groups['Pak Alvin'] = [];

  let totalSalesOnline = 0;
  let totalSalesOffline = 0;
  let effectiveSalesTotal = salesList.length;

  if (Array.isArray(sheetRoster) && sheetRoster.length > 0) {
    // Match akun MySQL berdasarkan nama agar status online, foto, ID & SPK tetap terbaca
    const accByNorm = {};
    const normAcc = (str) => String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    salesList.forEach(s => {
      const k = normAcc(s.nama_lengkap);
      if (k) accByNorm[k] = s;
    });
    const findAccount = (sheetName) => {
      const k = normAcc(sheetName);
      if (accByNorm[k]) return accByNorm[k];
      return salesList.find(s => {
        const ak = normAcc(s.nama_lengkap);
        return ak && (ak.includes(k) || k.includes(ak));
      }) || null;
    };

    effectiveSalesTotal = sheetRoster.length;
    sheetRoster.forEach((sr, idx) => {
      const spv = sr.spv || 'Pak Ryan';
      if (!groups[spv]) groups[spv] = [];

      const s = findAccount(sr.nama);
      const t = s ? (targetById[String(s.id)] || {}) : {};
      const isOn = s ? (s.is_online === true || s.is_online === 1) : false;
      if (isOn) totalSalesOnline++;
      else totalSalesOffline++;

      const dd = (decDailyMap && decDailyMap[normAcc(sr.nama)]) ? decDailyMap[normAcc(sr.nama)] : null;
      groups[spv].push({
        id: s ? Number(s.id) : -(idx + 1),
        nama: sr.nama,
        username: s ? s.username : sr.nama.toLowerCase().replace(/\s+/g, '_'),
        tingkatan: sr.category || (s ? s.tingkatan : '') || 'Sales',
        foto: s ? (s.foto || '') : '',
        status: s ? (s.status || 'Aktif') : 'Aktif',
        coaching_mentor: s ? (s.coaching_mentor || null) : null,
        join_month_idx: sr.join_month_idx || 0,
        join_month_label: sr.join_month_label || '',
        is_online: isOn,
        status_online: isOn ? 'Online' : 'Offline',
        last_active_formatted: s ? (s.last_active_formatted || 'Offline') : 'Offline',
        nama_spv: spv,
        target_spk: dd ? dd.tgt_spk : ((t.target_spk_bulan !== undefined) ? Number(t.target_spk_bulan) : Number(t.target_spk || 0)),
        real_spk: dd ? dd.akt_spk : ((t.realisasi_spk_bulan !== undefined) ? Number(t.realisasi_spk_bulan) : Number(t.realisasi_spk || 0)),
        gap_spk: dd ? dd.gap_spk : null,
        target_do: dd ? dd.tgt_do : Number(sr.target_do || 0),
        real_do: dd ? dd.akt_do : Number(sr.real_do || 0),
        gap_do: dd ? dd.gap_do : null,
        rating: dd ? dd.rating : '',
        review: dd ? dd.review : '',
        evaluasi_do_label: dd ? 'Harian Desember 2026' : ('Bulan Berjalan (' + ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][new Date().getMonth()] + ' 2026)')
      });
    });
  } else {
    // Fallback ke mapping lama jika Google Sheet gagal dimuat
    const RAHMA_COACHING_SET = new Set(['isna', 'neo', 'rizal', 'dean', 'firzi', 'tian', 'rahma']);
    const RYAN_TEAM_SET = new Set([
      'egy', 'reza', 'erick', 'erik', 'denia', 'deni_a', 'yani', 'deno', 'jajang',
      'galih', 'galih_ryan', 'fanny', 'fani', 'wendy', 'wendi', 'fia', 'galih_putra',
      'galih_riva', 'kharisma', 'dadan', 'juarna', 'agus', 'denis', 'deni_s', 'tama',
      'giyono', 'giono', 'igo', 'hadi', 'hady',
      'isna', 'neo', 'rizal', 'dean', 'firzi', 'tian', 'rahma'
    ]);
    const ALVIN_TEAM_SET = new Set([
      'dadi', 'topik', 'taufik', 'indah', 'andri', 'rizki', 'rizky', 'ardian', 'abdian',
      'fadil', 'fadhil', 'udil', 'udu', 'yeni', 'yenni', 'nova', 'deri', 'dery', 'eri',
      'aldo', 'ophie', 'robi', 'robby', 'shovia', 'shovie', 'emma', 'intan', 'erlan',
      'luvita', 'rico', 'kurnia', 'thia', 'faris', 'david', 'adang', 'gugum'
    ]);

    salesList.forEach(s => {
      const uname = (s.username || '').toLowerCase().trim();
      const uclean = uname.replace(/^(pakryan_|pakalvin_|pakriva_|burahma_)/, '');
      const namaLow = (s.nama_lengkap || '').toLowerCase().trim();

      let spv = (s.nama_spv || '').trim() || 'Tanpa SPV';
      if (ALVIN_TEAM_SET.has(uname) || ALVIN_TEAM_SET.has(uclean)) {
        spv = 'Pak Alvin';
      } else if (RYAN_TEAM_SET.has(uname) || RYAN_TEAM_SET.has(uclean) || namaLow.includes('galih putra') || namaLow.includes('kharisma galih')) {
        spv = 'Pak Ryan';
      } else if (spv === 'Bu Rahma' || spv.toLowerCase().includes('rahma') || spv.toLowerCase().includes('riva')) {
        spv = 'Pak Ryan';
      }

      if (!groups[spv]) groups[spv] = [];
      const t = targetById[String(s.id)] || {};
      const isOn = s.is_online === true || s.is_online === 1;
      if (isOn) totalSalesOnline++;
      else totalSalesOffline++;

      const isCoachingRahma = RAHMA_COACHING_SET.has(uname) || RAHMA_COACHING_SET.has(uclean);

      groups[spv].push({
        id: Number(s.id),
        nama: s.nama_lengkap,
        username: s.username,
        tingkatan: s.tingkatan || 'Magang',
        foto: s.foto || '',
        status: s.status || 'Aktif',
        coaching_mentor: isCoachingRahma ? 'Bu Rahma' : (s.coaching_mentor || null),
        is_online: isOn,
        status_online: isOn ? 'Online' : 'Offline',
        last_active_formatted: s.last_active_formatted || 'Belum pernah aktif',
        nama_spv: spv,
        target_spk: (t.target_spk_bulan !== undefined) ? Number(t.target_spk_bulan) : Number(t.target_spk || 0),
        real_spk: (t.realisasi_spk_bulan !== undefined) ? Number(t.realisasi_spk_bulan) : Number(t.realisasi_spk || 0),
        target_do: (t.target_do_bulan !== undefined) ? Number(t.target_do_bulan) : Number(t.target_do || t.target_do_eval || 0),
        real_do: (t.realisasi_do_bulan !== undefined) ? Number(t.realisasi_do_bulan) : Number(t.realisasi_do || t.realisasi_do_eval || 0),
        evaluasi_do_label: t.evaluasi_do_label || ''
      });
    });
  }

  // Hapus grup Bu Rahma jika ada residual
  delete groups['Bu Rahma'];

  let totalSpvOnline = 0;
  let totalSpvOffline = 0;

  // Susun array group + agregat per SPV
  const hierarchy = Object.keys(groups).map(nm => {
    const team = groups[nm];
    const spvInfo = spvDetailMap[nm] || {};
    const isSpvOn = spvInfo.is_online === true || spvInfo.is_online === 1;
    if (isSpvOn) totalSpvOnline++;
    else totalSpvOffline++;

    const agg = team.reduce((a, s) => {
      a.target_spk += s.target_spk;
      a.real_spk += s.real_spk;
      a.target_do += s.target_do;
      a.real_do += s.real_do;
      if (s.is_online) a.online_sales++;
      if (s.status === 'Tidak Aktif') a.inactive++; else a.active++;
      return a;
    }, { target_spk: 0, real_spk: 0, target_do: 0, real_do: 0, active: 0, inactive: 0, online_sales: 0 });

    return {
      spv: nm,
      is_online: isSpvOn,
      status_online: isSpvOn ? 'Online' : 'Offline',
      last_active_formatted: spvInfo.last_active_formatted || 'Belum pernah aktif',
      team,
      total_sales: team.length,
      ...agg,
      pct_spk: agg.target_spk > 0 ? Math.round((agg.real_spk / agg.target_spk) * 100) : 0,
      pct_do: agg.target_do > 0 ? Math.round((agg.real_do / agg.target_do) * 100) : 0
    };
  });

  // Urutkan: pencapaian DO tertinggi dulu, lalu jumlah tim
  hierarchy.sort((a, b) => (b.pct_do - a.pct_do) || (b.total_sales - a.total_sales));

  const result = { 
    hierarchy, 
    periode: tgtJson.periode || '', 
    evaluasi_do_label: (Array.isArray(sheetRoster) && sheetRoster.length > 0) ? ('Bulan Berjalan (' + ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][new Date().getMonth()] + ' 2026)') : (tgtJson.evaluasi_do_label || ''),
    spv_total: spvNames.length,
    spv_online: totalSpvOnline,
    spv_offline: totalSpvOffline,
    sales_total: effectiveSalesTotal,
    sales_online: totalSalesOnline,
    sales_offline: totalSalesOffline
  };

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(result));
    sessionStorage.setItem(cacheTimeKey, String(Date.now()));
  } catch(e) {}

  if (result.sales_total) {
    try {
      updateSidebarSalesCount(result.sales_total);
    } catch(errCount) {}
  }

  return result;
}

function pctClass(pct) {
  if (pct >= 80) return 'ach-high';
  if (pct >= 50) return 'ach-mid';
  return 'ach-low';
}

function salesAvatarUrl(s) {
  let f = (s && s.foto ? s.foto.trim() : '');
  if (f && f.startsWith('http://') && !f.includes('localhost')) {
    f = 'https://' + f.substring(7);
  }
  const nameStr = (s && s.nama ? s.nama : 'Sales');
  return (f !== '')
    ? f
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(nameStr)}&background=f2f4f8&color=64748d`;
}

function spvInitials(nm) {
  return nm.replace(/^(pak|bu|ibu|bapak)\s+/i, '')
    .split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('');
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// ── Mobile Header + Drawer Navigation ──────────────────
if (typeof window.kcbDrawerInit === 'undefined') {
  window.kcbDrawerInit = true;

  document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.querySelector('.kcb-sidebar');
    if (!sidebar) return;

    const pageTitle = document.getElementById('pageTitle');
    const titleText = pageTitle ? pageTitle.textContent.trim() : 'Kacab Panel';

    const header = document.createElement('header');
    header.className = 'mobile-header';
    header.innerHTML = `
      <button class="mh-burger" id="mhBurger" aria-label="Buka menu navigasi" aria-expanded="false">
        <i class="fa-solid fa-bars"></i>
        <span class="mh-dot" id="mhPendingDot"></span>
      </button>
      <span class="mh-title">${titleText}</span>
      <img class="mh-avatar" id="mhAvatar" src="" alt="Avatar">
    `;
    document.body.prepend(header);

    const backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop';
    backdrop.id = 'drawerBackdrop';
    document.body.appendChild(backdrop);

    const nama = localStorage.getItem('namaSales') || 'Kacab';
    const foto = localStorage.getItem('fotoSales');
    const mhAvatar = document.getElementById('mhAvatar');
    mhAvatar.src = (foto && foto.trim() !== '')
      ? foto
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(nama)}&background=0f172a&color=ffffff`;

    const burger = document.getElementById('mhBurger');

    function openDrawer() {
      document.body.classList.add('drawer-open');
      burger.setAttribute('aria-expanded', 'true');
      burger.querySelector('i').className = 'fa-solid fa-xmark';
      requestAnimationFrame(() => backdrop.classList.add('show'));
    }

    function closeDrawer() {
      document.body.classList.remove('drawer-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.querySelector('i').className = 'fa-solid fa-bars';
      backdrop.classList.remove('show');
    }

    window.closeKcbDrawer = closeDrawer;

    burger.addEventListener('click', () => {
      if (document.body.classList.contains('drawer-open')) closeDrawer();
      else openDrawer();
    });

    backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
    });

    initKacabSidebarNav(sidebar);

    sidebar.querySelectorAll('.kcb-nav a').forEach(a => {
      a.addEventListener('click', closeDrawer);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) closeDrawer();
    });

    // ── Auto Highlight Active Menu Link (Supports Clean URLs) ────────────────────
    const curPath = window.location.pathname;
    let curFile = curPath.split('/').pop().split('?')[0].split('#')[0] || 'index_kacab';
    curFile = curFile.replace('.html', '');
    if (!curFile) curFile = 'index_kacab';

    const navLinks = sidebar.querySelectorAll('.kcb-nav a');
    navLinks.forEach(link => {
      link.classList.remove('active');
      const href = link.getAttribute('href');
      if (href) {
        let targetFile = href.split('/').pop().split('?')[0].split('#')[0].replace('.html', '');
        if (curFile === targetFile) {
          link.classList.add('active');
        }
      }
    });
  });
}

// ── Sidebar Categories & Real-Time Search Handler (Kacab) ────────────
function initKacabSidebarNav(sidebar) {
  if (!sidebar) return;
  const nav = sidebar.querySelector('.kcb-nav');
  if (!nav) return;

  // 1. Search Bar Injection
  let searchWrap = sidebar.querySelector('.kcb-search-wrap');
  if (!searchWrap) {
    searchWrap = document.createElement('div');
    searchWrap.className = 'kcb-search-wrap';
    searchWrap.innerHTML = `
      <div class="kcb-search-box">
        <i class="fa-solid fa-magnifying-glass kcb-search-icon"></i>
        <input type="text" class="kcb-search-input" id="kcbSearchInput" placeholder="Cari menu & fitur..." autocomplete="off" spellcheck="false">
        <kbd class="kcb-search-kbd">Ctrl+K</kbd>
        <button type="button" class="kcb-search-clear" id="kcbSearchClear" style="display:none;" title="Bersihkan pencarian">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    `;
    nav.parentNode.insertBefore(searchWrap, nav);
  } else {
    const box = searchWrap.querySelector('.kcb-search-box');
    if (box && !box.querySelector('.kcb-search-kbd')) {
      const kbd = document.createElement('kbd');
      kbd.className = 'kcb-search-kbd';
      kbd.textContent = 'Ctrl+K';
      const clearBtn = box.querySelector('.kcb-search-clear');
      if (clearBtn) {
        box.insertBefore(kbd, clearBtn);
      } else {
        box.appendChild(kbd);
      }
    }
  }

  // 2. Structuring into Categories if not yet grouped
  if (!nav.querySelector('.kcb-nav-category')) {
    const categoryDefs = [
      {
        title: 'Database & Stok Unit',
        icon: 'fa-solid fa-database',
        ids: ['navFollowup', 'navStock'],
        hrefs: ['followup_database', 'inventory']
      },
      {
        title: 'Polreg & Wilayah Pameran',
        icon: 'fa-solid fa-map',
        ids: ['navPolreg'],
        hrefs: ['polreg']
      },
      {
        title: 'Laporan & Otomasi WA',
        icon: 'fa-solid fa-robot',
        ids: ['navMonitoring', 'navAktivitas', 'navSentinel'],
        hrefs: ['monitoring_spv', 'aktivitas', 'ai_sentinel']
      }
    ];

    const links = Array.from(nav.querySelectorAll('a'));
    if (links.length > 0) {
      const fragment = document.createDocumentFragment();
      const allocatedLinks = new Set();

      categoryDefs.forEach(cat => {
        const catBox = document.createElement('div');
        catBox.className = 'kcb-nav-category';
        catBox.innerHTML = `<span class="kcb-category-title"><i class="${cat.icon}"></i> ${cat.title}</span>`;

        links.forEach(a => {
          const aId = a.id;
          const aHref = a.getAttribute('href') || '';
          const matchesId = cat.ids.includes(aId);
          const matchesHref = cat.hrefs.some(h => aHref.includes(h));

          if (!allocatedLinks.has(a) && (matchesId || matchesHref)) {
            allocatedLinks.add(a);
            catBox.appendChild(a);
          }
        });

        if (catBox.children.length > 1) {
          fragment.appendChild(catBox);
        }
      });

      nav.innerHTML = '';
      nav.appendChild(fragment);
    }
  }

  // 3. Empty Search State
  let emptyState = nav.querySelector('#kcbSearchEmpty');
  if (!emptyState) {
    emptyState = document.createElement('div');
    emptyState.className = 'kcb-search-empty';
    emptyState.id = 'kcbSearchEmpty';
    emptyState.style.display = 'none';
    emptyState.innerHTML = `
      <i class="fa-solid fa-magnifying-glass"></i>
      <p>Menu tidak ditemukan</p>
      <span>Coba gunakan kata kunci lain</span>
    `;
    nav.appendChild(emptyState);
  }

  // 4. Real-time Search Logic
  const searchInput = sidebar.querySelector('#kcbSearchInput');
  const searchClear = sidebar.querySelector('#kcbSearchClear');
  const searchKbd = sidebar.querySelector('.kcb-search-kbd');

  if (searchInput) {
    function filterKacabNav() {
      const q = searchInput.value.trim().toLowerCase();
      if (searchClear) {
        searchClear.style.display = q ? 'flex' : 'none';
      }
      if (searchKbd) {
        searchKbd.style.display = q ? 'none' : 'inline-block';
      }

      const categories = nav.querySelectorAll('.kcb-nav-category');
      let totalVisible = 0;

      categories.forEach(cat => {
        const links = cat.querySelectorAll('a');
        let catVisibleCount = 0;

        links.forEach(link => {
          if (!q) {
            link.style.display = '';
            catVisibleCount++;
            totalVisible++;
            return;
          }
          const text = link.textContent.toLowerCase();
          const href = (link.getAttribute('href') || '').toLowerCase();
          if (text.includes(q) || href.includes(q)) {
            link.style.display = '';
            catVisibleCount++;
            totalVisible++;
          } else {
            link.style.display = 'none';
          }
        });

        if (!q) {
          cat.style.display = '';
        } else {
          cat.style.display = (catVisibleCount > 0) ? '' : 'none';
        }
      });

      if (emptyState) {
        emptyState.style.display = (totalVisible === 0 && q) ? 'block' : 'none';
      }
    }

    searchInput.addEventListener('input', filterKacabNav);

    searchInput.addEventListener('focus', () => {
      if (searchKbd && !searchInput.value) {
        searchKbd.textContent = 'Esc';
      }
    });

    searchInput.addEventListener('blur', () => {
      if (searchKbd && !searchInput.value) {
        searchKbd.textContent = 'Ctrl+K';
      }
    });

    if (searchClear) {
      searchClear.addEventListener('click', () => {
        searchInput.value = '';
        filterKacabNav();
        searchInput.focus();
      });
    }

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        searchInput.value = '';
        filterKacabNav();
        searchInput.blur();
      }
    });

    // Global hotkey: Ctrl+K or Cmd+K to focus search bar
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });
  }

  // 5. Enhance Nav Link Badges for Stock and Wiraniaga
  const stockLink = sidebar.querySelector('#navStock, a[href*="inventory"]');
  if (stockLink && !stockLink.querySelector('.kcb-nav-badge')) {
    const rawText = stockLink.textContent.trim();
    const countMatch = rawText.match(/\(([\d\.\,]+\s*Unit)\)/i);
    const countStr = countMatch ? countMatch[1] : '1.638 Unit';
    const icon = stockLink.querySelector('i');
    const iconClass = icon ? icon.className : 'fa-solid fa-warehouse';
    stockLink.innerHTML = `<span class="kcb-nav-label"><i class="${iconClass}"></i> Live Stok</span><span class="kcb-nav-badge badge-gold">${countStr}</span>`;
  }

  const wiraniagaLink = sidebar.querySelector('#navWiraniaga, a[href*="wiraniaga"]');
  if (wiraniagaLink && !wiraniagaLink.querySelector('.kcb-nav-badge')) {
    const totalCount = localStorage.getItem('total_sales_count') || 57;
    const icon = wiraniagaLink.querySelector('i');
    const iconClass = icon ? icon.className : 'fa-solid fa-users';
    wiraniagaLink.innerHTML = `<span class="kcb-nav-label"><i class="${iconClass}"></i> Data Wiraniaga</span><span class="kcb-nav-badge badge-gold">${totalCount} Sales</span>`;
  }

  // 6. Enhance Sidebar Footer with Executive Profile Card
  const footer = sidebar.querySelector('.sidebar-footer');
  if (footer && !footer.querySelector('.kcb-footer-profile')) {
    const rawName = localStorage.getItem('namaSales') || 'Dendi Holius';
    const rawFoto = localStorage.getItem('fotoSales') || '';
    const avatarSrc = (rawFoto && rawFoto.trim() !== '')
      ? rawFoto
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(rawName)}&background=0f172a&color=ffffff&bold=true`;

    const profileCard = document.createElement('div');
    profileCard.className = 'kcb-footer-profile';
    profileCard.innerHTML = `
      <div class="kcb-footer-avatar-wrap">
        <img src="${avatarSrc}" alt="${rawName}" class="kcb-footer-avatar" id="kcbFooterAvatar">
        <span class="kcb-footer-dot" title="Sistem Aktif & Terhubung"></span>
      </div>
      <div class="kcb-footer-meta">
        <span class="kcb-footer-name" id="kcbFooterName">${rawName}</span>
        <span class="kcb-footer-role"><i class="fa-solid fa-crown" style="font-size:9px;"></i> Kepala Cabang</span>
      </div>
    `;

    footer.insertBefore(profileCard, footer.firstChild);

    const logoutBtn = footer.querySelector('button');
    if (logoutBtn) {
      logoutBtn.className = 'kcb-logout-btn';
      logoutBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i> <span>Keluar</span>';
    }
  }
}

// ── Dynamic Sales Count Sync across Kacab Sidebar & Headers ──────────
function updateSidebarSalesCount(total) {
  if (!total || isNaN(total)) return;
  const count = parseInt(total, 10);
  try {
    localStorage.setItem('total_sales_count', count);
  } catch(e) {}

  // 1. Update Kacab sidebar links
  const navLinks = document.querySelectorAll('#navWiraniaga, a[href*="wiraniaga.html"], a[href*="wiraniaga"]');
  navLinks.forEach(link => {
    if (link.closest('.kcb-nav') || link.closest('.desktop-sidebar') || link.classList.contains('sidebar-nav-link')) {
      const badge = link.querySelector('.kcb-nav-badge');
      if (badge) {
        badge.textContent = `${count} Sales`;
      } else {
        const icon = link.querySelector('i');
        const iconHtml = icon ? icon.outerHTML : '<i class="fa-solid fa-users"></i>';
        link.innerHTML = `<span class="kcb-nav-label">${iconHtml} Data Wiraniaga</span><span class="kcb-nav-badge badge-gold">${count} Sales</span>`;
      }
    }
  });

  // 2. If on wiraniaga page, update headers & filters
  const pageTitle = document.getElementById('pageTitle');
  if (pageTitle && pageTitle.textContent.includes('Wiraniaga')) {
    pageTitle.textContent = `Data ${count} Wiraniaga Cabang`;
  }
  const cardTitle = document.querySelector('.spv-card .card-head h1.title');
  if (cardTitle && cardTitle.textContent.includes('Wiraniaga')) {
    cardTitle.innerHTML = `<i class="fa-solid fa-users" style="color:#d7123a; margin-right:8px;"></i> Seluruh Wiraniaga Cabang (${count} Sales)`;
  }
  const allOption = document.querySelector('#selectFilterSpvWiraniaga option[value="Semua"]');
  if (allOption) {
    allOption.textContent = `Semua Tim (Master - ${count} Sales)`;
  }
  if (document.title && document.title.includes('Wiraniaga')) {
    document.title = `Kacab Desktop - Data ${count} Wiraniaga`;
  }
}
window.updateSidebarSalesCount = updateSidebarSalesCount;

async function syncDynamicSalesCount() {
  // 1. Instantly use cached count if present
  try {
    const cached = localStorage.getItem('total_sales_count');
    if (cached) {
      updateSidebarSalesCount(cached);
    }
  } catch(e) {}

  // 2. Fetch fresh actual count from API
  try {
    const apiPath = (window.location.pathname.includes('/pages_kacab/') || window.location.pathname.includes('/pages_spv/') || window.location.pathname.includes('/pages/'))
      ? '../api/api_wiraniaga.php?count_only=1'
      : '/api/api_wiraniaga.php?count_only=1';
    const res = await fetch(apiPath);
    const data = await res.json();
    if (data && data.status === 'success' && data.total) {
      updateSidebarSalesCount(data.total);
    }
  } catch (e) {
    try {
      const resAbs = await fetch('/api/api_wiraniaga.php?count_only=1');
      const dataAbs = await resAbs.json();
      if (dataAbs && dataAbs.status === 'success' && dataAbs.total) {
        updateSidebarSalesCount(dataAbs.total);
      }
    } catch(err) {}
  }
}
window.syncDynamicSalesCount = syncDynamicSalesCount;

// Run sync immediately, on DOM ready, and on pageshow
syncDynamicSalesCount();
document.addEventListener('DOMContentLoaded', syncDynamicSalesCount);
window.addEventListener('pageshow', syncDynamicSalesCount);


// =========================================================================
// UNIVERSAL "HUBUNGI DEVELOPER / LAPOR KENDALA" BUTTON
// =========================================================================
(function initSupportContactWidget() {
    if (window.__sftSupportInit) return;
    window.__sftSupportInit = true;

    async function openSupportContact() {
        let waNum = '';
        try {
            const res = await fetch('/api/api_support_contact.php?t=' + Date.now(), { cache: 'no-store' });
            const json = await res.json();
            if (json && json.whatsapp) waNum = String(json.whatsapp).replace(/[^0-9]/g, '');
        } catch (e) {}

        if (!waNum) {
            const input = prompt('Nomor WhatsApp Developer belum disetel.\nMasukkan nomor WhatsApp Developer (contoh: 081234567890):');
            if (!input || !input.trim()) return;
            waNum = input.replace(/[^0-9]/g, '');
            if (waNum.startsWith('0')) waNum = '62' + waNum.slice(1);
            else if (waNum.startsWith('8')) waNum = '628' + waNum.slice(1);
            try {
                await fetch('/api/api_support_contact.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ whatsapp: waNum })
                });
            } catch (e) {}
        }

        const userName = localStorage.getItem('namaSales') || localStorage.getItem('spvName') || localStorage.getItem('kacabName') || 'Kacab';
        const msg = `Halo, saya *${userName}* mengalami kendala / butuh bantuan di Sales Force:\n• Halaman: ${window.location.href}\n• Keterangan: `;
        window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }
    window.openSftSupportContact = openSupportContact;

    function mountSupportButton() {
        const nav = document.querySelector('.kcb-nav');
        if (nav && !document.getElementById('sftSupportSidebarLink')) {
            const a = document.createElement('a');
            a.id = 'sftSupportSidebarLink';
            a.href = 'javascript:void(0)';
            a.innerHTML = '<i class="fa-brands fa-whatsapp" style="color:#4ade80;"></i> <span>Lapor Kendala</span>';
            a.addEventListener('click', openSupportContact);
            nav.appendChild(a);
        }
        if (window.innerWidth > 768) return;
        if (document.getElementById('sftSupportBtn')) return;
        const btn = document.createElement('button');
        btn.id = 'sftSupportBtn';
        btn.type = 'button';
        btn.title = 'Lapor Kendala / Hubungi Developer via WhatsApp';
        btn.innerHTML = '<i class="fa-brands fa-whatsapp"></i> <span>Lapor Kendala</span>';
        btn.style.cssText = 'position:fixed;bottom:18px;left:12px;z-index:888;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;border:1px solid rgba(255,255,255,0.25);background:linear-gradient(135deg,#16a34a 0%,#15803d 100%);color:#ffffff;font-size:11.5px;font-weight:800;cursor:pointer;box-shadow:0 8px 22px rgba(22,163,74,0.35)';
        btn.addEventListener('click', openSupportContact);
        document.body.appendChild(btn);
    }

    if (document.body) mountSupportButton();
    else document.addEventListener('DOMContentLoaded', mountSupportButton);
})();
