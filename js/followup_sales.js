let followupState = {
  activeTab: 'followup', // 'followup' or 'kanban'
  subTab: 'my_tasks',    // 'my_tasks' or 'orphan_pool'
  viewMode: 'cards',     // 'cards' or 'table'
  customers: [],
  orphanLeads: [],
  templates: [],
  activeCategory: 'all',
  activeStatus: 'all',
  activeDistrict: 'all',
  searchQuery: '',
  selectedCustomer: null,
  salesInfo: null,
  renderLimit: 24,
  filteredList: [],
  saveTimeouts: {}
};

// Initialize module on page load
let salesAutoSyncBusy = false;
let salesAutoSyncStarted = false;

async function syncSalesSheetAuto(reloadOnChange = true, timeoutMs = 4500) {
  if (salesAutoSyncBusy) return 0;
  salesAutoSyncBusy = true;
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const res = await fetch('../api/api_followup_sync.php?action=auto_sync_sheet', controller ? { signal: controller.signal } : {});
    if (timer) clearTimeout(timer);
    const data = await res.json();
    if (data && data.success && (data.changed || 0) > 0 && reloadOnChange) {
      await loadFollowupCustomers();
      if (followupState.subTab === 'radar' && typeof SalesSuperpowers !== 'undefined' && SalesSuperpowers.salesCoords) {
        SalesSuperpowers.fetchRadarData(SalesSuperpowers.salesCoords.lat, SalesSuperpowers.salesCoords.lng, 999, SalesSuperpowers.currentDistrict || 'all');
      }
    }
    return (data && data.changed) ? data.changed : 0;
  } catch (e) {
    // Non-blocking background auto-sync
  } finally {
    salesAutoSyncBusy = false;
  }
  return 0;
}

document.addEventListener('DOMContentLoaded', async () => {
  initFollowupTabs();
  loadSalesProfile();
  loadTemplates();
  await syncSalesSheetAuto(false, 3000);
  loadFollowupCustomers();

  if (!salesAutoSyncStarted) {
    salesAutoSyncStarted = true;
    setInterval(() => {
      if (!document.hidden && !salesAutoSyncBusy) {
        syncSalesSheetAuto(true, 10000);
      }
    }, 15000);
    window.addEventListener('focus', () => {
      if (!salesAutoSyncBusy) {
        syncSalesSheetAuto(true, 8000);
      }
    });
  }
});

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
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeJs(str) {
  if (!str) return '';
  return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
}

function loadSalesProfile() {
  try {
    const userStr = localStorage.getItem('sales_user') || localStorage.getItem('user_data');
    if (userStr) {
      followupState.salesInfo = JSON.parse(userStr);
    }
  } catch (e) {
    console.error('Error loading sales profile', e);
  }

  // Ensure salesInfo is always populated with active sales consultant identity
  if (!followupState.salesInfo || !followupState.salesInfo.id) {
    const idSales = localStorage.getItem('idSales') || localStorage.getItem('salesId') || 1;
    const namaSales = localStorage.getItem('namaSales') || 'Egy';
    const peranSales = localStorage.getItem('peranSales') || 'Sales Consultant';
    followupState.salesInfo = {
      id: parseInt(idSales, 10) || 1,
      name: namaSales,
      role: peranSales
    };
  }
}

function initFollowupTabs() {
  const container = document.querySelector('.mobile-app .container');
  if (!container) return;

  // Insert Tab Switcher at the very top of container if not exists
  if (!document.getElementById('followupNavTabs')) {
    const tabsHtml = `
      <!-- CONTAINER UNTUK TAB DATABASE FOLLOW-UP -->
      <div id="followupSectionView" style="display:block;">

        <!-- 1. HERO SUMMARY BANNER -->
        <div class="followup-hero-banner">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <div style="display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,0.12); padding:3px 10px; border-radius:9999px; font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:6px;">
                <i class="fa-solid fa-fire" style="color:#f43f5e;"></i> Repurchase Attack List
              </div>
              <h3 style="font-size:18px; font-weight:900; margin:0; line-height:1.2; letter-spacing:-0.3px;">Database Follow-Up Pelanggan</h3>
              <p style="font-size:11.5px; color:rgba(255,255,255,0.8); margin:3px 0 0 0;">Tunas Toyota Kiara Condong • Target Upgrade &amp; Servis Berkala</p>
            </div>
            <button class="btn-fu btn-fu-crimson" style="padding:8px 14px; font-size:11.5px; border-radius:10px;" onclick="loadFollowupCustomers()">
              <i class="fa-solid fa-arrows-rotate"></i> Refresh Data
            </button>
          </div>

          <!-- Hero KPI Mini Chips (Interactive Click to Filter) -->
          <div class="hero-kpi-grid">
            <div class="hero-kpi-chip active-kpi" id="kpiChipAll" style="cursor:pointer;" onclick="handleStatusFilter('all')" title="Klik untuk menampilkan total database">
              <div class="num" id="heroTotalCount">0</div>
              <div class="lbl">Total Database</div>
            </div>
            <div class="hero-kpi-chip" id="kpiChipBelum" style="background:rgba(239,68,68,0.12); border-color:rgba(239,68,68,0.3); cursor:pointer;" onclick="handleStatusFilter('Belum Dihubungi')" title="Klik untuk melihat database belum dihubungi">
              <div class="num" style="color:#ef4444;" id="heroPendingCount">0</div>
              <div class="lbl">Belum Dihubungi</div>
            </div>
            <div class="hero-kpi-chip" id="kpiChipSudah" style="background:rgba(59,130,246,0.15); border-color:rgba(59,130,246,0.3); cursor:pointer;" onclick="handleStatusFilter('sudah_fu')" title="Klik untuk melihat database sudah dihubungi">
              <div class="num" style="color:#93c5fd;" id="heroFollowedCount">0</div>
              <div class="lbl">Sudah Dihubungi</div>
            </div>
            <div class="hero-kpi-chip" id="kpiChipSpk" style="background:rgba(16,185,129,0.15); border-color:rgba(16,185,129,0.35); cursor:pointer;" onclick="handleStatusFilter('spk')" title="Klik untuk melihat customer SPK / Deal">
              <div class="num" style="color:#34d399;" id="heroSpkCount">0</div>
              <div class="lbl">SPK</div>
            </div>
            <div class="hero-kpi-chip" id="kpiChipDo" style="background:rgba(245,158,11,0.16); border-color:rgba(245,158,11,0.38); cursor:pointer;" onclick="handleStatusFilter('do')" title="Klik untuk melihat customer yang sudah DO">
              <div class="num" style="color:#fbbf24;" id="heroDoCount">0</div>
              <div class="lbl">Sudah DO</div>
            </div>
          </div>
        </div>

        <!-- 1.5 SUB-NAVIGATION: DATABASE SPV vs DATABASE SAYA vs RADAR GPS -->
        <div class="sub-nav-fu-wrapper" id="fuSubNavWrapper">
          <button type="button" class="sub-nav-fu-btn active" id="subBtnMyTasks" onclick="switchFollowupSubTab('my_tasks')">
            <i class="fa-solid fa-list-check" style="color:#2563eb;"></i>
            <span>Database SPV</span>
            <span id="badgeMyTasksCount" style="font-size:10px; font-weight:800; padding:2px 7px; border-radius:9999px; background:#eff6ff; color:#1d4ed8;">0</span>
          </button>
          <button type="button" class="sub-nav-fu-btn" id="subBtnPersonalDb" onclick="switchFollowupSubTab('personal_db')">
            <i class="fa-solid fa-folder-plus" style="color:#059669;"></i>
            <span>Database Saya</span>
            <span id="badgePersonalDbCount" style="font-size:10px; font-weight:800; padding:2px 7px; border-radius:9999px; background:#ecfdf5; color:#047857;">0</span>
          </button>
          <button type="button" class="sub-nav-fu-btn radar-tab" id="subBtnRadar" onclick="switchFollowupSubTab('radar')">
            <i class="fa-solid fa-map-location-dot" style="color:#dc2626;"></i>
            <span>Radar GPS</span>
            <span style="font-size:10px; font-weight:800; padding:2px 6px; border-radius:9999px; background:rgba(215,18,58,0.12); color:#dc2626; border:1px solid rgba(215,18,58,0.25);">Live</span>
          </button>
        </div>

        <!-- 1.6 PERSONAL DATABASE UPLOAD TOOLBAR (Khusus tab Database Saya) -->
        <div class="card" id="personalDbToolbar" style="display:none; padding:14px 16px; margin-bottom:14px; border-radius:16px; background:linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%); border:1.5px solid #a7f3d0;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <div>
              <div style="font-size:13.5px; font-weight:800; color:#065f46; display:flex; align-items:center; gap:7px;">
                <i class="fa-solid fa-user-shield"></i> Database Pribadi Anda
              </div>
              <div style="font-size:11.5px; color:#047857; margin-top:2px;">Data yang Anda upload di sini hanya tampil untuk akun Anda &amp; terpisah dari database pembagian SPV.</div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <input type="file" id="personalDbFileInput" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handlePersonalDbFileUpload(event)">
              <button type="button" class="btn-fu" onclick="document.getElementById('personalDbFileInput').click()" style="background:linear-gradient(135deg, #059669 0%, #10b981 100%) !important; color:#ffffff !important; border:none !important; padding:8px 14px !important; font-size:12px !important; font-weight:800 !important; border-radius:10px !important; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                <i class="fa-solid fa-file-arrow-up"></i> Upload Excel / CSV
              </button>
              <button type="button" class="btn-fu" onclick="openAddPersonalCustomerModal()" style="background:#0f172a !important; color:#ffffff !important; border:none !important; padding:8px 13px !important; font-size:12px !important; font-weight:700 !important; border-radius:10px !important; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                <i class="fa-solid fa-plus"></i> Tambah 1 Data
              </button>
              <button type="button" class="btn-fu" onclick="downloadPersonalDbTemplate()" style="background:#ffffff !important; color:#065f46 !important; border:1px solid #6ee7b7 !important; padding:8px 12px !important; font-size:11.5px !important; font-weight:700 !important; border-radius:10px !important; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
                <i class="fa-solid fa-download"></i> Template
              </button>
            </div>
          </div>
        </div>

        <!-- 2. SEARCH & COMPACT FILTER TOOLBAR (SIMPLIFIED & UNIFIED) -->
        <div class="card" id="fuFilterCard" style="padding:14px; margin-bottom:16px; border-radius:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <!-- Search Input with Live Filter -->
            <div class="fu-input-with-icon" style="flex:1; min-width:240px; margin-bottom:0; position:relative;">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" class="fu-input" id="followupSearchInput" placeholder="Cari nama pelanggan, nomor WA, plat nomor, model mobil..." oninput="handleFollowupSearch(this.value)">
            </div>

            <!-- Compact Dropdown Filters & Actions -->
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <!-- District / Kecamatan Filter Dropdown -->
              <select id="followupDistrictSelect" class="fu-select-clean" onchange="handleDistrictFilter(this.value)" style="padding:8px 12px; border-radius:10px; font-size:12px; font-weight:700; border:1.5px solid #cbd5e1; background:#f8fafc; color:#0f172a; cursor:pointer;" title="Filter kecamatan customer">
                <option value="all">📍 Semua Kecamatan</option>
              </select>

              <!-- Category Filter Dropdown -->
              <select id="followupCategorySelect" class="fu-select-clean" onchange="handleCategoryFilter(this.value)" style="padding:8px 12px; border-radius:10px; font-size:12px; font-weight:700; border:1.5px solid #cbd5e1; background:#f8fafc; color:#0f172a; cursor:pointer;" title="Filter kategori mobil">
                <option value="all">Semua Kategori Mobil</option>
              </select>

              <!-- Status Filter Dropdown -->
              <select id="followupStatusSelect" class="fu-select-clean" onchange="handleStatusFilter(this.value)" style="padding:8px 12px; border-radius:10px; font-size:12px; font-weight:700; border:1.5px solid #cbd5e1; background:#f8fafc; color:#0f172a; cursor:pointer;" title="Filter status follow-up">
                <option value="all">Semua Status Follow-Up</option>
                <option value="Belum Dihubungi">🔴 Belum Dihubungi</option>
                <option value="Menunggu Respon">🟡 Menunggu Respon</option>
                <option value="Tertarik / Jadwal Servis">🟣 Tertarik / Servis</option>
                <option value="Deal / Selesai">🟢 Deal / Selesai</option>
                <option value="spk">📝 SPK</option>
                <option value="do">🚚 Sudah DO</option>
                <option value="Tidak Tertarik">⚪ Tidak Tertarik</option>
                <option value="sudah_fu">Sudah Di-Follow Up (Semua)</option>
              </select>

              <!-- Auto-Blast Button -->
              <button type="button" class="btn-fu" id="btnOpenAutoBlast" style="background:linear-gradient(135deg, #059669 0%, #10b981 100%) !important; color:#ffffff !important; border:none !important; padding:8px 14px !important; font-size:12px !important; font-weight:800 !important; border-radius:10px !important; box-shadow:0 4px 14px rgba(16,185,129,0.3) !important; display:inline-flex !important; align-items:center !important; gap:6px !important; cursor:pointer !important;" onclick="openAutoBlastModal()">
                <i class="fa-solid fa-bolt-lightning" style="color:#fef08a;"></i> Auto-Blast Cepat
              </button>

              <!-- View Switcher -->
              <div class="view-toggle-group" style="display:inline-flex; background:#e2e8f0; padding:3px; border-radius:10px; gap:2px;">
                <button class="view-toggle-btn active" id="btnViewCards" onclick="switchViewMode('cards')" title="Tampilan Kartu">
                  <i class="fa-solid fa-grip"></i> Kartu
                </button>
                <button class="view-toggle-btn" id="btnViewTable" onclick="switchViewMode('table')" title="Tampilan Tabel">
                  <i class="fa-solid fa-table-list"></i> Tabel
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. CUSTOMER DATA VIEW CONTAINER (CARDS OR TABLE) -->
        <div id="followupDataContainer">
          <!-- Cards Grid -->
          <div class="followup-cards-grid" id="followupCardsGrid">
            <div style="grid-column: 1 / -1; text-align:center; padding:50px 20px; color:#64748b; font-size:13px;">
              <i class="fa-solid fa-spinner fa-spin" style="font-size:28px; margin-bottom:12px; color:#d7123a;"></i><br>
              <strong>Memuat database customer...</strong>
            </div>
          </div>

          <!-- Table View (Spreadsheet Mode) -->
          <div class="sales-table-wrapper" id="followupTableWrapper" style="display:none;">
            <table class="sales-fu-table">
              <thead>
                <tr>
                  <th style="width:48px; text-align:center;">No.</th>
                  <th style="min-width:200px;">Customer &amp; Kontak</th>
                  <th style="min-width:190px;">Unit Mobil &amp; Usia</th>
                  <th style="min-width:170px;">Klaster &amp; Dealer</th>
                  <th style="min-width:260px;">Hasil Respon TAM (4 Pertanyaan)</th>
                  <th style="min-width:180px;">Remarks &amp; Status FU</th>
                  <th style="min-width:120px; text-align:right;">Aksi</th>
                </tr>
              </thead>
              <tbody id="followupTableTbody">
                <tr>
                  <td colspan="7" style="text-align:center; padding:30px; color:#64748b;">Memuat data...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3.5 RADAR GPS CONTAINER -->
        <div id="followupRadarContainer" style="display:none;"></div>
      </div>
    `;

    container.insertAdjacentHTML('afterbegin', tabsHtml);

    // Hide kanban elements initially since default active tab is followup database
    const kanbanElements = Array.from(document.querySelectorAll('.mobile-app .container > .card, #kanbanBoard'));
    kanbanElements.forEach(el => {
      if (el.id !== 'followupSectionView') el.style.display = 'none';
    });
  }
}

function switchViewMode(mode) {
  followupState.viewMode = mode;
  const btnCards = document.getElementById('btnViewCards');
  const btnTable = document.getElementById('btnViewTable');
  const grid = document.getElementById('followupCardsGrid');
  const table = document.getElementById('followupTableWrapper');

  if (mode === 'table') {
    btnTable?.classList.add('active');
    btnCards?.classList.remove('active');
    if (grid) grid.style.display = 'none';
    if (table) table.style.display = 'block';
  } else {
    btnCards?.classList.add('active');
    btnTable?.classList.remove('active');
    if (table) table.style.display = 'none';
    if (grid) grid.style.display = 'grid';
  }

  renderCustomerCards();
}

function switchCustomerTab(tab) {
  followupState.activeTab = tab;
  const tabKanban = document.getElementById('tabBtnKanban');
  const tabFollowup = document.getElementById('tabBtnFollowup');
  const followupView = document.getElementById('followupSectionView');

  const kanbanElements = Array.from(document.querySelectorAll('.mobile-app .container > .card, #kanbanBoard'));

  if (tab === 'followup') {
    tabKanban?.classList.remove('active');
    tabFollowup?.classList.add('active');
    followupView.style.display = 'block';

    kanbanElements.forEach(el => {
      if (el.id !== 'followupSectionView') el.style.display = 'none';
    });

    loadFollowupCustomers();
  } else {
    tabFollowup?.classList.remove('active');
    tabKanban?.classList.add('active');
    followupView.style.display = 'none';

    kanbanElements.forEach(el => {
      if (el.id !== 'followupSectionView') el.style.display = '';
    });
  }
}



async function loadTemplates() {
  try {
    const res = await fetch('../api/api_followup.php?action=templates');
    const data = await res.json();
    if (data.success) {
      followupState.templates = data.data || [];
    }
  } catch (e) {
    console.error('Error loading templates', e);
  }
}

async function loadFollowupCustomers() {
  const grid = document.getElementById('followupCardsGrid');
  if (grid) {
    // High-performance Skeleton Shimmer Cards during network loading
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; display:grid; grid-template-columns: repeat(auto-fill, minmax(460px, 1fr)); gap:18px;">
        ${[1, 2, 3, 4].map(() => `
          <div class="skeleton-card-fu">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div style="display:flex; gap:12px; align-items:center;">
                <div style="width:44px; height:44px; border-radius:50%; background:#e2e8f0;"></div>
                <div style="display:flex; flex-direction:column; gap:6px;">
                  <div class="skeleton-line" style="width:140px; height:16px;"></div>
                  <div class="skeleton-line" style="width:90px;"></div>
                </div>
              </div>
              <div class="skeleton-line" style="width:70px; height:20px; border-radius:8px;"></div>
            </div>
            <div class="skeleton-line" style="width:100%; height:45px; border-radius:12px;"></div>
            <div class="skeleton-line" style="width:100%; height:120px; border-radius:14px;"></div>
          </div>
        `).join('')}
      </div>
    `;
  }

  try {
    loadSalesProfile();
    let salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;
    let salesName = (followupState.salesInfo && followupState.salesInfo.name) ? followupState.salesInfo.name : '';
    const res = await fetch(`../api/api_followup.php?action=customers&sales_id=${salesId}&sales_name=${encodeURIComponent(salesName)}`);
    const data = await res.json();

    if (data.success) {
      followupState.customers = data.data || [];
      updateHeroStats();
      renderCategoryPills();
      renderDistrictFilter();

      if (followupState.subTab === 'orphan_pool') {
        loadOrphanLeads();
      } else {
        renderCustomerCards();
      }

      // Fetch live orphan count in background
      fetchOrphanCountBadge();
    }
  } catch (e) {
    if (grid) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align:center; padding:40px; color:red; font-size:13px;">
          <i class="fa-solid fa-circle-exclamation" style="font-size:24px; margin-bottom:10px;"></i><br>
          Gagal memuat data customer. Silakan periksa koneksi server.
        </div>
      `;
    }
  }
}

async function fetchOrphanCountBadge() {
  try {
    const res = await fetch('../api/api_followup.php?action=orphan_leads');
    const data = await res.json();
    if (data && data.success) {
      updateOrphanBadgeCount(data.count || 0);
    }
  } catch (e) {
    // Non-blocking background fetch
  }
}

function updateOrphanBadgeCount(count) {
  const badge = document.getElementById('badgeOrphanPoolCount');
  if (badge) {
    badge.textContent = `${count} Siap Rebut`;
  }
}

async function loadOrphanLeads() {
  const grid = document.getElementById('followupCardsGrid');
  if (grid) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align:center; padding:50px 20px; color:#ea580c;">
        <i class="fa-solid fa-fire fa-fade" style="font-size:32px; margin-bottom:12px;"></i><br>
        <strong>Mencari prospek yang tersedia di Pool Rebutan...</strong>
      </div>
    `;
  }

  try {
    const { searchQuery, activeCategory } = followupState;
    const url = `../api/api_followup.php?action=orphan_leads&search=${encodeURIComponent(searchQuery)}&category=${encodeURIComponent(activeCategory)}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.success) {
      followupState.orphanLeads = data.data || [];
      updateOrphanBadgeCount(data.count || 0);
      renderOrphanPoolCards();
    }
  } catch (e) {
    console.error('Error loading orphan leads:', e);
  }
}

