<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Monitoring SPV</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">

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
            <span class="kcb-breadcrumb-item active">Monitoring Tim SPV</span>
          </div>
          <h2 id="pageTitle">Monitoring Tim SPV &amp; Wiraniaga</h2>
          <p class="page-sub" id="monPeriode"><i class="fa-regular fa-calendar-days" style="color:#64748b; margin-right:4px;"></i> Hierarki tim: klik baris SPV untuk membuka daftar sales-nya</p>
        </div>
        <div class="kcb-user">
          <div class="avatar-status">
            <img id="kcbAvatar" src="" alt="Avatar">
            <span class="dot"></span>
          </div>
          <div class="meta">
            <span class="name" id="kcbNama">Memuat...</span>
            <span class="role" id="kcbRole">Memuat...</span>
          </div>
        </div>
      </div>

      <div class="kcb-card">
        <div class="toolbar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="searchHier" placeholder="Cari nama SPV atau sales..." oninput="applyHierFilters()">
          </div>
          <div class="select-box">
            <i class="fa-solid fa-signal"></i>
            <select id="filterStatusSales" onchange="applyHierFilters()">
              <option value="">Semua Kehadiran</option>
              <option value="Online">Online Saja</option>
              <option value="Offline">Offline Saja</option>
            </select>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="toggleAllGroups()" id="btnToggleAll">
            <i class="fa-solid fa-angles-down"></i> Buka Semua
          </button>
          <div class="spacer"></div>
          <span class="result-count" id="hierCount"></span>
        </div>

        <div class="hier-cols">
          <span>SPV / Sales</span>
          <span>SPK Bulan Ini</span>
          <span>DO per Evaluasi</span>
          <span>Pencapaian</span>
          <span></span>
        </div>

        <div id="hierContainer" class="hier-table">
          <p class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Memuat data hierarki...</p>
        </div>
      </div>
    </main>
  </div>

  <!-- Modal Drill-down Detail Sales -->
  <div id="salesDrillModal" class="detail-overlay">
    <div class="detail-modal wide">
      <div class="detail-header">
        <div class="detail-header-left">
          <div class="detail-header-icon"><i class="fa-solid fa-user"></i></div>
          <div>
            <h3 id="drillNama">Detail Sales</h3>
            <span class="detail-header-sub" id="drillSub">-</span>
          </div>
        </div>
        <button class="detail-close" onclick="closeSalesDrill()" aria-label="Tutup detail"><i
            class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="detail-body">
        <div class="detail-status-row">
          <span id="drillStatusBadge" class="badge badge-approved">Aktif</span>
          <span class="detail-time" id="drillSpvLabel"><i class="fa-solid fa-user-tie"></i> -</span>
        </div>

        <div class="drill-stats">
          <div class="drill-stat">
            <div class="lbl"><i class="fa-solid fa-file-signature" style="color:var(--blue);"></i> SPK Bulan Ini</div>
            <div class="val" id="drillSpkVal">0 <small>/ 0 unit</small></div>
            <div class="track">
              <div class="fill blue" id="drillSpkBar"></div>
            </div>
          </div>
          <div class="drill-stat">
            <div class="lbl"><i class="fa-solid fa-truck-fast" style="color:var(--red);"></i> <span
                id="drillDoLabel">DO per Evaluasi</span></div>
            <div class="val" id="drillDoVal">0 <small>/ 0 unit</small></div>
            <div class="track">
              <div class="fill red" id="drillDoBar"></div>
            </div>
          </div>
        </div>

        <div class="drill-section-title"><i class="fa-solid fa-file-lines"></i> SPK Terbaru</div>
        <div class="drill-mini-list" id="drillSpkList">
          <p class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</p>
        </div>

        <div class="drill-section-title"><i class="fa-solid fa-bolt"></i> Aktivitas Terbaru</div>
        <div class="drill-mini-list" id="drillActList">
          <p class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</p>
        </div>
      </div>
    </div>
  </div>

  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js?v=20260826_sheets_live"></script>
  <script src="../js/kacab_monitoring.js?v=20260915_compact_hier"></script>

  <script src="../js/pwa-app.js?v=20261021_v20"></script>
</body>

</html>
