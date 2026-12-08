<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Executive Intelligence</title>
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

    .exec-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-height: 0;
      margin-top: 0;
    }

    .exec-action-bar {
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

    .exec-badge-live {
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

    .exec-pulse-dot {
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

    .exec-btn-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .exec-btn {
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

    .exec-btn-outline {
      background: #f8fafc;
      color: #334155;
      border-color: #cbd5e1;
    }

    .exec-btn-outline:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .exec-btn-primary {
      background: #eb0a1e;
      color: #ffffff;
      box-shadow: 0 3px 10px rgba(235, 10, 30, 0.2);
    }

    .exec-btn-primary:hover {
      transform: translateY(-1px);
      box-shadow: 0 5px 14px rgba(235, 10, 30, 0.3);
      color: #ffffff;
    }

    .exec-frame-container {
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

    .exec-frame-container.is-fullscreen {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 99999;
      border-radius: 0;
      border: none;
    }

    .exec-iframe {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
    }

    .exec-loader-overlay {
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

    .exec-loader-overlay.hidden {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }

    .exec-spinner {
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
          <a href="executive_intelligence.html" id="navExecIntel" class="active"><i class="fa-solid fa-chart-column"></i>Executive Intelligence</a>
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
          <a href="kelola_data.html" id="navKelola"><i class="fa-solid fa-database"></i>Kelola Data Cabang</a>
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
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-chart-line"></i> Eksekutif &amp; Dashboard</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">Executive Intelligence</span>
          </div>
          <h2 id="pageTitle" style="display:flex; align-items:center; gap:8px;">
            <i class="fa-solid fa-chart-column" style="color:#eb0a1e;"></i> Executive Intelligence &amp; Sales Performance
          </h2>
          <p class="page-sub">Pusat intelijen kinerja cabang Tunas Toyota Kiaracondong (#146): target, aktual unit, radar SPV, leasing, polreg, TCO, &amp; one account</p>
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

      <div class="exec-wrapper">
        <!-- ACTION CONTROLS BAR -->
        <div class="exec-action-bar">
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <div class="exec-badge-live" title="Live terhubung dengan server Vercel Dashboard Cabang">
              <span class="exec-pulse-dot"></span>
              <span>CABANG KIARACONDONG #146 • LIVE</span>
            </div>
            <div style="font-size:12px; color:#64748b;">
              <i class="fa-solid fa-building" style="color:#0284c7; margin-right:4px;"></i> Sales Executive Intelligence
            </div>
          </div>

          <div class="exec-btn-group">
            <button type="button" class="exec-btn exec-btn-outline" onclick="reloadExecFrame()" title="Muat ulang data dashboard">
              <i class="fa-solid fa-rotate-right"></i> Refresh
            </button>
            <button type="button" class="exec-btn exec-btn-outline" onclick="toggleFullscreenFrame()" id="btnFullscreen" title="Tampilkan layar penuh">
              <i class="fa-solid fa-expand"></i> Layar Penuh
            </button>
            <a href="https://dashboard-tunas-kiaracondong-tau.vercel.app/" target="_blank" rel="noopener noreferrer" class="exec-btn exec-btn-primary" title="Buka dashboard langsung di tab baru">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> Buka Tab Baru
            </a>
          </div>
        </div>

        <!-- EMBEDDED DASHBOARD FRAME CONTAINER -->
        <div class="exec-frame-container" id="frameContainer">
          <!-- Loading Spinner -->
          <div class="exec-loader-overlay" id="frameLoader">
            <div class="exec-spinner"></div>
            <div style="font-size:13px; font-weight:700; color:#1e293b;">
              Memuat Executive Intelligence Dashboard...
            </div>
            <div style="font-size:11px; color:#64748b;">
              Sinkronisasi data penjualan, radar SPV, leasing, polreg, dan TCO Cabang Kiaracondong
            </div>
          </div>

          <!-- Embedded Iframe -->
          <iframe
            id="execFrame"
            src="https://dashboard-tunas-kiaracondong-tau.vercel.app/?embed=true"
            class="exec-iframe"
            title="Tunas Toyota Kiaracondong — Executive Intelligence Dashboard"
            onload="onFrameLoaded()"
            allow="fullscreen">
          </iframe>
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

    function reloadExecFrame() {
      const loader = document.getElementById('frameLoader');
      const frame = document.getElementById('execFrame');
      const btn = event ? (event.currentTarget || event.target.closest('button')) : null;
      if (btn) {
        const icon = btn.querySelector('i');
        if (icon) icon.classList.add('fa-spin');
        setTimeout(() => { if (icon) icon.classList.remove('fa-spin'); }, 1200);
      }
      if (loader) loader.classList.remove('hidden');
      if (frame) {
        frame.src = 'https://dashboard-tunas-kiaracondong-tau.vercel.app/?embed=true&t=' + Date.now();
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
</body>

</html>