function renderOrphanPoolCards() {
  const grid = document.getElementById('followupCardsGrid');
  if (!grid) return;

  const list = followupState.orphanLeads || [];
  if (list.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align:center; padding:60px 20px; background:#fff; border-radius:var(--fu-radius-lg); border:1.5px dashed #fed7aa; box-shadow:var(--fu-shadow-card);">
        <div style="width:64px; height:64px; border-radius:50%; background:#ffedd5; color:#ea580c; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:26px;">
          <i class="fa-solid fa-fire-extinguisher"></i>
        </div>
        <h3 style="font-size:17px; font-weight:900; color:#431407; margin-bottom:6px;">Semua Prospek Sudah Terbagi / Belum Ada Rebutan</h3>
        <p style="font-size:13px; color:#9a3412; max-width:480px; margin:0 auto 18px; line-height:1.5;">
          Saat ini tidak ada database ex-sales atau prospek yang terbengkalai. Jika ada sales yang resign atau database dilepas oleh SPV, prospek tersebut akan otomatis muncul di sini untuk diperebutkan.
        </p>
        <button type="button" class="btn-fu btn-fu-secondary" onclick="loadOrphanLeads()" style="padding:10px 20px; font-size:12px;">
          <i class="fa-solid fa-arrows-rotate"></i> Cek Ulang Pool Rebutan
        </button>
      </div>
    `;
    return;
  }

  let html = `
    <div style="grid-column: 1 / -1;" class="pool-rebutan-hero">
      <div>
        <div style="display:flex; align-items:center; gap:8px;">
          <i class="fa-solid fa-fire" style="font-size:20px; color:#fff;"></i>
          <h3 style="font-size:17px; font-weight:900; margin:0; line-height:1.2;">Pool Rebutan Prospek (Ex-Sales &amp; Unassigned Leads)</h3>
        </div>
        <p style="font-size:12px; color:rgba(255,255,255,0.9); margin:4px 0 0 0;">
          <strong>Siapa Cepat Dia Dapat!</strong> Prospek ini pernah diisi oleh sales sebelumnya (atau dilepas SPV). Klik tombol <strong>Ambil Alih Prospek</strong> untuk memindahkan customer ke daftar tugas Anda.
        </p>
      </div>
      <div style="background:rgba(255,255,255,0.15); border:1px solid rgba(255,255,255,0.3); padding:8px 16px; border-radius:12px; font-weight:800; font-size:14px; text-align:center;">
        ${list.length} Prospek Siap Rebut
      </div>
    </div>
  `;

  list.forEach((c, idx) => {
    const rawName = (c.name || 'Customer').trim();
    const parts = rawName.split(/\s+/);
    let initials = parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : rawName.substring(0, 2).toUpperCase();
    const isConn = (c.connected === 'TRUE' || c.connected === 'IYA');
    const isCont = (c.contacted === 'TRUE' || c.contacted === 'IYA');
    const isProsp = (c.prospect === 'TRUE' || c.prospect === 'IYA');
    const isSpk = (c.spk === 'TRUE' || c.spk === 'IYA');

    html += `
      <div class="followup-card" style="border: 2px solid #fdba74; box-shadow: 0 4px 16px rgba(234, 88, 12, 0.08);" id="orphan_card_${c.id}">
        <div>
          <!-- Top Rebutan Banner Inside Card -->
          <div class="orphan-card-banner">
            <div class="orphan-fire-tag">
              <i class="fa-solid fa-fire" style="color:#ea580c;"></i>
              <span>Siap Direbut (Ex-Sales)</span>
            </div>
            <div class="orphan-ready-pill">
              <i class="fa-solid fa-bolt"></i> Siap Diklaim
            </div>
          </div>

          <!-- Header Row: Customer Identity & Category -->
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:12px;">
            <div style="display:flex; align-items:center; gap:12px;">
              <div class="cust-avatar-circle" style="width:44px; height:44px; font-size:15px; flex-shrink:0; background:linear-gradient(135deg, #ea580c 0%, #c2410c 100%); color:#fff;">
                ${initials}
              </div>
              <div>
                <div style="font-size:16.5px; font-weight:900; color:#0d1b3e; line-height:1.2; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="fu-card-num-badge orphan-badge">#${idx + 1}</span>
                  <span>${escapeHtml(c.name || 'Customer')}</span>
                </div>
              </div>
            </div>

            <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
              <span class="badge-cluster-pill" style="background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; font-size:10px; font-weight:800;">
                ${escapeHtml(c.followup_category || 'Trade-in / Repurchase')}
              </span>
              <span style="font-size:9.5px; font-family:monospace; color:#94a3b8; font-weight:700;">
                ${escapeHtml(c.customer_code || `CUST-${c.id}`)}
              </span>
            </div>
          </div>

          <!-- Vehicle Upgrade Journey Flow -->
          <div class="vehicle-journey-box" style="margin:10px 0 12px 0; padding:12px 14px;">
            <div class="vehicle-journey-row">
              <!-- Left: Current Vehicle -->
              <div class="vehicle-unit-side">
                <div class="sub-lbl" style="font-size:10px;"><i class="fa-solid fa-car-side"></i> Mobil Saat Ini</div>
                <div class="model-name" style="font-size:13.5px; color:#0f172a;">${escapeHtml(c.last_car_model || c.car_model || '-')}</div>
                ${c.car_age ? `<div style="font-size:10.5px; color:#b45309; font-weight:700; margin-top:2px;"><i class="fa-solid fa-clock"></i> Usia: ${c.car_age}</div>` : ''}
              </div>

              <!-- Center: Arrow Icon -->
              <div class="journey-arrow" style="font-size:13px; color:#ea580c;">
                <i class="fa-solid fa-arrow-right"></i>
              </div>

              <!-- Right: Recommended Target Model -->
              <div class="vehicle-unit-side" style="text-align:right;">
                <div class="sub-lbl" style="color:#ea580c; font-size:10px;"><i class="fa-solid fa-bullseye"></i> Target Upgrade TAM</div>
                <div class="model-name" style="color:#c2410c; font-size:13.5px; font-weight:900;">${escapeHtml(c.recommended_model || c.car_model || '-')}</div>
                ${(c.alt_model_2 || c.alt_model_3) ? `<div style="font-size:10px; color:#64748b; margin-top:2px;">Alt: <strong style="color:#334155;">${[c.alt_model_2, c.alt_model_3].filter(Boolean).join(', ')}</strong></div>` : ''}
              </div>
            </div>
          </div>

          <!-- Badges Line: Cluster, Priority, Location & DO -->
          <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:12px;">
            ${c.cluster_name ? `<span class="badge-cluster-pill" style="font-size:10.5px;"><i class="fa-solid fa-tag"></i> ${escapeHtml(c.cluster_name)}</span>` : ''}
            ${c.priority ? `<span class="badge-priority-pill" style="font-size:10.5px;"><i class="fa-solid fa-bolt"></i> ${escapeHtml(c.priority)}</span>` : ''}
            ${c.district ? `<span class="badge-loc-pill" style="font-size:10.5px;"><i class="fa-solid fa-location-dot"></i> Kec. ${escapeHtml(c.district)}</span>` : ''}
            ${c.outlet_do ? `<span class="badge-cluster-pill" style="background:#f8fafc; font-size:10px;"><i class="fa-solid fa-building"></i> ${escapeHtml(c.outlet_do)}</span>` : ''}
          </div>

          <!-- Prior Progress Dossier Box -->
          <div class="ex-sales-dossier-card">
            <div class="dossier-header">
              <span style="display:flex; align-items:center; gap:6px;">
                <i class="fa-solid fa-clock-rotate-left"></i> Histori Follow-Up dari Sales Sebelumnya
              </span>
              ${c.remarks ? `<span style="font-size:10px; font-weight:800; background:#ffedd5; color:#c2410c; padding:2px 7px; border-radius:6px;">${escapeHtml(c.remarks)}</span>` : ''}
            </div>

            <div class="dossier-chips-grid">
              <div class="dossier-chip">
                <div class="chip-lbl">Connected</div>
                <div class="chip-val" style="color:${isConn ? '#16a34a' : '#dc2626'};">${isConn ? '<i class="fa-solid fa-circle-check"></i> Iya' : '<i class="fa-solid fa-circle-xmark"></i> Tidak'}</div>
              </div>
              <div class="dossier-chip">
                <div class="chip-lbl">Contacted</div>
                <div class="chip-val" style="color:${isCont ? '#16a34a' : '#dc2626'};">${isCont ? '<i class="fa-solid fa-circle-check"></i> Iya' : '<i class="fa-solid fa-circle-xmark"></i> Tidak'}</div>
              </div>
              <div class="dossier-chip">
                <div class="chip-lbl">Prospect</div>
                <div class="chip-val" style="color:${isProsp ? '#2563eb' : '#64748b'};">${isProsp ? '<i class="fa-solid fa-fire"></i> Minat' : 'Belum'}</div>
              </div>
              <div class="dossier-chip">
                <div class="chip-lbl">SPK Deal</div>
                <div class="chip-val" style="color:${isSpk ? '#16a34a' : '#64748b'};">${isSpk ? '<i class="fa-solid fa-award"></i> SPK' : 'Belum'}</div>
              </div>
            </div>

            ${c.reason_followup ? `
              <div class="dossier-quote-box">
                <i class="fa-solid fa-comment-dots" style="color:#ea580c; margin-top:2px;"></i>
                <div>
                  <strong style="color:#9a3412; font-size:10.5px;">Catatan Terakhir:</strong>
                  <div style="font-style:italic; margin-top:1px;">"${escapeHtml(c.reason_followup)}"</div>
                </div>
              </div>
            ` : `
              <div style="font-size:11px; color:#78716c; font-style:italic; padding-top:2px;">
                Belum ada catatan detail. Prospek segar siap Anda follow-up.
              </div>
            `}
          </div>

          <!-- Big Action Button: AMBIL ALIH PROSPEK INI -->
          <div style="margin-top:14px; display:flex; gap:8px;">
            <button type="button" class="btn-claim-lead-premium" onclick="claimOrphanLead(${c.id}, '${escapeJs(c.name)}')">
              <i class="fa-solid fa-bolt" style="font-size:16px;"></i>
              <span>AMBIL ALIH PROSPEK INI (MILIK SAYA)</span>
              <i class="fa-solid fa-arrow-right"></i>
            </button>
            <button class="btn-sub" style="padding:12px 14px; font-size:12px; border-radius:12px; background:#eff6ff; color:#1d4ed8; font-weight:800; border:1.5px solid #bfdbfe; cursor:pointer;" onclick="openSalesCustomerDetailModal(${c.id})" title="Lihat Detail Customer">
              <i class="fa-solid fa-circle-info"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  });

  grid.innerHTML = html;
}

async function claimOrphanLead(customerId, customerName) {
  loadSalesProfile();
  const salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;

  try {
    const res = await fetch('../api/api_followup.php?action=claim_orphan_lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: customerId,
        sales_id: salesId
      })
    });
    const data = await res.json();

    if (data.success) {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Berhasil Diambil Alih!', data.message || `Customer ${customerName} resmi menjadi milik Anda.`, 'success');
      } else if (typeof Swal !== 'undefined') {
        Swal.fire({
          icon: 'success',
          title: 'Berhasil Diambil Alih!',
          text: data.message || `Customer ${customerName} resmi menjadi milik Anda.`,
          confirmButtonColor: '#0d1b3e'
        });
      }

      // If customer record returned, add to active customers list
      if (data.customer) {
        followupState.customers.unshift(data.customer);
      }

      // Remove from orphan pool
      followupState.orphanLeads = followupState.orphanLeads.filter(x => String(x.id) !== String(customerId));
      updateOrphanBadgeCount(followupState.orphanLeads.length);

      // Auto switch to My Tasks so sales can immediately work on it
      setTimeout(() => {
        switchFollowupSubTab('my_tasks');
        loadFollowupCustomers();
      }, 1000);
    } else {
      if (typeof showCustomAlert === 'function') {
        showCustomAlert('Gagal Mengambil Alih', data.message || 'Prospek telah diambil oleh sales lain.', 'warning');
      } else if (typeof Swal !== 'undefined') {
        Swal.fire({
          icon: 'warning',
          title: 'Tidak Dapat Diambil',
          text: data.message || 'Prospek telah diambil oleh sales lain.',
          confirmButtonColor: '#0d1b3e'
        });
      }
      loadOrphanLeads();
    }
  } catch (e) {
    console.error('Error claiming lead:', e);
  }
}

function getScopedCustomersForActiveTab() {
  const all = followupState.customers || [];
  if (followupState.subTab === 'personal_db') {
    return all.filter(c => Boolean(c.is_personal_upload) || c.sync_source === 'sales_personal_upload');
  }
  return all.filter(c => !c.is_personal_upload && c.sync_source !== 'sales_personal_upload');
}

function updateHeroStats() {
  const all = followupState.customers || [];
  const spvList = all.filter(c => !c.is_personal_upload && c.sync_source !== 'sales_personal_upload');
  const personalList = all.filter(c => Boolean(c.is_personal_upload) || c.sync_source === 'sales_personal_upload');
  const badgeMyTasks = document.getElementById('badgeMyTasksCount');
  const badgePersonal = document.getElementById('badgePersonalDbCount');
  if (badgeMyTasks) badgeMyTasks.textContent = spvList.length;
  if (badgePersonal) badgePersonal.textContent = personalList.length;

  const list = getScopedCustomersForActiveTab();
  const total = list.length;
  const pending = list.filter(c => !c.followup_status || c.followup_status === 'Belum Dihubungi').length;
  const followedUp = total - pending;
  const waiting = list.filter(c => c.followup_status === 'Menunggu Respon').length;
  const interested = list.filter(c => c.followup_status === 'Tertarik / Jadwal Servis').length;
  const deal = list.filter(c => String(c.spk).toUpperCase() === 'TRUE' || c.followup_status === 'Deal / Selesai' || (c.remarks && (c.remarks.toLowerCase().includes('spk') || c.remarks.toLowerCase().includes('sudah do')))).length;
  const doCount = list.filter(isCustomerDo).length;
  const rejected = list.filter(c => c.followup_status === 'Tidak Tertarik' || c.remarks === 'Customer menolak').length;

  const elTotal = document.getElementById('heroTotalCount');
  const elPending = document.getElementById('heroPendingCount');
  const elWaiting = document.getElementById('heroWaitingCount');
  const elFollowed = document.getElementById('heroFollowedCount');
  const elInterested = document.getElementById('heroInterestedCount');
  const elSpk = document.getElementById('heroSpkCount');
  const elDo = document.getElementById('heroDoCount');

  if (elTotal) elTotal.textContent = total;
  if (elPending) elPending.textContent = pending;
  if (elWaiting) elWaiting.textContent = waiting;
  if (elFollowed) elFollowed.textContent = followedUp;
  if (elInterested) elInterested.textContent = interested;
  if (elSpk) elSpk.textContent = deal;
  if (elDo) elDo.textContent = doCount;

  // Filter Tab Badges
  const bAll = document.getElementById('countBadgeAll');
  const bBelum = document.getElementById('countBadgeBelum');
  const bSudah = document.getElementById('countBadgeSudah');
  const bWaiting = document.getElementById('countBadgeWaiting');
  const bInterested = document.getElementById('countBadgeInterested');
  const bDeal = document.getElementById('countBadgeDeal');
  const bRejected = document.getElementById('countBadgeRejected');

  if (bAll) bAll.textContent = total;
  if (bBelum) bBelum.textContent = pending;
  if (bSudah) bSudah.textContent = followedUp;
  if (bWaiting) bWaiting.textContent = waiting;
  if (bInterested) bInterested.textContent = interested;
  if (bDeal) bDeal.textContent = deal;
  if (bRejected) bRejected.textContent = rejected;
}

function renderCategoryPills() {
  const select = document.getElementById('followupCategorySelect');
  if (!select) return;

  const scoped = getScopedCustomersForActiveTab();
  const categories = Array.from(new Set(scoped.map(c => c.followup_category).filter(Boolean)));
  let html = `<option value="all">Semua Kategori Mobil (${scoped.length})</option>`;

  categories.forEach(cat => {
    const count = scoped.filter(c => c.followup_category === cat).length;
    html += `<option value="${escapeHtml(cat)}">${escapeHtml(cat)} (${count})</option>`;
  });

  select.innerHTML = html;
  select.value = followupState.activeCategory || 'all';
}

function renderDistrictFilter() {
  const select = document.getElementById('followupDistrictSelect');
  if (!select) return;

  const districtCounts = {};
  getScopedCustomersForActiveTab().forEach(c => {
    let d = (c.district || '').trim();
    if (!d || d.toLowerCase() === 'bandung area') return;
    districtCounts[d] = (districtCounts[d] || 0) + 1;
  });

  const sortedDistricts = Object.keys(districtCounts).sort((a, b) => districtCounts[b] - districtCounts[a]);

  let html = `<option value="all">📍 Semua Kecamatan (${followupState.customers.length})</option>`;
  sortedDistricts.forEach(dist => {
    html += `<option value="${escapeHtml(dist)}">📍 ${escapeHtml(dist)} (${districtCounts[dist]})</option>`;
  });

  select.innerHTML = html;
  select.value = followupState.activeDistrict || 'all';
}

function handleDistrictFilter(dist) {
  followupState.activeDistrict = dist;
  const select = document.getElementById('followupDistrictSelect');
  if (select && select.value !== dist) {
    select.value = dist;
  }
  renderCustomerCards();
}

function handleFollowupSearch(query) {
  followupState.searchQuery = query.toLowerCase().trim();
  if (followupState.subTab === 'orphan_pool') {
    loadOrphanLeads();
  } else {
    renderCustomerCards();
  }
}

function handleCategoryFilter(cat, btn) {
  followupState.activeCategory = cat;
  const select = document.getElementById('followupCategorySelect');
  if (select && select.value !== cat) {
    select.value = cat;
  }
  renderCustomerCards();
}

function isCustomerDo(c) {
  if (!c) return false;
  const doUnit = String(c.do_unit || '').trim().toUpperCase();
  const allDo = String(c.all_do || '').trim();
  const rem = String(c.remarks || '').toLowerCase();
  const hasAllDo = allDo !== '' && allDo !== '-' && allDo !== '0' && allDo.toUpperCase().includes('DO');
  return doUnit === 'TRUE' || doUnit === 'IYA' || hasAllDo || rem.includes('sudah do') || /\bdo\b/i.test(rem);
}

function handleStatusFilter(status, btn) {
  followupState.activeStatus = status;

  // Sync Hero KPI chips visual active state
  document.querySelectorAll('.hero-kpi-chip').forEach(c => c.classList.remove('active-kpi'));
  if (status === 'all') document.getElementById('kpiChipAll')?.classList.add('active-kpi');
  else if (status === 'belum_fu' || status === 'Belum Dihubungi') document.getElementById('kpiChipBelum')?.classList.add('active-kpi');
  else if (status === 'sudah_fu') document.getElementById('kpiChipSudah')?.classList.add('active-kpi');
  else if (status === 'spk' || status === 'Deal / Selesai') document.getElementById('kpiChipSpk')?.classList.add('active-kpi');
  else if (status === 'do') document.getElementById('kpiChipDo')?.classList.add('active-kpi');
  else if (status === 'Menunggu Respon') document.getElementById('kpiChipWaiting')?.classList.add('active-kpi');
  else if (status === 'Tertarik / Jadwal Servis') document.getElementById('kpiChipInterested')?.classList.add('active-kpi');

  // Sync Status Select dropdown
  const statusSelect = document.getElementById('followupStatusSelect');
  if (statusSelect && statusSelect.value !== status) {
    statusSelect.value = status;
  }

  renderCustomerCards(false);
}

