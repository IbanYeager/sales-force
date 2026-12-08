<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - After Sales Intelligence Dashboard</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">
  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#0f172a">
  <style>
    @media (min-width: 901px) {
      html, body.kacab-theme {
        height: 100vh;
        overflow: hidden;
      }
      .kcb-shell {
        height: 100vh;
        overflow: hidden;
      }
      .kcb-main {
        height: 100vh;
        display: flex;
        flex-direction: column;
        padding: 12px 18px 14px !important;
        overflow: hidden;
      }
    }

    .kcb-topbar {
      margin-bottom: 8px !important;
      padding-bottom: 0 !important;
      flex-shrink: 0;
    }

    .afs-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-height: 0;
      margin-top: 0;
    }

    .afs-action-bar {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 7px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
      flex-shrink: 0;
    }

    .afs-badge-live {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: #ecfdf5;
      color: #065f46;
      border: 1px solid #a7f3d0;
      padding: 4px 11px;
      border-radius: 8px;
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: 0.3px;
    }

    .afs-pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.3);
      animation: pulseLive 2s infinite;
    }

    @keyframes pulseLive {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 5px rgba(16, 185, 129, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }

    .afs-btn-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .afs-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      transition: all 0.18s ease;
      border: 1px solid transparent;
    }

    .afs-btn-outline {
      background: #f8fafc;
      color: #334155;
      border-color: #cbd5e1;
    }

    .afs-btn-outline:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .afs-btn-gold {
      background: #eb0a1e;
      color: #ffffff;
      box-shadow: 0 3px 10px rgba(180, 83, 9, 0.2);
    }

    .afs-btn-gold:hover {
      transform: translateY(-1px);
      box-shadow: 0 5px 14px rgba(180, 83, 9, 0.3);
      color: #ffffff;
    }

    .afs-frame-container {
      position: relative;
      width: 100%;
      flex: 1;
      min-height: 0;
      height: 100%;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
    }

    .afs-frame-container.is-fullscreen {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 99999;
      border-radius: 0;
      border: none;
    }

    .afs-iframe {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
    }

    .afs-loader-overlay {
      position: absolute;
      inset: 0;
      background: rgba(248, 250, 252, 0.95);
      backdrop-filter: blur(4px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      z-index: 10;
      transition: opacity 0.3s ease, visibility 0.3s ease;
    }

    .afs-loader-overlay.hidden {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }

    .afs-spinner {
      width: 36px;
      height: 36px;
      border: 3.5px solid #e2e8f0;
      border-top-color: #eb0a1e;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  
    /* ================================================================
       EVOLVE 2026 AFTER SALES WIN-BACK & CARE-X STYLES
       ================================================================ */
    .as-view-tab-bar {
      display: flex;
      gap: 12px;
      margin-bottom: 12px;
      flex-shrink: 0;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 10px;
    }

    .as-tab-btn {
      padding: 9px 18px;
      border-radius: 12px;
      font-size: 12.5px;
      font-weight: 800;
      color: #64748b;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: all 0.22s ease;
    }

    .as-tab-btn:hover {
      background: #f1f5f9;
      color: #1e293b;
      transform: translateY(-1px);
    }

    .as-tab-btn.active {
      background: #0f172a;
      color: #f3c96a;
      border-color: #0f172a;
      box-shadow: 0 4px 14px rgba(30, 16, 20, 0.25);
    }

    .pv-badge-hot {
      font-size: 9.5px;
      font-weight: 900;
      padding: 2px 7px;
      background: linear-gradient(135deg, #ef4444, #dc2626);
      color: #ffffff;
      border-radius: 6px;
      letter-spacing: 0.5px;
    }

    /* Win-Back Hero */
    .winback-hero-banner {
      background: #0f172a;
      border-radius: 18px;
      padding: 22px 26px;
      color: #ffffff;
      margin-bottom: 18px;
      box-shadow: 0 10px 30px rgba(69, 10, 10, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.15);
    }

    .wb-metric-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-top: 16px;
    }

    @media (max-width: 900px) {
      .wb-metric-grid { grid-template-columns: repeat(2, 1fr); }
    }

    .wb-metric-box {
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 12px;
      padding: 12px 14px;
      text-align: center;
    }

    .wb-met-val {
      font-size: 24px;
      font-weight: 900;
      color: #fbbf24;
      line-height: 1.1;
      margin-bottom: 2px;
    }

    .wb-met-lbl {
      font-size: 10.5px;
      font-weight: 800;
      color: #e2e8f0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .wb-met-sub {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 2px;
    }

    /* Solusi 3 Pillars */
    .wb-pillars-wrap {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 18px;
    }

    @media (max-width: 850px) {
      .wb-pillars-wrap { grid-template-columns: 1fr; }
    }

    .wb-pillar-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 14px 16px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }

    .wb-pillar-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
    }

    /* Filter Bar */
    .wb-filter-bar {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 12px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02);
    }

    .wb-filter-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .wb-select {
      padding: 7px 12px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      font-size: 12px;
      font-weight: 700;
      color: #1e293b;
      background: #f8fafc;
      outline: none;
      cursor: pointer;
    }

    .wb-search {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      font-size: 12px;
      width: 240px;
      background: #f8fafc;
      outline: none;
    }

    /* Table */
    .wb-table-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
      margin-bottom: 20px;
    }

    .wb-table-wrap {
      overflow-x: auto;
    }

    .wb-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }

    .wb-table thead th {
      background: #0f172a;
      color: #ffffff;
      padding: 13px 14px;
      font-weight: 800;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-right: 1px solid rgba(255, 255, 255, 0.08);
      white-space: nowrap;
    }

    .wb-table tbody tr {
      border-bottom: 1px solid #f1f5f9;
      transition: background 0.18s ease;
    }

    .wb-table tbody tr:hover {
      background: #f8fafc;
    }

    .wb-table tbody td {
      padding: 11px 14px;
      vertical-align: middle;
    }

    .wb-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 14px;
      font-size: 10.5px;
      font-weight: 800;
      white-space: nowrap;
    }

    .wb-badge-p1 { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
    .wb-badge-p2 { background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; }
    .wb-badge-won { background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; }
    .wb-badge-booked { background: #fefce8; color: #b45309; border: 1px solid #fde68a; }
    .wb-badge-contacted { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
    .wb-badge-wait { background: #f8fafc; color: #64748b; border: 1px solid #e2e8f0; }

    .wb-action-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .wb-action-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
      transform: translateY(-1px);
    }

    .wb-btn-wa { background: #f0fdf4; border-color: #bbf7d0; color: #16a34a; }
    .wb-btn-wa:hover { background: #22c55e; color: #ffffff; border-color: #22c55e; }

    .wb-btn-edit { background: #eff6ff; border-color: #bfdbfe; color: #2563eb; }
    .wb-btn-edit:hover { background: #2563eb; color: #ffffff; border-color: #2563eb; }

    /* Modal */
    .wb-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(5px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      padding: 16px;
    }

    .wb-modal-box {
      background: #ffffff;
      border-radius: 20px;
      max-width: 540px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
      padding: 24px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
    }
  </style>
</head>

<body class="kacab-theme">
  <div class="kcb-shell">
    <!-- SIDEBAR KACAB -->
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

    <!-- MAIN CONTENT -->
    <main class="kcb-main">
      <!-- TOPBAR -->
      <div class="kcb-topbar">
        <div>
          <div class="kcb-breadcrumb">
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-warehouse"></i> Stok & Operasional</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">After Sales</span>
          </div>
          <h2 id="pageTitle" style="display:flex; align-items:center; gap:8px;">
            <i class="fa-solid fa-wrench" style="color:#eb0a1e;"></i> After Sales Intelligence &amp; Performance
          </h2>
          <p class="page-sub">Monitoring terpadu operasional bengkel: realisasi CPUS, Unit Entry, Revenue Jasa &amp; Part, T-Care, serta produktivitas Service Advisor</p>
        </div>
        <div class="kcb-user">
          <div class="avatar-status">
            <img id="kacabAvatar" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80" alt="Avatar">
            <span class="dot" style="background:#eb0a1e;"></span>
          </div>
          <div class="meta">
            <span class="name" id="kacabNama">Memuat...</span>
            <span class="role" id="kacabRole">Kepala Cabang</span>
          </div>
        </div>
      </div>
      <!-- EVOLVE 2026 AFTER SALES STRATEGIC TAB NAVIGATION -->
      <div class="as-view-tab-bar">
        <button class="as-tab-btn active" id="tabBtnAsIframe" onclick="switchAfterSalesTab('iframe')">
          <i class="fa-solid fa-chart-line" style="color:#eb0a1e;"></i> Dashboard Realisasi Bengkel (Live Vercel)
        </button>
        <button class="as-tab-btn" id="tabBtnAsWinback" onclick="switchAfterSalesTab('winback')">
          <i class="fa-solid fa-shield-halved" style="color:#cc1426;"></i> Kircon Win-Back Attacklist &amp; CARE-X (719 Unit)
          <span class="pv-badge-hot">EVOLVE 2026</span>
        </button>
      </div>

      <!-- TAB 1: DASHBOARD REALISASI BENGKEL (LIVE IFRAME) -->
      <div id="sectionAsIframe" style="display:flex; flex-direction:column; flex:1; min-height:0;">

      <div class="afs-wrapper">
        <!-- ACTION CONTROLS BAR -->
        <div class="afs-action-bar">
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <div class="afs-badge-live" title="Live terhubung dengan server Vercel & database Google Spreadsheet">
              <span class="afs-pulse-dot"></span>
              <span>BENGKEL KIARACONDONG #146 • LIVE</span>
            </div>
            <div style="font-size:12px; color:#64748b;">
              <i class="fa-solid fa-user-gear" style="color:#0284c7; margin-right:4px;"></i> SA: <strong>DIDIN, FICKY, ACEP</strong>
            </div>
          </div>

          <div class="afs-btn-group">
            <button type="button" class="afs-btn afs-btn-outline" onclick="reloadAfterSalesFrame()" title="Muat ulang data dashboard">
              <i class="fa-solid fa-rotate-right"></i> Refresh
            </button>
            <button type="button" class="afs-btn afs-btn-outline" onclick="toggleFullscreenFrame()" id="btnFullscreen" title="Tampilkan layar penuh">
              <i class="fa-solid fa-expand"></i> Layar Penuh
            </button>
            <a href="https://dashboard-bengkel-kiaracondong.vercel.app/" target="_blank" rel="noopener noreferrer" class="afs-btn afs-btn-gold" title="Buka dashboard langsung di tab baru">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> Buka Tab Baru
            </a>
          </div>
        </div>

        <!-- EMBEDDED DASHBOARD FRAME CONTAINER -->
        <div class="afs-frame-container" id="frameContainer">
          <!-- Loading Spinner -->
          <div class="afs-loader-overlay" id="frameLoader">
            <div class="afs-spinner"></div>
            <div style="font-size:13px; font-weight:700; color:#1e293b;">
              Memuat After Sales Intelligence Dashboard...
            </div>
            <div style="font-size:11px; color:#64748b;">
              Sinkronisasi data realisasi CPUS &amp; Revenue Bengkel Kiaracondong
            </div>
          </div>

          <!-- Embedded Iframe -->
          <iframe
            id="aftersalesFrame"
            src="https://dashboard-bengkel-kiaracondong.vercel.app/?embed=true"
            class="afs-iframe"
            title="Aftersales Intelligence Dashboard Kiaracondong"
            onload="onFrameLoaded()"
            allow="fullscreen">
          </iframe>
        </div>
      </div>
          </div>
      <!-- END OF TAB 1: sectionAsIframe -->

      <!-- TAB 2: KIRCON WIN-BACK ATTACKLIST & CARE-X (719 UNIT) -->
      <div id="sectionAsWinback" style="display:none; flex:1; min-height:0; overflow-y:auto; padding-right:6px;">
        <!-- Win-Back Hero Banner (Slide 8, 17, 18) -->
        <div class="winback-hero-banner">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px;">
            <div>
              <span style="font-size:11.5px; font-weight:900; background:rgba(255,255,255,0.15); padding:4px 10px; border-radius:6px; letter-spacing:0.8px;">
                <i class="fa-solid fa-retweet"></i> AFTER SALES RETENTION ACCELERATION
              </span>
              <h2 style="font-size:22px; font-weight:900; margin:8px 0 4px; color:#ffffff;">
                Kircon Win-Back Attacklist &amp; CARE-X Extended Warranty
              </h2>
              <p style="font-size:12.5px; color:#fecdd3; margin:0; max-width:680px; line-height:1.5;">
                Retensi servis setelah masa gratis T-Care (servis ke-8) turun ke <strong>13%</strong> (Target: 20%). Survey 47% customer beralasan kendala macet jalur Kiara Condong &amp; persepsi biaya. Terobosan: Layanan THS On-Call, Free Pick-Up/Delivery &amp; Paket CARE-X Servis 8&ndash;9.
              </p>
            </div>
            <div style="background:rgba(0,0,0,0.35); border:1px solid rgba(255,255,255,0.2); border-radius:12px; padding:10px 16px; text-align:right;">
              <div style="font-size:10.5px; color:#cbd5e1; font-weight:700;">TARGET RETENSI SERVIS KE-8</div>
              <div style="font-size:20px; font-weight:900; color:#fbbf24;">20% <span style="font-size:12px; font-weight:700; color:#fca5a5;">(Actual 13% &bull; Gap -7%)</span></div>
            </div>
          </div>

          <!-- 4 Metrics -->
          <div class="wb-metric-grid">
            <div class="wb-metric-box">
              <div class="wb-met-val" style="color:#ffffff;">719</div>
              <div class="wb-met-lbl">Total Lost Retention</div>
              <div class="wb-met-sub">Target Attacklist Kircon</div>
            </div>
            <div class="wb-metric-box">
              <div class="wb-met-val" style="color:#f87171;">110</div>
              <div class="wb-met-lbl">Prioritas P1 (Pindah 1x)</div>
              <div class="wb-met-sub">Win-Back Likelihood Tinggi</div>
            </div>
            <div class="wb-metric-box">
              <div class="wb-met-val" style="color:#60a5fa;">463</div>
              <div class="wb-met-lbl">Prioritas P2 (Pindah 2x)</div>
              <div class="wb-met-sub">Intervensi Paket CARE-X</div>
            </div>
            <div class="wb-metric-box">
              <div class="wb-met-val" style="color:#34d399;">146</div>
              <div class="wb-met-lbl">Customer Dormant (&gt;12 Bln)</div>
              <div class="wb-met-sub">Re-Engagement Voucher THS</div>
            </div>
          </div>
        </div>

        <!-- 3 Pillars Solusi Kaizen EVOLVE -->
        <div class="wb-pillars-wrap">
          <div class="wb-pillar-card">
            <div class="wb-pillar-icon" style="background:#eff6ff; color:#0284c7;">
              <i class="fa-solid fa-car-side"></i>
            </div>
            <div>
              <h4 style="font-size:13px; font-weight:800; color:#0f172a; margin:0 0 2px;">1. THS Kircon On-Call</h4>
              <p style="font-size:11.5px; color:#64748b; margin:0; line-height:1.4;">
                Teknisi Toyota Home Service datang langsung ke rumah/kantor. Customer bebas macet Kiaracondong tanpa biaya kunjungan!
              </p>
            </div>
          </div>

          <div class="wb-pillar-card">
            <div class="wb-pillar-icon" style="background:#fefce8; color:#d97706;">
              <i class="fa-solid fa-truck-pickup"></i>
            </div>
            <div>
              <h4 style="font-size:13px; font-weight:800; color:#0f172a; margin:0 0 2px;">2. Free Pick-Up &amp; Delivery</h4>
              <p style="font-size:11.5px; color:#64748b; margin:0; line-height:1.4;">
                Mobil dijemput dan diantar kembali oleh supir resmi dealer Kircon. Solusi bagi profesional dan pebisnis sibuk.
              </p>
            </div>
          </div>

          <div class="wb-pillar-card">
            <div class="wb-pillar-icon" style="background:#f0fdf4; color:#15803d;">
              <i class="fa-solid fa-shield-cat"></i>
            </div>
            <div>
              <h4 style="font-size:13px; font-weight:800; color:#0f172a; margin:0 0 2px;">3. Paket CARE-X Servis 8&ndash;9</h4>
              <p style="font-size:11.5px; color:#64748b; margin:0; line-height:1.4;">
                Diskon paket oli synthetic TMO &amp; part s/d 25% + Bonus Gratis Cuci Mobil &amp; Pengisian Nitrogen 4 Roda.
              </p>
            </div>
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="wb-filter-bar">
          <div class="wb-filter-group">
            <span style="font-size:12px; font-weight:800; color:#475569;"><i class="fa-solid fa-filter"></i> Filter Data:</span>
            <select id="filterWbKategori" class="wb-select" onchange="renderWinbackList()">
              <option value="Semua">Semua Kategori (719 Unit)</option>
              <option value="P1">Prioritas P1 Saja (110 Unit)</option>
              <option value="P2">Prioritas P2 Saja (463 Unit)</option>
            </select>
            <select id="filterWbKecamatan" class="wb-select" onchange="renderWinbackList()">
              <option value="Semua">Semua Wilayah</option>
              <option value="Antapani">Antapani</option>
              <option value="Buah Batu">Buah Batu</option>
              <option value="Bojongloa Kidul">Bojongloa Kidul</option>
              <option value="Kiara Condong">Kiara Condong</option>
              <option value="Arcamanik">Arcamanik</option>
              <option value="Ujung Berung">Ujung Berung</option>
              <option value="Cidadap">Cidadap</option>
              <option value="Andir">Andir</option>
            </select>
          </div>
          <div class="wb-filter-group">
            <input type="text" id="searchWbInput" class="wb-search" placeholder="Cari Nopol, Nama, Wilayah..." onkeyup="renderWinbackList()" />
          </div>
        </div>

        <!-- Customer Table -->
        <div class="wb-table-card">
          <div class="wb-table-wrap">
            <table class="wb-table">
              <thead>
                <tr>
                  <th style="width: 40px; text-align: center;">No</th>
                  <th>Unit &amp; Wilayah Pelanggan</th>
                  <th>Customer &amp; Prioritas</th>
                  <th>Riwayat &amp; Jadwal Servis</th>
                  <th>Solusi Rekomendasi EVOLVE</th>
                  <th style="text-align: center;">Status Win-Back</th>
                  <th style="text-align: center;">Aksi</th>
                </tr>
              </thead>
              <tbody id="winbackTableBody">
                <!-- Rendered dynamically via kacab_winback_aftersales.js -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <!-- END OF TAB 2: sectionAsWinback -->

      <!-- WINBACK EDIT MODAL -->
      <div class="wb-modal-overlay" id="winbackEditModal">
        <div class="wb-modal-box">
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:12px; margin-bottom:16px;">
            <h3 style="font-size:16px; font-weight:900; margin:0; color:#0f172a; display:flex; align-items:center; gap:8px;">
              <i class="fa-solid fa-pen-to-square" style="color:#0284c7;"></i> Update Status Win-Back Pelanggan
            </h3>
            <button onclick="closeWinbackModal('winbackEditModal')" style="border:none; background:#f1f5f9; width:30px; height:30px; border-radius:50%; cursor:pointer; color:#64748b; font-weight:900;">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <form onsubmit="saveWinbackEdit(event)">
            <input type="hidden" id="wbEditId" />
            <div style="margin-bottom:12px;">
              <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Kendaraan &amp; Customer:</label>
              <input type="text" id="wbEditNopol" class="wb-search" style="width:100%;" readonly />
            </div>

            <div style="margin-bottom:12px;">
              <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Status Tindak Lanjut:</label>
              <select id="wbEditStatus" class="wb-select" style="width:100%;">
                <option value="Belum Dihubungi">Belum Dihubungi</option>
                <option value="Dihubungi WA">Dihubungi via WhatsApp</option>
                <option value="Booking THS">Booking Toyota Home Service (THS)</option>
                <option value="Booking Bengkel">Booking Servis di Bengkel Kircon</option>
                <option value="Won-Back">Won-Back (Servis Selesai)</option>
              </select>
            </div>

            <div style="margin-bottom:12px;">
              <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Solusi Ditawarkan:</label>
              <input type="text" id="wbEditSolusi" class="wb-search" style="width:100%;" required />
            </div>

            <div style="margin-bottom:16px;">
              <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Alasan Pelanggan / Catatan Servis:</label>
              <textarea id="wbEditAlasan" class="wb-search" style="width:100%; height:70px; resize:none;"></textarea>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" onclick="closeWinbackModal('winbackEditModal')" style="padding:9px 16px; border-radius:10px; border:1px solid #cbd5e1; background:#f8fafc; font-weight:700; cursor:pointer;">Batal</button>
              <button type="submit" style="padding:9px 18px; border-radius:10px; border:none; background:#eb0a1e; color:#ffffff; font-weight:600; cursor:pointer;">
                <i class="fa-solid fa-save"></i> Simpan Status
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  </div>

  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js"></script>
  <script src="../js/pwa-app.js?v=20261021_v20"></script>
  <script>
    function onFrameLoaded() {
      const loader = document.getElementById('frameLoader');
      if (loader) {
        loader.classList.add('hidden');
      }
    }

    function reloadAfterSalesFrame() {
      const loader = document.getElementById('frameLoader');
      const frame = document.getElementById('aftersalesFrame');
      const btn = event ? (event.currentTarget || event.target.closest('button')) : null;
      if (btn) {
        const icon = btn.querySelector('i');
        if (icon) icon.classList.add('fa-spin');
        setTimeout(() => { if (icon) icon.classList.remove('fa-spin'); }, 1200);
      }
      if (loader) loader.classList.remove('hidden');
      if (frame) {
        frame.src = 'https://dashboard-bengkel-kiaracondong.vercel.app/?embed=true&t=' + Date.now();
      }
    }

    function toggleFullscreenFrame() {
      const container = document.getElementById('frameContainer');
      const btn = document.getElementById('btnFullscreen');
      if (!container) return;

      if (!document.fullscreenElement) {
        if (container.requestFullscreen) {
          container.requestFullscreen();
        } else if (container.webkitRequestFullscreen) {
          container.webkitRequestFullscreen();
        } else if (container.msRequestFullscreen) {
          container.msRequestFullscreen();
        }
        container.classList.add('is-fullscreen');
        if (btn) btn.innerHTML = '<i class="fa-solid fa-compress"></i> Perkecil';
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        }
        container.classList.remove('is-fullscreen');
        if (btn) btn.innerHTML = '<i class="fa-solid fa-expand"></i> Layar Penuh';
      }
    }

    document.addEventListener('fullscreenchange', () => {
      const container = document.getElementById('frameContainer');
      const btn = document.getElementById('btnFullscreen');
      if (!document.fullscreenElement && container) {
        container.classList.remove('is-fullscreen');
        if (btn) btn.innerHTML = '<i class="fa-solid fa-expand"></i> Layar Penuh';
      }
    });
  </script>
<script src="../js/kacab_winback_aftersales.js?v=20261007_v1"></script>
</body>

</html>
