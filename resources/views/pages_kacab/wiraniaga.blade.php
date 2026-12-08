<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Data 50 Wiraniaga</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">
  <link rel="stylesheet" href="../css/spv_wiraniaga.css">

  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#0f172a">
</head>

<body>
  <div class="kcb-shell">
    <!-- SIDEBAR -->
    <aside class="kcb-sidebar">
      <div class="kcb-brand-container">
        <div class="kcb-brand-logo">
          <img
            src="https://static.wixstatic.com/media/bce131_784db0a25e784dd7a840402d11e94630~mv2.png/v1/fill/w_680,h_72,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Logo%20Tunas%20Toyota.png"
            alt="Tunas Toyota Logo" class="tunas-logo">
        </div>
        <div class="kcb-brand-title">
          <span class="panel-tag"><i class="fa-solid fa-building-user"></i> KACAB PANEL</span>
          <p class="panel-sub">Kepala Cabang</p>
        </div>
      </div>

            <div class="kcb-search-wrap">
        <div class="kcb-search-box">
          <i class="fa-solid fa-magnifying-glass kcb-search-icon"></i>
          <input type="text" class="kcb-search-input" id="kcbSearchInput" placeholder="Cari menu & fitur..." autocomplete="off" spellcheck="false">
          <button type="button" class="kcb-search-clear" id="kcbSearchClear" style="display:none;" title="Bersihkan pencarian">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>

      <nav class="kcb-nav">
        <!-- Kategori 1: Eksekutif & Dashboard -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-chart-line"></i> Eksekutif &amp; Dashboard</span>
          <a href="index_kacab.html" id="navDash"><i class="fa-solid fa-gauge-high"></i>Dashboard Cabang</a>
          <a href="laporan_kacab.html" id="navLaporan"><i class="fa-solid fa-chart-pie"></i>Laporan Eksekutif</a>
          <a href="performa_regional.html" id="navRegional"><i class="fa-solid fa-earth-asia"></i>Performa Regional Jabar</a>
        </div>

        <!-- Kategori 2: Pipeline & Sales CRM -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-funnel-dollar"></i> Pipeline &amp; Sales CRM</span>
          <a href="penjualan_kircon.html" id="navPenjualan"><i class="fa-solid fa-table-list"></i>Penjualan Kircon</a>
          <a href="penjualan_tco.html" id="navTco"><i class="fa-solid fa-gem"></i> Penjualan &amp; Polreg TCO</a>
          <a href="polreg.html" id="navPolreg"><i class="fa-solid fa-map"></i> Peta Polreg Wilayah</a>
          <a href="penjualan_merchandise.html" id="navMerchandise"><i class="fa-solid fa-shirt"></i> Penjualan Merchandise</a>
          <a href="followup_database.html" id="navFollowup"><i class="fa-solid fa-bullhorn"></i>Database Follow-Up (CRM)</a>
          <a href="ao_report_kacab.html" id="navAO"><i class="fa-solid fa-chalkboard-user"></i>AO Report Cabang</a>
          <a href="approval_kacab.html" id="navApproval"><i class="fa-solid fa-clipboard-check"></i>Otorisasi &amp; Approval</a>
        </div>

        <!-- Kategori 3: Monitoring Tim & Sales -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-users-gear"></i> Monitoring Tim &amp; Sales</span>
          <a href="monitoring_spv.html" id="navMonitoring"><i class="fa-solid fa-sitemap"></i>Monitoring Tim SPV</a>
          <a href="wiraniaga.html" id="navWiraniaga"><i class="fa-solid fa-users"></i>Data 50 Wiraniaga</a>
          <a href="target_kacab.html" id="navTarget"><i class="fa-solid fa-bullseye"></i>Target &amp; Produktivitas</a>
          <a href="aktivitas.html" id="navAktivitas"><i class="fa-solid fa-list-check"></i>Aktivitas &amp; Riwayat Sales</a>
          <a href="riwayat_foto_aktivitas.html" id="navFotoAktivitas"><i class="fa-solid fa-images"></i>Riwayat Foto Aktivitas</a>
          <a href="peta_kunjungan.html" id="navPeta"><i class="fa-solid fa-map-location-dot"></i>Peta GPS Kunjungan</a>
        </div>

        <!-- Kategori 4: Stok & Operasional -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-warehouse"></i> Stok &amp; Operasional</span>
          <a href="inventory.html" id="navStock"><i class="fa-solid fa-warehouse"></i>Live Stok (1.638 Unit)</a>

          <a href="executive_intelligence.html" id="navExecIntel"><i class="fa-solid fa-chart-column"></i> Executive Intelligence</a>          <a href="kelola_data.html" id="navKelola"><i class="fa-solid fa-database"></i>Kelola Data Cabang</a>
          <a href="after_sales.html" id="navAfterSales"><i class="fa-solid fa-wrench"></i>After Sales</a>
          <a href="mtoyota_service.html" id="navMtoyota"><i class="fa-solid fa-car-on"></i>m-Toyota &amp; Service</a>
          <a href="olx.html" id="navOlx"><i class="fa-solid fa-repeat"></i>Trade-In &amp; OLX</a>
        </div>

        <div class="kcb-search-empty" id="kcbSearchEmpty" style="display:none;">
          <i class="fa-solid fa-magnifying-glass"></i>
          <p>Menu tidak ditemukan</p>
          <span>Coba gunakan kata kunci lain</span>
        </div>
      </nav>

      <div class="sidebar-footer">
        <button class="btn btn-danger" style="width:100%;" onclick="logoutUser()">
          <i class="fa-solid fa-right-from-bracket"></i> Keluar
        </button>
      </div>
    </aside>

    <!-- MAIN -->
    <main class="kcb-main">
      <div class="kcb-topbar">
        <div>
          <div class="kcb-breadcrumb">
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-users-gear"></i> Monitoring Tim &amp; Sales</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">Data Wiraniaga</span>
          </div>
          <h2 id="pageTitle">Data Wiraniaga Cabang</h2>
          <p class="page-sub" id="subTitleCount"><i class="fa-regular fa-calendar-days" style="color:#64748b; margin-right:4px;"></i> Memuat data seluruh wiraniaga cabang...</p>
        </div>
        <div class="kcb-user">
          <div class="avatar-status">
            <img id="kcbAvatar" src="" alt="Avatar">
            <span class="dot"></span>
          </div>
          <div class="meta">
            <span class="name" id="kcbNama">Memuat...</span>
            <span class="role" id="kcbRole">Kepala Cabang</span>
          </div>
        </div>
      </div>

      <!-- 4 EXECUTIVE KPI SUMMARY CARDS -->
      <div class="wira-kpi-grid">
        <div class="wira-kpi-card card-blue">
          <div class="wira-kpi-head">
            <span class="wira-kpi-label">Total Wiraniaga</span>
            <div class="wira-kpi-icon icon-blue"><i class="fa-solid fa-users"></i></div>
          </div>
          <div class="wira-kpi-val" id="kpiTotalSales">50 Sales</div>
          <div class="wira-kpi-sub"><i class="fa-solid fa-sitemap" style="color:#2563eb;"></i> 3 Tim SPV (Ryan, Alvin, Riva)</div>
        </div>

        <div class="wira-kpi-card card-emerald">
          <div class="wira-kpi-head">
            <span class="wira-kpi-label">Status Presensi</span>
            <div class="wira-kpi-icon icon-emerald"><i class="fa-solid fa-signal"></i></div>
          </div>
          <div class="wira-kpi-val" id="kpiOnlineCount">0 Online</div>
          <div class="wira-kpi-sub" id="kpiOfflineCount"><i class="fa-solid fa-moon" style="color:#94a3b8;"></i> 50 Wiraniaga Offline</div>
        </div>

        <div class="wira-kpi-card card-amber">
          <div class="wira-kpi-head">
            <span class="wira-kpi-label">High Conversion</span>
            <div class="wira-kpi-icon icon-amber"><i class="fa-solid fa-bolt"></i></div>
          </div>
          <div class="wira-kpi-val" id="kpiHighCount">0 Sales</div>
          <div class="wira-kpi-sub"><i class="fa-solid fa-award" style="color:#f59e0b;"></i> Konversi Target &ge; 50%</div>
        </div>

        <div class="wira-kpi-card card-rose">
          <div class="wira-kpi-head">
            <span class="wira-kpi-label">Need Coaching</span>
            <div class="wira-kpi-icon icon-rose"><i class="fa-solid fa-lightbulb"></i></div>
          </div>
          <div class="wira-kpi-val" id="kpiCoachingCount">0 Sales</div>
          <div class="wira-kpi-sub"><i class="fa-solid fa-circle-exclamation" style="color:#e11d48;"></i> Perlu Pendampingan SPV</div>
        </div>
      </div>

      <!-- ================= CARD DAFTAR WIRANIAGA ================= -->
      <section class="spv-card">
        <div class="card-head">
          <div>
            <h1 class="title" style="font-size:18px; font-weight:800; color:#0f172a; margin:0;"><i class="fa-solid fa-users" style="color:#d7123a; margin-right:8px;"></i> Seluruh Wiraniaga Cabang</h1>
            <p class="subtitle" style="font-size:13px; color:#64748b; margin:4px 0 0;">Monitoring akun, konversi, presensi real-time, dan evaluasi AI coaching seluruh wiraniaga cabang</p>
          </div>
          <div class="actions" style="display: flex; gap: 10px; flex-wrap: wrap;">
            <select id="selectFilterSpvWiraniaga" class="form-control" style="width: auto; padding: 10px 14px; font-weight: 700; border-radius: 10px; border: 1.5px solid #cbd5e1; font-size: 13px; background: #f8fafc;" onchange="changeWiraniagaSpvFilter(this.value)">
              <option value="Semua">Semua Tim (Master - 59 Sales)</option>
              <option value="Pak Ryan">Tim Pak Ryan (25 Sales)</option>
              <option value="Pak Alvin">Tim Pak Alvin (20 Sales)</option>
              <option value="Pak Riva">Tim Pak Riva (14 Sales)</option>
            </select>
            <div class="search-box">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="searchWiraniaga" placeholder="Cari nama / username..."
                oninput="filterWiraniaga()">
            </div>
            <button class="btn btn-outline-success" style="border: 1.5px solid #16a34a; color: #16a34a; font-weight:700; padding:10px 16px; border-radius:10px; background: #f0fdf4; display: inline-flex; align-items: center; gap: 8px; cursor: pointer;" onclick="syncSpreadsheetNow(this)" title="Sinkronkan data akun wiraniaga langsung dari Google Spreadsheet live">
              <i class="fa-solid fa-arrows-rotate"></i> Sinkron Spreadsheet
            </button>
            <button class="btn btn-primary" style="background: #eb0a1e; color: #ffffff; border: none; font-weight:600; padding:9px 15px; border-radius:8px;" onclick="openModalCreate()">
              <i class="fa-solid fa-user-plus"></i> Tambah Wiraniaga
            </button>
          </div>
        </div>

        <div class="mobile-swipe-hint"><i class="fa-solid fa-arrows-left-right"></i> Geser tabel ke samping untuk melihat semua kolom</div>
        <div class="table-responsive">
          <table class="table table-board">
            <thead>
              <tr>
                <th class="num" style="width:50px;">No</th>
                <th style="min-width:240px;">Wiraniaga &amp; Tim SPV</th>
                <th style="min-width:130px;">Username</th>
                <th style="min-width:160px;">Conversion Rate</th>
                <th class="num" style="min-width:140px;">Kehadiran</th>
                <th class="num" style="min-width:120px;">Tingkatan</th>
                <th style="min-width:160px;">AI Coaching Badge</th>
                <th style="text-align:right; min-width:180px;">Aksi</th>
              </tr>
            </thead>
            <tbody id="wiraniagaBody">
              <tr>
                <td colspan="8" class="loading-state">Memuat data wiraniaga...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  </div>

  <!-- ================= MODAL AI COACHING ADVICE ================= -->
  <div class="modal-overlay" id="modalCoaching" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.6); z-index:99999; align-items:center; justify-content:center;">
    <div style="background:white; border-radius:20px; max-width:500px; width:90%; padding:24px; box-shadow:0 20px 40px rgba(0,0,0,0.2);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; border-bottom:1px solid #e2e8f0; padding-bottom:12px;">
        <h3 style="font-size:18px; font-weight:800; color:#0f172a; margin:0;" id="coachingModalTitle"><i class="fa-solid fa-lightbulb" style="color:#f59e0b;"></i> AI Coaching Advice</h3>
        <button onclick="closeCoachingModal()" style="background:none; border:none; font-size:20px; cursor:pointer; color:#64748b;">&times;</button>
      </div>

      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:16px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span style="font-size:12px; font-weight:700; color:#64748b;">PERFORMA RATE</span>
          <span style="font-size:14px; font-weight:800; color:#2563eb;" id="coachingRateText">Conversion Rate: 80%</span>
        </div>
        <div style="font-size:13px; color:#334155; line-height:1.6; background:white; padding:12px; border-radius:10px; border:1px solid #cbd5e1;" id="coachingAdviceBody">
          Loading advice...
        </div>
      </div>

      <div style="display:flex; justify-content:flex-end;">
        <button class="btn" style="background:#2563eb; color:white; font-weight:700; border:none; padding:10px 18px; border-radius:10px; cursor:pointer;" onclick="closeCoachingModal()">Mengerti</button>
      </div>
    </div>
  </div>

  <!-- ================= FORM MODAL (CREATE / EDIT) ================= -->
  <div class="modal-overlay" id="modalWiraniaga">
    <div class="modal-content">
      <div class="modal-header">
        <h3 id="modalTitle">Tambah Akun Wiraniaga</h3>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <form id="wiraniagaForm" onsubmit="saveWiraniaga(event)">
          <input type="hidden" id="formAction" value="create">
          <input type="hidden" id="formAccountId" value="0">

          <div class="form-group">
            <label><i class="fa-solid fa-user"></i> Nama Lengkap</label>
            <input type="text" id="inputNamaLengkap" class="form-control" placeholder="Masukkan nama lengkap wiraniaga" required>
          </div>

          <div class="form-group">
            <label><i class="fa-solid fa-id-card"></i> Username</label>
            <input type="text" id="inputUsername" class="form-control" placeholder="Masukkan username untuk login" required>
          </div>

          <div class="form-group">
            <label><i class="fa-solid fa-lock"></i> Password <span id="passwordHelp" class="label-hint"></span></label>
            <input type="text" id="inputPassword" class="form-control" placeholder="Masukkan password">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label><i class="fa-solid fa-ranking-star"></i> Tingkatan</label>
              <select id="selectTingkatan" class="form-control">
                <option value="Magang">Magang</option>
                <option value="Junior" selected>Junior</option>
                <option value="Executive">Executive</option>
                <option value="Senior">Senior</option>
              </select>
            </div>
            <div class="form-group">
              <label><i class="fa-solid fa-user-tie"></i> Supervisor</label>
              <select id="selectSpv" class="form-control">
                <option value="Pak Ryan">Pak Ryan</option>
                <option value="Pak Alvin">Pak Alvin</option>
                <option value="Pak Riva">Pak Riva</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label><i class="fa-solid fa-calendar-alt"></i> Tanggal Bergabung</label>
            <input type="date" id="inputTanggalBergabung" class="form-control" required>
          </div>

          <div class="form-group">
            <label><i class="fa-solid fa-camera"></i> Foto Profil Wiraniaga</label>
            <div style="display:flex; align-items:center; gap:12px;">
              <img id="previewModalFoto" src="https://ui-avatars.com/api/?name=Sales&background=eef4fd&color=2458c5" style="width:46px; height:46px; border-radius:50%; object-fit:cover; border:2px solid #cbd5e1; box-shadow:0 2px 6px rgba(0,0,0,0.08);" onerror="this.onerror=null; this.src='https://ui-avatars.com/api/?name=Sales&background=eef4fd&color=2458c5';">
              <input type="file" id="inputFotoWiraniaga" accept="image/*" class="form-control" style="padding:7px 10px; font-size:12px;" onchange="previewWiraniagaModalPhoto(event)">
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Batal</button>
            <button type="submit" class="btn btn-primary" id="saveBtn">
              <i class="fa-solid fa-save"></i> Simpan Akun
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>

  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js?v=20260824_dendi"></script>
  <script src="../js/spv_wiraniaga.js?v=20260824_v2"></script>
  <script src="../js/pwa-app.js?v=20261021_v20"></script>
</body>

</html>