function renderCustomerCards(preserveRenderLimit = false) {
  let list = getScopedCustomersForActiveTab();

  // Filter Search
  if (followupState.searchQuery) {
    const q = followupState.searchQuery;
    list = list.filter(c =>
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q)) ||
      (c.car_model && c.car_model.toLowerCase().includes(q)) ||
      (c.last_car_model && c.last_car_model.toLowerCase().includes(q)) ||
      (c.recommended_model && c.recommended_model.toLowerCase().includes(q)) ||
      (c.plate_number && c.plate_number.toLowerCase().includes(q)) ||
      (c.district && c.district.toLowerCase().includes(q))
    );
  }

  // Filter Category
  if (followupState.activeCategory !== 'all') {
    list = list.filter(c => c.followup_category === followupState.activeCategory);
  }

  // Filter District / Kecamatan
  if (followupState.activeDistrict && followupState.activeDistrict !== 'all') {
    const qDist = followupState.activeDistrict.toLowerCase().trim();
    list = list.filter(c => {
      const d = (c.district || '').toLowerCase();
      const addr = (c.notes || c.address || '').toLowerCase();
      return d.includes(qDist) || addr.includes(qDist);
    });
  }

  // Filter Status (All, Belum Dihubungi, Menunggu Respon, Sudah FU, or specific status)
  if (followupState.activeStatus !== 'all') {
    if (followupState.activeStatus === 'belum_fu' || followupState.activeStatus === 'Belum Dihubungi') {
      list = list.filter(c => !c.followup_status || c.followup_status === 'Belum Dihubungi' || c.followup_status === 'belum_fu');
    } else if (followupState.activeStatus === 'Menunggu Respon') {
      list = list.filter(c => c.followup_status === 'Menunggu Respon' || (c.remarks && c.remarks.toLowerCase().includes('menunggu')));
    } else if (followupState.activeStatus === 'sudah_fu') {
      list = list.filter(c => c.followup_status && c.followup_status !== 'Belum Dihubungi' && c.followup_status !== 'belum_fu');
    } else if (followupState.activeStatus === 'spk') {
      list = list.filter(c => String(c.spk).toUpperCase() === 'TRUE' || c.followup_status === 'Deal / Selesai' || (c.remarks && (c.remarks.toLowerCase().includes('spk') || c.remarks.toLowerCase().includes('sudah do'))));
    } else if (followupState.activeStatus === 'do') {
      list = list.filter(isCustomerDo);
    } else if (followupState.activeStatus === 'Tidak Tertarik') {
      list = list.filter(c => c.followup_status === 'Tidak Tertarik' || c.remarks === 'Customer menolak');
    } else {
      list = list.filter(c => c.followup_status === followupState.activeStatus);
    }
  }

  if (followupState.activeStatus === 'all') {
    const isFuDone = (c) => Boolean(c.followup_status && c.followup_status !== 'Belum Dihubungi' && c.followup_status !== 'belum_fu');
    list.sort((a, b) => (isFuDone(a) ? 1 : 0) - (isFuDone(b) ? 1 : 0));
  }

  followupState.filteredList = list;

  const lastActiveId = sessionStorage.getItem('last_active_fu_customer_id');
  if (lastActiveId) {
    const targetIdx = list.findIndex(x => String(x.id) === String(lastActiveId));
    if (targetIdx !== -1 && targetIdx >= 24) {
      followupState.renderLimit = Math.min(list.length, Math.ceil((targetIdx + 1) / 24) * 24);
    } else if (!preserveRenderLimit) {
      followupState.renderLimit = 24;
    }
  } else if (!preserveRenderLimit) {
    followupState.renderLimit = 24;
  }

  if (followupState.viewMode === 'table') {
    renderCustomerTableView(list);
  } else {
    renderCustomerCardsView(list, false);
  }

  // Scroll to last active customer if available
  if (lastActiveId) {
    setTimeout(() => {
      const targetEl = document.getElementById(`customerCard_${lastActiveId}`) || document.getElementById(`customerRow_${lastActiveId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.add('card-just-followed-up');
        setTimeout(() => targetEl.classList.remove('card-just-followed-up'), 5000);
      }
    }, 200);
  }
}

// -------------------------------------------------------------
// INDONESIAN WIB DATE FORMATTER HELPER
// -------------------------------------------------------------
function formatWibDate(dateStr) {
  if (!dateStr || dateStr.startsWith('0000')) {
    return { text: 'Belum di-FU', isRecorded: false, formatted: '' };
  }

  try {
    const cleanStr = String(dateStr).replace('T', ' ');
    const parts = cleanStr.split(' ');
    const datePart = parts[0]; // YYYY-MM-DD
    const timePart = parts[1] ? parts[1].substring(0, 5) : ''; // HH:mm

    const dArr = datePart.split('-');
    if (dArr.length === 3) {
      const year = parseInt(dArr[0], 10);
      const month = parseInt(dArr[1], 10) - 1;
      const day = parseInt(dArr[2], 10);

      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

      const now = new Date();
      const todayYear = now.getFullYear();
      const todayMonth = now.getMonth();
      const todayDay = now.getDate();

      const isToday = (year === todayYear && month === todayMonth && day === todayDay);

      const yesterday = new Date();
      yesterday.setDate(todayDay - 1);
      const isYesterday = (year === yesterday.getFullYear() && month === yesterday.getMonth() && day === yesterday.getDate());

      let formattedDate = '';
      if (isToday) {
        formattedDate = `Hari ini${timePart ? `, ${timePart} WIB` : ''}`;
      } else if (isYesterday) {
        formattedDate = `Kemarin${timePart ? `, ${timePart} WIB` : ''}`;
      } else {
        formattedDate = `${day} ${months[month]} ${year}${timePart ? `, ${timePart} WIB` : ''}`;
      }

      return { text: `${formattedDate}`, isRecorded: true, formatted: formattedDate };
    }
  } catch (e) {
    console.error('Error formatting WIB date:', e);
  }

  return { text: `${dateStr.substring(0, 16)}`, isRecorded: true, formatted: dateStr };
}

// -------------------------------------------------------------
// MODULAR SINGLE CUSTOMER CARD HTML GENERATOR
// -------------------------------------------------------------
function renderSingleCustomerCardHtml(c, num) {
  const isPending = c.followup_status === 'Belum Dihubungi';
  const isDeal = c.followup_status === 'Deal / Selesai';
  const isInterested = c.followup_status === 'Tertarik / Jadwal Servis';

  const statusClass = isPending ? 'pending' : (isDeal ? 'deal' : (isInterested ? 'interested' : ''));

  // Generate Initials
  const rawName = (c.name || 'Customer').trim();
  const parts = rawName.split(/\s+/);
  let initials = parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : rawName.substring(0, 2).toUpperCase();

  const dateInfo = formatWibDate(c.followup_date);

  const isFollowedUp = (c.followup_status && c.followup_status !== 'Belum Dihubungi' && c.followup_status !== 'belum_fu') || Boolean(c.followup_date);

  let statusBadgeHtml = '';
  if (isFollowedUp) {
    statusBadgeHtml += `<span class="badge-status-pill followed" style="background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px; display:inline-flex; align-items:center; gap:3px;"><i class="fa-solid fa-circle-check"></i> Sudah Follow-Up</span>`;
  }
  if (isCustomerDo(c)) {
    statusBadgeHtml += `<span class="badge-status-pill do-done" style="background:#fef3c7; color:#b45309; border:1px solid #fcd34d; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px; display:inline-flex; align-items:center; gap:3px;"><i class="fa-solid fa-truck"></i> Sudah DO</span>`;
  } else if (c.followup_status === 'Deal / Selesai') {
    statusBadgeHtml += `<span class="badge-status-pill deal" style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-trophy"></i> Deal</span>`;
  } else if (c.followup_status === 'Tertarik / Jadwal Servis') {
    statusBadgeHtml += `<span class="badge-status-pill interested" style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-thumbs-up"></i> Tertarik</span>`;
  } else if (c.followup_status === 'Menunggu Respon') {
    statusBadgeHtml += `<span class="badge-status-pill waiting" style="background:#fef3c7; color:#b45309; border:1px solid #fde68a; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-clock"></i> Respon</span>`;
  } else if (c.followup_status === 'Tidak Tertarik') {
    statusBadgeHtml += `<span class="badge-status-pill rejected" style="background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-ban"></i> Tidak Tertarik</span>`;
  }

  const isConnYes = isFollowedUp && (c.connected === 'TRUE' || c.connected === 'IYA');
  const isConnNo = isFollowedUp && (c.connected === 'FALSE' || c.connected === 'TIDAK');

  const isContYes = isFollowedUp && (c.contacted === 'TRUE' || c.contacted === 'IYA');
  const isContNo = isFollowedUp && (c.contacted === 'FALSE' || c.contacted === 'TIDAK');

  const isProspYes = isFollowedUp && (c.prospect === 'TRUE' || c.prospect === 'IYA');
  const isProspNo = isFollowedUp && (c.prospect === 'FALSE' || c.prospect === 'TIDAK');

  const isSpkYes = isFollowedUp && (c.spk === 'TRUE' || c.spk === 'IYA');
  const isSpkNo = isFollowedUp && (c.spk === 'FALSE' || c.spk === 'TIDAK');

  return `
    <div class="followup-card ${statusClass}" id="customerCard_${c.id}" style="display:flex; flex-direction:column; height:100%; padding:16px; border-radius:14px; border:1px solid ${isFollowedUp ? '#a7f3d0' : '#e2e8f0'}; ${isFollowedUp ? 'border-left:4px solid #10b981;' : ''} box-shadow:0 2px 8px rgba(15,23,42,0.04);">
      <div style="flex:1; display:flex; flex-direction:column;">
        <!-- Header Row -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:10px; min-height:46px;">
          <div style="display:flex; align-items:flex-start; gap:10px; min-width:0; flex:1;">
            <div class="cust-avatar-circle" style="width:40px; height:40px; font-size:14px; flex-shrink:0;">${initials}</div>
            <div style="min-width:0; flex:1;">
              <div style="font-size:15px; font-weight:900; color:#0d1b3e; line-height:1.25; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                ${num ? `<span class="fu-card-num-badge">#${num}</span>` : ''}
                <span style="word-break:break-word;">${c.name}</span>
              </div>
              ${(c.decision_maker && c.decision_maker.trim() !== '' && c.decision_maker !== c.name) ? `
                <div style="font-size:11px; color:#475569; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  <i class="fa-solid fa-user-tie" style="color:#64748b; font-size:10px;"></i> DM/CP: <strong>${escapeHtml(c.decision_maker)}</strong>
                </div>
              ` : ''}
              ${c.address ? `
                <div style="font-size:10.5px; color:#64748b; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(c.address)}">
                  <i class="fa-solid fa-map-pin" style="color:#d7123a; font-size:9.5px; margin-right:3px;"></i>${escapeHtml(c.address)}
                </div>
              ` : ''}
            </div>
          </div>

          <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:4px; flex-shrink:0;">
            <span class="badge-cluster-pill" style="background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; font-size:10px; font-weight:800; white-space:nowrap;">
              ${c.followup_category || 'Trade-in / Repurchase'}
            </span>
            <div id="custCardStatusPill_${c.id}" style="display:flex; flex-wrap:wrap; justify-content:flex-end; gap:4px;">${statusBadgeHtml}</div>
          </div>
        </div>

        <!-- Interactive Vehicle Upgrade Journey Flow -->
        <div class="vehicle-journey-box" style="margin:6px 0 10px 0; padding:10px 12px; border-radius:10px;">
          <div class="vehicle-journey-row">
            <!-- Left: Current Vehicle -->
            <div class="vehicle-unit-side">
              <div class="sub-lbl" style="font-size:9.5px;"><i class="fa-solid fa-car-side"></i> Mobil Saat Ini</div>
              <div class="model-name" style="font-size:13.5px; color:#0f172a; font-weight:800;">${c.last_car_model || '-'}</div>
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:4px; margin-top:3px;">
                ${c.plate_number ? `
                  <span style="display:inline-flex; align-items:center; gap:3px; background:#0f172a; color:#f8fafc; font-family:monospace; font-weight:800; font-size:10px; padding:1px 6px; border-radius:4px;">
                    <i class="fa-solid fa-id-card" style="color:#38bdf8; font-size:9px;"></i> ${escapeHtml(c.plate_number)}
                  </span>
                ` : ''}
                ${c.kilometer ? `
                  <span style="display:inline-flex; align-items:center; gap:3px; background:#f1f5f9; color:#0f172a; font-size:10px; font-weight:700; padding:1px 6px; border-radius:4px; border:1px solid #cbd5e1;">
                    <i class="fa-solid fa-gauge-high" style="color:#64748b; font-size:9px;"></i> ${Number(c.kilometer).toLocaleString('id-ID')} Km
                  </span>
                ` : ''}
              </div>
              ${(() => {
                const formattedAge = formatCarAgeDisplay(c.car_year, c.car_age);
                if (!formattedAge || String(formattedAge).startsWith('1905-')) return '';
                return `<div style="font-size:10px; color:#b45309; font-weight:700; margin-top:3px;"><i class="fa-solid fa-clock"></i> Usia: ${escapeHtml(formattedAge)}</div>`;
              })()}
            </div>

            <!-- Center: Arrow Icon -->
            <div class="journey-arrow" style="font-size:13px; color:#d7123a;">
              <i class="fa-solid fa-arrow-right"></i>
            </div>

            <!-- Right: Recommended Target Model -->
            <div class="vehicle-unit-side" style="text-align:right;">
              <div class="sub-lbl" style="color:#d7123a; font-size:9.5px;"><i class="fa-solid fa-bullseye"></i> Target Upgrade TAM</div>
              <div class="model-name" style="color:#d7123a; font-size:13.5px; font-weight:900;">${c.recommended_model || c.car_model}</div>
              ${(c.alt_model_2 || c.alt_model_3) ? `<div style="font-size:10px; color:#64748b; margin-top:2px;">Alt: <strong style="color:#334155;">${[c.alt_model_2, c.alt_model_3].filter(Boolean).join(', ')}</strong></div>` : ''}
            </div>
          </div>
        </div>

        <!-- Compact Metadata Badges -->
        <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:10px;">
          ${renderPriorityBadge(c.priority)}
          ${c.cluster_name ? `<span class="badge-cluster-pill" style="font-size:10px;"><i class="fa-solid fa-tag"></i> ${escapeHtml(c.cluster_name)}</span>` : ''}
          ${c.district ? `<span class="badge-loc-pill" style="font-size:10px;"><i class="fa-solid fa-location-dot"></i> Kec. ${escapeHtml(c.district)}</span>` : ''}
          ${c.city ? `<span class="badge-loc-pill" style="font-size:10px;"><i class="fa-solid fa-city"></i> ${escapeHtml(c.city)}</span>` : ''}
          ${c.pkb_no ? `<span class="badge-cluster-pill" style="background:#fff1f2; color:#be123c; border-color:#fecdd3; font-size:10px; font-weight:700;"><i class="fa-solid fa-file-invoice"></i> ${escapeHtml(c.pkb_no)}</span>` : ''}
        </div>
      </div>

      <!-- Interactive TAM Follow-Up Response Form (Step Funnel) -->
      <div class="tam-fu-box" style="margin-top:auto;">
        <div class="tam-fu-header">
          <div class="tam-fu-title">
            <i class="fa-solid fa-clipboard-check"></i> Hasil Follow-Up Sales (TAM 4-Pilar)
          </div>
          <span id="fuDateBadge_${c.id}" class="fu-date-badge ${dateInfo.isRecorded ? 'recorded' : 'empty'}">
            ${dateInfo.text}
          </span>
        </div>

        <!-- Stepped Funnel: 1. Connected -> 2. Contacted -> 3. Prospect -> 4. SPK -->
        <div class="fu-funnel-grid">
          <!-- Step 1: Connected -->
          <div class="fu-step-card">
            <div class="fu-step-top">
              <div class="fu-step-num">1</div>
              <div class="fu-step-text">
                <div class="fu-step-name">Connected</div>
                <div class="fu-step-desc">No. Aktif / Tersambung</div>
              </div>
            </div>
            <div class="fu-segmented-btn-group" id="group_connected_${c.id}">
              <button type="button" class="fu-tog-btn ${isConnYes ? 'active-yes' : ''}" onclick="setFuToggle(${c.id}, 'connected', 'TRUE')"><i class="fa-solid fa-check"></i> Iya</button>
              <button type="button" class="fu-tog-btn ${isConnNo ? 'active-no' : ''}" onclick="setFuToggle(${c.id}, 'connected', 'FALSE')"><i class="fa-solid fa-xmark"></i> Tidak</button>
            </div>
          </div>

          <!-- Step 2: Contacted -->
          <div class="fu-step-card">
            <div class="fu-step-top">
              <div class="fu-step-num">2</div>
              <div class="fu-step-text">
                <div class="fu-step-name">Contacted</div>
                <div class="fu-step-desc">Respon / Komunikasi</div>
              </div>
            </div>
            <div class="fu-segmented-btn-group" id="group_contacted_${c.id}">
              <button type="button" class="fu-tog-btn ${isContYes ? 'active-yes' : ''}" onclick="setFuToggle(${c.id}, 'contacted', 'TRUE')"><i class="fa-solid fa-check"></i> Iya</button>
              <button type="button" class="fu-tog-btn ${isContNo ? 'active-no' : ''}" onclick="setFuToggle(${c.id}, 'contacted', 'FALSE')"><i class="fa-solid fa-xmark"></i> Tidak</button>
            </div>
          </div>

          <!-- Step 3: Prospect -->
          <div class="fu-step-card">
            <div class="fu-step-top">
              <div class="fu-step-num">3</div>
              <div class="fu-step-text">
                <div class="fu-step-name">Prospect</div>
                <div class="fu-step-desc">Minat Beli / Upgrade</div>
              </div>
            </div>
            <div class="fu-segmented-btn-group" id="group_prospect_${c.id}">
              <button type="button" class="fu-tog-btn ${isProspYes ? 'active-yes' : ''}" onclick="setFuToggle(${c.id}, 'prospect', 'TRUE')"><i class="fa-solid fa-check"></i> Iya</button>
              <button type="button" class="fu-tog-btn ${isProspNo ? 'active-no' : ''}" onclick="setFuToggle(${c.id}, 'prospect', 'FALSE')"><i class="fa-solid fa-xmark"></i> Tidak</button>
            </div>
          </div>

          <!-- Step 4: SPK -->
          <div class="fu-step-card">
            <div class="fu-step-top">
              <div class="fu-step-num" style="background:#d7123a;">4</div>
              <div class="fu-step-text">
                <div class="fu-step-name" style="color:#d7123a;">SPK Deal</div>
                <div class="fu-step-desc">Closing Transaksi</div>
              </div>
            </div>
            <div class="fu-segmented-btn-group" id="group_spk_${c.id}">
              <button type="button" class="fu-tog-btn ${isSpkYes ? 'active-yes' : ''}" onclick="setFuToggle(${c.id}, 'spk', 'TRUE')"><i class="fa-solid fa-check"></i> Iya</button>
              <button type="button" class="fu-tog-btn ${isSpkNo ? 'active-no' : ''}" onclick="setFuToggle(${c.id}, 'spk', 'FALSE')"><i class="fa-solid fa-xmark"></i> Tidak</button>
            </div>
          </div>
        </div>

        <!-- Controls: Remarks & Status Follow-Up -->
        <div class="fu-controls-row">
          <div>
            <select id="remarks_${c.id}" class="fu-select-remarks" onchange="handleRemarksChange(${c.id}, this.value)">
              <option value="">-- Pilih Remarks Respon Customer --</option>
              <optgroup label="RESPON POSITIF & PROSPEK">
                <option value="Customer tertarik" ${c.remarks === 'Customer tertarik' ? 'selected' : ''}>Customer tertarik (Beri Info Unit)</option>
                <option value="Customer janjian" ${c.remarks === 'Customer janjian' ? 'selected' : ''}>Customer janjian (Ketemu/Showroom)</option>
                <option value="Minta simulasi kredit" ${c.remarks === 'Minta simulasi kredit' ? 'selected' : ''}>Minta simulasi DP &amp; Angsuran</option>
                <option value="Janjian test drive" ${c.remarks === 'Janjian test drive' ? 'selected' : ''}>Janjian Jadwal Test Drive</option>
                <option value="SPK berhasil" ${c.remarks === 'SPK berhasil' ? 'selected' : ''}>SPK Berhasil / Closing Deal</option>
              </optgroup>
              <optgroup label="FOLLOW-UP LANJUTAN">
                <option value="Menunggu respon" ${(c.remarks === 'Menunggu respon' || c.remarks === 'Customer pending') ? 'selected' : ''}>Menunggu respon (Follow-Up Lanjut)</option>
                <option value="Customer pending" style="display:none;" ${c.remarks === 'Customer pending' ? 'selected' : ''}>Customer pending</option>
                <option value="Tunggu gajian/dana" ${c.remarks === 'Tunggu gajian/dana' ? 'selected' : ''}>Menunggu Gajian / Dana Siap</option>
                <option value="Cek harga mobil lama" ${c.remarks === 'Cek harga mobil lama' ? 'selected' : ''}>Proses Cek Harga Trade-In</option>
              </optgroup>
              <optgroup label="KEBERATAN / TIDAK MERESPON">
                <option value="Customer menolak" ${c.remarks === 'Customer menolak' ? 'selected' : ''}>Customer menolak / Belum Mau Ganti</option>
                <option value="Beli di dealer/merk lain" ${c.remarks === 'Beli di dealer/merk lain' ? 'selected' : ''}>Sudah ambil di dealer/merk lain</option>
                <option value="Customer tidak aktif" ${c.remarks === 'Customer tidak aktif' ? 'selected' : ''}>No. WA / HP Tidak Aktif</option>
                <option value="Customer tidak diangkat" ${c.remarks === 'Customer tidak diangkat' ? 'selected' : ''}>Telepon Tidak Diangkat / Centang 1</option>
              </optgroup>
            </select>
          </div>

          <div>
            <select id="salesFuStatus_${c.id}" class="fu-select-status" onchange="handleStatusChange(${c.id}, this.value)" title="Status Tahapan Follow-Up">
              <option value="Open" ${(c.sales_fu_status === 'Open' || !c.sales_fu_status) ? 'selected' : ''}>Open (Proses)</option>
              <option value="Closed" ${c.sales_fu_status === 'Closed' ? 'selected' : ''}>Closed (Selesai)</option>
            </select>
          </div>
        </div>

        <!-- Quick Notes Preset Chips (1-Click Suggestions) -->
        <div class="fu-quick-chips-wrapper">
          <div class="fu-quick-chips-title">
            <i class="fa-solid fa-bolt" style="color:#d7123a;"></i> Catatan Cepat (1-Klik):
          </div>
          <div class="fu-quick-chips-scroll">
            <button type="button" class="fu-chip-btn fu-chip-clear" onclick="clearQuickNote(${c.id})" title="Hapus / Kosongkan seluruh catatan"><i class="fa-solid fa-trash-can"></i> Hapus Catatan</button>
            <button type="button" class="fu-chip-btn" onclick="applyQuickNote(${c.id}, 'Minta simulasi TDP & Angsuran')">Minta Simulasi DP</button>
            <button type="button" class="fu-chip-btn" onclick="applyQuickNote(${c.id}, 'Janjian ketemu weekend ini')">Janjian Weekend</button>
            <button type="button" class="fu-chip-btn" onclick="applyQuickNote(${c.id}, 'Mau coba test drive unit')">Mau Test Drive</button>
            <button type="button" class="fu-chip-btn" onclick="applyQuickNote(${c.id}, 'Tunggu gajian tanggal 25')">Tunggu Gajian</button>
            <button type="button" class="fu-chip-btn" onclick="applyQuickNote(${c.id}, 'Taksiran harga mobil lama cocok')">Cek Trade-in</button>
            <button type="button" class="fu-chip-btn" onclick="applyQuickNote(${c.id}, 'Kirim brosur & pricelist via WA')">Kirim Brosur WA</button>
            <button type="button" class="fu-chip-btn" onclick="applyQuickNote(${c.id}, 'No. HP tidak aktif / centang 1')">WA Tidak Aktif</button>
          </div>
        </div>

        <!-- Note Input & Save Button Row -->
        <div class="fu-note-row">
          <div style="position:relative; flex:1; display:flex; align-items:center;">
            <input type="text" id="reasonFu_${c.id}" class="fu-note-input" style="width:100%; padding-right:32px;" placeholder="Tulis alasan follow up / catatan respon spesifik..." value="${escapeHtml(c.reason_followup || c.notes || '')}" oninput="handleReasonInput(${c.id}, this.value)" onkeydown="if(event.key==='Enter') saveSalesFuManual(${c.id})">
            <button type="button" id="btnClearNote_${c.id}" class="fu-btn-clear-inline" style="display:${(c.reason_followup || c.notes || '').trim() ? 'flex' : 'none'};" onclick="clearQuickNote(${c.id})" title="Hapus / Kosongkan Catatan">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <button type="button" id="btnSaveFu_${c.id}" class="fu-btn-save" onclick="saveSalesFuManual(${c.id})" title="Simpan Data Follow-Up">
            <i class="fa-solid fa-floppy-disk"></i> Simpan
          </button>
        </div>
      </div>

      <!-- Bottom Action Bar (WhatsApp & Detail) -->
      <div style="margin-top:8px; display:flex; gap:8px; align-items:center;">
        ${(c.phone && c.phone.trim() !== '' && c.phone !== '-') ? `
          <button class="btn-wa-action" style="flex:1; padding:10px 14px; font-size:12.5px;" onclick="openWhatsAppModal(${c.id})">
            <i class="fa-brands fa-whatsapp" style="font-size:16px;"></i> Follow Up via WhatsApp
          </button>
          <button class="btn-sub" style="padding:10px 14px; font-size:12px; border-radius:10px; background:#eff6ff; color:#1d4ed8; font-weight:800; border:1.5px solid #bfdbfe; cursor:pointer;" onclick="openSalesCustomerDetailModal(${c.id})" title="Lihat Informasi Lengkap Customer">
            <i class="fa-solid fa-circle-info"></i> Detail
          </button>
        ` : `
          <button class="btn-sub" style="flex:1; padding:10px 14px; font-size:12px; border-radius:10px; background:#eff6ff; color:#1d4ed8; font-weight:800; border:1.5px solid #bfdbfe; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px;" onclick="openSalesCustomerDetailModal(${c.id})" title="Lihat Informasi Lengkap Customer">
            <i class="fa-solid fa-circle-info"></i> Detail Customer
          </button>
        `}
      </div>
    </div>
  `;
}

// -------------------------------------------------------------
// PROGRESSIVE CHUNKED CARDS VIEW (INSTANT RENDER + INFINITE SCROLL)
// -------------------------------------------------------------
function renderCustomerCardsView(list, append = false) {
  const grid = document.getElementById('followupCardsGrid');
  if (!grid) return;

  if (list.length === 0) {
    if (followupState.customers.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align:center; padding:60px 20px; background:#fff; border-radius:var(--fu-radius-lg); border:1.5px dashed #cbd5e1; box-shadow:var(--fu-shadow-card);">
          <div style="width:64px; height:64px; border-radius:50%; background:#eff6ff; color:#2563eb; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:26px; box-shadow:0 4px 12px rgba(37,99,235,0.15);">
            <i class="fa-solid fa-user-clock"></i>
          </div>
          <h3 style="font-size:17px; font-weight:900; color:#0d1b3e; margin-bottom:6px;">Belum Ada Database Prospek yang Ditugaskan</h3>
          <p style="font-size:13px; color:#64748b; max-width:480px; margin:0 auto 18px; line-height:1.5;">
            Supervisor (SPV) belum membagikan tugas follow-up database ke akun Anda. Database prospek akan otomatis muncul di sini setelah ditugaskan oleh SPV melalui menu <strong>Database Follow-Up (CRM) SPV</strong>.
          </p>
          <button type="button" class="btn-fu btn-fu-secondary" onclick="loadFollowupCustomers()" style="padding:10px 20px; font-size:12px;">
            <i class="fa-solid fa-rotate"></i> Cek Ulang Penugasan Database
          </button>
        </div>
      `;
    } else {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align:center; padding:50px 20px; background:#fff; border-radius:var(--fu-radius-lg); border:1.5px solid #e2e8f0; box-shadow:var(--fu-shadow-card);">
          <div style="width:54px; height:54px; border-radius:50%; background:#f1f5f9; color:#94a3b8; display:flex; align-items:center; justify-content:center; margin:0 auto 14px; font-size:22px;">
            <i class="fa-solid fa-check-double"></i>
          </div>
          <h4 style="font-size:15px; font-weight:800; color:#0f172a; margin-bottom:4px;">Tidak Ada Customer Pada Filter Ini</h4>
          <p style="font-size:12px; color:#64748b; margin:0;">Semua customer telah diproses atau belum ada data yang sesuai.</p>
        </div>
      `;
    }
    return;
  }

  // Remove existing load more container if appending
  const oldLoadMore = document.getElementById('loadMoreCardsContainer');
  if (oldLoadMore) oldLoadMore.remove();

  const startIdx = append ? Math.max(0, followupState.renderLimit - 24) : 0;
  const currentSlice = list.slice(startIdx, followupState.renderLimit);

  let htmlChunk = currentSlice.map((c, i) => renderSingleCustomerCardHtml(c, startIdx + i + 1)).join('');

  if (append) {
    grid.insertAdjacentHTML('beforeend', htmlChunk);
  } else {
    grid.innerHTML = htmlChunk;
  }

  // Add Load More trigger if there are remaining cards
  if (list.length > followupState.renderLimit) {
    const remaining = list.length - followupState.renderLimit;
    const loadMoreHtml = `
      <div class="load-more-container" id="loadMoreCardsContainer">
        <button type="button" class="btn-load-more-fu" onclick="loadMoreCards()">
          <i class="fa-solid fa-angles-down"></i> Tampilkan 24 Customer Berikutnya (Tersisa ${remaining})
        </button>
      </div>
    `;
    grid.insertAdjacentHTML('beforeend', loadMoreHtml);

    // Setup auto-load on scroll via IntersectionObserver
    initAutoScrollObserver();
  }
}

let autoScrollObserver = null;
function initAutoScrollObserver() {
  const sentinel = document.getElementById('loadMoreCardsContainer');
  if (!sentinel) return;

  if (autoScrollObserver) {
    autoScrollObserver.disconnect();
  }

  autoScrollObserver = new IntersectionObserver((entries) => {
    if (entries[0] && entries[0].isIntersecting) {
      loadMoreCards();
    }
  }, { rootMargin: '250px' });

  autoScrollObserver.observe(sentinel);
}

function loadMoreCards() {
  if (followupState.filteredList.length <= followupState.renderLimit) return;
  followupState.renderLimit += 24;
  renderCustomerCardsView(followupState.filteredList, true);
}

function showToastCopy(text) {
  if (typeof showCustomAlert === 'function') {
    showCustomAlert('Tersalin!', `Nomor ${text} telah disalin ke clipboard.`, 'info');
  }
}

function applyQuickNote(customerId, text) {
  const input = document.getElementById(`reasonFu_${customerId}`);
  if (!input) return;

  const currentVal = input.value.trim();
  if (!currentVal) {
    input.value = text;
  } else if (!currentVal.toLowerCase().includes(text.toLowerCase())) {
    input.value = `${currentVal}, ${text}`;
  }

  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (c) {
    c.reason_followup = input.value;
  }

  const btnClear = document.getElementById(`btnClearNote_${customerId}`);
  if (btnClear) {
    btnClear.style.display = input.value.trim() ? 'flex' : 'none';
  }
}

function clearQuickNote(customerId) {
  const input = document.getElementById(`reasonFu_${customerId}`);
  if (input) {
    input.value = '';
  }

  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (c) {
    c.reason_followup = '';
    c.notes = '';
  }

  const btnClear = document.getElementById(`btnClearNote_${customerId}`);
  if (btnClear) {
    btnClear.style.display = 'none';
  }
}

function renderCustomerTableView(list) {
  const tbody = document.getElementById('followupTableTbody');
  if (!tbody) return;

  if (list.length === 0) {
    if (followupState.customers.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center; padding:60px 20px; color:#64748b;">
            <i class="fa-solid fa-user-clock" style="font-size:36px; margin-bottom:12px; color:#93c5fd;"></i><br>
            <strong style="color:#0f172a; font-size:15px;">Belum Ada Database Prospek yang Ditugaskan</strong>
            <p style="font-size:12px; color:#64748b; margin-top:4px;">Supervisor (SPV) belum membagikan tugas follow-up database ke akun Anda.</p>
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center; padding:50px 20px; color:#94a3b8;">
            <i class="fa-solid fa-folder-open" style="font-size:32px; margin-bottom:8px; color:#cbd5e1;"></i><br>
            <strong style="color:#0f172a;">Tidak ada data customer yang sesuai filter</strong>
          </td>
        </tr>
      `;
    }
    return;
  }

  let html = '';
  list.forEach((c, idx) => {
    const rawName = (c.name || 'Customer').trim();
    const parts = rawName.split(/\s+/);
    let initials = parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : rawName.substring(0, 2).toUpperCase();
    const dateInfo = formatWibDate(c.followup_date);

    const isFollowedUp = (c.followup_status && c.followup_status !== 'Belum Dihubungi') || Boolean(c.followup_date);

    const isConnYes = isFollowedUp && (c.connected === 'TRUE' || c.connected === 'IYA');
    const isConnNo = isFollowedUp && (c.connected === 'FALSE' || c.connected === 'TIDAK');

    const isContYes = isFollowedUp && (c.contacted === 'TRUE' || c.contacted === 'IYA');
    const isContNo = isFollowedUp && (c.contacted === 'FALSE' || c.contacted === 'TIDAK');

    const isProspYes = isFollowedUp && (c.prospect === 'TRUE' || c.prospect === 'IYA');
    const isProspNo = isFollowedUp && (c.prospect === 'FALSE' || c.prospect === 'TIDAK');

    const isSpkYes = isFollowedUp && (c.spk === 'TRUE' || c.spk === 'IYA');
    const isSpkNo = isFollowedUp && (c.spk === 'FALSE' || c.spk === 'TIDAK');

    html += `
      <tr id="customerRow_${c.id}">
        <!-- 0. No. Urut -->
        <td style="text-align:center; vertical-align:middle; width:48px; background:#f8fafc;">
          <span class="fu-row-num-badge">${idx + 1}</span>
        </td>

        <!-- 1. Customer & Kontak -->
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="cust-avatar-circle" style="width:36px; height:36px; font-size:12.5px; flex-shrink:0;">${initials}</div>
            <div>
              <div style="font-weight:800; color:#0f172a; font-size:13.5px; line-height:1.2;">${c.name}</div>
              ${isFollowedUp ? `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:3px;"><span style="background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:9999px;"><i class="fa-solid fa-circle-check"></i> Sudah Follow-Up</span>${isCustomerDo(c) ? `<span style="background:#fef3c7; color:#b45309; border:1px solid #fcd34d; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:9999px;"><i class="fa-solid fa-truck"></i> Sudah DO</span>` : ''}</div>` : ''}
              ${c.district ? `<div style="font-size:10.5px; color:#64748b; margin-top:2px;"><i class="fa-solid fa-location-dot" style="font-size:9.5px;"></i> Kec. ${c.district}</div>` : ''}
            </div>
          </div>
        </td>

        <!-- 2. Unit Mobil & Usia -->
        <td>
          <div style="font-weight:900; color:#d7123a; font-size:13px;">
            <i class="fa-solid fa-crosshairs"></i> ${c.recommended_model || c.car_model}
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:3px;">
            ${c.last_car_model ? `<span class="badge-last-car" style="font-size:9.5px;">Saat ini: <strong>${c.last_car_model}</strong></span>` : ''}
            ${c.car_age ? `<span class="badge-car-age" style="font-size:9.5px;"><i class="fa-solid fa-clock"></i> ${c.car_age}</span>` : ''}
          </div>
          ${(c.alt_model_2 || c.alt_model_3) ? `
            <div style="font-size:10px; color:#64748b; margin-top:2px;">
              Alt: ${[c.alt_model_2, c.alt_model_3].filter(Boolean).join(', ')}
            </div>
          ` : ''}
        </td>

        <!-- 3. Klaster & Dealer -->
        <td>
          ${c.cluster_name ? `<div><span class="badge-cluster-pill" style="font-size:10px; margin-bottom:2px;"><i class="fa-solid fa-tag"></i> ${c.cluster_name}</span></div>` : ''}
          ${renderPriorityBadge(c.priority) ? `<div style="margin-bottom:2px;">${renderPriorityBadge(c.priority)}</div>` : ''}
          ${c.outlet_do ? `<div style="font-size:9.5px; color:#64748b;"><i class="fa-solid fa-building"></i> ${c.outlet_do}</div>` : ''}
        </td>

        <!-- 4. 4 Pertanyaan TAM Stepped -->
        <td>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
            <!-- Conn -->
            <div style="display:flex; align-items:center; justify-content:space-between; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:2px 6px;">
              <span style="font-size:10px; font-weight:700;">1.Conn:</span>
              <div class="fu-segmented-btn-group" id="tbl_group_connected_${c.id}" style="padding:1.5px;">
                <button type="button" class="fu-tog-btn ${isConnYes ? 'active-yes' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'connected', 'TRUE')">Ya</button>
                <button type="button" class="fu-tog-btn ${isConnNo ? 'active-no' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'connected', 'FALSE')">Tidak</button>
              </div>
            </div>
            <!-- Cont -->
            <div style="display:flex; align-items:center; justify-content:space-between; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:2px 6px;">
              <span style="font-size:10px; font-weight:700;">2.Cont:</span>
              <div class="fu-segmented-btn-group" id="tbl_group_contacted_${c.id}" style="padding:1.5px;">
                <button type="button" class="fu-tog-btn ${isContYes ? 'active-yes' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'contacted', 'TRUE')">Ya</button>
                <button type="button" class="fu-tog-btn ${isContNo ? 'active-no' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'contacted', 'FALSE')">Tidak</button>
              </div>
            </div>
            <!-- Prosp -->
            <div style="display:flex; align-items:center; justify-content:space-between; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:2px 6px;">
              <span style="font-size:10px; font-weight:700;">3.Prosp:</span>
              <div class="fu-segmented-btn-group" id="tbl_group_prospect_${c.id}" style="padding:1.5px;">
                <button type="button" class="fu-tog-btn ${isProspYes ? 'active-yes' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'prospect', 'TRUE')">Ya</button>
                <button type="button" class="fu-tog-btn ${isProspNo ? 'active-no' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'prospect', 'FALSE')">Tidak</button>
              </div>
            </div>
            <!-- SPK -->
            <div style="display:flex; align-items:center; justify-content:space-between; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:2px 6px;">
              <span style="font-size:10px; font-weight:800; color:#d7123a;">4.SPK:</span>
              <div class="fu-segmented-btn-group" id="tbl_group_spk_${c.id}" style="padding:1.5px;">
                <button type="button" class="fu-tog-btn ${isSpkYes ? 'active-yes' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'spk', 'TRUE')">Ya</button>
                <button type="button" class="fu-tog-btn ${isSpkNo ? 'active-no' : ''}" style="padding:2px 6px; font-size:9px;" onclick="setFuToggle(${c.id}, 'spk', 'FALSE')">Tidak</button>
              </div>
            </div>
          </div>
        </td>

        <!-- 5. Remarks & Status FU -->
        <td>
          <select id="tbl_remarks_${c.id}" class="form-control" style="font-size:11px; font-weight:700; padding:4px 6px; border-radius:6px; margin-bottom:4px;" onchange="handleRemarksChange(${c.id}, this.value)">
            <option value="">-- Remarks --</option>
            <option value="Customer janjian" ${c.remarks === 'Customer janjian' ? 'selected' : ''}>Customer janjian</option>
            <option value="Customer menolak" ${c.remarks === 'Customer menolak' ? 'selected' : ''}>Customer menolak</option>
            <option value="Menunggu respon" ${(c.remarks === 'Menunggu respon' || c.remarks === 'Customer pending') ? 'selected' : ''}>Menunggu respon</option>
            <option value="Customer pending" style="display:none;" ${c.remarks === 'Customer pending' ? 'selected' : ''}>Customer pending</option>
            <option value="Customer tertarik" ${c.remarks === 'Customer tertarik' ? 'selected' : ''}>Customer tertarik</option>
            <option value="Customer tidak aktif" ${c.remarks === 'Customer tidak aktif' ? 'selected' : ''}>Customer tidak aktif</option>
            <option value="Customer tidak diangkat" ${c.remarks === 'Customer tidak diangkat' ? 'selected' : ''}>Customer tidak diangkat</option>
            <option value="SPK berhasil" ${c.remarks === 'SPK berhasil' ? 'selected' : ''}>SPK berhasil</option>
          </select>
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:10px; color:#64748b;">
            <span>FU: <strong id="tbl_status_txt_${c.id}" style="color:${c.sales_fu_status === 'Closed' ? '#ef4444' : '#2563eb'};">${c.sales_fu_status || 'Open'}</strong></span>
            <span>${dateInfo.isRecorded ? dateInfo.formatted : '-'}</span>
          </div>
        </td>

        <!-- 6. Aksi -->
        <td style="text-align:right;">
          <div style="display:flex; justify-content:flex-end; gap:4px;">
            <button id="btnSaveFu_${c.id}" class="btn-fu btn-fu-emerald" style="padding:6px 9px; font-size:11px; border-radius:8px; background:linear-gradient(135deg, #10b981 0%, #059669 100%); color:#fff; border:none;" onclick="saveSalesFuManual(${c.id})" title="Simpan Data Follow-Up">
              <i class="fa-solid fa-floppy-disk"></i> Simpan
            </button>
            <button class="btn-fu btn-fu-emerald" style="padding:6px 10px; font-size:11px; border-radius:8px;" onclick="openWhatsAppModal(${c.id})" title="Chat WA">
              <i class="fa-brands fa-whatsapp"></i> WA
            </button>
            <button class="btn-fu btn-fu-secondary" style="padding:6px 8px; font-size:11px; border-radius:8px;" onclick="openSalesCustomerDetailModal(${c.id})" title="Detail Prospek">
              <i class="fa-solid fa-circle-info"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}

function setTableRemarks(customerId, remarks) {
  handleRemarksChange(customerId, remarks);
}

// -------------------------------------------------------------
// INTERACTIVE TAM FOLLOW-UP ACTIONS & AUTO-SAVE WITH SMART CASCADING
// -------------------------------------------------------------
function updateToggleButtonsUI(customerId, field, value) {
  // Update card group
  const group = document.getElementById(`group_${field}_${customerId}`);
  if (group) {
    const btns = group.querySelectorAll('.fu-tog-btn');
    if (btns.length >= 2) {
      btns[0].classList.remove('active-yes');
      btns[1].classList.remove('active-no');
      if (value === 'TRUE' || value === 'IYA') {
        btns[0].classList.add('active-yes');
      } else if (value === 'FALSE' || value === 'TIDAK') {
        btns[1].classList.add('active-no');
      }
    }
  }

  // Update table group
  const tblGroup = document.getElementById(`tbl_group_${field}_${customerId}`);
  if (tblGroup) {
    const btns = tblGroup.querySelectorAll('.fu-tog-btn');
    if (btns.length >= 2) {
      btns[0].classList.remove('active-yes');
      btns[1].classList.remove('active-no');
      if (value === 'TRUE' || value === 'IYA') {
        btns[0].classList.add('active-yes');
      } else if (value === 'FALSE' || value === 'TIDAK') {
        btns[1].classList.add('active-no');
      }
    }
  }
}

function handleReasonInput(customerId, value) {
  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (c) {
    c.reason_followup = value;
  }
  const btnClear = document.getElementById(`btnClearNote_${customerId}`);
  if (btnClear) {
    btnClear.style.display = value.trim() ? 'flex' : 'none';
  }
}

// -------------------------------------------------------------
// OTOMATISASI REMARKS & STATUS CASCADING
// -------------------------------------------------------------
function handleRemarksChange(customerId, value) {
  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (!c) return;
  c.remarks = value;

  // Sync DOM Selects (Card View & Table View)
  const selCard = document.getElementById(`remarks_${customerId}`);
  if (selCard && selCard.value !== value) selCard.value = value;
  const selTbl = document.getElementById(`tbl_remarks_${customerId}`);
  if (selTbl && selTbl.value !== value) selTbl.value = value;

  // Pilihan tombol Iya / Tidak (connected, contacted, prospect, spk)
  // TIDAK DIUBAH saat user memilih remarks, tetap sesuai pilihan manual user.
}

function handleStatusChange(customerId, value) {
  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (c) {
    c.sales_fu_status = value;
    const tblStatusTxt = document.getElementById(`tbl_status_txt_${customerId}`);
    if (tblStatusTxt) {
      tblStatusTxt.textContent = value;
      tblStatusTxt.style.color = value === 'Closed' ? '#ef4444' : '#2563eb';
    }
  }
}

// -------------------------------------------------------------
// OTOMATISASI REMARKS SAAT TOMBOL TAM 4-PILAR DIKLIK
// -------------------------------------------------------------
function setFuToggle(customerId, field, value) {
  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (!c) return;

  c[field] = value;

  // SMART AUTOMATIC CASCADING LOGIC:
  if (field === 'connected' && value === 'FALSE') {
    // 1. Kalo connected TIDAK -> otomatis remarks 'Customer tidak aktif'
    c.contacted = 'FALSE';
    c.prospect = 'FALSE';
    c.spk = 'FALSE';
    c.remarks = 'Customer tidak aktif';
  } else if (field === 'connected' && value === 'TRUE') {
    // Kalo connected IYA -> jika sebelumnya tidak aktif, ubah ke Menunggu respon
    if (!c.remarks || c.remarks === 'Customer tidak aktif') {
      c.remarks = 'Menunggu respon';
    }
  } else if (field === 'contacted' && value === 'FALSE') {
    // 2. Kalo contacted TIDAK -> otomatis remarks 'Customer tidak diangkat'
    c.prospect = 'FALSE';
    c.spk = 'FALSE';
    c.remarks = 'Customer tidak diangkat';
  } else if (field === 'contacted' && value === 'TRUE') {
    // Kalo contacted IYA -> otomatis connected IYA & remarks 'Menunggu respon'
    c.connected = 'TRUE';
    if (!c.remarks || c.remarks === 'Customer tidak aktif' || c.remarks === 'Customer tidak diangkat') {
      c.remarks = 'Menunggu respon';
    }
  } else if (field === 'prospect' && value === 'TRUE') {
    // 3. Kalo prospect IYA -> otomatis connected, contacted & remarks 'Customer tertarik'
    c.connected = 'TRUE';
    c.contacted = 'TRUE';
    c.remarks = 'Customer tertarik';
    c.sales_fu_status = 'Open';
  } else if (field === 'prospect' && value === 'FALSE') {
    // Kalo prospect TIDAK -> spk FALSE & jika sebelumnya tertarik, ubah ke menolak
    c.spk = 'FALSE';
    if (c.remarks === 'Customer tertarik' || c.remarks === 'SPK berhasil') {
      c.remarks = 'Customer menolak';
    }
  } else if (field === 'spk' && value === 'TRUE') {
    // 4. Kalo SPK IYA -> otomatis closing deal, remarks 'SPK berhasil', status Closed
    c.connected = 'TRUE';
    c.contacted = 'TRUE';
    c.prospect = 'TRUE';
    c.remarks = 'SPK berhasil';
    c.sales_fu_status = 'Closed';
  } else if (field === 'spk' && value === 'FALSE') {
    // Kalo SPK TIDAK -> jika sebelumnya SPK berhasil, kembalikan ke tertarik / Menunggu respon & status Open
    if (c.remarks === 'SPK berhasil') {
      c.remarks = (c.prospect === 'TRUE') ? 'Customer tertarik' : 'Menunggu respon';
      c.sales_fu_status = 'Open';
    }
  }

  // Update DOM Selects (Card View & Table View)
  const selRemarks = document.getElementById(`remarks_${customerId}`);
  if (selRemarks && c.remarks) selRemarks.value = c.remarks;
  const selTblRemarks = document.getElementById(`tbl_remarks_${customerId}`);
  if (selTblRemarks && c.remarks) selTblRemarks.value = c.remarks;

  const selStatus = document.getElementById(`salesFuStatus_${customerId}`);
  if (selStatus && c.sales_fu_status) selStatus.value = c.sales_fu_status;
  const tblStatusTxt = document.getElementById(`tbl_status_txt_${customerId}`);
  if (tblStatusTxt && c.sales_fu_status) {
    tblStatusTxt.textContent = c.sales_fu_status;
    tblStatusTxt.style.color = c.sales_fu_status === 'Closed' ? '#ef4444' : '#2563eb';
  }

  // Update seluruh 4 segmented button UI secara realtime
  ['connected', 'contacted', 'prospect', 'spk'].forEach(f => {
    updateToggleButtonsUI(customerId, f, c[f]);
  });
}

async function saveSalesFuManual(customerId) {
  const saveBtn = document.getElementById(`btnSaveFu_${customerId}`);
  const origHtml = saveBtn ? saveBtn.innerHTML : '<i class="fa-solid fa-floppy-disk"></i> Simpan';

  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Menyimpan...';
  }

  try {
    await sendSaveSalesFu(customerId, true);
    if (saveBtn) {
      saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Tersimpan!';
      saveBtn.style.background = 'linear-gradient(135deg, #059669 0%, #10b981 100%)';
      setTimeout(() => {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = origHtml;
          saveBtn.style.background = '';
        }
      }, 1500);
    }
  } catch (e) {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = origHtml;
    }
  }
}

