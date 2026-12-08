<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Laporan Eksekutif</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">
  <style>
    /* Styling khusus Halaman Laporan Kacab */
    .report-actions {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
      justify-content: flex-end;
    }

    .report-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .rep-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 20px;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.03);
    }

    .rep-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }

    .rep-title {
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
    }

    .rep-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
    }

    .rep-val {
      font-size: 24px;
      font-weight: 900;
      color: var(--text);
    }

    .payment-section {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }

    @media (max-width: 850px) {
      .payment-section {
        grid-template-columns: 1fr;
      }
    }

    .pay-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 22px;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.03);
    }

    .pay-title {
      font-size: 15px;
      font-weight: 800;
      color: var(--text);
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cash-credit-bar {
      height: 12px;
      background: var(--border);
      border-radius: 6px;
      display: flex;
      overflow: hidden;
      margin-bottom: 14px;
    }

    .bar-cash {
      background: var(--green);
      height: 100%;
    }

    .bar-credit {
      background: var(--blue);
      height: 100%;
    }

    .pay-legend {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      font-weight: 700;
    }

    .leasing-row {
      margin-bottom: 12px;
    }

    .lr-info {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 4px;
    }

    .lr-name {
      color: var(--text-2);
    }

    .lr-val {
      color: var(--gold-deep);
    }

    .lr-track {
      height: 6px;
      background: var(--surface-2);
      border-radius: 3px;
      overflow: hidden;
    }

    .lr-fill {
      height: 100%;
      background: #eb0a1e;
      border-radius: 3px;
    }

    /* Print styles */
    @media print {
      body {
        background: white !important;
        color: black !important;
        font-size: 12px !important;
      }

      .kcb-sidebar,
      .report-actions,
      .mh-burger,
      .mh-avatar,
      .kcb-topbar,
      .sidebar-footer {
        display: none !important;
      }

      .kcb-main {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
      }

      .print-only-header,
      .print-only-signatures {
        display: block !important;
      }

      .rep-card, .pay-card, .olx-section {
        border: 1px solid #cbd5e1 !important;
        box-shadow: none !important;
        page-break-inside: avoid;
      }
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

    <!-- MAIN -->
    <main class="kcb-main">
      <!-- PRINT-ONLY LETTERHEAD KOP SURAT DEALER -->
      <div class="print-only-header" style="display:none; margin-bottom:20px; border-bottom:2.5px solid #0f172a; padding-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:14px;">
            <img src="../image/logo_tunas_toyota.png" alt="Tunas Toyota" style="height:50px;">
            <div>
              <h2 style="font-size:17px; font-weight:900; color:#0f172a; margin:0; text-transform:uppercase; letter-spacing:0.5px;">PT TUNAS RIDEAN TBK — TUNAS TOYOTA</h2>
              <p style="font-size:11px; color:#475569; margin:3px 0 0 0;">Cabang Bandung Kiara Condong &middot; Jl. Ibrahim Adjie No. 123, Bandung, Jawa Barat</p>
              <p style="font-size:10px; color:#64748b; margin:1px 0 0 0;">Telp: (022) 730-1234 &middot; Website: tunastoyotabandung.co.id</p>
            </div>
          </div>
          <div style="text-align:right;">
            <span style="font-size:11px; font-weight:800; color:#b91c1c; border:1.5px solid #b91c1c; padding:3px 8px; border-radius:6px; text-transform:uppercase;">Confidential &middot; Internal Executive</span>
            <div style="font-size:10px; color:#64748b; margin-top:4px;">Dicetak pada: <strong id="printTimestamp">-</strong></div>
          </div>
        </div>
      </div>

      <div class="kcb-topbar">
        <div>
          <div class="kcb-breadcrumb">
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-chart-line"></i> Eksekutif &amp; Dashboard</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">Laporan Eksekutif</span>
          </div>
          <h2 id="pageTitle">Laporan Eksekutif Cabang</h2>
          <p class="page-sub"><i class="fa-regular fa-calendar-days" style="color:#64748b; margin-right:4px;"></i> Rekapitulasi performa penjualan &amp; analisis metode pembiayaan — <strong id="lblPeriode">Memuat...</strong></p>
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

      <!-- EXPORT ACTIONS -->
      <div class="report-actions">
        <button class="btn btn-ghost btn-sm" onclick="exportReportPDF()">
          <i class="fa-solid fa-print"></i> Cetak / Export PDF
        </button>
        <button class="btn btn-success btn-sm" onclick="exportReportExcel()">
          <i class="fa-solid fa-file-excel"></i> Export Spreadsheet (.CSV)
        </button>
      </div>

      <!-- EXECUTIVE KPI GRID -->
      <div class="report-grid" style="display:grid; grid-template-columns: repeat(3, 1fr); gap:16px; margin-bottom:24px;">
        <div class="rep-card">
          <div class="rep-head">
            <span class="rep-title">Prospek Cabang</span>
            <div class="rep-icon" style="background:#eff6ff;color:#2563eb;"><i class="fa-solid fa-users"></i></div>
          </div>
          <div class="rep-val" id="repProspekTotal">74 / 288 Lead</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;" id="repProspekPct">26% Tercapai</div>
        </div>

        <div class="rep-card">
          <div class="rep-head">
            <span class="rep-title">Hot Prospek Cabang</span>
            <div class="rep-icon" style="background:#fef3c7;color:#d97706;"><i class="fa-solid fa-fire-flame-curved"></i></div>
          </div>
          <div class="rep-val" id="repHotProspekTotal">49 / 188 Lead</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;" id="repHotProspekPct">26% Tercapai</div>
        </div>

        <div class="rep-card">
          <div class="rep-head">
            <span class="rep-title">Total SPK Bulan Ini</span>
            <div class="rep-icon" style="background:var(--blue-soft);color:var(--blue);"><i class="fa-solid fa-file-signature"></i></div>
          </div>
          <div class="rep-val" id="repSpkTotal">20 / 53 Unit</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;" id="repSpkPct">38% Tercapai</div>
        </div>

        <div class="rep-card">
          <div class="rep-head">
            <span class="rep-title">Delivery Order (DO)</span>
            <div class="rep-icon" style="background:var(--green-soft);color:var(--green);"><i class="fa-solid fa-truck-fast"></i></div>
          </div>
          <div class="rep-val" id="repDoTotal">8 / 38 Unit</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;" id="repDoPct">21% Tercapai</div>
        </div>

        <div class="rep-card">
          <div class="rep-head">
            <span class="rep-title">Outstanding Order</span>
            <div class="rep-icon" style="background:var(--gold-soft);color:var(--gold-deep);"><i class="fa-solid fa-hourglass-half"></i></div>
          </div>
          <div class="rep-val" id="repOutstanding">13 Unit</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;">Proses Inden/Unit</div>
        </div>

        <div class="rep-card">
          <div class="rep-head">
            <span class="rep-title">SPK Batal</span>
            <div class="rep-icon" style="background:var(--red-soft);color:var(--red);"><i class="fa-solid fa-ban"></i></div>
          </div>
          <div class="rep-val" id="repBatalTotal">0 Unit</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;">Tanpa Pembatalan</div>
        </div>
      </div>

      <!-- ═══ PENCAPAIAN TRADE-IN OLX (PER SPV) ═══ -->
      <div class="olx-achieve-card edge-pad" style="margin-top: 24px; background:#fff; padding:20px; border-radius:18px; border:1px solid #e2e8f0; box-shadow:0 4px 14px rgba(0,0,0,0.04);">
        <div class="olx-achieve-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div class="olx-achieve-title-wrap" style="display:flex; align-items:center; gap:12px;">
            <div class="olx-achieve-icon" style="width:42px; height:42px; border-radius:12px; background:#f1f5f9; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:20px;">
              <i class="fa-solid fa-handshake-simple"></i>
            </div>
            <div>
              <h3 class="olx-achieve-title" style="font-size:16px; font-weight:800; color:#1e293b; margin:0;">Pencapaian Trade-In OLX (Per SPV)</h3>
              <p class="olx-achieve-subtitle" style="font-size:12px; color:#64748b; margin:2px 0 0 0;">Rekap Trade-In unit per Supervisor &amp; Hasil Deal</p>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <label for="olxAchievementMonthSelect" style="font-size: 12px; font-weight: 700; color: #64748b;"><i class="fa-regular fa-calendar"></i> Periode:</label>
            <select id="olxAchievementMonthSelect" class="olx-month-select" style="font-size:12px; font-weight:700; padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc;" onchange="loadOlxAchievementData()">
              <option value="all">Semua Bulan (Total)</option>
              <option value="Januari 2026">Januari 2026</option>
              <option value="Februari 2026">Februari 2026</option>
              <option value="Maret 2026">Maret 2026</option>
              <option value="April 2026">April 2026</option>
              <option value="Mei 2026">Mei 2026</option>
              <option value="Juni 2026">Juni 2026</option>
              <option value="Juli 2026">Juli 2026</option>
              <option value="Agustus 2026" selected>Agustus 2026</option>
            </select>
          </div>
        </div>

        <!-- Ringkasan Statistik OLX Global -->
        <div class="olx-overview-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:16px;">
          <div class="olx-ov-card" style="display:flex; align-items:center; gap:12px; background:#f8fafc; padding:14px; border-radius:14px; border:1px solid #e2e8f0;">
            <div class="olx-ov-icon" style="width:38px; height:38px; border-radius:10px; background: #e0f2fe; color: #0284c7; display:flex; align-items:center; justify-content:center; font-size:16px;">
              <i class="fa-solid fa-car-tunnel"></i>
            </div>
            <div>
              <div class="olx-ov-label" style="font-size:11px; font-weight:700; color:#64748b;">Total Unit Trade-In</div>
              <div class="olx-ov-val" id="olxOvTotalUnit" style="font-size:16px; font-weight:800; color:#0f172a;">0 Unit</div>
              <div class="olx-ov-sub" style="font-size:10px; color: #64748b;" id="olxOvSubUnit">Pemeriksaan Unit</div>
            </div>
          </div>

          <div class="olx-ov-card" style="display:flex; align-items:center; gap:12px; background:#f8fafc; padding:14px; border-radius:14px; border:1px solid #e2e8f0;">
            <div class="olx-ov-icon" style="width:38px; height:38px; border-radius:10px; background: #d1fae5; color: #059669; display:flex; align-items:center; justify-content:center; font-size:16px;">
              <i class="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <div class="olx-ov-label" style="font-size:11px; font-weight:700; color:#64748b;">Unit Deal</div>
              <div class="olx-ov-val" id="olxOvTotalDeal" style="font-size:16px; font-weight:800; color:#059669;">0 Deal</div>
              <div class="olx-ov-sub" id="olxOvWinRate" style="font-size:10px; font-weight:700; color:#0284c7;">Win Rate: 0%</div>
            </div>
          </div>
        </div>

        <!-- Container Daftar SPV -->
        <div id="olxSpvContainer" class="olx-spv-list">
          <p class="mini-loading"><i class="fa-solid fa-spinner fa-spin"></i> Memuat data pencapaian OLX per SPV...</p>
        </div>
      </div>

      <!-- PRINT-ONLY SIGNATURE SECTION -->
      <div class="print-only-signatures" style="display:none; margin-top:40px; page-break-inside:avoid;">
        <div style="display:flex; justify-content:space-between; text-align:center; padding:0 30px;">
          <div>
            <div style="font-size:11px; color:#475569; margin-bottom:60px;">Disusun Oleh,<br><strong>Koordinator Supervisor (SPV)</strong></div>
            <div style="font-size:12px; font-weight:800; color:#0f172a; border-top:1px solid #0f172a; padding-top:4px; min-width:180px;">( Tim Supervisor )</div>
          </div>
          <div>
            <div style="font-size:11px; color:#475569; margin-bottom:60px;">Mengetahui &amp; Menyetujui,<br><strong>Kepala Cabang (Kacab)</strong></div>
            <div style="font-size:12px; font-weight:800; color:#0f172a; border-top:1px solid #0f172a; padding-top:4px; min-width:180px;" id="printKacabSignName">( Kepala Cabang )</div>
          </div>
        </div>
      </div>

      </div>
    </main>
  </div>

  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js"></script>
  <script src="../js/kacab_laporan.js?v=20260819_master"></script>

  <script src="../js/pwa-app.js?v=20261021_v20"></script>
</body>

</html>
