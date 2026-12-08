<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Rekapitulasi Hasil Trade-In &amp; OLX</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">
  <link rel="stylesheet" href="../css/spv_olx.css?v=20260918_v8_lux">

  <style>
    /* ================================================================
       ULTRA-PREMIUM OLX TRADE-IN DASHBOARD DESIGN SYSTEM
       ================================================================ */
    .olx-board-hero {
      background: linear-gradient(135deg, #450a0a 0%, #881337 42%, #1e1b4b 100%) !important;
      border-radius: 22px !important;
      padding: 28px 32px !important;
      color: #ffffff !important;
      margin-bottom: 26px !important;
      box-shadow: 0 16px 40px -10px rgba(136, 19, 55, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;
      position: relative !important;
      overflow: hidden !important;
      border: 1px solid rgba(255, 255, 255, 0.18) !important;
    }

    .olx-board-hero::before {
      content: '' !important;
      position: absolute !important;
      top: -90px !important;
      right: -90px !important;
      width: 320px !important;
      height: 320px !important;
      background: radial-gradient(circle, rgba(254, 205, 211, 0.18) 0%, transparent 70%) !important;
      border-radius: 50% !important;
      pointer-events: none !important;
    }

    .olx-board-hero::after {
      content: '' !important;
      position: absolute !important;
      bottom: -60px !important;
      left: 15% !important;
      width: 260px !important;
      height: 260px !important;
      background: radial-gradient(circle, rgba(56, 189, 248, 0.12) 0%, transparent 70%) !important;
      border-radius: 50% !important;
      pointer-events: none !important;
    }

    .olx-board-header {
      display: flex !important;
      justify-content: space-between !important;
      align-items: center !important;
      flex-wrap: wrap !important;
      gap: 16px !important;
      margin-bottom: 24px !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.16) !important;
      padding-bottom: 18px !important;
      position: relative !important;
      z-index: 1 !important;
    }

    .olx-board-title-group h2 {
      color: #ffffff !important;
      margin: 0 !important;
      font-size: 23px !important;
      font-weight: 900 !important;
      letter-spacing: -0.3px !important;
      display: flex !important;
      align-items: center !important;
      gap: 10px !important;
    }

    .olx-brand-pill {
      display: inline-flex !important;
      align-items: center !important;
      gap: 8px !important;
      background: rgba(0, 0, 0, 0.3) !important;
      backdrop-filter: blur(10px) !important;
      padding: 6px 14px !important;
      border-radius: 50px !important;
      border: 1px solid rgba(255, 255, 255, 0.22) !important;
    }

    .olx-mobbi-badge {
      font-size: 11.5px !important;
      font-weight: 900 !important;
      color: #ffffff !important;
      background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%) !important;
      padding: 4px 10px !important;
      border-radius: 6px !important;
      letter-spacing: 0.5px !important;
      box-shadow: 0 2px 6px rgba(2, 132, 199, 0.35) !important;
    }

    .olx-mobbi-sub {
      font-size: 11px !important;
      color: #e2e8f0 !important;
      font-weight: 800 !important;
      letter-spacing: 0.5px !important;
      text-transform: uppercase !important;
    }

    /* 4-Column Showcase Grid */
    .olx-podium-grid {
      display: grid !important;
      grid-template-columns: repeat(4, 1fr) !important;
      gap: 18px !important;
      position: relative !important;
      z-index: 1 !important;
    }

    @media (max-width: 1024px) {
      .olx-podium-grid {
        grid-template-columns: repeat(2, 1fr) !important;
      }
    }

    @media (max-width: 640px) {
      .olx-podium-grid {
        grid-template-columns: 1fr !important;
      }
    }

    /* Podium Cards */
    .olx-podium-card {
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 100%) !important;
      backdrop-filter: blur(14px) !important;
      -webkit-backdrop-filter: blur(14px) !important;
      border: 1px solid rgba(255, 255, 255, 0.2) !important;
      border-radius: 20px !important;
      padding: 24px 16px !important;
      text-align: center !important;
      position: relative !important;
      transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1) !important;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.35) !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      overflow: hidden !important;
    }

    .olx-podium-card:hover {
      transform: translateY(-6px) !important;
      box-shadow: 0 20px 40px -5px rgba(0, 0, 0, 0.5), 0 0 20px rgba(255, 255, 255, 0.15) !important;
      border-color: rgba(255, 255, 255, 0.4) !important;
    }

    .olx-podium-card-total {
      background: linear-gradient(135deg, rgba(217, 119, 6, 0.25) 0%, rgba(180, 83, 9, 0.4) 100%) !important;
      border: 1.5px solid rgba(251, 191, 36, 0.55) !important;
      box-shadow: 0 10px 30px -5px rgba(217, 119, 6, 0.4) !important;
    }

    .olx-podium-card-total:hover {
      border-color: rgba(253, 224, 71, 0.8) !important;
      box-shadow: 0 20px 45px -5px rgba(217, 119, 6, 0.6), 0 0 25px rgba(251, 191, 36, 0.3) !important;
    }

    .olx-podium-rank-badge {
      position: absolute !important;
      top: 12px !important;
      left: 12px !important;
      width: 28px !important;
      height: 28px !important;
      border-radius: 50% !important;
      color: #ffffff !important;
      font-weight: 900 !important;
      font-size: 13px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35) !important;
      border: 1.5px solid rgba(255, 255, 255, 0.4) !important;
      z-index: 2 !important;
    }

    .olx-podium-avatar-wrap {
      position: relative !important;
      width: 80px !important;
      height: 80px !important;
      margin: 4px auto 14px !important;
    }

    .olx-podium-avatar {
      width: 100% !important;
      height: 100% !important;
      border-radius: 50% !important;
      object-fit: cover !important;
      object-position: top center !important;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4) !important;
      display: block !important;
    }

    .olx-trophy-circle {
      width: 80px !important;
      height: 80px !important;
      border-radius: 50% !important;
      background: linear-gradient(135deg, #fef08a 0%, #f59e0b 100%) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      margin: 4px auto 14px !important;
      color: #78350f !important;
      font-size: 34px !important;
      box-shadow: 0 8px 22px rgba(245, 158, 11, 0.45) !important;
      border: 3px solid #ffffff !important;
    }

    .olx-card-label {
      font-size: 10.5px !important;
      font-weight: 800 !important;
      text-transform: uppercase !important;
      letter-spacing: 1px !important;
      color: #fecdd3 !important;
      margin-bottom: 4px !important;
      display: block !important;
    }

    .olx-card-name {
      font-size: 16px !important;
      font-weight: 900 !important;
      color: #ffffff !important;
      letter-spacing: 0.3px !important;
      margin: 0 0 3px !important;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.5) !important;
      line-height: 1.25 !important;
      white-space: normal !important;
    }

    .olx-card-role {
      font-size: 11.5px !important;
      font-weight: 700 !important;
      color: #cbd5e1 !important;
      margin-bottom: 14px !important;
      display: block !important;
    }

    .olx-deal-badge-pill {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
      color: #ffffff !important;
      font-weight: 900 !important;
      font-size: 14.5px !important;
      padding: 7px 18px !important;
      border-radius: 30px !important;
      display: inline-flex !important;
      align-items: center !important;
      gap: 7px !important;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4) !important;
      border: 1px solid rgba(255, 255, 255, 0.3) !important;
    }

    .olx-deal-badge-total {
      background: linear-gradient(135deg, #f59e0b 0%, #b45309 100%) !important;
      color: #ffffff !important;
      font-weight: 900 !important;
      font-size: 15.5px !important;
      padding: 7px 20px !important;
      border-radius: 30px !important;
      display: inline-flex !important;
      align-items: center !important;
      gap: 8px !important;
      box-shadow: 0 6px 18px rgba(245, 158, 11, 0.45) !important;
      border: 1.5px solid rgba(254, 240, 138, 0.6) !important;
    }

    /* Monthly Matrix Card */
    .olx-matrix-card {
      background: #ffffff !important;
      border-radius: 22px !important;
      border: 1px solid #e2e8f0 !important;
      overflow: hidden !important;
      box-shadow: 0 10px 35px -5px rgba(15, 23, 42, 0.08) !important;
      margin-bottom: 26px !important;
    }

    .olx-matrix-header {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important;
      color: #ffffff !important;
      padding: 18px 26px !important;
      display: flex !important;
      justify-content: space-between !important;
      align-items: center !important;
      flex-wrap: wrap !important;
      gap: 14px !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
    }

    .olx-matrix-badge-tag {
      background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
      color: #ffffff !important;
      font-size: 12.5px !important;
      font-weight: 900 !important;
      padding: 6px 14px !important;
      border-radius: 8px !important;
      letter-spacing: 0.6px !important;
      display: inline-flex !important;
      align-items: center !important;
      gap: 7px !important;
      box-shadow: 0 3px 10px rgba(37, 99, 235, 0.35) !important;
      border: 1px solid rgba(255, 255, 255, 0.2) !important;
    }

    .olx-matrix-table-wrap {
      overflow-x: auto !important;
    }

    .olx-matrix-table {
      width: 100% !important;
      border-collapse: collapse !important;
      text-align: center !important;
      font-size: 13.5px !important;
    }

    .olx-matrix-table thead th {
      background: #0f2444 !important;
      color: #ffffff !important;
      font-weight: 800 !important;
      padding: 16px 14px !important;
      border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
      vertical-align: middle !important;
    }

    .olx-matrix-spv-avatar {
      width: 54px !important;
      height: 54px !important;
      border-radius: 50% !important;
      object-fit: cover !important;
      object-position: top center !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35) !important;
      display: block !important;
      margin: 0 auto 6px !important;
    }

    .olx-matrix-table tbody tr {
      border-bottom: 1px solid #f1f5f9 !important;
      transition: background 0.18s ease !important;
    }

    .olx-matrix-table tbody tr:hover {
      background: #f8fafc !important;
    }

    .olx-matrix-table tbody tr:nth-child(even) {
      background: #fafafa !important;
    }

    .olx-matrix-table tbody tr:nth-child(even):hover {
      background: #f1f5f9 !important;
    }

    .olx-matrix-table tbody td {
      padding: 12px 14px !important;
      vertical-align: middle !important;
    }
  
    /* ================================================================
       EVOLVE 2026 REDRIVE TRADE-IN PIPELINE STYLES
       ================================================================ */
    .olx-view-tab-bar {
      display: flex;
      gap: 12px;
      margin-bottom: 20px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 12px;
    }

    .olx-tab-btn {
      padding: 10px 20px;
      border-radius: 12px;
      font-size: 13px;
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

    .olx-tab-btn:hover {
      background: #f1f5f9;
      color: #1e293b;
      transform: translateY(-1px);
    }

    .olx-tab-btn.active {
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

    /* ReDrive Hero */
    .redrive-hero-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0369a1 100%);
      border-radius: 20px;
      padding: 24px 28px;
      color: #ffffff;
      margin-bottom: 22px;
      box-shadow: 0 12px 30px rgba(3, 105, 161, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.15);
      position: relative;
      overflow: hidden;
    }

    .rd-metric-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-top: 18px;
    }

    @media (max-width: 900px) {
      .rd-metric-grid { grid-template-columns: repeat(2, 1fr); }
    }

    .rd-metric-box {
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 14px;
      padding: 14px 16px;
      text-align: center;
      transition: all 0.2s;
    }

    .rd-metric-box:hover {
      background: rgba(255, 255, 255, 0.15);
      transform: translateY(-2px);
    }

    .rd-met-val {
      font-size: 26px;
      font-weight: 900;
      color: #fbbf24;
      line-height: 1.1;
      margin-bottom: 2px;
    }

    .rd-met-lbl {
      font-size: 11px;
      font-weight: 800;
      color: #e2e8f0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .rd-met-sub {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 2px;
    }

    /* Filter Strip */
    .rd-filter-bar {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 12px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 18px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02);
    }

    .rd-filter-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .rd-select {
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

    .rd-search {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      font-size: 12px;
      width: 240px;
      background: #f8fafc;
      outline: none;
    }

    /* ReDrive Table */
    .rd-table-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
      margin-bottom: 24px;
    }

    .rd-table-wrap {
      overflow-x: auto;
    }

    .rd-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }

    .rd-table thead th {
      background: #0f172a;
      color: #ffffff;
      padding: 14px 16px;
      font-weight: 800;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-right: 1px solid rgba(255, 255, 255, 0.08);
      white-space: nowrap;
    }

    .rd-table tbody tr {
      border-bottom: 1px solid #f1f5f9;
      transition: background 0.18s ease;
    }

    .rd-table tbody tr:hover {
      background: #f8fafc;
    }

    .rd-table tbody td {
      padding: 12px 16px;
      vertical-align: middle;
    }

    .rd-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 800;
      white-space: nowrap;
    }

    .rd-badge-deal { background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; }
    .rd-badge-nego { background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; }
    .rd-badge-olx  { background: #fefce8; color: #b45309; border: 1px solid #fde68a; }
    .rd-badge-wait { background: #f8fafc; color: #64748b; border: 1px solid #e2e8f0; }

    .rd-action-btn {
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

    .rd-action-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
      transform: translateY(-1px);
    }

    .rd-btn-wa { background: #f0fdf4; border-color: #bbf7d0; color: #16a34a; }
    .rd-btn-wa:hover { background: #22c55e; color: #ffffff; border-color: #22c55e; }

    .rd-btn-edit { background: #eff6ff; border-color: #bfdbfe; color: #2563eb; }
    .rd-btn-edit:hover { background: #2563eb; color: #ffffff; border-color: #2563eb; }

    .rd-btn-view { background: #fdf2f8; border-color: #fbcfe8; color: #db2777; }
    .rd-btn-view:hover { background: #db2777; color: #ffffff; border-color: #db2777; }

    /* Modals */
    .rd-modal-overlay {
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

    .rd-modal-box {
      background: #ffffff;
      border-radius: 20px;
      max-width: 580px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
      padding: 24px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
    }
  </style>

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

    <!-- MAIN CONTENT -->
    <main class="kcb-main">
      <div class="kcb-topbar">
        <div>
          <div class="kcb-breadcrumb">
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-warehouse"></i> Stok & Operasional</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">Trade-In & OLX</span>
          </div>
          <h2 id="pageTitle" style="display:flex; align-items:center; gap:8px;">
            <i class="fa-solid fa-repeat" style="color:#eb0a1e;"></i> Pusat Hasil Trade-In &amp; OLX Mobbi
          </h2>
          <p class="page-sub">Monitoring rekapitulasi prestasi trade-in cabang Kiaracondong terverifikasi per tim supervisor</p>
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
      <!-- STRATEGIC TAB NAVIGATION -->
      <div class="olx-view-tab-bar">
        <button class="olx-tab-btn active" id="tabBtnOlxRekap" onclick="switchOlxTab('rekap')">
          <i class="fa-solid fa-trophy" style="color:#eb0a1e;"></i> Rekap Closing Deal Tim SPV (2026)
        </button>
        <button class="olx-tab-btn" id="tabBtnOlxRedrive" onclick="switchOlxTab('redrive')">
          <i class="fa-solid fa-repeat" style="color:#0284c7;"></i> ReDrive Trade-In Pipeline: SA &rarr; Sales &rarr; OLXmobbi
          <span class="pv-badge-hot">EVOLVE 2026</span>
        </button>
      </div>

      <!-- TAB 1: REKAP TIM SPV -->
      <div id="sectionOlxRekap">

      <!-- 1. HERO SHOWCASE: RINGKASAN CLOSING DEAL OLX MOBBI KIARACONDONG -->
      <section class="olx-board-hero">
        <div class="olx-board-header">
          <div class="olx-board-title-group">
            <h2>
              <i class="fa-solid fa-award" style="color:#f59e0b;"></i>
              TUNAS TOYOTA KIARACONDONG
            </h2>
            <div style="font-size:12.5px; color:#fecdd3; margin-top:4px; font-weight:600; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-circle-check" style="color:#34d399;"></i> Papan Prestasi &amp; Rekapitulasi Resmi Transaksi Trade-In OLX Mobbi Periode 2026
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="olx-brand-pill">
              <span class="olx-mobbi-badge">CLOSING olx mobbi</span>
              <span class="olx-mobbi-sub">member of ASTRA</span>
            </div>
          </div>
        </div>

        <!-- 4 SHOWCASE SLOTS (ALVIN, FERYANTO/RYAN, MUHAMMAD CAISARIVA/RIVA, GRAND TOTAL) -->
        <div class="olx-podium-grid" id="olxPodiumGrid">
          <!-- Populated dynamically via JS -->
        </div>
      </section>

      <!-- 2. PAPAN REKAP DEAL BULANAN PER SPV (ALVIN | FERYANTO | MUHAMMAD CAISARIVA) -->
      <section class="olx-matrix-card">
        <div class="olx-matrix-header">
          <div style="display:flex; align-items:center; gap:14px;">
            <span class="olx-matrix-badge-tag">
              <i class="fa-solid fa-calendar-check"></i> REKAP BULANAN
            </span>
            <div>
              <h3 style="font-size:16px; font-weight:900; margin:0; color:#ffffff;">Papan Rekap Closing Deal Bulanan Tim Supervisor</h3>
              <p style="font-size:12px; color:#94a3b8; margin:3px 0 0;">Distribusi realisasi trade-in OLX per tim supervisor periode Januari - Desember 2026</p>
            </div>
          </div>
          <div style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); border-radius: 20px; padding: 6px 14px; font-size: 12px; font-weight: 700; color: #cbd5e1; display: flex; align-items: center; gap: 6px;">
            <i class="fa-solid fa-circle-check" style="color:#10b981;"></i> Terverifikasi Data Excel Cabang Kiaracondong
          </div>
        </div>

        <div class="olx-matrix-table-wrap">
          <table class="olx-matrix-table">
            <thead>
              <tr>
                <th style="width: 190px; text-align: left; padding: 18px 22px;">
                  <span style="font-size: 12px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.8px;">PERIODE BULAN</span>
                </th>
                <th style="width: 210px;">
                  <div class="olx-matrix-spv-header">
                    <img src="../images/olx_top/spv_alvin.jpg" alt="Alvin" class="olx-matrix-spv-avatar" style="border: 2.5px solid #38bdf8;" onerror="this.src='../images/default-avatar.png'">
                    <span class="olx-matrix-spv-name" style="color: #ffffff; font-size: 14.5px; font-weight: 900;">ALVIN</span>
                    <span style="background: rgba(56, 189, 248, 0.2); color: #7dd3fc; font-size: 10.5px; padding: 2px 10px; border-radius: 12px; font-weight: 700; border: 1px solid rgba(56, 189, 248, 0.3);">Supervisor 1</span>
                  </div>
                </th>
                <th style="width: 210px;">
                  <div class="olx-matrix-spv-header">
                    <img src="../images/olx_top/spv_ryan.jpg" alt="Feryanto / Ryan" class="olx-matrix-spv-avatar" style="border: 2.5px solid #c084fc;" onerror="this.src='../images/default-avatar.png'">
                    <span class="olx-matrix-spv-name" style="color: #ffffff; font-size: 14.5px; font-weight: 900;">FERYANTO / RYAN</span>
                    <span style="background: rgba(192, 132, 252, 0.2); color: #e9d5ff; font-size: 10.5px; padding: 2px 10px; border-radius: 12px; font-weight: 700; border: 1px solid rgba(192, 132, 252, 0.3);">Supervisor 2</span>
                  </div>
                </th>
                <th style="width: 210px;">
                  <div class="olx-matrix-spv-header">
                    <img src="../images/olx_top/spv_riva.jpg" alt="Muhammad Caisariva / Riva" class="olx-matrix-spv-avatar" style="border: 2.5px solid #34d399;" onerror="this.src='../images/default-avatar.png'">
                    <span class="olx-matrix-spv-name" style="color: #ffffff; font-size: 14.5px; font-weight: 900;">MUHAMMAD CAISARIVA / RIVA</span>
                    <span style="background: rgba(52, 211, 153, 0.2); color: #a7f3d0; font-size: 10.5px; padding: 2px 10px; border-radius: 12px; font-weight: 700; border: 1px solid rgba(52, 211, 153, 0.3);">Supervisor 3</span>
                  </div>
                </th>
                <th style="width: 170px;">
                  <div class="olx-matrix-spv-header">
                    <div style="width: 54px; height: 54px; border-radius: 50%; background: linear-gradient(135deg, #1e293b, #0f172a); border: 2.5px solid #f59e0b; display: flex; align-items: center; justify-content: center; color: #fbbf24; font-size: 22px; margin: 0 auto 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
                      <i class="fa-solid fa-chart-line"></i>
                    </div>
                    <span style="color: #ffffff; font-size: 14px; font-weight: 900;">TOTAL DEALER</span>
                    <span style="background: rgba(245, 158, 11, 0.2); color: #fef08a; font-size: 10.5px; padding: 2px 10px; border-radius: 12px; font-weight: 700; border: 1px solid rgba(245, 158, 11, 0.3);">Akumulasi Bulanan</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody id="olxMatrixBody">
              <!-- Rendered via JS -->
            </tbody>
            <tfoot id="olxMatrixFoot">
              <!-- Rendered via JS -->
            </tfoot>
          </table>
        </div>
      </section>

      <!-- 3. DAILY BOARD MONITORING PROGRESS - BULAN OKTOBER 2026 -->
      <section class="olx-matrix-card" id="sectionDailyBoard">
        <div class="olx-matrix-header" style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);">
          <div style="display:flex; align-items:center; gap:14px;">
            <span class="olx-matrix-badge-tag" style="background: linear-gradient(135deg, #f59e0b, #d97706); box-shadow: 0 3px 10px rgba(245, 158, 11, 0.35);">
              <i class="fa-solid fa-clipboard-list"></i> DAILY BOARD
            </span>
            <div>
              <h3 style="font-size:16px; font-weight:900; margin:0; color:#ffffff; display:flex; align-items:center; gap:8px;">
                DAILY BOARD MONITORING PROGRESS &mdash; OKTOBER 2026
                <span style="font-size:11px; font-weight:800; background:rgba(255,255,255,0.18); padding:3px 9px; border-radius:20px; color:#fef08a;">BRANCH: KIARACONDONG</span>
              </h3>
              <p style="font-size:12px; color:#cbd5e1; margin:3px 0 0;">Monitoring harian unit trade-in OLX masuk: Sales, Konsumen, Tipe Unit, Harga, KM, Pajak, dan Status Negosiasi</p>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 20px; padding: 6px 14px; font-size: 12px; font-weight: 700; color: #f8fafc; display: flex; align-items: center; gap: 6px;">
              <i class="fa-solid fa-check-double" style="color:#34d399;"></i> 17 Unit Terdata &bull; 2 Closing Deal
            </div>
          </div>
        </div>

        <!-- KPI SUMMARY CARDS -->
        <div style="padding: 20px 24px 10px; background: #fafafa; border-bottom: 1px solid #e2e8f0;">
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px;">
            <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:12px 16px; display:flex; align-items:center; gap:12px; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
              <div style="width:40px; height:40px; border-radius:10px; background:#eff6ff; color:#2563eb; display:flex; align-items:center; justify-content:center; font-size:17px;">
                <i class="fa-solid fa-car-side"></i>
              </div>
              <div>
                <div style="font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase;">TOTAL UNIT</div>
                <div style="font-size:18px; font-weight:900; color:#0f172a;" id="dbKpiTotal">17 Unit</div>
              </div>
            </div>

            <div style="background:#ffffff; border:1px solid #a7f3d0; border-radius:14px; padding:12px 16px; display:flex; align-items:center; gap:12px; box-shadow: 0 2px 8px rgba(16,185,129,0.08);">
              <div style="width:40px; height:40px; border-radius:10px; background:#ecfdf5; color:#059669; display:flex; align-items:center; justify-content:center; font-size:17px;">
                <i class="fa-solid fa-trophy"></i>
              </div>
              <div>
                <div style="font-size:11px; font-weight:700; color:#059669; text-transform:uppercase;">CLOSING DEAL</div>
                <div style="font-size:18px; font-weight:900; color:#065f46;" id="dbKpiDeal">2 Unit (Rp 327 Jt)</div>
              </div>
            </div>

            <div style="background:#ffffff; border:1px solid #fde68a; border-radius:14px; padding:12px 16px; display:flex; align-items:center; gap:12px; box-shadow: 0 2px 8px rgba(245,158,11,0.08);">
              <div style="width:40px; height:40px; border-radius:10px; background:#fffbeb; color:#d97706; display:flex; align-items:center; justify-content:center; font-size:17px;">
                <i class="fa-solid fa-magnifying-glass-dollar"></i>
              </div>
              <div>
                <div style="font-size:11px; font-weight:700; color:#d97706; text-transform:uppercase;">CEK HARGA</div>
                <div style="font-size:18px; font-weight:900; color:#92400e;" id="dbKpiCekHarga">9 Unit</div>
              </div>
            </div>

            <div style="background:#ffffff; border:1px solid #bfdbfe; border-radius:14px; padding:12px 16px; display:flex; align-items:center; gap:12px; box-shadow: 0 2px 8px rgba(37,99,235,0.08);">
              <div style="width:40px; height:40px; border-radius:10px; background:#eff6ff; color:#2563eb; display:flex; align-items:center; justify-content:center; font-size:17px;">
                <i class="fa-solid fa-clipboard-check"></i>
              </div>
              <div>
                <div style="font-size:11px; font-weight:700; color:#2563eb; text-transform:uppercase;">CEK INSPEKSI</div>
                <div style="font-size:18px; font-weight:900; color:#1e40af;" id="dbKpiInspeksi">4 Unit</div>
              </div>
            </div>

            <div style="background:#ffffff; border:1px solid #e9d5ff; border-radius:14px; padding:12px 16px; display:flex; align-items:center; gap:12px; box-shadow: 0 2px 8px rgba(124,58,237,0.08);">
              <div style="width:40px; height:40px; border-radius:10px; background:#faf5ff; color:#7c3aed; display:flex; align-items:center; justify-content:center; font-size:17px;">
                <i class="fa-solid fa-calendar-check"></i>
              </div>
              <div>
                <div style="font-size:11px; font-weight:700; color:#7c3aed; text-transform:uppercase;">JADWAL CEK</div>
                <div style="font-size:18px; font-weight:900; color:#5b21b6;" id="dbKpiJadwal">2 Unit</div>
              </div>
            </div>
          </div>
        </div>

        <!-- FILTER & SEARCH TOOLBAR -->
        <div style="padding: 14px 24px; background: #ffffff; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <div style="position:relative;">
              <i class="fa-solid fa-magnifying-glass" style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#94a3b8; font-size:12px;"></i>
              <input type="text" id="dbSearchInput" placeholder="Cari Sales, Konsumen, Model..." onkeyup="filterDailyBoard()" style="padding: 8px 14px 8px 32px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-size: 13px; font-weight: 600; color: #1e293b; background: #f8fafc; outline: none; width: 230px;" />
            </div>

            <select id="dbFilterSpv" onchange="filterDailyBoard()" style="padding: 8px 14px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-size: 13px; font-weight: 700; color: #1e293b; background: #f8fafc; outline: none;">
              <option value="all">Semua Tim SPV</option>
              <option value="RYAN">Tim Ryan (10 Unit)</option>
              <option value="ALVIN">Tim Alvin (6 Unit)</option>
              <option value="RIVA">Tim Riva (1 Unit)</option>
            </select>

            <select id="dbFilterStatus" onchange="filterDailyBoard()" style="padding: 8px 14px; border-radius: 10px; border: 1.5px solid #cbd5e1; font-size: 13px; font-weight: 700; color: #1e293b; background: #f8fafc; outline: none;">
              <option value="all">Semua Keterangan / Status</option>
              <option value="Deal">Deal (Closing)</option>
              <option value="Cek Harga">Cek Harga</option>
              <option value="Cek Inspeksi">Cek Inspeksi</option>
              <option value="Jadwal">Jadwal Cek / Liat</option>
            </select>
          </div>

          <div style="font-size:12.5px; font-weight:700; color:#64748b;" id="dbCounterLabel">
            Menampilkan <span style="color:#0f172a; font-weight:900;" id="dbShowingCount">17</span> dari 17 unit
          </div>
        </div>

        <!-- TABLE OF 17 DAILY BOARD UNITS -->
        <div class="olx-matrix-table-wrap">
          <table class="olx-matrix-table" style="text-align: left;">
            <thead>
              <tr style="background:#0f172a;">
                <th style="width: 50px; text-align: center;">NO</th>
                <th style="width: 140px;">SALES</th>
                <th style="width: 120px;">SPV</th>
                <th style="width: 150px;">NAMA KONSUMEN</th>
                <th style="width: 220px;">MERK &amp; TYPE</th>
                <th style="width: 80px; text-align: center;">TAHUN</th>
                <th style="width: 90px; text-align: center;">WARNA</th>
                <th style="width: 140px; text-align: right;">HARGA</th>
                <th style="width: 100px; text-align: center;">KM</th>
                <th style="width: 100px; text-align: center;">PAJAK</th>
                <th style="width: 150px; text-align: center;">KETERANGAN</th>
              </tr>
            </thead>
            <tbody id="dailyBoardTableBody">
              <!-- Rendered dynamically via JS -->
            </tbody>
            <tfoot id="dailyBoardTableFoot">
              <!-- Rendered dynamically via JS -->
            </tfoot>
          </table>
        </div>
      </section>

          </div>
      <!-- END OF TAB 1: sectionOlxRekap -->

      <!-- TAB 2: REDRIVE TRADE-IN PIPELINE -->
      <div id="sectionOlxRedrive" style="display:none;">
        <!-- ReDrive Hero Banner (Slide 12, 19, 20) -->
        <div class="redrive-hero-banner">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px;">
            <div>
              <span style="font-size:11.5px; font-weight:900; background:rgba(255,255,255,0.15); padding:4px 10px; border-radius:6px; letter-spacing:0.8px;">
                <i class="fa-solid fa-arrows-spin"></i> CROSS-FUNCTIONAL ACCELERATOR
              </span>
              <h2 style="font-size:22px; font-weight:900; margin:8px 0 4px; color:#ffffff;">
                ReDrive Trade-In Activation by Service Advisor &amp; OLXmobbi
              </h2>
              <p style="font-size:12.5px; color:#cbd5e1; margin:0; max-width:650px; line-height:1.5;">
                Screening terintegrasi mobil booking servis &gt;2.5 tahun (2018&ndash;2023). Service Advisor bertindak sebagai Brand Ambassador Trade-In, menghubungkan langsung ke tim sales showroom &amp; booth inspeksi gratis OLXmobbi Kircon.
              </p>
            </div>
            <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,255,255,0.2); border-radius:12px; padding:10px 16px; text-align:right;">
              <div style="font-size:10.5px; color:#94a3b8; font-weight:700;">KONVERSI DEAL KAIZEN</div>
              <div style="font-size:20px; font-weight:900; color:#34d399;">35.7% <span style="font-size:12px; font-weight:700; color:#cbd5e1;">(5 of 14)</span></div>
            </div>
          </div>

          <!-- 4 Funnel Metrics -->
          <div class="rd-metric-grid">
            <div class="rd-metric-box">
              <div class="rd-met-val" id="rdMetTotal">14</div>
              <div class="rd-met-lbl">1. Leads Booking Servis</div>
              <div class="rd-met-sub">Mobil &gt;2.5 Tahun (2018-2023)</div>
            </div>
            <div class="rd-metric-box">
              <div class="rd-met-val" id="rdMetSa" style="color:#60a5fa;">14</div>
              <div class="rd-met-lbl">2. SA Profiling Selesai</div>
              <div class="rd-met-sub">Didin, Ficky, Acep terverifikasi</div>
            </div>
            <div class="rd-metric-box">
              <div class="rd-met-val" id="rdMetOlx" style="color:#f59e0b;">9</div>
              <div class="rd-met-lbl">3. Inspeksi OLX Selesai</div>
              <div class="rd-met-sub">64.3% lolos appraisal dealer</div>
            </div>
            <div class="rd-metric-box">
              <div class="rd-met-val" id="rdMetDeal" style="color:#34d399;">5</div>
              <div class="rd-met-lbl">4. Closing SPK Deal</div>
              <div class="rd-met-sub">Tukar Tambah Unit Baru Resmi</div>
            </div>
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="rd-filter-bar">
          <div class="rd-filter-group">
            <span style="font-size:12px; font-weight:800; color:#475569;"><i class="fa-solid fa-filter"></i> Filter Data:</span>
            <select id="filterRdStatus" class="rd-select" onchange="renderRedrivePipeline()">
              <option value="Semua">Semua Status Funnel</option>
              <option value="Menunggu SA">Menunggu Profiling SA</option>
              <option value="Inspeksi OLX">Inspeksi OLXmobbi</option>
              <option value="Negosiasi Sales">Negosiasi Sales</option>
              <option value="Deal SPK">Deal SPK (Closing)</option>
            </select>
            <select id="filterRdSa" class="rd-select" onchange="renderRedrivePipeline()">
              <option value="Semua">Semua Service Advisor</option>
              <option value="Didin">SA Didin</option>
              <option value="Ficky">SA Ficky</option>
              <option value="Acep">SA Acep</option>
            </select>
          </div>
          <div class="rd-filter-group">
            <input type="text" id="searchRdInput" class="rd-search" placeholder="Cari Nopol, Nama, Model..." onkeyup="renderRedrivePipeline()" />
          </div>
        </div>

        <!-- ReDrive Table -->
        <div class="rd-table-card">
          <div class="rd-table-wrap">
            <table class="rd-table">
              <thead>
                <tr>
                  <th style="width: 40px; text-align: center;">No</th>
                  <th>Unit Servis Eksisting</th>
                  <th>Customer &amp; SA Profiler</th>
                  <th>Taksiran OLX &amp; Grade</th>
                  <th>Rekomendasi Unit Baru &amp; Sales</th>
                  <th style="text-align: center;">Status Pipeline</th>
                  <th style="text-align: center;">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody id="redriveTableBody">
                <!-- Rendered dynamically via kacab_redrive_olx.js -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <!-- END OF TAB 2: sectionOlxRedrive -->

      <!-- REDRIVE EDIT MODAL -->
      <div class="rd-modal-overlay" id="redriveEditModal">
        <div class="rd-modal-box">
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:12px; margin-bottom:16px;">
            <h3 style="font-size:16px; font-weight:900; margin:0; color:#0f172a; display:flex; align-items:center; gap:8px;">
              <i class="fa-solid fa-pen-to-square" style="color:#0284c7;"></i> Update Status ReDrive Trade-In
            </h3>
            <button onclick="closeRedriveModal('redriveEditModal')" style="border:none; background:#f1f5f9; width:30px; height:30px; border-radius:50%; cursor:pointer; color:#64748b; font-weight:900;">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <form onsubmit="saveRedriveEdit(event)">
            <input type="hidden" id="editRdId" />
            <div style="margin-bottom:12px;">
              <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Kendaraan &amp; Customer:</label>
              <input type="text" id="editRdNopol" class="rd-search" style="width:100%;" readonly />
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Status Pipeline:</label>
                <select id="editRdStatus" class="rd-select" style="width:100%;">
                  <option value="Menunggu SA">Menunggu SA</option>
                  <option value="Inspeksi OLX">Inspeksi OLX</option>
                  <option value="Negosiasi Sales">Negosiasi Sales</option>
                  <option value="Deal SPK">Deal SPK</option>
                </select>
              </div>
              <div>
                <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Target Unit Baru:</label>
                <input type="text" id="editRdModelBaru" class="rd-search" style="width:100%;" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
              <div>
                <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Assigned Sales:</label>
                <input type="text" id="editRdSales" class="rd-search" style="width:100%;" required />
              </div>
              <div>
                <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Tim SPV:</label>
                <select id="editRdSpv" class="rd-select" style="width:100%;">
                  <option value="ALVIN">Tim Alvin (SPV 1)</option>
                  <option value="FERYANTO / RYAN">Tim Feryanto / Ryan (SPV 2)</option>
                  <option value="MUHAMMAD CAISARIVA">Tim Riva (SPV 3)</option>
                </select>
              </div>
            </div>

            <div style="margin-bottom:16px;">
              <label style="font-size:11px; font-weight:800; color:#475569; display:block; margin-bottom:4px;">Catatan Progress / Negosiasi:</label>
              <textarea id="editRdNotes" class="rd-search" style="width:100%; height:70px; resize:none;" placeholder="Tuliskan catatan tindak lanjut..."></textarea>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" onclick="closeRedriveModal('redriveEditModal')" style="padding:9px 16px; border-radius:10px; border:1px solid #cbd5e1; background:#f8fafc; font-weight:700; cursor:pointer;">Batal</button>
              <button type="submit" style="padding:9px 18px; border-radius:10px; border:none; background:linear-gradient(135deg, #0284c7, #0369a1); color:#ffffff; font-weight:800; cursor:pointer;">
                <i class="fa-solid fa-save"></i> Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- REDRIVE DETAIL MODAL -->
      <div class="rd-modal-overlay" id="redriveDetailModal">
        <div class="rd-modal-box">
          <div id="redriveDetailBody">
            <!-- Injected via JS -->
          </div>
        </div>
      </div>
    </main>
  </div>

  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js"></script>
  <script src="../js/kacab_olx.js?v=20261022_okt_v1"></script>
  <script src="../js/pwa-app.js?v=20260918_v8_lux"></script>
<script src="../js/kacab_redrive_olx.js?v=20261007_v1"></script>
</body>

</html>