async function sendSaveSalesFu(customerId, showAlert = true) {
  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (!c) return;

  const remarks = document.getElementById(`remarks_${customerId}`)?.value ?? (c.remarks || '');
  const salesFuStatus = document.getElementById(`salesFuStatus_${customerId}`)?.value ?? (c.sales_fu_status || 'Open');
  const reasonFu = document.getElementById(`reasonFu_${customerId}`)?.value ?? (c.reason_followup || '');

  c.remarks = remarks;
  c.sales_fu_status = salesFuStatus;
  c.reason_followup = reasonFu;

  const payload = {
    id: customerId,
    sales_id: followupState.salesInfo ? followupState.salesInfo.id : null,
    sales_name: followupState.salesInfo ? followupState.salesInfo.name : '',
    connected: c.connected || '',
    contacted: c.contacted || '',
    prospect: c.prospect || '',
    spk: c.spk || '',
    remarks: remarks,
    sales_fu_status: salesFuStatus,
    reason_followup: reasonFu
  };

  try {
    const res = await fetch('../api/api_followup.php?action=save_sales_followup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data && data.success) {
      c.followup_date = data.followup_date;
      c.followup_status = data.status || c.followup_status;
      c.sales_fu_status = data.sales_fu_status || c.sales_fu_status;

      // Update date badge with Indonesian WIB format
      const badge = document.getElementById(`fuDateBadge_${customerId}`);
      if (badge) {
        const dateInfo = formatWibDate(data.followup_date);
        badge.textContent = dateInfo.text;
        badge.className = 'fu-date-badge recorded';
      }

      // Update card status pill
      const statusPill = document.getElementById(`custCardStatusPill_${customerId}`);
      if (statusPill) {
        let badgeHtml = '';
        if (c.followup_status === 'Deal / Selesai') {
          badgeHtml = `<span class="badge-status-pill deal" style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-trophy"></i> Deal</span>`;
        } else if (c.followup_status === 'Tertarik / Jadwal Servis') {
          badgeHtml = `<span class="badge-status-pill interested" style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-thumbs-up"></i> Tertarik</span>`;
        } else if (c.followup_status === 'Menunggu Respon') {
          badgeHtml = `<span class="badge-status-pill waiting" style="background:#fef3c7; color:#b45309; border:1px solid #fde68a; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-clock"></i> Respon</span>`;
        } else if (c.followup_status === 'Tidak Tertarik') {
          badgeHtml = `<span class="badge-status-pill" style="background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-ban"></i> Menolak</span>`;
        }
        statusPill.innerHTML = badgeHtml;
      }

      // Update Hero KPI stats and live filter badges
      updateHeroStats();

      // Save active customer ID into sessionStorage
      sessionStorage.setItem('last_active_fu_customer_id', customerId);

      // Pulse card highlight
      const card = document.getElementById(`customerCard_${customerId}`);
      if (card) {
        card.classList.remove('card-just-followed-up');
        void card.offsetWidth;
        card.classList.add('card-just-followed-up');
        setTimeout(() => card.classList.remove('card-just-followed-up'), 5000);
      }

      // If user is currently filtering by "Belum Di-Follow Up", smooth fade out card so it moves over to "Sudah Di-Follow Up"
      if (followupState.activeStatus === 'belum_fu' || followupState.activeStatus === 'Belum Dihubungi') {
        if (card) {
          card.style.transition = 'all 0.35s ease';
          card.style.opacity = '0';
          card.style.transform = 'scale(0.95)';
          setTimeout(() => {
            renderCustomerCards(true);
          }, 380);
        } else {
          renderCustomerCards(true);
        }
      }

      // Quick toast notification on manual save
      if (showAlert && typeof showCustomAlert === 'function') {
        showCustomAlert('Data Berhasil Disimpan!', `Hasil follow-up untuk ${c.name} telah disimpan ke database (Status: ${c.followup_status}). Waktu: ${formatWibDate(data.followup_date).formatted}`, 'success');
      }
    }
  } catch (e) {
    console.error('Error saving sales FU:', e);
    if (showAlert && typeof showCustomAlert === 'function') {
      showCustomAlert('Gagal Menyimpan', 'Terjadi kesalahan koneksi saat menyimpan follow up.', 'error');
    }
  }
}

// -------------------------------------------------------------
// SALES CUSTOMER DETAIL MODAL
// -------------------------------------------------------------
function openSalesCustomerDetailModal(customerId) {
  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (!c) {
    console.error('Sales customer not found for id', customerId);
    return;
  }

  document.getElementById('modalSalesCustDetail')?.remove();

  const html = `
    <div class="modal-overlay" id="modalSalesCustDetail" onclick="closeSalesCustDetailModal()">
      <div class="modal-content" style="max-width:540px; border-radius:var(--fu-radius-lg, 16px); padding:16px 18px;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:12px; margin-bottom:14px;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; color:#1d4ed8; font-size:10px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:3px;">
              <i class="fa-solid fa-id-badge"></i> Data Lengkap Pelanggan
            </div>
            <h3 style="font-size:17px; font-weight:900; color:#0d1b3e; margin:0;" id="scdName">-</h3>
          </div>
          <button class="btn-close-modal" onclick="closeSalesCustDetailModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div id="scdModalBody"></div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);

  document.getElementById('scdName').textContent = c.name;
  const body = document.getElementById('scdModalBody');
  body.innerHTML = `
    <div style="background:linear-gradient(135deg, #0d1b3e 0%, #16305f 100%); color:#fff; border-radius:12px; padding:14px; margin-bottom:14px;">
      <div style="font-size:11px; color:#93c5fd; font-weight:700; text-transform:uppercase;">Target Rekomendasi Upgrade TAM:</div>
      <div style="font-size:17px; font-weight:900; color:#fff; margin-top:2px;"><i class="fa-solid fa-car"></i> ${c.recommended_model || c.car_model}</div>
      ${(c.alt_model_2 || c.alt_model_3) ? `
        <div style="font-size:11.5px; color:#cbd5e1; margin-top:4px;">
          Alternatif: <strong>${[c.alt_model_2, c.alt_model_3].filter(Boolean).join(' • ')}</strong>
        </div>
      ` : ''}
    </div>

    <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:12px; padding:12px; font-size:12px; color:#334155; margin-bottom:14px; display:flex; flex-direction:column; gap:6px;">
      <div style="display:flex; justify-content:space-between;">
        <span>Kendaraan Saat Ini:</span>
        <strong style="color:#0f172a;">${c.last_car_model || '-'} ${c.car_age ? `(${c.car_age})` : ''}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span>Nomor Rangka (VIN):</span>
        <strong style="font-family:monospace; color:#0f172a;">${c.vin || '-'}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span>Outlet DO Pembelian:</span>
        <strong>${c.outlet_do || 'TUNAS TOYOTA KIARA CONDONG'}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span>Kepatuhan Servis:</span>
        <strong style="color:#059669;">${c.service_compliance || '0%'}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span>Klaster Profil:</span>
        <strong style="color:#1d4ed8;">${c.cluster_name || '-'}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span>Kecamatan:</span>
        <strong>${c.district ? `Kec. ${c.district}` : '-'}</strong>
      </div>
    </div>

    <div style="display:flex; gap:8px;">
      <button class="btn-wa-action" style="flex:1; padding:11px;" onclick="closeSalesCustDetailModal(); openWhatsAppModal(${c.id});">
        <i class="fa-brands fa-whatsapp"></i> Chat WhatsApp
      </button>
      <a href="tel:${c.phone}" class="btn-sub" style="padding:11px 16px; border-radius:10px; background:#f1f5f9; color:#0f172a; text-decoration:none; display:flex; align-items:center; justify-content:center;">
        <i class="fa-solid fa-phone" style="color:#10b981;"></i>
      </a>
      <button class="btn-sub" style="padding:11px 16px; border-radius:10px; background:#f1f5f9; font-weight:700;" onclick="closeSalesCustDetailModal()">
        Tutup
      </button>
    </div>
  `;

  const modal = document.getElementById('modalSalesCustDetail');
  if (modal) {
    modal.classList.add('active', 'show');
    modal.style.display = 'flex';
  }
}

function closeSalesCustDetailModal() {
  const modal = document.getElementById('modalSalesCustDetail');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

function closeWhatsAppModal() {
  const modal = document.getElementById('modalWhatsAppFollowup');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

// -------------------------------------------------------------
// WHATSAPP SEND MODAL WITH LIVE CHAT PREVIEW & VARIABLE CHIPS
// -------------------------------------------------------------
let activeCustomerForWA = null;

async function openWhatsAppModal(customerId) {
  const cust = followupState.customers.find(c => c.id === customerId);
  if (!cust) return;
  activeCustomerForWA = cust;

  // Always recreate with fresh template chips & sales identity
  document.getElementById('modalWhatsAppFollowup')?.remove();
  if (true) {
    const modalHtml = `
      <div class="modal-overlay" id="modalWhatsAppFollowup" onclick="closeWhatsAppModal()">
        <div class="modal-content" style="max-width:540px; border-radius:var(--fu-radius-lg, 16px); padding:16px 18px;" onclick="event.stopPropagation()">
          <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:10px; margin-bottom:10px;">
            <h3 style="display:flex; align-items:center; gap:8px; color:#059669; font-size:15px; font-weight:800; margin:0;">
              <i class="fa-brands fa-whatsapp" style="font-size:20px;"></i> Follow Up WhatsApp Customer
            </h3>
            <button class="btn-close-modal" onclick="closeWhatsAppModal()"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <!-- Customer Banner Header -->
          <div style="background:linear-gradient(135deg, #0d1b3e 0%, #16305f 100%); color:#fff; border-radius:12px; padding:10px 14px; margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px;">
              <strong style="font-size:14px;" id="waCustName">-</strong>
              <span style="font-family:monospace; color:#6ee7b7; font-weight:800; font-size:12.5px;" id="waCustPhone">-</span>
            </div>
            <div style="font-size:11.5px; color:rgba(255,255,255,0.9); margin-top:4px;" id="waCustCar">-</div>
          </div>

          <!-- Template Selector Header with Custom Template Buttons -->
          <div class="form-group" style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; flex-wrap:wrap; gap:4px;">
              <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin:0;">Pilih Template WhatsApp:</label>
              <div style="display:flex; align-items:center; gap:5px;">
                <button type="button" class="btn-fu btn-fu-secondary" style="padding:2px 8px; font-size:10.5px; border-radius:6px; background:#f0fdf4; color:#15803d; border:1px solid #86efac;" onclick="openCustomTemplateModal()" title="Buat template baru dan simpan ke database">
                  <i class="fa-solid fa-plus"></i> + Template Kustom
                </button>
                <button type="button" class="btn-fu btn-fu-secondary" style="padding:2px 8px; font-size:10.5px; border-radius:6px;" onclick="openTemplateManagerModalSales()" title="Lihat & kelola daftar template kustom">
                  <i class="fa-solid fa-sliders"></i> Kelola
                </button>
              </div>
            </div>
            <select class="form-control" id="waTemplateSelect" style="font-size:12px; font-weight:600; border-radius:8px; padding:6px 10px;" onchange="handleTemplateSelectChange(this.value)">
            </select>
          </div>

          <!-- Variable Chips Quick Insert Bar -->
          <div style="margin-bottom:8px;">
            <div style="font-size:10.5px; font-weight:700; color:#64748b; margin-bottom:3px;">Klik tag untuk menyisipkan variabel otomatis:</div>
            <div style="display:flex; flex-wrap:wrap; gap:3px;">
              <button type="button" class="variable-chip-btn" style="background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; font-weight:800;" onclick="insertVariableToWA('{nama_sales}')">{nama_sales}</button>
              <button type="button" class="variable-chip-btn" onclick="insertVariableToWA('{nama_customer}')">{nama_customer}</button>
              <button type="button" class="variable-chip-btn" style="background:#ecfdf5; color:#047857; border-color:#a7f3d0; font-weight:800;" onclick="insertVariableToWA('{mobil_saat_ini}')" title="Mobil yang dimiliki customer saat ini (cth: Avanza)">{mobil_saat_ini}</button>
              <button type="button" class="variable-chip-btn" style="background:#fff1f2; color:#be123c; border-color:#fecdd3; font-weight:800;" onclick="insertVariableToWA('{model_rekomendasi}')" title="Target upgrade TAM (cth: Hilux / Rush)">{model_rekomendasi}</button>
              <button type="button" class="variable-chip-btn" onclick="insertVariableToWA('{usia_kendaraan}')">{usia_kendaraan}</button>
              <button type="button" class="variable-chip-btn" onclick="insertVariableToWA('{kecamatan}')">{kecamatan}</button>
              <button type="button" class="variable-chip-btn" onclick="insertVariableToWA('{dealer}')">{dealer}</button>
            </div>
          </div>

          <!-- Live WhatsApp Bubble Preview -->
          <div class="wa-chat-preview" style="max-height:110px; overflow-y:auto; padding:8px 12px; margin:6px 0;">
            <div class="wa-bubble-sent" id="waLiveBubble" style="font-size:11.5px; line-height:1.45; padding:6px 10px;">-</div>
          </div>

          <!-- Message Textarea with Save As Template Action -->
          <div class="form-group" style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
              <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin:0;">Edit Isi Pesan WhatsApp:</label>
              <button type="button" style="background:transparent; border:none; color:#2563eb; font-size:10.5px; font-weight:800; cursor:pointer; padding:0; display:inline-flex; align-items:center; gap:4px;" onclick="saveCurrentMessageAsTemplate()" title="Simpan teks yang sedang diedit ini sebagai template kustom baru">
                <i class="fa-solid fa-floppy-disk"></i> Simpan Jadi Template Baru
              </button>
            </div>
            <textarea class="form-control" id="waMessageText" rows="3" style="font-size:12px; line-height:1.4; font-family:inherit; border-radius:8px; min-height:60px; max-height:130px; padding:6px 10px;" oninput="updateLiveBubble(this.value)"></textarea>
          </div>

          <!-- Next Follow-up Status -->
          <div class="form-group" style="margin-bottom:12px;">
            <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin-bottom:3px; display:block;">Perbarui Status Setelah Kirim:</label>
            <select class="form-control" id="waNextStatus" style="font-size:12px; font-weight:700; border-radius:8px; padding:6px 10px;">
              <option value="Menunggu Respon" selected>Menunggu Respon</option>
              <option value="Tertarik / Jadwal Servis">Tertarik / Jadwal Servis</option>
              <option value="Deal / Selesai">Deal / Selesai</option>
            </select>
          </div>

          <button class="btn-wa-action" style="padding:11px 16px; font-size:13px; border-radius:10px;" onclick="executeSendWhatsApp()">
            <i class="fa-brands fa-whatsapp" style="font-size:18px;"></i> Buka WhatsApp &amp; Kirim Sekarang
          </button>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
  }

  // Populate Customer Data into Modal with clear Distinction between Mobil Saat Ini & Target Upgrade
  document.getElementById('waCustName').textContent = cust.name;
  document.getElementById('waCustPhone').textContent = `+${cust.phone}`;

  const lastCarClean = (cust.last_car_model && cust.last_car_model !== '-' && cust.last_car_model !== 'NO DATA') ? cust.last_car_model : '';
  const targetCarClean = cust.recommended_model || cust.car_model || '-';

  document.getElementById('waCustCar').innerHTML = `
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

  // Render dropdown with persistent last used template selection
  const lastTmplId = localStorage.getItem('sft_last_template_id');
  const activeTmplId = renderTemplateDropdownOptions(lastTmplId);

  applyWhatsAppTemplate(activeTmplId);
  const modalWA = document.getElementById('modalWhatsAppFollowup');
  if (modalWA) {
    modalWA.classList.add('active');
    modalWA.classList.add('show');
    modalWA.style.display = 'flex';
  }
}

/**
 * Render template dropdown options grouped by Standard vs Custom
 * Returns the effective selected template ID
 */
function renderTemplateDropdownOptions(preferredId = null) {
  const tmplSelect = document.getElementById('waTemplateSelect');
  if (!tmplSelect) return null;

  tmplSelect.innerHTML = '';

  const allTemplates = followupState.templates || [];
  const isDefault = t => (t.is_default == 1 || t.is_default === '1' || t.is_default === true);
  const defaultTemplates = allTemplates.filter(t => isDefault(t));
  const customTemplates = allTemplates.filter(t => !isDefault(t));

  // Determine which template to select
  let selectedId = preferredId;
  const exists = allTemplates.some(t => String(t.id) === String(selectedId));
  if (!exists) {
    const def = defaultTemplates[0] || allTemplates[0];
    selectedId = def ? def.id : null;
  }

  // 1. Group: Template Standar Toyota
  if (defaultTemplates.length > 0) {
    const groupStd = document.createElement('optgroup');
    groupStd.label = 'Template Standar Toyota';
    defaultTemplates.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.title;
      if (String(t.id) === String(selectedId)) opt.selected = true;
      groupStd.appendChild(opt);
    });
    tmplSelect.appendChild(groupStd);
  }

  // 2. Group: Template Kustom Sales
  if (customTemplates.length > 0) {
    const groupCust = document.createElement('optgroup');
    groupCust.label = '⭐ Template Kustom Anda';
    customTemplates.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `${t.title} ${t.created_by ? `(${t.created_by})` : ''}`;
      if (String(t.id) === String(selectedId)) opt.selected = true;
      groupCust.appendChild(opt);
    });
    tmplSelect.appendChild(groupCust);
  }

  // 3. Option to create new custom template
  const optNew = document.createElement('option');
  optNew.value = 'NEW_CUSTOM';
  optNew.textContent = '+ Buat Template Kustom Baru...';
  optNew.style.fontWeight = '800';
  optNew.style.color = '#10b981';
  tmplSelect.appendChild(optNew);

  if (selectedId) {
    tmplSelect.value = selectedId;
  }

  return selectedId;
}

function handleTemplateSelectChange(val) {
  if (val === 'NEW_CUSTOM') {
    // Open template creation modal
    openCustomTemplateModal();
    // Revert select back to previously stored
    const lastId = localStorage.getItem('sft_last_template_id');
    const tmplSelect = document.getElementById('waTemplateSelect');
    if (tmplSelect) {
      if (lastId && tmplSelect.querySelector(`option[value="${lastId}"]`)) {
        tmplSelect.value = lastId;
      } else {
        const firstOpt = tmplSelect.querySelector('option:not([value="NEW_CUSTOM"])');
        if (firstOpt) tmplSelect.value = firstOpt.value;
      }
    }
  } else {
    localStorage.setItem('sft_last_template_id', val);
    applyWhatsAppTemplate(val);
  }
}


function updateLiveBubble(text) {
  const bubble = document.getElementById('waLiveBubble');
  if (!bubble) return;
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  bubble.innerHTML = `${text}\n<div class="wa-bubble-footer"><span>${time}</span> <i class="fa-solid fa-check-double"></i></div>`;
}

function insertVariableToWA(tag) {
  const textarea = document.getElementById('waMessageText');
  if (!textarea) return;

  loadSalesProfile();
  const salesName = (followupState.salesInfo && followupState.salesInfo.name)
    ? followupState.salesInfo.name
    : (localStorage.getItem('namaSales') || 'Sales Tunas Toyota');

  const lastCarClean = (activeCustomerForWA && activeCustomerForWA.last_car_model && activeCustomerForWA.last_car_model !== '-' && activeCustomerForWA.last_car_model !== 'NO DATA')
    ? activeCustomerForWA.last_car_model
    : '';

  let insertVal = tag;
  if (tag === '{nama_sales}') insertVal = `*${salesName}*`;
  else if (tag === '{nama_customer}' && activeCustomerForWA) insertVal = `*${activeCustomerForWA.name}*`;
  else if ((tag === '{kendaraan_terakhir}' || tag === '{mobil_saat_ini}' || tag === '{tipe_mobil}') && activeCustomerForWA) {
    insertVal = lastCarClean ? `*${lastCarClean}*` : 'mobil Toyota Bpk/Ibu';
  }
  else if (tag === '{usia_kendaraan}' && activeCustomerForWA) insertVal = activeCustomerForWA.car_age || '3 Tahun';
  else if ((tag === '{model_rekomendasi}' || tag === '{target_upgrade}') && activeCustomerForWA) {
    insertVal = `*${activeCustomerForWA.recommended_model || activeCustomerForWA.car_model || 'Toyota Terbaru'}*`;
  }
  else if (tag === '{cluster}' && activeCustomerForWA) insertVal = activeCustomerForWA.cluster_name || '';
  else if (tag === '{kecamatan}' && activeCustomerForWA) insertVal = activeCustomerForWA.district || '';
  else if (tag === '{dealer}') insertVal = '*Tunas Toyota Kiara Condong*';

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  textarea.value = text.substring(0, start) + insertVal + text.substring(end);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + insertVal.length;
  updateLiveBubble(textarea.value);
}

async function applyWhatsAppTemplate(templateId) {
  if (!activeCustomerForWA) return;
  const tmpl = followupState.templates.find(t => String(t.id) === String(templateId));
  if (!tmpl) return;

  // Persist last used template id in localStorage
  localStorage.setItem('sft_last_template_id', templateId);

  loadSalesProfile();
  const salesName = (followupState.salesInfo && followupState.salesInfo.name)
    ? followupState.salesInfo.name
    : (localStorage.getItem('namaSales') || 'Sales Tunas Toyota');
  const salesId = (followupState.salesInfo && followupState.salesInfo.id)
    ? followupState.salesInfo.id
    : (parseInt(localStorage.getItem('idSales') || localStorage.getItem('salesId') || 1, 10));

  try {
    const res = await fetch('../api/api_followup.php?action=format_template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: activeCustomerForWA.id,
        template_id: tmpl.id,
        sales_id: salesId,
        sales_name: salesName
      })
    });
    const data = await res.json();
    if (data.success) {
      document.getElementById('waMessageText').value = data.formatted_text;
      updateLiveBubble(data.formatted_text);
    }
  } catch (e) {
    // Intelligent client-side fallback formatting
    const c = activeCustomerForWA;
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
      .replace(/{nama_sales}/gi, salesName)
      .replace(/{dealer}/gi, 'Tunas Toyota Kiara Condong')
      .replace(/\*{2,}/g, '*');

    document.getElementById('waMessageText').value = formatted;
    updateLiveBubble(formatted);
  }
}

// -------------------------------------------------------------
// CUSTOM TEMPLATE CREATION & PERSISTENCE ENGINE
// -------------------------------------------------------------

function saveCurrentMessageAsTemplate() {
  const currentMsg = (document.getElementById('waMessageText')?.value || '').trim();
  if (!currentMsg) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Pesan Kosong', 'Ketik isi pesan terlebih dahulu sebelum menyimpannya sebagai template.', 'warning');
    } else {
      alert('Ketik pesan terlebih dahulu');
    }
    return;
  }

  // Generalized prefilled content with placeholder variables
  let prefill = currentMsg;
  if (activeCustomerForWA) {
    if (activeCustomerForWA.name) {
      prefill = prefill.replaceAll(`*${activeCustomerForWA.name}*`, '{nama_customer}').replaceAll(activeCustomerForWA.name, '{nama_customer}');
    }
    if (activeCustomerForWA.last_car_model) {
      prefill = prefill.replaceAll(`*${activeCustomerForWA.last_car_model}*`, '{mobil_saat_ini}').replaceAll(activeCustomerForWA.last_car_model, '{mobil_saat_ini}');
    }
    if (activeCustomerForWA.recommended_model) {
      prefill = prefill.replaceAll(`*${activeCustomerForWA.recommended_model}*`, '{model_rekomendasi}').replaceAll(activeCustomerForWA.recommended_model, '{model_rekomendasi}');
    }
  }

  openCustomTemplateModal(prefill, 0, 'Template Kustom ' + new Date().toLocaleDateString('id-ID'));
}

function openCustomTemplateModal(initialContent = '', editId = 0, editTitle = '', editCategory = 'promo') {
  document.getElementById('modalCreateCustomTemplate')?.remove();

  loadSalesProfile();
  const salesName = (followupState.salesInfo && followupState.salesInfo.name)
    ? followupState.salesInfo.name
    : (localStorage.getItem('namaSales') || 'Sales');

  const defaultContent = initialContent || `Halo Bpk/Ibu *{nama_customer}*,\n\nSalam hormat dari saya *{nama_sales}* - *{dealer}* 🚗✨\n\n[Tuliskan penawaran promo / follow up spesial Bpk/Ibu di sini]\n\nBoleh saya kirimkan detail lengkapnya Bpk/Ibu? Terima kasih! 🙏`;

  const html = `
    <div class="modal-overlay active show" id="modalCreateCustomTemplate" style="display:flex !important; opacity:1 !important; visibility:visible !important; z-index:10000005 !important; position:fixed !important; top:0 !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:100vh !important; background:rgba(7,13,34,0.78) !important; backdrop-filter:blur(8px) !important; -webkit-backdrop-filter:blur(8px) !important; align-items:center !important; justify-content:center !important; padding:16px !important; box-sizing:border-box !important; pointer-events:auto !important;" onclick="closeCustomTemplateModal()">
      <div class="modal-content" style="max-width:580px; width:100% !important; border-radius:var(--fu-radius-lg, 16px) !important; padding:20px 22px !important; opacity:1 !important; transform:none !important; display:block !important; position:relative !important; z-index:10000006 !important; background:#ffffff !important; box-shadow:0 25px 50px -12px rgba(0,0,0,0.5) !important;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:flex-start;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:5px; background:#f0fdf4; color:#15803d; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px; border:1px solid #86efac;">
              <i class="fa-solid fa-star"></i> Template Kustom Pribadi
            </div>
            <h3 style="font-size:17px; font-weight:900; color:#0d1b3e; margin:0;">
              ${editId ? 'Edit Template WhatsApp' : 'Buat Template WhatsApp Kustom'}
            </h3>
          </div>
          <button type="button" class="btn-close-modal" onclick="closeCustomTemplateModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <form onsubmit="handleSaveCustomTemplate(event, ${editId})">
          <!-- Judul Template -->
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
            <div>
              <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Judul Template *</label>
              <input type="text" id="custTmplTitle" required class="fu-input" style="font-size:12px; padding:7px 10px; width:100%; box-sizing:border-box;" placeholder="Cth: Promo DP 10 Jt Veloz" value="${escapeHtml(editTitle)}">
            </div>
            <div>
              <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Kategori Template</label>
              <select id="custTmplCategory" class="fu-select" style="font-size:12px; padding:7px 10px; width:100%; box-sizing:border-box;">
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
            <div style="font-size:10.5px; font-weight:700; color:#64748b; margin-bottom:3px;">Klik tag untuk menyisipkan variabel otomatis ke template:</div>
            <div style="display:flex; flex-wrap:wrap; gap:3px;">
              <button type="button" class="variable-chip-btn" style="background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; font-weight:800;" onclick="insertTagToCustomTmpl('{nama_sales}')">{nama_sales}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToCustomTmpl('{nama_customer}')">{nama_customer}</button>
              <button type="button" class="variable-chip-btn" style="background:#ecfdf5; color:#047857; border-color:#a7f3d0; font-weight:800;" onclick="insertTagToCustomTmpl('{mobil_saat_ini}')">{mobil_saat_ini}</button>
              <button type="button" class="variable-chip-btn" style="background:#fff1f2; color:#be123c; border-color:#fecdd3; font-weight:800;" onclick="insertTagToCustomTmpl('{model_rekomendasi}')">{model_rekomendasi}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToCustomTmpl('{usia_kendaraan}')">{usia_kendaraan}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToCustomTmpl('{kecamatan}')">{kecamatan}</button>
              <button type="button" class="variable-chip-btn" onclick="insertTagToCustomTmpl('{dealer}')">{dealer}</button>
            </div>
          </div>

          <!-- Message Textarea -->
          <div class="form-group" style="margin-bottom:16px;">
            <label style="font-size:11.5px; font-weight:800; color:#0f172a; margin-bottom:4px; display:block;">Isi Pesan Template *</label>
            <textarea id="custTmplContent" required class="form-control" rows="6" style="font-size:12px; line-height:1.5; font-family:inherit; border-radius:10px; width:100%; box-sizing:border-box;" placeholder="Ketik format pesan WhatsApp...">${escapeHtml(defaultContent)}</textarea>
            <div style="font-size:11px; color:#64748b; margin-top:4px;">
              <i class="fa-solid fa-circle-info"></i> <em>Variabel di dalam kurung kurawal seperti {nama_customer} akan otomatis digantikan sesuai data prospek saat dikirim.</em>
            </div>
          </div>

          <div style="display:flex; gap:10px;">
            <button type="submit" class="btn-fu btn-fu-emerald" style="flex:1; justify-content:center; padding:11px 18px; font-size:13px; font-weight:800;">
              <i class="fa-solid fa-floppy-disk"></i> Simpan Template ke Database
            </button>
            <button type="button" class="btn-fu btn-fu-secondary" style="padding:11px 18px; font-size:13px;" onclick="closeCustomTemplateModal()">
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);
  const m = document.getElementById('modalCreateCustomTemplate');
  if (m) {
    m.classList.add('active', 'show');
    m.style.display = 'flex';
  }
}

function closeCustomTemplateModal() {
  const modal = document.getElementById('modalCreateCustomTemplate');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

function insertTagToCustomTmpl(tag) {
  const textarea = document.getElementById('custTmplContent');
  if (!textarea) return;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  textarea.value = text.substring(0, start) + tag + text.substring(end);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + tag.length;
}

async function handleSaveCustomTemplate(e, editId = 0) {
  e.preventDefault();
  const title = (document.getElementById('custTmplTitle')?.value || '').trim();
  const category = document.getElementById('custTmplCategory')?.value || 'promo';
  const content = (document.getElementById('custTmplContent')?.value || '').trim();

  if (!title || !content) {
    alert('Judul dan isi template wajib diisi');
    return;
  }

  loadSalesProfile();
  const salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;
  const salesName = (followupState.salesInfo && followupState.salesInfo.name) ? followupState.salesInfo.name : 'Sales';

  try {
    const res = await fetch('../api/api_followup.php?action=save_template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editId,
        title: title,
        category: category,
        content: content,
        sales_id: salesId,
        created_by: salesName
      })
    });
    const data = await res.json();
    if (data.success) {
      followupState.templates = data.data || [];
      const savedId = data.saved_id;

      // Close modal
      closeCustomTemplateModal();

      // Update dropdown in WhatsApp modal & select the newly saved template
      if (document.getElementById('waTemplateSelect')) {
        renderTemplateDropdownOptions(savedId);
        localStorage.setItem('sft_last_template_id', savedId);
        if (activeCustomerForWA) {
          applyWhatsAppTemplate(savedId);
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

// -------------------------------------------------------------
// TEMPLATE MANAGER MODAL (SALES VIEW)
// -------------------------------------------------------------
function openTemplateManagerModalSales() {
  document.getElementById('modalTemplateManagerSales')?.remove();

  const allTemplates = followupState.templates || [];
  const isDefaultCheck = t => (t.is_default == 1 || t.is_default === '1' || t.is_default === true);

  let cardsHtml = '';
  allTemplates.forEach(t => {
    const isCustom = !isDefaultCheck(t);
    cardsHtml += `
      <div style="background:#f8fafc; border:1.5px solid ${isCustom ? '#86efac' : '#e2e8f0'}; border-radius:12px; padding:12px 14px; margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
          <div style="display:flex; align-items:center; gap:6px;">
            <strong style="font-size:13px; color:#0f172a;">${escapeHtml(t.title)}</strong>
            <span style="font-size:10px; font-weight:800; padding:2px 7px; border-radius:9999px; ${isCustom ? 'background:#dcfce7; color:#15803d;' : 'background:#eff6ff; color:#1d4ed8;'}">
              ${isCustom ? `Kustom (${t.created_by || 'Sales'})` : 'Standar Toyota'}
            </span>
          </div>
          ${isCustom ? `
            <div style="display:flex; gap:5px;">
              <button class="btn-fu btn-fu-secondary" style="padding:3px 8px; font-size:10.5px; border-radius:6px;" onclick="closeTemplateManagerModalSales(); openCustomTemplateModal(\`${escapeJs(t.content)}\`, ${t.id}, \`${escapeJs(t.title)}\`, \`${escapeJs(t.category)}\`)">
                <i class="fa-solid fa-pen-to-square"></i> Edit
              </button>
              <button class="btn-fu btn-fu-secondary" style="padding:3px 8px; font-size:10.5px; border-radius:6px; color:#ef4444 !important; border-color:#fecaca;" onclick="handleDeleteCustomTemplate(${t.id}, \`${escapeJs(t.title)}\`)">
                <i class="fa-solid fa-trash-can"></i> Hapus
              </button>
            </div>
          ` : `
            <span style="font-size:10.5px; color:#64748b;"><i class="fa-solid fa-lock"></i> Default Sistem</span>
          `}
        </div>
        <div style="font-size:11.5px; color:#334155; white-space:pre-wrap; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px; line-height:1.5; max-height:90px; overflow-y:auto; font-family:inherit;">${escapeHtml(t.content)}</div>
      </div>
    `;
  });

  const html = `
    <div class="modal-overlay active show" id="modalTemplateManagerSales" style="display:flex !important; opacity:1 !important; visibility:visible !important; z-index:10000005 !important; position:fixed !important; top:0 !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:100vh !important; background:rgba(7,13,34,0.78) !important; backdrop-filter:blur(8px) !important; -webkit-backdrop-filter:blur(8px) !important; align-items:center !important; justify-content:center !important; padding:16px !important; box-sizing:border-box !important; pointer-events:auto !important;" onclick="closeTemplateManagerModalSales()">
      <div class="modal-content" style="max-width:620px; width:100% !important; border-radius:var(--fu-radius-lg, 16px) !important; padding:20px 22px !important; max-height:88vh; overflow-y:auto; opacity:1 !important; transform:none !important; display:block !important; position:relative !important; z-index:10000006 !important; background:#ffffff !important; box-shadow:0 25px 50px -12px rgba(0,0,0,0.5) !important;" onclick="event.stopPropagation()">
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:5px; background:#eff6ff; color:#1d4ed8; font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
              <i class="fa-solid fa-book-bookmark"></i> Message Library
            </div>
            <h3 style="font-size:17px; font-weight:900; color:#0d1b3e; margin:0;">Daftar Template Pesan WhatsApp</h3>
          </div>
          <button class="btn-close-modal" onclick="closeTemplateManagerModalSales()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <span style="font-size:12px; color:#64748b;">Total: <strong>${allTemplates.length} Template</strong></span>
          <button class="btn-fu btn-fu-emerald" style="padding:6px 12px; font-size:11.5px; border-radius:8px;" onclick="closeTemplateManagerModalSales(); openCustomTemplateModal();">
            <i class="fa-solid fa-plus"></i> + Tambah Template Baru
          </button>
        </div>

        <div style="max-height:420px; overflow-y:auto; padding-right:4px;">
          ${cardsHtml}
        </div>

        <div style="margin-top:14px; text-align:right;">
          <button class="btn-fu btn-fu-secondary" style="padding:8px 18px; font-size:12px;" onclick="closeTemplateManagerModalSales()">
            Tutup
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);
  const m = document.getElementById('modalTemplateManagerSales');
  if (m) {
    m.classList.add('active', 'show');
    m.style.display = 'flex';
  }
}

function closeTemplateManagerModalSales() {
  const modal = document.getElementById('modalTemplateManagerSales');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.style.display = 'none';
    modal.remove();
  }
}

async function handleDeleteCustomTemplate(id, title) {
  let isConfirmed = false;
  if (typeof customConfirm === 'function') {
    isConfirmed = await customConfirm(`Apakah Anda yakin ingin menghapus template "${title}"?`);
  } else {
    isConfirmed = confirm(`Hapus template "${title}"?`);
  }
  if (!isConfirmed) return;

  try {
    const res = await fetch('../api/api_followup.php?action=delete_template', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id })
    });
    const data = await res.json();
    if (data.success) {
      followupState.templates = data.data || [];

      // If deleted template was stored as last used, clear it
      if (localStorage.getItem('sft_last_template_id') == id) {
        localStorage.removeItem('sft_last_template_id');
      }

      // Re-render dropdown if open
      if (document.getElementById('waTemplateSelect')) {
        renderTemplateDropdownOptions();
      }

      // Re-render template manager list
      openTemplateManagerModalSales();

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

function updateSingleCardAfterWhatsApp(customerId, nextStatus, tamData = {}) {
  const c = followupState.customers.find(x => String(x.id) === String(customerId));
  if (!c) return;

  const nowIso = new Date().toISOString().slice(0, 19).replace('T', ' ');
  c.followup_date = nowIso;
  c.followup_status = nextStatus;

  // Set TAM 4-Pilar logically: Connected is TRUE when WA is sent, contacted & others stay blank unless explicitly provided
  c.connected = (tamData.connected !== undefined && tamData.connected !== null) ? tamData.connected : 'TRUE';
  c.contacted = (tamData.contacted !== undefined && tamData.contacted !== null) ? tamData.contacted : ((nextStatus === 'Deal / Selesai' || nextStatus === 'Tertarik / Jadwal Servis') ? 'TRUE' : '');
  c.prospect = (tamData.prospect !== undefined && tamData.prospect !== null) ? tamData.prospect : ((nextStatus === 'Deal / Selesai' || nextStatus === 'Tertarik / Jadwal Servis') ? 'TRUE' : '');
  c.spk = (tamData.spk !== undefined && tamData.spk !== null) ? tamData.spk : (nextStatus === 'Deal / Selesai' ? 'TRUE' : '');
  if (tamData.remarks) c.remarks = tamData.remarks;
  if (tamData.sales_fu_status) c.sales_fu_status = tamData.sales_fu_status;

  // 1. Update Card View in DOM
  const card = document.getElementById(`customerCard_${customerId}`);
  if (card) {
    // Update border color status class
    card.classList.remove('pending', 'deal', 'interested');
    if (nextStatus === 'Deal / Selesai') card.classList.add('deal');
    else if (nextStatus === 'Tertarik / Jadwal Servis') card.classList.add('interested');
    else if (nextStatus === 'Belum Dihubungi') card.classList.add('pending');

    // Update WIB date badge
    const dateBadge = document.getElementById(`fuDateBadge_${customerId}`);
    if (dateBadge) {
      const dateInfo = formatWibDate(nowIso);
      dateBadge.textContent = dateInfo.text;
      dateBadge.className = 'fu-date-badge recorded';
    }

    // Update status badge pill
    const statusPill = document.getElementById(`custCardStatusPill_${customerId}`);
    if (statusPill) {
      let badgeHtml = '';
      if (nextStatus === 'Deal / Selesai') {
        badgeHtml = `<span class="badge-status-pill deal" style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-trophy"></i> Deal</span>`;
      } else if (nextStatus === 'Tertarik / Jadwal Servis') {
        badgeHtml = `<span class="badge-status-pill interested" style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-thumbs-up"></i> Tertarik</span>`;
      } else if (nextStatus === 'Menunggu Respon') {
        badgeHtml = `<span class="badge-status-pill waiting" style="background:#fef3c7; color:#b45309; border:1px solid #fde68a; font-size:9.5px; font-weight:800; padding:2px 7px; border-radius:9999px;"><i class="fa-solid fa-clock"></i> Respon</span>`;
      }
      statusPill.innerHTML = badgeHtml;
    }

    // Update remarks and status dropdown in card
    const selRemarks = document.getElementById(`remarks_${customerId}`);
    if (selRemarks && c.remarks) selRemarks.value = c.remarks;
    const selStatus = document.getElementById(`salesFuStatus_${customerId}`);
    if (selStatus && c.sales_fu_status) selStatus.value = c.sales_fu_status;

    // Update TAM 4-pilar toggle buttons in card
    ['connected', 'contacted', 'prospect', 'spk'].forEach(f => {
      updateToggleButtonsUI(customerId, f, c[f]);
    });

    // Add Highlight Pulse & smooth scroll
    card.classList.remove('card-just-followed-up');
    void card.offsetWidth; // trigger reflow
    card.classList.add('card-just-followed-up');

    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    setTimeout(() => {
      card.classList.remove('card-just-followed-up');
    }, 6000);
  }

  // 2. Update Table View (if active)
  const row = document.getElementById(`customerRow_${customerId}`);
  if (row) {
    const selTblRemarks = document.getElementById(`tbl_remarks_${customerId}`);
    if (selTblRemarks && c.remarks) selTblRemarks.value = c.remarks;
    const tblStatusTxt = document.getElementById(`tbl_status_txt_${customerId}`);
    if (tblStatusTxt && c.sales_fu_status) {
      tblStatusTxt.textContent = c.sales_fu_status;
      tblStatusTxt.style.color = c.sales_fu_status === 'Closed' ? '#ef4444' : '#2563eb';
    }
    ['connected', 'contacted', 'prospect', 'spk'].forEach(f => {
      updateToggleButtonsUI(customerId, f, c[f]);
    });
    row.classList.remove('card-just-followed-up');
    void row.offsetWidth;
    row.classList.add('card-just-followed-up');
    row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => {
      row.classList.remove('card-just-followed-up');
    }, 6000);
  }

  // Update Hero KPI stats
  updateHeroStats();
}

async function executeSendWhatsApp() {
  if (!activeCustomerForWA) return;
  const message = document.getElementById('waMessageText').value;
  const nextStatus = document.getElementById('waNextStatus').value;
  const customerId = activeCustomerForWA.id;
  const customerName = activeCustomerForWA.name;

  const cleanPhone = activeCustomerForWA.phone.replace(/[^0-9]/g, '');
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  // Save active customer ID into sessionStorage so position is always remembered
  sessionStorage.setItem('last_active_fu_customer_id', customerId);

  // Open WhatsApp in new tab / app
  window.open(waUrl, '_blank');

  // Close modal immediately
  closeWhatsAppModal();

  // Determine TAM 4-Pilar & Remarks values automatically based on WhatsApp status
  const isDeal = (nextStatus === 'Deal / Selesai');
  const isInterested = (nextStatus === 'Tertarik / Jadwal Servis');
  const isRejected = (nextStatus === 'Tidak Tertarik');

  const connectedVal = 'TRUE';
  const contactedVal = (isDeal || isInterested) ? 'TRUE' : (isRejected ? 'FALSE' : '');
  const prospectVal = (isDeal || isInterested) ? 'TRUE' : (isRejected ? 'FALSE' : '');
  const spkVal = isDeal ? 'TRUE' : (isRejected ? 'FALSE' : '');
  const remarksVal = isDeal ? 'SPK berhasil' : (isInterested ? 'Customer tertarik' : (isRejected ? 'Customer menolak' : 'Menunggu respon'));
  const salesFuStatusVal = (isDeal || isRejected) ? 'Closed' : 'Open';

  // Optimistic UI updates in-place without page reset / DOM rebuild
  updateSingleCardAfterWhatsApp(customerId, nextStatus, {
    connected: connectedVal,
    contacted: contactedVal,
    prospect: prospectVal,
    spk: spkVal,
    remarks: remarksVal,
    sales_fu_status: salesFuStatusVal
  });

  // Update Status in backend asynchronously
  try {
    const res = await fetch('../api/api_followup.php?action=update_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: customerId,
        status: nextStatus,
        connected: connectedVal,
        contacted: contactedVal,
        prospect: prospectVal,
        spk: spkVal,
        remarks: remarksVal,
        sales_fu_status: salesFuStatusVal,
        notes: `Follow up via WhatsApp (${nextStatus})`,
        reason_followup: activeCustomerForWA.reason_followup || `Follow up via WhatsApp (${nextStatus})`,
        sales_id: followupState.salesInfo ? followupState.salesInfo.id : activeCustomerForWA.assigned_sales_id
      })
    });
    const data = await res.json();
    if (data && data.success && data.followup_date) {
      const c = followupState.customers.find(x => String(x.id) === String(customerId));
      if (c) {
        c.followup_date = data.followup_date;
        const dateBadge = document.getElementById(`fuDateBadge_${customerId}`);
        if (dateBadge) {
          const dateInfo = formatWibDate(data.followup_date);
          dateBadge.textContent = dateInfo.text;
          dateBadge.className = 'fu-date-badge recorded';
        }
      }
    }

    if (typeof showCustomAlert === 'function') {
      showCustomAlert('WhatsApp Terkirim!', `Pesan untuk ${customerName} telah dibuka di WA. Respon TAM: Connected = Iya, pilar lainnya menunggu respon customer.`, 'success');
    }
  } catch (e) {
    console.error('Error updating status after WhatsApp send:', e);
  }
}

async function quickUpdateCustomerStatus(customerId, newStatus) {
  sessionStorage.setItem('last_active_fu_customer_id', customerId);
  updateSingleCardAfterWhatsApp(customerId, newStatus);

  try {
    await fetch('../api/api_followup.php?action=update_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: customerId,
        status: newStatus,
        sales_id: followupState.salesInfo ? followupState.salesInfo.id : null
      })
    });
  } catch (e) {
    console.error('Error updating status', e);
  }
}

function switchFollowupSubTab(tab) {
  followupState.subTab = tab;

  const btnMyTasks = document.getElementById('subBtnMyTasks');
  const btnPersonalDb = document.getElementById('subBtnPersonalDb');
  const btnRadar = document.getElementById('subBtnRadar');
  const personalToolbar = document.getElementById('personalDbToolbar');
  const heroBanner = document.querySelector('.followup-hero-banner');
  const filterCard = document.getElementById('fuFilterCard');
  const dataContainer = document.getElementById('followupDataContainer');
  const radarContainer = document.getElementById('followupRadarContainer');

  if (btnMyTasks) btnMyTasks.classList.toggle('active', tab === 'my_tasks');
  if (btnPersonalDb) btnPersonalDb.classList.toggle('active', tab === 'personal_db');
  if (btnRadar) btnRadar.classList.toggle('active', tab === 'radar');

  if (tab === 'radar') {
    if (personalToolbar) personalToolbar.style.display = 'none';
    if (heroBanner) heroBanner.style.display = 'none';
    if (filterCard) filterCard.style.display = 'none';
    if (dataContainer) dataContainer.style.display = 'none';
    if (radarContainer) {
      radarContainer.style.display = 'block';
      if (window.SalesSuperpowers) {
        SalesSuperpowers.renderRadarCockpit('followupRadarContainer', 'all', 1);
      }
    }
  } else {
    if (personalToolbar) personalToolbar.style.display = (tab === 'personal_db') ? 'block' : 'none';
    if (heroBanner) heroBanner.style.display = 'block';
    if (filterCard) filterCard.style.display = 'block';
    if (dataContainer) dataContainer.style.display = 'block';
    if (radarContainer) radarContainer.style.display = 'none';
    updateHeroStats();
    renderCategoryPills();
    renderDistrictFilter();
    renderCustomerCards();
  }
}

function downloadPersonalDbTemplate() {
  if (typeof XLSX === 'undefined') {
    Swal.fire('Info', 'Library Excel belum siap, coba muat ulang halaman.', 'info');
    return;
  }
  const rows = [
    ['Nama', 'No HP', 'Model Mobil', 'Plat Nomor', 'Kecamatan', 'Alamat / Catatan'],
    ['Budi Santoso', '081234567890', 'AVANZA 1.5 G CVT', 'D 1234 ABC', 'Buahbatu', 'Jl. Soekarno Hatta No. 10']
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template_Database');
  XLSX.writeFile(wb, 'Template_Database_Pribadi_Sales.xlsx');
}

async function handlePersonalDbFileUpload(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  if (typeof XLSX === 'undefined') {
    Swal.fire('Error', 'Library Excel (SheetJS) belum termuat.', 'error');
    return;
  }

  try {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const firstSheet = wb.SheetNames[0];
    const jsonRows = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });

    const normalized = jsonRows.map(r => {
      const getCol = (keys) => {
        for (const k of Object.keys(r)) {
          const lk = k.toLowerCase().trim();
          if (keys.some(m => lk.includes(m))) return String(r[k] || '').trim();
        }
        return '';
      };
      return {
        name: getCol(['nama', 'name', 'customer', 'pelanggan']),
        phone: getCol(['hp', 'wa', 'telp', 'phone', 'kontak']),
        car_model: getCol(['model', 'mobil', 'unit', 'kendaraan']),
        plate_number: getCol(['plat', 'nopol', 'plate']),
        district: getCol(['kecamatan', 'kec', 'district', 'wilayah']),
        notes: getCol(['alamat', 'catatan', 'note', 'keterangan'])
      };
    }).filter(r => r.name || r.phone);

    if (normalized.length === 0) {
      Swal.fire('Data Kosong', 'Tidak ditemukan kolom Nama / No HP yang valid pada file tersebut.', 'warning');
      return;
    }

    loadSalesProfile();
    const salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;
    const salesName = (followupState.salesInfo && followupState.salesInfo.name) ? followupState.salesInfo.name : '';

    Swal.fire({ title: `Mengunggah ${normalized.length} data...`, allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    const res = await fetch('../api/api_followup.php?action=upload_personal_db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sales_id: salesId, sales_name: salesName, rows: normalized })
    });
    const out = await res.json();
    if (out.success) {
      Swal.fire('Berhasil!', `${out.inserted} data customer berhasil ditambahkan ke Database Saya.`, 'success');
      await fetchFollowupCustomers();
      switchFollowupSubTab('personal_db');
    } else {
      Swal.fire('Gagal', out.message || 'Gagal menyimpan database.', 'error');
    }
  } catch (err) {
    Swal.fire('Error', 'Gagal membaca file Excel/CSV: ' + err.message, 'error');
  }
}

async function openAddPersonalCustomerModal() {
  const { value: formValues } = await Swal.fire({
    title: 'Tambah Data ke Database Saya',
    html: `
      <input id="privCustName" class="swal2-input" placeholder="Nama Customer *" style="margin:6px auto; width:90%;">
      <input id="privCustPhone" class="swal2-input" placeholder="No. HP / WhatsApp *" style="margin:6px auto; width:90%;">
      <input id="privCustModel" class="swal2-input" placeholder="Model Mobil (mis: AVANZA)" style="margin:6px auto; width:90%;">
      <input id="privCustDist" class="swal2-input" placeholder="Kecamatan (mis: Buahbatu)" style="margin:6px auto; width:90%;">
      <input id="privCustNotes" class="swal2-input" placeholder="Alamat / Catatan" style="margin:6px auto; width:90%;">
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: 'Simpan',
    cancelButtonText: 'Batal',
    preConfirm: () => {
      const name = document.getElementById('privCustName').value.trim();
      const phone = document.getElementById('privCustPhone').value.trim();
      if (!name || !phone) {
        Swal.showValidationMessage('Nama dan No. HP/WA wajib diisi!');
        return false;
      }
      return {
        name,
        phone,
        car_model: document.getElementById('privCustModel').value.trim() || 'TOYOTA',
        district: document.getElementById('privCustDist').value.trim(),
        notes: document.getElementById('privCustNotes').value.trim()
      };
    }
  });

  if (!formValues) return;
  loadSalesProfile();
  const salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;
  const salesName = (followupState.salesInfo && followupState.salesInfo.name) ? followupState.salesInfo.name : '';

  const res = await fetch('../api/api_followup.php?action=upload_personal_db', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sales_id: salesId, sales_name: salesName, rows: [formValues] })
  });
  const out = await res.json();
  if (out.success) {
    Swal.fire('Tersimpan!', 'Customer berhasil ditambahkan ke Database Saya.', 'success');
    await fetchFollowupCustomers();
    switchFollowupSubTab('personal_db');
  } else {
    Swal.fire('Gagal', out.message || 'Gagal menyimpan.', 'error');
  }
}

// =========================================================================
// SMART AUTO-BLAST & FAST QUEUE RUNNER ENGINE
// =========================================================================

const DEFAULT_BLAST_TEMPLATES = [
  {
    id: 101,
    title: 'Program Trade-In & Upgrade Spektakuler',
    category: 'tradein',
    content: `Halo Bpk/Ibu *{nama_customer}* 👋\n\nSalam hangat dari saya, *{nama_sales}* - *{dealer}*.\n\nBagaimana kabar mobil *{mobil_saat_ini}* kesayangan Bpk/Ibu yang sudah menemani selama *{usia_kendaraan}*? Semoga senantiasa nyaman dan prima! 🚗\n\nBulan ini kami sedang mengadakan *Program Spesial Tukar Tambah (Trade-In)* khusus pemilik *{mobil_saat_ini}* ke unit *{model_rekomendasi}*:\n✨ *Ekstra Subsidi Trade-In s.d Rp 15 Juta*\n✨ *Bunga Spesial 0% Tenor 1 Tahun*\n✨ *Free Servis & Sparepart 4 Tahun / 50.000 KM*\n\nApakah boleh saya buatkan simulasi hitungan cicilan ringannya hari ini Bpk/Ibu? Terima kasih! 🙏`
  },
  {
    id: 102,
    title: 'Flash Promo DP Ringan & Cicilan Hemat',
    category: 'promo',
    content: `Halo Bpk/Ibu *{nama_customer}*,\n\nAda kabar gembira dari *{dealer}*! Khusus minggu ini kami merilis *Promo Flash Sale DP Ringan* untuk varian unit favorit *{model_rekomendasi}*:\n\n🔥 *DP Ringan mulai 15%*\n🔥 *Free Kaca Film V-Kool / 3M Original*\n🔥 *Bonus Voucher Bensin & Paint Protection*\n\nKuota unit promo ready stock gudang sangat terbatas. Apakah saya bisa bantu kirimkan rincian paketnya untuk Bpk/Ibu hari ini?\n\nSalam hangat,\n*{nama_sales}*`
  },
  {
    id: 103,
    title: 'Undangan Spesial Weekend Sales & Test Drive',
    category: 'promo',
    content: `Undangan Spesial Weekend Sales Tunas Toyota 🎈✨\n\nYth. Bpk/Ibu *{nama_customer}*,\n\nKami mengundang Bpk/Ibu dan keluarga untuk hadir dalam acara *Weekend Sales Showroom {dealer}* pada:\n\n📅 *Waktu*: Sabtu & Minggu Pekan Ini (09.00 - 16.00 WIB)\n📍 *Lokasi*: Showroom Tunas Toyota Kiara Condong\n\nNikmati sajian hidangan gratis, *Test Drive Unit {model_rekomendasi}*, serta *Extra Cashback SPK di Tempat*!\n\nKonfirmasi kehadiran Bpk/Ibu ke WhatsApp saya ya. Terima kasih!\n\nBest regards,\n*{nama_sales}*`
  },
  {
    id: 104,
    title: 'CSAT & Evaluasi Kepuasan Berkendara',
    category: 'csat',
    content: `Halo Bpk/Ibu *{nama_customer}*,\n\nSalam dari *{nama_sales}* di *{dealer}* 😊\n\n{tanya_pengalaman_berkendara}\n\nJika ada kebutuhan terkait perawatan berkala, perpanjangan asuransi/STNK, atau ingin info unit *{model_rekomendasi}*, jangan ragu kabari saya ya Bpk/Ibu. Semoga hari Bpk/Ibu menyenangkan! 🙏🚗`
  },
  {
    id: 105,
    title: 'Pengingat Servis Berkala & Gratis Check',
    category: 'servis',
    content: `Halo Bpk/Ibu *{nama_customer}*,\n\nKami dari *{dealer}* ingin mengingatkan untuk melakukan *Servis Berkala* unit *{mobil_saat_ini}* Bpk/Ibu agar performa mesin dan garansi resmi Toyota tetap terjamin prima.\n\nNikmati fasilitas *Free Check 23 Titik Komponen* di bengkel resmi kami. Apakah ingin saya bantu *Booking Service* tanpa antre untuk hari apa?\n\nTerima kasih,\n*{nama_sales}*`
  }
];

const autoBlastState = {
  mode: 'background', // 'background' (100% Otomatis Gateway) or 'queue' (Manual wa.me)
  targetFilter: 'belum_fu',
  targetCustomers: [],
  currentIndex: 0,
  templateId: 101,

  // Gateway per sales
  gatewayToken: '',
  gatewayProvider: 'fonnte', // 'fonnte' or 'wablas'
  gatewaySenderPhone: '',
  gatewayDeviceName: '',
  isCheckingDevice: false,
  isConfigOpen: false,

  // Background Runner execution state
  isSendingBackground: false,
  isPaused: false,
  isStopped: false,
  totalSent: 0,
  totalFailed: 0,
  logs: [], // [{time, name, phone, status: 'success'|'failed', msg: ''}]

  // Direct queue runner state
  autoNextCountdown: 0,
  autoNextTimer: null
};

function getActiveBlastTemplates() {
  if (Array.isArray(followupState.templates) && followupState.templates.length > 0) {
    return followupState.templates;
  }
  return DEFAULT_BLAST_TEMPLATES;
}

function formatTextForCustomer(content, customer) {
  if (!content) return '';
  const c = customer || {};
  loadSalesProfile();

  const salesName = (followupState.salesInfo && followupState.salesInfo.name)
    ? followupState.salesInfo.name
    : (localStorage.getItem('namaSales') || 'Sales Consultant');
  const salesPhone = (followupState.salesInfo && (followupState.salesInfo.phone || followupState.salesInfo.no_hp))
    ? (followupState.salesInfo.phone || followupState.salesInfo.no_hp)
    : (localStorage.getItem('noHpSales') || localStorage.getItem('no_hp') || autoBlastState.gatewaySenderPhone || '08123456789');

  const hour = new Date().getHours();
  let waktu = 'Pagi';
  if (hour >= 11 && hour < 15) waktu = 'Siang';
  else if (hour >= 15 && hour < 18) waktu = 'Sore';
  else if (hour >= 18 || hour < 5) waktu = 'Malam';

  const custName = c.name || c.nama || 'Bapak/Ibu';
  const currentCar = (c.last_car_model && c.last_car_model !== '-' && c.last_car_model !== 'NO DATA') ? c.last_car_model : (c.car_model || 'Toyota');
  const recCar = c.recommended_model || c.car_model || 'Toyota Terbaru';
  const carAge = c.car_age || '3 Tahun';
  const district = c.district ? `Kec. ${c.district}` : 'Bandung';
  const plate = c.plate_number || '';
  const dealer = 'Tunas Toyota Kiara Condong';

  let text = String(content);

  // Replace all {placeholders} and [placeholders]
  text = text.replace(/\{nama_customer\}|\[nama_customer\]|\[nama\]|\{nama\}/gi, custName);
  text = text.replace(/\{nama_sales\}|\[nama_sales\]|\[sales\]|\{sales\}/gi, salesName);
  text = text.replace(/\{nomor_sales\}|\[nomor_sales\]|\[no_hp\]|\{no_hp\}|\{phone\}/gi, salesPhone);
  text = text.replace(/\{waktu\}|\[waktu\]/gi, waktu);
  text = text.replace(/\{dealer\}|\[dealer\]|\{cabang\}|\[cabang\]/gi, dealer);
  text = text.replace(/\{mobil_saat_ini\}|\[mobil_saat_ini\]|\{model_mobil\}|\[model_mobil\]|\{mobil\}/gi, currentCar);
  text = text.replace(/\{model_rekomendasi\}|\[model_rekomendasi\]|\{rekomendasi_model\}|\[rekomendasi_model\]|\{rekomendasi\}/gi, recCar);
  text = text.replace(/\{usia_kendaraan\}|\[usia_kendaraan\]|\{usia_mobil\}|\[usia_mobil\]|\{usia\}/gi, carAge);
  text = text.replace(/\{domisili\}|\[domisili\]|\{wilayah\}|\[wilayah\]|\{kecamatan\}|\[kecamatan\]/gi, district);
  text = text.replace(/\{no_plat\}|\[no_plat\]|\{plat_nomor\}|\[plat_nomor\]|\{plat\}/gi, plate);
  text = text.replace(/\{tanya_pengalaman_berkendara\}/gi, `Bagaimana performa dan kenyamanan mobil ${currentCar} Bapak/Ibu saat ini? Semoga selalu memuaskan dan menyenangkan berkendara bersama keluarga.`);

  return text;
}

function getBlastFilteredCustomers(filterType) {
  const all = followupState.customers || [];
  if (filterType === 'belum_fu') {
    return all.filter(c => c.followup_status === 'Belum Dihubungi' || !c.followup_date);
  } else if (filterType === 'respon') {
    return all.filter(c => c.followup_status === 'Menunggu Respon');
  } else if (filterType === 'current_filter') {
    return (followupState.filteredCustomers && followupState.filteredCustomers.length > 0)
      ? followupState.filteredCustomers
      : all;
  }
  return all;
}

async function loadSalesGatewaySettings() {
  loadSalesProfile();
  const salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;
  const localKey = 'sft_wa_token_' + salesId;
  const localProviderKey = 'sft_wa_provider_' + salesId;

  autoBlastState.gatewayToken = localStorage.getItem(localKey) || '';
  autoBlastState.gatewayProvider = localStorage.getItem(localProviderKey) || 'fonnte';

  try {
    const res = await fetch(`../api/api_wa_gateway.php?action=get_token&sales_id=${salesId}`);
    const json = await res.json();
    if (json.success) {
      if (json.token) {
        autoBlastState.gatewayToken = json.token;
        localStorage.setItem(localKey, json.token);
      }
      if (json.provider) {
        autoBlastState.gatewayProvider = json.provider;
        localStorage.setItem(localProviderKey, json.provider);
      }
      autoBlastState.gatewaySenderPhone = json.sales_phone || '';
    }
  } catch (e) {
    console.log('Gateway fetch fallback to local storage');
  }
}

async function saveSalesGatewaySettings(token, provider) {
  loadSalesProfile();
  const salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;
  autoBlastState.gatewayToken = token.trim();
  autoBlastState.gatewayProvider = provider.trim();

  localStorage.setItem('sft_wa_token_' + salesId, autoBlastState.gatewayToken);
  localStorage.setItem('sft_wa_provider_' + salesId, autoBlastState.gatewayProvider);

  try {
    await fetch('../api/api_wa_gateway.php?action=save_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sales_id: salesId,
        token: autoBlastState.gatewayToken,
        provider: autoBlastState.gatewayProvider
      })
    });
  } catch (e) {}
}

async function openAutoBlastModal() {
  document.getElementById('modalAutoBlastRunner')?.remove();

  await loadSalesGatewaySettings();

  const allTemplates = getActiveBlastTemplates();
  const savedTmpl = localStorage.getItem('sft_last_template_id');
  if (savedTmpl) {
    autoBlastState.templateId = parseInt(savedTmpl, 10);
  } else if (allTemplates.length > 0) {
    autoBlastState.templateId = allTemplates[0].id;
  }

  autoBlastState.targetCustomers = getBlastFilteredCustomers(autoBlastState.targetFilter);
  autoBlastState.currentIndex = 0;
  autoBlastState.totalSent = 0;
  autoBlastState.totalFailed = 0;
  autoBlastState.logs = [];
  autoBlastState.isSendingBackground = false;
  autoBlastState.isPaused = false;
  autoBlastState.isStopped = false;
  if (autoBlastState.autoNextTimer) clearInterval(autoBlastState.autoNextTimer);

  const modalHtml = `
    <div class="modal-overlay active show" id="modalAutoBlastRunner" style="display:flex !important; opacity:1 !important; visibility:visible !important; z-index:999999 !important; position:fixed !important; top:0 !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:100vh !important; background:rgba(7,13,34,0.75) !important; backdrop-filter:blur(8px) !important; align-items:center !important; justify-content:center !important; padding:16px !important; box-sizing:border-box !important;" onclick="closeAutoBlastModal()">
      <div class="modal-content" style="transform:none !important; display:block !important; opacity:1 !important; visibility:visible !important; background:#ffffff !important; border-radius:20px !important; box-shadow:0 24px 60px rgba(0,0,0,0.35) !important; border:1.5px solid #e2e8f0 !important; width:100% !important; max-width:720px !important; max-height:90vh !important; overflow-y:auto !important; position:relative !important; margin:auto !important; padding:22px 24px !important; box-sizing:border-box !important;" onclick="event.stopPropagation()">
        <!-- Header -->
        <div class="modal-header" style="border-bottom:1.5px solid #e2e8f0; padding-bottom:12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:6px; background:#ecfdf5; color:#059669; font-size:11px; font-weight:800; padding:3px 10px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px; border:1px solid #a7f3d0;">
              <i class="fa-solid fa-bolt-lightning" style="color:#10b981;"></i> WhatsApp Auto-Blast Engine
            </div>
            <h3 style="font-size:18px; font-weight:900; color:#0d1b3e; margin:0;">Auto-Blast Follow-Up Database</h3>
          </div>
          <button type="button" class="btn-close-modal" style="background:#f1f5f9; border:none; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:15px; color:#475569; transition:all 0.2s;" onclick="closeAutoBlastModal()"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div id="autoBlastBody"></div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);
  renderAutoBlastSetupView();
}

function closeAutoBlastModal() {
  if (autoBlastState.isSendingBackground) {
    if (!confirm('Pengiriman otomatis di latar belakang sedang berjalan. Apakah Anda yakin ingin membatalkan?')) {
      return;
    }
    autoBlastState.isStopped = true;
  }
  if (autoBlastState.autoNextTimer) clearInterval(autoBlastState.autoNextTimer);
  const modal = document.getElementById('modalAutoBlastRunner');
  if (modal) {
    modal.classList.remove('active', 'show');
    modal.remove();
  }
}

function switchBlastMode(mode) {
  autoBlastState.mode = mode;
  renderAutoBlastSetupView();
}

function toggleGatewayConfigBox() {
  autoBlastState.isConfigOpen = !autoBlastState.isConfigOpen;
  const box = document.getElementById('gatewayConfigDrawer');
  if (box) {
    box.style.display = autoBlastState.isConfigOpen ? 'block' : 'none';
  }
}

async function handleTestGatewayConnection() {
  const tokenInput = document.getElementById('inputBlastGatewayToken');
  const providerInput = document.getElementById('selectBlastGatewayProvider');
  const statusEl = document.getElementById('gatewayTestStatus');

  const token = tokenInput ? tokenInput.value.trim() : autoBlastState.gatewayToken;
  const provider = providerInput ? providerInput.value : autoBlastState.gatewayProvider;

  if (!token) {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#dc2626; font-size:11.5px; font-weight:700;"><i class="fa-solid fa-triangle-exclamation"></i> Masukkan Token Gateway Anda terlebih dahulu.</span>`;
    }
    return;
  }

  if (statusEl) {
    statusEl.innerHTML = `<span style="color:#2563eb; font-size:11.5px; font-weight:700;"><i class="fa-solid fa-spinner fa-spin"></i> Menghubungkan ke ${provider}...</span>`;
  }

  await saveSalesGatewaySettings(token, provider);

  try {
    const res = await fetch('../api/api_wa_gateway.php?action=test_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, provider })
    });
    const json = await res.json();
    if (json.success) {
      if (statusEl) {
        statusEl.innerHTML = `<span style="color:#059669; font-size:11.5px; font-weight:800;"><i class="fa-solid fa-circle-check"></i> ${escapeHtml(json.message)}</span>`;
      }
      autoBlastState.gatewayDeviceName = json.message;
      setTimeout(() => {
        renderAutoBlastSetupView();
      }, 1200);
    } else {
      if (statusEl) {
        statusEl.innerHTML = `<span style="color:#dc2626; font-size:11.5px; font-weight:700;"><i class="fa-solid fa-circle-xmark"></i> ${escapeHtml(json.message)}</span>`;
      }
    }
  } catch (e) {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#dc2626; font-size:11.5px; font-weight:700;"><i class="fa-solid fa-circle-xmark"></i> Gagal terhubung ke API Gateway.</span>`;
    }
  }
}

function renderAutoBlastSetupView() {
  const container = document.getElementById('autoBlastBody');
  if (!container) return;

  loadSalesProfile();
  const salesName = (followupState.salesInfo && followupState.salesInfo.name) ? followupState.salesInfo.name : 'Sales Consultant';
  const hasToken = !!autoBlastState.gatewayToken;

  const countBelum = followupState.customers.filter(c => c.followup_status === 'Belum Dihubungi' || !c.followup_date).length;
  const countRespon = followupState.customers.filter(c => c.followup_status === 'Menunggu Respon').length;
  const countFiltered = (followupState.filteredCustomers || []).length || followupState.customers.length;
  const countAll = followupState.customers.length;

  autoBlastState.targetCustomers = getBlastFilteredCustomers(autoBlastState.targetFilter);
  const currentCount = autoBlastState.targetCustomers.length;

  const sampleCust = autoBlastState.targetCustomers[0] || followupState.customers[0] || {
    name: 'Bpk. Ahmad Sucipto',
    phone: '08123456789',
    last_car_model: 'Agya 1.2 G',
    car_age: '3 Tahun',
    recommended_model: 'Innova Zenix Hybrid',
    district: 'Buahbatu',
    plate_number: 'D 1234 ABC'
  };

  const allTemplates = getActiveBlastTemplates();
  let currentTmpl = allTemplates.find(t => String(t.id) === String(autoBlastState.templateId)) || allTemplates[0];
  const previewText = formatTextForCustomer(currentTmpl.content, sampleCust);

  let templateOptionsHtml = '';
  allTemplates.forEach(t => {
    const isSel = (String(t.id) === String(autoBlastState.templateId)) ? 'selected' : '';
    templateOptionsHtml += `<option value="${t.id}" ${isSel}>${escapeHtml(t.title)} (${t.category || 'umum'})</option>`;
  });

  container.innerHTML = `
    <!-- Mode Switcher Tabs -->
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:14px; background:#f1f5f9; padding:4px; border-radius:14px;">
      <button type="button" class="btn-fu" style="padding:9px 12px; font-size:12px; font-weight:800; border-radius:10px; justify-content:center; border:none; cursor:pointer; ${autoBlastState.mode === 'background' ? 'background:#059669; color:#ffffff; box-shadow:0 2px 8px rgba(5,150,105,0.3);' : 'background:transparent; color:#475569;'}" onclick="switchBlastMode('background')">
        <i class="fa-solid fa-paper-plane"></i> 100% Background Otomatis (Gateway)
      </button>
      <button type="button" class="btn-fu" style="padding:9px 12px; font-size:12px; font-weight:800; border-radius:10px; justify-content:center; border:none; cursor:pointer; ${autoBlastState.mode === 'queue' ? 'background:#2563eb; color:#ffffff; box-shadow:0 2px 8px rgba(37,99,235,0.3);' : 'background:transparent; color:#475569;'}" onclick="switchBlastMode('queue')">
        <i class="fa-brands fa-whatsapp"></i> Antrean WhatsApp Web (Manual)
      </button>
    </div>

    <!-- Active Sender Sales Bar (Nomor Pengirim Akun Sales) -->
    <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:12px 16px; margin-bottom:16px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <div style="width:36px; height:36px; border-radius:50%; background:#dcfce7; color:#15803d; display:flex; align-items:center; justify-content:center; font-size:16px;">
            <i class="fa-solid fa-user-tie"></i>
          </div>
          <div>
            <div style="font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase; letter-spacing:0.3px;">Nomor Pengirim (Akun Sales):</div>
            <div style="font-size:13.5px; font-weight:900; color:#0f172a;">
              ${escapeHtml(salesName)}
              ${autoBlastState.gatewaySenderPhone ? `<span style="color:#059669; font-weight:800; font-size:12px;">(${escapeHtml(autoBlastState.gatewaySenderPhone)})</span>` : ''}
            </div>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          ${hasToken
            ? `<span style="font-size:11px; font-weight:800; background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; padding:4px 10px; border-radius:9999px;"><i class="fa-solid fa-circle-check"></i> Gateway Aktif (${escapeHtml(autoBlastState.gatewayProvider.toUpperCase())})</span>`
            : `<span style="font-size:11px; font-weight:800; background:#fef3c7; color:#b45309; border:1px solid #fde68a; padding:4px 10px; border-radius:9999px;"><i class="fa-solid fa-circle-exclamation"></i> Token Belum Diset</span>`
          }
          <button type="button" class="btn-fu btn-fu-secondary" style="padding:5px 10px; font-size:11px; border-radius:8px;" onclick="toggleGatewayConfigBox()">
            <i class="fa-solid fa-gear"></i> ${autoBlastState.isConfigOpen ? 'Tutup Pengaturan' : 'Atur Token WA'}
          </button>
        </div>
      </div>

      <!-- Config Drawer (Token & Provider Input per Sales) -->
      <div id="gatewayConfigDrawer" style="display:${autoBlastState.isConfigOpen ? 'block' : 'none'}; margin-top:12px; padding-top:12px; border-top:1px dashed #cbd5e1;">
        <div style="font-size:12px; font-weight:800; color:#1e293b; margin-bottom:6px;">
          <i class="fa-solid fa-key"></i> Pengaturan Token WA Gateway Anda (${escapeHtml(salesName)}):
        </div>
        <p style="font-size:11px; color:#64748b; margin:0 0 8px;">
          Pesan blast akan dikirim dari nomor WA sales yang terhubung dengan token ini (Daftar &amp; scan QR di <strong>fonnte.com</strong> atau <strong>wablas.com</strong>).
        </p>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
          <select id="selectBlastGatewayProvider" class="fu-select" style="width:120px; font-size:11.5px; padding:7px 10px; border-radius:8px;">
            <option value="fonnte" ${autoBlastState.gatewayProvider === 'fonnte' ? 'selected' : ''}>Fonnte</option>
            <option value="wablas" ${autoBlastState.gatewayProvider === 'wablas' ? 'selected' : ''}>Wablas</option>
          </select>
          <input type="text" id="inputBlastGatewayToken" class="fu-input" style="flex:1; min-width:200px; font-size:12px; padding:7px 12px; border-radius:8px; margin-bottom:0;" placeholder="Tempelkan API Token WA Anda di sini..." value="${escapeHtml(autoBlastState.gatewayToken)}">
          <button type="button" class="btn-fu btn-fu-emerald" style="padding:7px 14px; font-size:11.5px; border-radius:8px;" onclick="handleTestGatewayConnection()">
            <i class="fa-solid fa-plug"></i> Simpan &amp; Tes Koneksi
          </button>
        </div>
        <div id="gatewayTestStatus"></div>
      </div>
    </div>

    <!-- Step 1: Pilih Target Filter -->
    <div style="margin-bottom:16px;">
      <label style="font-size:12px; font-weight:800; color:#0f172a; display:block; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.3px;">
        1. Pilih Target Database Customer:
      </label>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:8px;">
        <button type="button" class="btn-fu ${autoBlastState.targetFilter === 'belum_fu' ? 'btn-fu-emerald' : 'btn-fu-secondary'}" style="padding:9px 12px; font-size:11.5px; border-radius:12px; text-align:left; flex-direction:column; align-items:flex-start;" onclick="setBlastTargetFilter('belum_fu')">
          <div style="font-weight:800; font-size:12px;">Belum Di-Follow Up</div>
          <div style="font-size:11px; opacity:0.85; margin-top:2px;">${countBelum} Data Target</div>
        </button>
        <button type="button" class="btn-fu ${autoBlastState.targetFilter === 'respon' ? 'btn-fu-emerald' : 'btn-fu-secondary'}" style="padding:9px 12px; font-size:11.5px; border-radius:12px; text-align:left; flex-direction:column; align-items:flex-start;" onclick="setBlastTargetFilter('respon')">
          <div style="font-weight:800; font-size:12px;">Menunggu Respon</div>
          <div style="font-size:11px; opacity:0.85; margin-top:2px;">${countRespon} Data Target</div>
        </button>
        <button type="button" class="btn-fu ${autoBlastState.targetFilter === 'current_filter' ? 'btn-fu-emerald' : 'btn-fu-secondary'}" style="padding:9px 12px; font-size:11.5px; border-radius:12px; text-align:left; flex-direction:column; align-items:flex-start;" onclick="setBlastTargetFilter('current_filter')">
          <div style="font-weight:800; font-size:12px;">Filter Saat Ini</div>
          <div style="font-size:11px; opacity:0.85; margin-top:2px;">${countFiltered} Data Target</div>
        </button>
        <button type="button" class="btn-fu ${autoBlastState.targetFilter === 'all' ? 'btn-fu-emerald' : 'btn-fu-secondary'}" style="padding:9px 12px; font-size:11.5px; border-radius:12px; text-align:left; flex-direction:column; align-items:flex-start;" onclick="setBlastTargetFilter('all')">
          <div style="font-weight:800; font-size:12px;">Semua Database</div>
          <div style="font-size:11px; opacity:0.85; margin-top:2px;">${countAll} Data Total</div>
        </button>
      </div>
    </div>

    <!-- Step 2: Pilih Template Pesan -->
    <div style="margin-bottom:16px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <label style="font-size:12px; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.3px; margin:0;">
          2. Pilih Skrip Template WhatsApp:
        </label>
        <button type="button" style="background:none; border:none; color:#2563eb; font-size:11.5px; font-weight:800; cursor:pointer;" onclick="closeAutoBlastModal(); openTemplateManagerModalSales();">
          <i class="fa-solid fa-book-bookmark"></i> Kelola Template
        </button>
      </div>
      <select id="blastTemplateSelect" class="fu-select" style="width:100%; font-size:12.5px; padding:10px 14px; border-radius:12px; background:#f8fafc; border:1.5px solid #cbd5e1;" onchange="handleBlastTemplateChange(this.value)">
        ${templateOptionsHtml}
      </select>
    </div>

    <!-- Live Preview Sample -->
    <div style="margin-bottom:18px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <span style="font-size:11.5px; font-weight:800; color:#475569;">
          <i class="fa-brands fa-whatsapp" style="color:#25D366;"></i> Contoh Pesan (Data: <strong>${escapeHtml(sampleCust.name)}</strong>):
        </span>
        <span style="font-size:11px; color:#059669; font-weight:700; background:#ecfdf5; padding:2px 8px; border-radius:6px; border:1px solid #a7f3d0;">
          ✓ Variabel Terisi Otomatis
        </span>
      </div>
      <div style="background:#efeae2; border-radius:14px; padding:12px 14px; border:1px solid #cbd5e1; max-height:140px; overflow-y:auto;">
        <div style="background:#d9fdd3; border-radius:12px 12px 0 12px; padding:10px 12px; font-size:12px; color:#111b21; line-height:1.5; white-space:pre-wrap; font-family:inherit; box-shadow:0 2px 6px rgba(0,0,0,0.06);" id="blastPreviewBox">${escapeHtml(previewText)}</div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; border-top:1.5px solid #f1f5f9; padding-top:14px;">
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn-fu btn-fu-secondary" style="padding:9px 12px; font-size:11.5px;" onclick="exportBlastCsv()" title="Unduh CSV untuk broadcast batch">
          <i class="fa-solid fa-file-excel" style="color:#059669;"></i> CSV
        </button>
        <button type="button" class="btn-fu btn-fu-secondary" style="padding:9px 12px; font-size:11.5px;" onclick="copyAllBlastLinks()" title="Salin semua URL WA ke clipboard">
          <i class="fa-solid fa-copy"></i> Salin Link
        </button>
      </div>

      ${autoBlastState.mode === 'background'
        ? `
          <button type="button" class="btn-fu" style="background:linear-gradient(135deg, #059669 0%, #10b981 100%); color:#ffffff; padding:11px 22px; font-size:13px; font-weight:900; border-radius:12px; box-shadow:0 6px 18px rgba(16,185,129,0.35); border:none; cursor:pointer;" onclick="startBackgroundAutoBlast()">
            <i class="fa-solid fa-paper-plane"></i> Kirim Otomatis Background (${currentCount} Customer)
          </button>
        `
        : `
          <button type="button" class="btn-fu" style="background:linear-gradient(135deg, #2563eb 0%, #3b82f6 100%); color:#ffffff; padding:11px 22px; font-size:13px; font-weight:900; border-radius:12px; box-shadow:0 6px 18px rgba(37,99,235,0.35); border:none; cursor:pointer;" onclick="startAutoBlastQueue()">
            <i class="fa-solid fa-play"></i> Mulai Antrean WA Web (${currentCount} Customer)
          </button>
        `
      }
    </div>
  `;
}

function setBlastTargetFilter(filterType) {
  autoBlastState.targetFilter = filterType;
  autoBlastState.targetCustomers = getBlastFilteredCustomers(filterType);
  renderAutoBlastSetupView();
}

function handleBlastTemplateChange(tmplId) {
  autoBlastState.templateId = parseInt(tmplId, 10);
  localStorage.setItem('sft_last_template_id', autoBlastState.templateId);
  renderAutoBlastSetupView();
}

// =========================================================================
// 🚀 BACKGROUND AUTO-BLAST ENGINE (100% OTOMATIS VIA GATEWAY)
// =========================================================================

async function startBackgroundAutoBlast() {
  autoBlastState.targetCustomers = getBlastFilteredCustomers(autoBlastState.targetFilter);
  if (autoBlastState.targetCustomers.length === 0) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Database Kosong', 'Tidak ada data customer pada filter yang dipilih.', 'warning');
    } else {
      alert('Tidak ada customer pada filter ini.');
    }
    return;
  }

  // Cek token gateway
  if (!autoBlastState.gatewayToken) {
    toggleGatewayConfigBox();
    const tokenInput = document.getElementById('inputBlastGatewayToken');
    if (tokenInput) tokenInput.focus();
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Token WA Belum Diset', 'Silakan masukkan Token WhatsApp Gateway (Fonnte/Wablas) Anda terlebih dahulu untuk mengirim otomatis di latar belakang.', 'warning');
    } else {
      alert('Silakan masukkan Token WhatsApp Gateway Anda terlebih dahulu.');
    }
    return;
  }

  autoBlastState.isSendingBackground = true;
  autoBlastState.isPaused = false;
  autoBlastState.isStopped = false;
  autoBlastState.currentIndex = 0;
  autoBlastState.totalSent = 0;
  autoBlastState.totalFailed = 0;
  autoBlastState.logs = [];

  renderBackgroundBlastRunningView();
  runBackgroundBlastLoop();
}

function renderBackgroundBlastRunningView() {
  const container = document.getElementById('autoBlastBody');
  if (!container) return;

  const total = autoBlastState.targetCustomers.length;
  const currIdx = autoBlastState.currentIndex;
  const c = autoBlastState.targetCustomers[currIdx];
  const percent = total > 0 ? Math.round((currIdx / total) * 100) : 0;

  loadSalesProfile();
  const salesName = (followupState.salesInfo && followupState.salesInfo.name) ? followupState.salesInfo.name : 'Sales';

  container.innerHTML = `
    <!-- Top Progress Card -->
    <div style="background:#f8fafc; border:1.5px solid #10b981; border-radius:16px; padding:16px; margin-bottom:14px; box-shadow:0 6px 20px rgba(16,185,129,0.12);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#10b981; animation:pulse 1.5s infinite;"></span>
          <span style="font-size:13px; font-weight:900; color:#0f172a;" id="blastLiveStatusTitle">
            ${autoBlastState.isPaused ? 'Pengiriman Dijeda' : 'Mengirim Otomatis di Latar Belakang...'}
          </span>
        </div>
        <div style="font-size:13px; font-weight:900; color:#059669;" id="blastLivePercent">${percent}%</div>
      </div>

      <div style="width:100%; height:10px; background:#e2e8f0; border-radius:9999px; overflow:hidden; margin-bottom:10px;">
        <div id="blastLiveProgressBar" style="width:${percent}%; height:100%; background:linear-gradient(90deg, #10b981, #059669); transition:width 0.3s ease;"></div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; font-size:11.5px; color:#64748b; font-weight:700;">
        <span>Progress: <strong id="blastLiveCount" style="color:#0f172a;">${currIdx}</strong> / <strong>${total}</strong> Customer</span>
        <span>Sukses: <strong id="blastLiveSent" style="color:#059669;">${autoBlastState.totalSent}</strong> | Gagal: <strong id="blastLiveFailed" style="color:#dc2626;">${autoBlastState.totalFailed}</strong></span>
      </div>
    </div>

    <!-- Active Target Information -->
    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:12px 14px; margin-bottom:14px;">
      <div style="font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase;">Sedang Memproses:</div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:2px;">
        <div style="font-size:15px; font-weight:900; color:#0d1b3e;" id="blastActiveCustName">
          ${c ? escapeHtml(c.name) : 'Menyiapkan...'}
        </div>
        <div style="font-size:12px; font-weight:800; color:#2563eb;" id="blastActiveCustPhone">
          ${c ? escapeHtml(c.phone) : ''}
        </div>
      </div>
      <div style="font-size:11px; color:#059669; font-weight:700; margin-top:4px;" id="blastJedaNotice">
        <i class="fa-solid fa-shield-halved"></i> Jeda aman anti-spam: <span id="blastJedaTimer">3</span> detik antar pesan...
      </div>
    </div>

    <!-- Live Execution Logs Terminal -->
    <div style="margin-bottom:16px;">
      <div style="font-size:11.5px; font-weight:800; color:#334155; margin-bottom:6px; display:flex; justify-content:space-between;">
        <span><i class="fa-solid fa-list-check"></i> Riwayat Pengiriman Langsung:</span>
        <span style="font-size:10.5px; color:#64748b;">Pengirim: ${escapeHtml(salesName)}</span>
      </div>
      <div id="blastTerminalLogBox" style="background:#0f172a; color:#f8fafc; border-radius:12px; padding:12px; font-family:monospace; font-size:11px; max-height:160px; overflow-y:auto; line-height:1.6; border:1px solid #1e293b;">
        <div style="color:#94a3b8;">[${new Date().toLocaleTimeString()}] Mesin Blast dimulai via WhatsApp Gateway...</div>
      </div>
    </div>

    <!-- Control Actions -->
    <div style="display:flex; justify-content:space-between; align-items:center; border-top:1.5px solid #f1f5f9; padding-top:14px;">
      <button type="button" class="btn-fu btn-fu-secondary" style="padding:9px 18px; font-size:12px;" onclick="stopBackgroundBlast()">
        <i class="fa-solid fa-stop"></i> Hentikan Blast
      </button>

      <div style="display:flex; gap:8px;">
        <button type="button" id="btnPauseResumeBlast" class="btn-fu" style="background:#f59e0b; color:#ffffff; padding:9px 18px; font-size:12px; font-weight:800; border-radius:10px; border:none; cursor:pointer;" onclick="togglePauseBackgroundBlast()">
          <i class="fa-solid fa-pause"></i> Jeda Sementara
        </button>
      </div>
    </div>
  `;
}

function appendBlastTerminalLog(msg, type = 'info') {
  const box = document.getElementById('blastTerminalLogBox');
  if (!box) return;
  const time = new Date().toLocaleTimeString();
  const color = type === 'success' ? '#4ade80' : (type === 'error' ? '#f87171' : '#94a3b8');
  const logEntry = document.createElement('div');
  logEntry.style.color = color;
  logEntry.innerHTML = `[${time}] ${msg}`;
  box.appendChild(logEntry);
  box.scrollTop = box.scrollHeight;
}

function togglePauseBackgroundBlast() {
  autoBlastState.isPaused = !autoBlastState.isPaused;
  const btn = document.getElementById('btnPauseResumeBlast');
  const title = document.getElementById('blastLiveStatusTitle');
  if (btn) {
    btn.innerHTML = autoBlastState.isPaused
      ? `<i class="fa-solid fa-play"></i> Lanjutkan Pengiriman`
      : `<i class="fa-solid fa-pause"></i> Jeda Sementara`;
    btn.style.background = autoBlastState.isPaused ? '#059669' : '#f59e0b';
  }
  if (title) {
    title.textContent = autoBlastState.isPaused
      ? 'Pengiriman Dijeda'
      : 'Mengirim Otomatis di Latar Belakang...';
  }
  appendBlastTerminalLog(autoBlastState.isPaused ? 'Pengiriman dijeda oleh user.' : 'Melanjutkan pengiriman...', 'info');
}

function stopBackgroundBlast() {
  if (confirm('Apakah Anda yakin ingin menghentikan pengiriman blast?')) {
    autoBlastState.isStopped = true;
    autoBlastState.isSendingBackground = false;
    appendBlastTerminalLog('Pengiriman dihentikan oleh user.', 'error');
    renderBackgroundBlastCompletedView();
  }
}

async function runBackgroundBlastLoop() {
  loadSalesProfile();
  const salesId = (followupState.salesInfo && followupState.salesInfo.id) ? followupState.salesInfo.id : 1;
  const allTemplates = getActiveBlastTemplates();
  const currentTmpl = allTemplates.find(t => String(t.id) === String(autoBlastState.templateId)) || allTemplates[0];

  const total = autoBlastState.targetCustomers.length;

  while (autoBlastState.currentIndex < total && !autoBlastState.isStopped) {
    // Handle pause state
    while (autoBlastState.isPaused && !autoBlastState.isStopped) {
      await new Promise(r => setTimeout(r, 500));
    }
    if (autoBlastState.isStopped) break;

    const currIdx = autoBlastState.currentIndex;
    const c = autoBlastState.targetCustomers[currIdx];

    // Update UI elements
    const nameEl = document.getElementById('blastActiveCustName');
    const phoneEl = document.getElementById('blastActiveCustPhone');
    const percentEl = document.getElementById('blastLivePercent');
    const barEl = document.getElementById('blastLiveProgressBar');
    const countEl = document.getElementById('blastLiveCount');
    const sentEl = document.getElementById('blastLiveSent');
    const failedEl = document.getElementById('blastLiveFailed');

    if (nameEl) nameEl.textContent = c.name;
    if (phoneEl) phoneEl.textContent = c.phone;
    if (countEl) countEl.textContent = currIdx + 1;

    const percent = Math.round(((currIdx + 1) / total) * 100);
    if (percentEl) percentEl.textContent = `${percent}%`;
    if (barEl) barEl.style.width = `${percent}%`;

    const formattedMsg = formatTextForCustomer(currentTmpl.content, c);

    appendBlastTerminalLog(`Mengirim pesan ke <strong>${escapeHtml(c.name)}</strong> (${escapeHtml(c.phone)})...`, 'info');

    try {
      const res = await fetch('../api/api_wa_gateway.php?action=send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: c.phone,
          message: formattedMsg,
          sales_id: salesId,
          token: autoBlastState.gatewayToken,
          provider: autoBlastState.gatewayProvider
        })
      });
      const data = await res.json();

      if (data.success) {
        autoBlastState.totalSent++;
        if (sentEl) sentEl.textContent = autoBlastState.totalSent;
        appendBlastTerminalLog(`✓ Berhasil terkirim ke <strong>${escapeHtml(c.name)}</strong>`, 'success');

        // Update card CRM
        updateSingleCardAfterWhatsApp(c.id, 'Menunggu Respon', {
          connected: 'TRUE',
          contacted: '',
          prospect: '',
          spk: '',
          remarks: 'Menunggu respon',
          sales_fu_status: 'Open'
        });

        // Update backend status
        fetch('../api/api_followup.php?action=update_status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: c.id,
            status: 'Menunggu Respon',
            connected: 'TRUE',
            contacted: '',
            prospect: '',
            spk: '',
            remarks: 'Menunggu respon',
            sales_fu_status: 'Open',
            notes: `Follow up otomatis via Auto-Blast WA (${currentTmpl.title || 'Template'})`,
            reason_followup: `Auto-Blast WA Gateway (${currentTmpl.title || 'Template'})`,
            sales_id: salesId
          })
        }).catch(() => {});
      } else {
        autoBlastState.totalFailed++;
        if (failedEl) failedEl.textContent = autoBlastState.totalFailed;
        appendBlastTerminalLog(`✗ Gagal (${escapeHtml(c.name)}): ${escapeHtml(data.message || 'Error Gateway')}`, 'error');
      }
    } catch (err) {
      autoBlastState.totalFailed++;
      if (failedEl) failedEl.textContent = autoBlastState.totalFailed;
      appendBlastTerminalLog(`✗ Gagal koneksi: ${err.message}`, 'error');
    }

    autoBlastState.currentIndex++;

    // Jeda aman anti-spam 3-4 detik jika bukan yang terakhir
    if (autoBlastState.currentIndex < total && !autoBlastState.isStopped) {
      const jedaNotice = document.getElementById('blastJedaNotice');
      for (let sec = 3; sec > 0; sec--) {
        const timerEl = document.getElementById('blastJedaTimer');
        if (timerEl) timerEl.textContent = sec;
        await new Promise(r => setTimeout(r, 1000));
        while (autoBlastState.isPaused && !autoBlastState.isStopped) {
          await new Promise(r => setTimeout(r, 500));
        }
        if (autoBlastState.isStopped) break;
      }
    }
  }

  autoBlastState.isSendingBackground = false;
  renderBackgroundBlastCompletedView();
}

function renderBackgroundBlastCompletedView() {
  const container = document.getElementById('autoBlastBody');
  if (!container) return;

  const total = autoBlastState.targetCustomers.length;

  container.innerHTML = `
    <div style="text-align:center; padding:26px 16px;">
      <div style="width:72px; height:72px; border-radius:50%; background:#dcfce7; color:#15803d; font-size:34px; display:inline-flex; align-items:center; justify-content:center; margin-bottom:14px; animation:alertModalSpring 0.5s ease;">
        <i class="fa-solid fa-circle-check"></i>
      </div>
      <h3 style="font-size:21px; font-weight:900; color:#0f172a; margin:0 0 6px;">Auto-Blast Selesai!</h3>
      <p style="font-size:13px; color:#64748b; margin:0 0 20px;">
        Pesan berhasil dikirim langsung dari nomor WhatsApp Anda ke database prospek.
      </p>

      <!-- Stats Summary Box -->
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; max-width:440px; margin:0 auto 24px; background:#f8fafc; border:1px solid #e2e8f0; padding:14px; border-radius:14px;">
        <div>
          <div style="font-size:11px; color:#64748b; font-weight:800; text-transform:uppercase;">Total Target</div>
          <div style="font-size:18px; font-weight:900; color:#0f172a; margin-top:2px;">${total}</div>
        </div>
        <div>
          <div style="font-size:11px; color:#059669; font-weight:800; text-transform:uppercase;">✓ Berhasil</div>
          <div style="font-size:18px; font-weight:900; color:#059669; margin-top:2px;">${autoBlastState.totalSent}</div>
        </div>
        <div>
          <div style="font-size:11px; color:#dc2626; font-weight:800; text-transform:uppercase;">✗ Gagal</div>
          <div style="font-size:18px; font-weight:900; color:#dc2626; margin-top:2px;">${autoBlastState.totalFailed}</div>
        </div>
      </div>

      <button type="button" class="btn-fu btn-fu-emerald" style="padding:11px 28px; font-size:13px; font-weight:800; border-radius:12px; margin:0 auto;" onclick="closeAutoBlastModal()">
        <i class="fa-solid fa-check"></i> Selesai &amp; Lihat Database
      </button>
    </div>
  `;
}

// =========================================================================
// 📲 DIRECT WA WEB QUEUE RUNNER (SEMI-MANUAL VIA WA.ME)
// =========================================================================

function startAutoBlastQueue() {
  autoBlastState.targetCustomers = getBlastFilteredCustomers(autoBlastState.targetFilter);
  if (autoBlastState.targetCustomers.length === 0) {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Database Kosong', 'Tidak ada data customer pada filter yang dipilih.', 'warning');
    } else {
      alert('Tidak ada customer pada filter ini.');
    }
    return;
  }
  autoBlastState.currentIndex = 0;
  autoBlastState.totalSent = 0;
  autoBlastState.isPaused = false;
  renderAutoBlastRunnerView();
}

function renderAutoBlastRunnerView() {
  const container = document.getElementById('autoBlastBody');
  if (!container) return;

  const total = autoBlastState.targetCustomers.length;
  const currIdx = autoBlastState.currentIndex;
  const c = autoBlastState.targetCustomers[currIdx];

  if (!c || currIdx >= total) {
    // Completed state
    container.innerHTML = `
      <div style="text-align:center; padding:30px 20px;">
        <div style="width:70px; height:70px; border-radius:50%; background:#dcfce7; color:#15803d; font-size:32px; display:inline-flex; align-items:center; justify-content:center; margin-bottom:14px; animation:alertModalSpring 0.5s ease;">
          <i class="fa-solid fa-circle-check"></i>
        </div>
        <h3 style="font-size:20px; font-weight:900; color:#0f172a; margin:0 0 6px;">Selesai! Antrean Blast Selesai</h3>
        <p style="font-size:13px; color:#64748b; margin:0 0 20px;">Total <strong>${autoBlastState.totalSent} Pesan WhatsApp</strong> berhasil dibuka &amp; status di database otomatis tersimpan.</p>
        <button type="button" class="btn-fu btn-fu-emerald" style="padding:10px 24px; font-size:13px;" onclick="closeAutoBlastModal()">
          <i class="fa-solid fa-check"></i> Tutup Antrean
        </button>
      </div>
    `;
    return;
  }

  const allTemplates = getActiveBlastTemplates();
  const currentTmpl = allTemplates.find(t => String(t.id) === String(autoBlastState.templateId)) || allTemplates[0];
  const formattedMsg = formatTextForCustomer(currentTmpl.content, c);
  const cleanPhone = (c.phone || '').replace(/[^0-9]/g, '');
  const percent = Math.round(((currIdx + 1) / total) * 100);

  const lastCar = (c.last_car_model && c.last_car_model !== '-' && c.last_car_model !== 'NO DATA') ? c.last_car_model : '-';
  const recModel = c.recommended_model || c.car_model || 'Toyota Terbaru';

  container.innerHTML = `
    <!-- Top Progress Bar -->
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px 16px; margin-bottom:16px;">
      <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; font-weight:800; color:#0f172a; margin-bottom:6px;">
        <span>Antrean Prospek: <strong style="color:#059669;">${currIdx + 1}</strong> dari <strong>${total}</strong> Customer</span>
        <span style="color:#059669;">${percent}%</span>
      </div>
      <div style="width:100%; height:8px; background:#e2e8f0; border-radius:9999px; overflow:hidden;">
        <div style="width:${percent}%; height:100%; background:linear-gradient(90deg, #10b981, #059669); transition:width 0.3s ease;"></div>
      </div>
    </div>

    <!-- Active Customer Profile Card -->
    <div style="background:#ffffff; border:1.5px solid #10b981; border-radius:16px; padding:16px; margin-bottom:14px; box-shadow:0 8px 24px rgba(16,185,129,0.12);">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <div>
          <div style="font-size:10px; font-weight:800; color:#059669; text-transform:uppercase; letter-spacing:0.4px;">Penerima Pesan Saat Ini:</div>
          <h4 style="font-size:17px; font-weight:900; color:#0d1b3e; margin:2px 0 0;">${escapeHtml(c.name)}</h4>
          <div style="font-size:12px; color:#2563eb; font-weight:700; display:inline-flex; align-items:center; gap:4px; margin-top:2px;">
            <i class="fa-brands fa-whatsapp" style="color:#25D366;"></i> ${escapeHtml(c.phone)}
          </div>
        </div>
        <div style="text-align:right;">
          <span style="font-size:11px; font-weight:800; padding:3px 9px; border-radius:9999px; background:#fef3c7; color:#b45309; border:1px solid #fde68a;">
            ${escapeHtml(c.followup_status || 'Belum Dihubungi')}
          </span>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; background:#f8fafc; padding:10px 12px; border-radius:10px; border:1px solid #f1f5f9; font-size:11.5px;">
        <div>Mobil Saat Ini: <strong>${escapeHtml(lastCar)}</strong> ${c.car_age ? `(${escapeHtml(c.car_age)})` : ''}</div>
        <div>Target Upgrade: <strong style="color:#d7123a;">${escapeHtml(recModel)}</strong></div>
      </div>
    </div>

    <!-- WhatsApp Bubble Preview -->
    <div style="margin-bottom:18px;">
      <div style="background:#efeae2; border-radius:14px; padding:12px 14px; border:1px solid #cbd5e1; max-height:150px; overflow-y:auto;">
        <div style="background:#d9fdd3; border-radius:12px 12px 0 12px; padding:10px 12px; font-size:12px; color:#111b21; line-height:1.5; white-space:pre-wrap; font-family:inherit;">${escapeHtml(formattedMsg)}</div>
      </div>
    </div>

    <!-- Countdown & Big Action -->
    <div id="blastCountdownNotice" style="display:none; text-align:center; font-size:12px; font-weight:800; color:#059669; margin-bottom:10px;">
      <i class="fa-solid fa-clock"></i> Membuka customer berikutnya dalam <span id="blastCountSec" style="font-size:14px; color:#d7123a;">3</span> detik...
    </div>

    <div style="margin-bottom:14px;">
      <button type="button" id="btnExecuteBlastCustomer" class="btn-fu" style="width:100%; justify-content:center; background:linear-gradient(135deg, #25D366 0%, #15803d 100%); color:#ffffff; padding:13px 20px; font-size:14px; font-weight:900; border-radius:14px; box-shadow:0 6px 20px rgba(37,211,102,0.35); border:none; cursor:pointer;" onclick="executeSendCurrentBlastCustomer()">
        <i class="fa-brands fa-whatsapp" style="font-size:20px;"></i> Buka WhatsApp &amp; Kirim Pesan (${escapeHtml(c.name)})
      </button>
    </div>

    <!-- Bottom Navigation Controls -->
    <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #f1f5f9; padding-top:12px;">
      <button type="button" class="btn-fu btn-fu-secondary" style="padding:8px 14px; font-size:11.5px;" onclick="prevBlastCustomer()" ${currIdx === 0 ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
        <i class="fa-solid fa-backward-step"></i> Sebelumnya
      </button>

      <button type="button" class="btn-fu btn-fu-secondary" style="padding:8px 14px; font-size:11.5px;" onclick="renderAutoBlastSetupView()">
        <i class="fa-solid fa-gear"></i> Ganti Filter/Template
      </button>

      <button type="button" class="btn-fu btn-fu-secondary" style="padding:8px 14px; font-size:11.5px;" onclick="nextBlastCustomer()">
        Lewati / Lanjut <i class="fa-solid fa-forward-step"></i>
      </button>
    </div>
  `;
}

async function executeSendCurrentBlastCustomer() {
  const total = autoBlastState.targetCustomers.length;
  const currIdx = autoBlastState.currentIndex;
  const c = autoBlastState.targetCustomers[currIdx];
  if (!c) return;

  const allTemplates = getActiveBlastTemplates();
  const currentTmpl = allTemplates.find(t => String(t.id) === String(autoBlastState.templateId)) || allTemplates[0];
  const formattedMsg = formatTextForCustomer(currentTmpl.content, c);
  const cleanPhone = (c.phone || '').replace(/[^0-9]/g, '');

  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(formattedMsg)}`;
  window.open(waUrl, '_blank');

  autoBlastState.totalSent++;

  // Auto record in CRM backend
  updateSingleCardAfterWhatsApp(c.id, 'Menunggu Respon', {
    connected: 'TRUE',
    contacted: '',
    prospect: '',
    spk: '',
    remarks: 'Menunggu respon',
    sales_fu_status: 'Open'
  });

  try {
    fetch('../api/api_followup.php?action=update_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: c.id,
        status: 'Menunggu Respon',
        connected: 'TRUE',
        contacted: '',
        prospect: '',
        spk: '',
        remarks: 'Menunggu respon',
        sales_fu_status: 'Open',
        notes: `Follow up otomatis via Auto-Blast WA (${currentTmpl.title || 'Template'})`,
        reason_followup: `Auto-Blast WhatsApp (${currentTmpl.title || 'Template'})`,
        sales_id: followupState.salesInfo ? followupState.salesInfo.id : c.assigned_sales_id
      })
    });
  } catch (e) {}

  // Trigger auto-advance countdown if not last
  if (currIdx < total - 1) {
    const notice = document.getElementById('blastCountdownNotice');
    const secEl = document.getElementById('blastCountSec');
    const btn = document.getElementById('btnExecuteBlastCustomer');
    if (btn) {
      btn.innerHTML = `<i class="fa-solid fa-circle-check"></i> Pesan Dibuka! Menyiapkan Berikutnya...`;
      btn.style.background = '#059669';
    }

    if (notice && secEl) {
      notice.style.display = 'block';
      let sec = 3;
      secEl.textContent = sec;
      if (autoBlastState.autoNextTimer) clearInterval(autoBlastState.autoNextTimer);
      autoBlastState.autoNextTimer = setInterval(() => {
        sec--;
        if (secEl) secEl.textContent = sec;
        if (sec <= 0) {
          clearInterval(autoBlastState.autoNextTimer);
          nextBlastCustomer();
        }
      }, 1000);
    } else {
      setTimeout(() => {
        nextBlastCustomer();
      }, 1500);
    }
  } else {
    setTimeout(() => {
      autoBlastState.currentIndex++;
      renderAutoBlastRunnerView();
    }, 1000);
  }
}

function nextBlastCustomer() {
  if (autoBlastState.autoNextTimer) clearInterval(autoBlastState.autoNextTimer);
  if (autoBlastState.currentIndex < autoBlastState.targetCustomers.length) {
    autoBlastState.currentIndex++;
    renderAutoBlastRunnerView();
  }
}

function prevBlastCustomer() {
  if (autoBlastState.autoNextTimer) clearInterval(autoBlastState.autoNextTimer);
  if (autoBlastState.currentIndex > 0) {
    autoBlastState.currentIndex--;
    renderAutoBlastRunnerView();
  }
}

function exportBlastCsv() {
  const customers = autoBlastState.targetCustomers.length > 0 ? autoBlastState.targetCustomers : followupState.customers;
  const allTemplates = getActiveBlastTemplates();
  const currentTmpl = allTemplates.find(t => String(t.id) === String(autoBlastState.templateId)) || allTemplates[0];

  let csv = "No,Nama Customer,Nomor HP,Mobil Saat Ini,Usia Kendaraan,Target Upgrade TAM,Kecamatan,Link WhatsApp,Pesan Terformat\n";
  customers.forEach((c, idx) => {
    const cleanPhone = (c.phone || '').replace(/[^0-9]/g, '');
    const msg = formatTextForCustomer(currentTmpl.content, c);
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;

    const escapeCsv = (str) => `"${(str || '').replace(/"/g, '""')}"`;
    csv += `${idx + 1},${escapeCsv(c.name)},${escapeCsv(c.phone)},${escapeCsv(c.last_car_model)},${escapeCsv(c.car_age)},${escapeCsv(c.recommended_model || c.car_model)},${escapeCsv(c.district)},${escapeCsv(waUrl)},${escapeCsv(msg)}\n`;
  });

  const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `auto_blast_toyota_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (typeof showCustomAlert === 'function') {
    showCustomAlert('File CSV Diunduh!', `Berhasil mengekspor ${customers.length} data broadcast personal ke CSV/Excel.`, 'success');
  }
}

function copyAllBlastLinks() {
  const customers = autoBlastState.targetCustomers.length > 0 ? autoBlastState.targetCustomers : followupState.customers;
  const allTemplates = getActiveBlastTemplates();
  const currentTmpl = allTemplates.find(t => String(t.id) === String(autoBlastState.templateId)) || allTemplates[0];

  let text = '';
  customers.forEach((c, idx) => {
    const cleanPhone = (c.phone || '').replace(/[^0-9]/g, '');
    const msg = formatTextForCustomer(currentTmpl.content, c);
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    text += `${idx + 1}. ${c.name} (${c.phone})\n${waUrl}\n\n`;
  });

  navigator.clipboard.writeText(text).then(() => {
    if (typeof showCustomAlert === 'function') {
      showCustomAlert('Link Disalin!', `${customers.length} Link WhatsApp & Pesan berhasil disalin ke clipboard.`, 'success');
    } else {
      alert(`${customers.length} link WhatsApp disalin!`);
    }
  }).catch(() => {
    alert('Gagal menyalin ke clipboard.');
  });
}

window.switchFollowupSubTab = switchFollowupSubTab;

