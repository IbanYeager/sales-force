<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Database Follow-Up (CRM)</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">
  <link rel="stylesheet" href="/css/followup.css?v=20260922_searchable_filter">
  <link rel="stylesheet" href="/css/radar.css?v=20261202_radar">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2"></script>

  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="manifest" href="/manifest.json">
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
        <!-- Kategori 1: Database & Stok Unit -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-database"></i> Database &amp; Stok Unit</span>
          <a href="followup_database.html" id="navFollowup"><i class="fa-solid fa-bullhorn"></i> Database Follow-Up (CRM)</a>
          <a href="inventory.html" id="navStock"><i class="fa-solid fa-warehouse"></i> Live Stok Unit</a>
        </div>

        <!-- Kategori 2: Polreg & Wilayah Pameran -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-map"></i> Polreg &amp; Wilayah Pameran</span>
          <a href="polreg.html" id="navPolreg"><i class="fa-solid fa-map"></i> Market Mapping</a>
        </div>

        <!-- Kategori 3: Laporan & Otomasi WA -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-robot"></i> Laporan &amp; Otomasi WA</span>
          <a href="monitoring_spv.html" id="navMonitoring"><i class="fa-solid fa-sitemap"></i> Monitoring Tim SPV</a>
          <a href="aktivitas.html" id="navAktivitas"><i class="fa-solid fa-list-check"></i> Monitoring Aktivitas Sales</a>
          <a href="ai_sentinel.html" id="navSentinel"><i class="fa-solid fa-shield-halved"></i> AI Sentinel (SPK &amp; DO)</a>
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
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-funnel-dollar"></i> Pipeline & Sales CRM</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">Database Follow-Up (CRM)</span>
          </div>
          <h2>Ringkasan &amp; Monitoring Hasil Follow-Up Database</h2>
          <p class="page-sub">Ringkasan hasil follow-up database yang sudah dilakukan, 7 tahap konversi funnel, serta monitoring progres tim cabang</p>
        </div>
        <div class="kcb-user">
          <div class="avatar-status">
            <img id="kacabAvatar" src="/image/default-avatar.png" alt="Avatar" onerror="this.src='https://ui-avatars.com/api/?name=Kepala+Cabang&background=0f172a&color=fff'">
            <span class="dot"></span>
          </div>
          <div class="meta">
            <span class="name" id="kacabNama">Kepala Cabang</span>
            <span class="role" id="kacabRole">Branch Manager Kiara Condong</span>
          </div>
        </div>
      </div>

      <!-- VIEW SWITCHER SEGMENTED CONTROL -->
      <div class="fu-view-nav-wrap">
        <div class="fu-view-segmented">
          <button class="fu-view-tab active" id="tabExecutiveView" onclick="switchFollowupView('executive')">
            <i class="fa-solid fa-chart-pie"></i> Ringkasan Hasil Follow-Up
          </button>
          <button class="fu-view-tab" id="tabDatabaseView" onclick="switchFollowupView('database')">
            <i class="fa-solid fa-table-list"></i> Data Customer &amp; Penugasan <span class="badge-count" id="badgeTotalCust">0</span>
          </button>
          <button class="fu-view-tab" id="tabRadarView" onclick="switchFollowupView('radar')">
            <i class="fa-solid fa-map-location-dot"></i> Monitoring Hasil Follow Up Database
          </button>
        </div>
      </div>

      <!-- ============================================================== -->
      <!-- SECTION 1: EXECUTIVE ANALYTICS DASHBOARD                      -->
      <!-- ============================================================== -->
      <div id="sectionExecutiveDashboard">
        <!-- LIVE SYNC BANNER & MODEL FILTER TOOLBAR -->
        <div class="fu-sync-banner">
          <div class="fu-sync-banner-left">
            <div class="fu-sync-icon-box">
              <i class="fa-solid fa-chart-line"></i>
            </div>
            <div class="fu-sync-info">
              <h4>
                <span class="fu-sync-pulse"></span>
                Tunas Toyota Kiara Condong — Ringkasan Hasil Follow-Up Database
              </h4>
              <p id="sheetSourceInfo">Ringkasan progres follow-up database yang sudah dikerjakan beserta konversi ke Hot Prospek, SPK, dan DO</p>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <div class="fu-model-filter-pills">
              <button class="fu-model-btn active" id="btnModelAll" onclick="setDashboardModelFilter('all')">
                <i class="fa-solid fa-layer-group"></i> Semua Model
              </button>
              <button class="fu-model-btn" id="btnModelVeloz" onclick="setDashboardModelFilter('veloz_hybrid')">
                <i class="fa-solid fa-car-side"></i> Veloz Hybrid
              </button>
              <button class="fu-model-btn" id="btnModelOthers" onclick="setDashboardModelFilter('others')">
                <i class="fa-solid fa-car"></i> Others Model
              </button>
            </div>
            <button class="fu-sync-btn-direct" id="btnSyncDirect" onclick="syncGoogleSheetNow()" title="Tarik data sinkronisasi terbaru dari Google Spreadsheet">
              <i class="fa-solid fa-arrows-rotate"></i> Sinkron Spreadsheet
            </button>
            <a href="/api/api_followup.php?action=export_csv" class="fu-sync-btn-direct" id="btnExportCsv" style="background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.3); text-decoration:none;" title="Download CSV database terbaru untuk di-import ke Google Spreadsheet">
              <i class="fa-solid fa-file-csv"></i> Export CSV
            </a>
          </div>
        </div>

        <!-- 7 EXECUTIVE FUNNEL KPI TILES -->
        <div class="fu-funnel-grid-7">
          <!-- Step 1: Potency -->
          <div class="fu-funnel-card step-1">
            <div class="fu-fcard-top">
              <span class="fu-fcard-step-tag">Tahap 1</span>
              <div class="fu-fcard-icon"><i class="fa-solid fa-users"></i></div>
            </div>
            <div class="fu-fcard-name">Potency (Attacklist)</div>
            <div class="fu-fcard-val" id="fnPotency">0</div>
            <div class="fu-fcard-ratio">
              <span>100% Target Base</span>
            </div>
            <div class="fu-fcard-progress-bar">
              <div class="fu-fcard-progress-fill" style="width: 100%;"></div>
            </div>
          </div>

          <!-- Step 2: Cust FU -->
          <div class="fu-funnel-card step-2">
            <div class="fu-fcard-top">
              <span class="fu-fcard-step-tag">Tahap 2</span>
              <div class="fu-fcard-icon"><i class="fa-solid fa-headset"></i></div>
            </div>
            <div class="fu-fcard-name">Customer FU</div>
            <div class="fu-fcard-val" id="fnCustFu">0</div>
            <div class="fu-fcard-ratio ratio-high">
              <i class="fa-solid fa-arrow-right-arrow-left"></i> <span id="fnRatioCustFu">0%</span>
            </div>
            <div class="fu-fcard-progress-bar">
              <div class="fu-fcard-progress-fill" id="fnBarCustFu" style="width: 0%;"></div>
            </div>
          </div>

          <!-- Step 3: Connected -->
          <div class="fu-funnel-card step-3">
            <div class="fu-fcard-top">
              <span class="fu-fcard-step-tag">Tahap 3</span>
              <div class="fu-fcard-icon"><i class="fa-solid fa-phone-volume"></i></div>
            </div>
            <div class="fu-fcard-name">Connected (Terhubung)</div>
            <div class="fu-fcard-val" id="fnConnected">0</div>
            <div class="fu-fcard-ratio">
              <i class="fa-solid fa-percent"></i> <span id="fnRatioConnected">0%</span>
            </div>
            <div class="fu-fcard-progress-bar">
              <div class="fu-fcard-progress-fill" id="fnBarConnected" style="width: 0%;"></div>
            </div>
          </div>

          <!-- Step 4: Contacted -->
          <div class="fu-funnel-card step-4">
            <div class="fu-fcard-top">
              <span class="fu-fcard-step-tag">Tahap 4</span>
              <div class="fu-fcard-icon"><i class="fa-solid fa-comments"></i></div>
            </div>
            <div class="fu-fcard-name">Contacted (2-Way)</div>
            <div class="fu-fcard-val" id="fnContacted">0</div>
            <div class="fu-fcard-ratio">
              <i class="fa-solid fa-percent"></i> <span id="fnRatioContacted">0%</span>
            </div>
            <div class="fu-fcard-progress-bar">
              <div class="fu-fcard-progress-fill" id="fnBarContacted" style="width: 0%;"></div>
            </div>
          </div>

          <!-- Step 5: Hot Prospect -->
          <div class="fu-funnel-card step-5">
            <div class="fu-fcard-top">
              <span class="fu-fcard-step-tag">Tahap 5</span>
              <div class="fu-fcard-icon"><i class="fa-solid fa-fire"></i></div>
            </div>
            <div class="fu-fcard-name">Hot Prospek</div>
            <div class="fu-fcard-val" id="fnHotProspect">0</div>
            <div class="fu-fcard-ratio">
              <i class="fa-solid fa-percent"></i> <span id="fnRatioHotProspect">0%</span>
            </div>
            <div class="fu-fcard-progress-bar">
              <div class="fu-fcard-progress-fill" id="fnBarHotProspect" style="width: 0%;"></div>
            </div>
          </div>

          <!-- Step 6: SPK -->
          <div class="fu-funnel-card step-6">
            <div class="fu-fcard-top">
              <span class="fu-fcard-step-tag">Tahap 6</span>
              <div class="fu-fcard-icon"><i class="fa-solid fa-file-signature"></i></div>
            </div>
            <div class="fu-fcard-name">SPK (Closing)</div>
            <div class="fu-fcard-val" id="fnSpk">0</div>
            <div class="fu-fcard-ratio">
              <i class="fa-solid fa-percent"></i> <span id="fnRatioSpk">0%</span>
            </div>
            <div class="fu-fcard-progress-bar">
              <div class="fu-fcard-progress-fill" id="fnBarSpk" style="width: 0%;"></div>
            </div>
          </div>

          <!-- Step 7: DO Unit -->
          <div class="fu-funnel-card step-7">
            <div class="fu-fcard-top">
              <span class="fu-fcard-step-tag">Tahap 7</span>
              <div class="fu-fcard-icon"><i class="fa-solid fa-truck-ramp-box"></i></div>
            </div>
            <div class="fu-fcard-name">DO (Delivery)</div>
            <div class="fu-fcard-val" id="fnDo">0</div>
            <div class="fu-fcard-ratio ratio-high">
              <i class="fa-solid fa-trophy"></i> <span id="fnRatioDo">0%</span>
            </div>
            <div class="fu-fcard-progress-bar">
              <div class="fu-fcard-progress-fill" id="fnBarDo" style="width: 0%;"></div>
            </div>
          </div>
        </div>

        <!-- CHARTS ROW 1 (2 Columns: Funnel Conversion Chart & SPV Follow-Up Chart) -->
        <div class="fu-charts-row-2">
          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-filter" style="color:#3b82f6;"></i> Funnel Konversi Follow-Up (7 Tahap)</h3>
                <span class="card-sub">Perjalanan leads dari Potensi awal hingga Delivery Unit (DO)</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap">
              <canvas id="chartFunnelConversion"></canvas>
            </div>
          </div>

          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-user-tie" style="color:#0ea5e9;"></i> Grafik Follow-Up Per Supervisor (SPV)</h3>
                <span class="card-sub">Perbandingan hasil Customer Follow-Up, Hot Prospek, SPK, dan DO per tim SPV</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap">
              <canvas id="chartSpvFollowup"></canvas>
            </div>
          </div>
        </div>

        <!-- CHART ROW: UNIT TERJUAL (SPK & DO) PER MODEL -->
        <div class="fu-chart-card" style="margin-bottom:20px;">
          <div class="fu-chart-card-head">
            <div>
              <h3><i class="fa-solid fa-car-side" style="color:#16a34a;"></i> Grafik Unit Terjual (SPK &amp; DO) per Model</h3>
              <span class="card-sub">Rincian model unit yang terjual (SPK &amp; DO) dari hasil follow-up database beserta jumlah unitnya</span>
            </div>
          </div>
          <div class="fu-chart-canvas-wrap" style="height:420px;">
            <canvas id="chartSoldUnits"></canvas>
          </div>
        </div>

        <!-- CHARTS ROW: MONTHLY TREND (APR - DES) & SALES FOLLOW-UP -->
        <div class="fu-charts-row-2">
          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-calendar-check" style="color:#059669;"></i> Tren Bulanan Follow-Up &amp; Hasil DO (April – Desember 2026)</h3>
                <span class="card-sub">Jumlah database yang sudah di-follow up per bulan beserta total hasil DO</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap">
              <canvas id="chartMonthlyFollowupDo"></canvas>
            </div>
            <div class="fu-chart-chips-wrap">
              <div class="fu-chart-chip">
                <span class="fu-chip-dot" style="background:#3b82f6;"></span>
                <span>Total FU (Apr–Des): <strong id="chipMonthlyTotalFu">0</strong></span>
              </div>
              <div class="fu-chart-chip">
                <span class="fu-chip-dot" style="background:#059669;"></span>
                <span>Total DO (Apr–Des): <strong id="chipMonthlyTotalDo">0 Unit</strong></span>
              </div>
            </div>
          </div>

          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-users" style="color:#eb0a1e;"></i> Grafik Hasil Follow-Up Per Sales</h3>
                <span class="card-sub">Jumlah customer yang sudah di-follow up oleh masing-masing wiraniaga</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap" style="height:320px;">
              <canvas id="chartSalesFollowup"></canvas>
            </div>
          </div>
        </div>

        <!-- CHARTS ROW: DATA TYPE (ADDITIONAL VS REPLACEMENT) & CUSTOMER MIGRATION -->
        <div class="fu-charts-row-2">
          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-code-compare" style="color:#2563eb;"></i> Tipe Pembelian Leads (Additional vs Replacement)</h3>
                <span class="card-sub">Distribusi transaksi leads repurchase: Penambahan Unit vs Penggantian Mobil</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap">
              <canvas id="chartDataType"></canvas>
            </div>
            <div class="fu-chart-chips-wrap" id="chipsDataTypeSummary">
              <div class="fu-chart-chip">
                <span class="fu-chip-dot" style="background:#2563eb;"></span>
                <span>Additional: <strong id="chipValAdditional">0 (0%)</strong></span>
              </div>
              <div class="fu-chart-chip">
                <span class="fu-chip-dot" style="background:#059669;"></span>
                <span>Replacement: <strong id="chipValReplacement">0 (0%)</strong></span>
              </div>
              <div class="fu-chart-chip">
                <i class="fa-solid fa-file-signature" style="color:#d7123a;"></i>
                <span>Total SPK Tipe: <strong id="chipValTotalType">0 Unit</strong></span>
              </div>
            </div>
          </div>

          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-arrow-trend-up" style="color:#9333ea;"></i> Pola Migrasi Pelanggan (Customer Migration)</h3>
                <span class="card-sub">Upgrade kelas unit, Straight Replacement (sekelas), atau Downgrade</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap">
              <canvas id="chartCustomerMigration"></canvas>
            </div>
            <div class="fu-chart-chips-wrap" id="chipsMigrationSummary">
              <div class="fu-chart-chip">
                <span class="fu-chip-dot" style="background:#9333ea;"></span>
                <span>Upgrade: <strong id="chipValUpgrade">0</strong></span>
              </div>
              <div class="fu-chart-chip">
                <span class="fu-chip-dot" style="background:#3b82f6;"></span>
                <span>Straight: <strong id="chipValStraight">0</strong></span>
              </div>
              <div class="fu-chart-chip">
                <span class="fu-chip-dot" style="background:#f59e0b;"></span>
                <span>Downgrade: <strong id="chipValDowngrade">0</strong></span>
              </div>
            </div>
          </div>
        </div>

        <!-- CHARTS ROW 2 (2 Columns: Remarks Response, Top Models) -->
        <div class="fu-charts-row-2">
          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-comments-dollar" style="color:#10b981;"></i> Distribusi Respon Follow-Up</h3>
                <span class="card-sub">Status hasil kontak wiraniaga</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap">
              <canvas id="chartResponseDistribution"></canvas>
            </div>
          </div>

          <div class="fu-chart-card">
            <div class="fu-chart-card-head">
              <div>
                <h3><i class="fa-solid fa-car-rear" style="color:#d7123a;"></i> Top Model Kendaraan</h3>
                <span class="card-sub">Basis model kendaraan repurchase</span>
              </div>
            </div>
            <div class="fu-chart-canvas-wrap">
              <canvas id="chartTopModels"></canvas>
            </div>
          </div>
        </div>

        <!-- SPV FOLLOW-UP SUMMARY TABLE (KACAB) -->
        <div class="fu-table-card">
          <div class="fu-table-head-bar">
            <h3><i class="fa-solid fa-user-tie" style="color:#d7123a;"></i> Ringkasan Follow-Up Per Supervisor (Tim SPV)</h3>
            <span style="font-size:12px; color:#64748b; font-weight:600;" id="spvFollowupCountText">3 Tim Supervisor</span>
          </div>
          <div class="fu-table-scroll-hint"><i class="fa-solid fa-arrows-left-right"></i> Geser tabel ke samping untuk melihat detail lengkap</div>
          <div style="overflow-x:auto; -webkit-overflow-scrolling:touch;">
            <table class="fu-analytics-table">
              <thead>
                <tr>
                  <th>Supervisor (SPV)</th>
                  <th class="num">Sales Aktif FU</th>
                  <th class="num">Total Database</th>
                  <th class="num">Sudah Follow-Up</th>
                  <th class="num">Belum FU</th>
                  <th class="num">Progress FU %</th>
                  <th class="num">Connected</th>
                  <th class="num">Contacted</th>
                  <th class="num">Hot Prospek</th>
                  <th class="num">SPK / DO</th>
                </tr>
              </thead>
              <tbody id="tbodySpvFollowupSummary">
                <tr>
                  <td colspan="10" style="text-align:center; padding:24px; color:#64748b;">Memuat ringkasan follow-up per SPV...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- SALES PERFORMANCE LEADERBOARD TABLE -->
        <div class="fu-table-card">
          <div class="fu-table-head-bar">
            <h3><i class="fa-solid fa-trophy" style="color:#f59e0b;"></i> Leaderboard Performa Follow-Up Wiraniaga (Sales PIC)</h3>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span id="dailyFollowupSummaryBadge" style="font-size:11.5px; color:#1e3a8a; background:#eff6ff; border:1px solid #bfdbfe; padding:4px 10px; border-radius:8px; font-weight:700;">Target: 20/Sales/Hari</span>
              <span style="font-size:12px; color:#64748b; font-weight:600;" id="salesLeaderboardCount">50 Wiraniaga</span>
            </div>
          </div>
          <div class="fu-table-scroll-hint"><i class="fa-solid fa-arrows-left-right"></i> Geser tabel ke samping untuk melihat detail lengkap</div>
          <div style="overflow-x:auto; -webkit-overflow-scrolling:touch;">
            <table class="fu-analytics-table">
              <thead>
                <tr>
                  <th style="width:48px; text-align:center;">No.</th>
                  <th>Nama Wiraniaga</th>
                  <th class="num" title="Total database customer yang dibagikan ke sales">Ditugaskan</th>
                  <th class="num" style="color:#15803d;" title="Jumlah customer yang sudah di-follow up">Sudah FU</th>
                  <th class="num" style="color:#b45309;" title="Jumlah customer yang belum di-follow up">Belum FU</th>
                  <th style="min-width:115px;" title="Persentase penyelesaian follow-up">Progres FU</th>
                  <th class="num" style="min-width:95px;" title="Jumlah database yang di-follow up hari ini &amp; rata-rata per hari">FU / Hari</th>
                  <th style="min-width:120px;" title="Target follow-up harian (20 database/hari)">Target Harian</th>
                  <th class="num">Connected</th>
                  <th class="num">Contacted</th>
                  <th class="num">Hot Prospek</th>
                  <th class="num">SPK</th>
                  <th class="num">DO</th>
                  <th style="text-align:center; min-width:85px;">Aksi</th>
                </tr>
              </thead>
              <tbody id="tbodySalesLeaderboard">
                <tr>
                  <td colspan="10" style="text-align:center; padding:24px; color:#64748b;">Memuat data performa wiraniaga...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ============================================================== -->
      <!-- SECTION 2: MASTER DATABASE CUSTOMER & CRM ACTION MANAGEMENT   -->
      <!-- ============================================================== -->
      <div id="sectionCustomerDatabase" style="display:none;">
        <!-- 5 KPI TILES -->
        <div class="kpi-grid-5">
          <div class="kpi-card card-blue">
            <div class="fu-kpi-head">
              <span class="fu-kpi-lbl">Total Database</span>
              <div class="fu-kpi-icon-wrap fu-kpi-icon-blue">
                <i class="fa-solid fa-users"></i>
              </div>
            </div>
            <div class="fu-kpi-val" id="kpiTotal">0</div>
            <div class="fu-kpi-sub">
              <span class="fu-badge-pill pill-blue"><i class="fa-solid fa-building"></i> Seluruh Cabang</span>
            </div>
          </div>

          <div class="kpi-card card-amber">
            <div class="fu-kpi-head">
              <span class="fu-kpi-lbl">Belum Dihubungi</span>
              <div class="fu-kpi-icon-wrap fu-kpi-icon-amber">
                <i class="fa-solid fa-hourglass-half"></i>
              </div>
            </div>
            <div class="fu-kpi-val" id="kpiPending">0</div>
            <div class="fu-kpi-sub">
              <span class="fu-badge-pill pill-amber"><i class="fa-solid fa-bolt"></i> Prioritas Kontak</span>
            </div>
          </div>

          <div class="kpi-card card-cyan">
            <div class="fu-kpi-head">
              <span class="fu-kpi-lbl">Menunggu Respon</span>
              <div class="fu-kpi-icon-wrap fu-kpi-icon-cyan">
                <i class="fa-solid fa-comments"></i>
              </div>
            </div>
            <div class="fu-kpi-val" id="kpiWaiting">0</div>
            <div class="fu-kpi-sub">
              <span class="fu-badge-pill pill-cyan"><i class="fa-solid fa-clock-rotate-left"></i> Dalam Progres</span>
            </div>
          </div>

          <div class="kpi-card card-purple">
            <div class="fu-kpi-head">
              <span class="fu-kpi-lbl">Tertarik / Servis</span>
              <div class="fu-kpi-icon-wrap fu-kpi-icon-purple">
                <i class="fa-solid fa-thumbs-up"></i>
              </div>
            </div>
            <div class="fu-kpi-val" id="kpiInterested">0</div>
            <div class="fu-kpi-sub">
              <span class="fu-badge-pill pill-purple"><i class="fa-solid fa-fire"></i> Hot Prospect</span>
            </div>
          </div>

          <div class="kpi-card card-emerald">
            <div class="fu-kpi-head">
              <span class="fu-kpi-lbl">Deal / Selesai (SPK)</span>
              <div class="fu-kpi-icon-wrap fu-kpi-icon-emerald">
                <i class="fa-solid fa-circle-check"></i>
              </div>
            </div>
            <div class="fu-kpi-val" id="kpiDeal">0</div>
            <div class="fu-kpi-sub">
              <span class="fu-badge-pill pill-emerald"><i class="fa-solid fa-trophy"></i> Closing SPK</span>
            </div>
          </div>

          <div class="kpi-card card-teal">
            <div class="fu-kpi-head">
              <span class="fu-kpi-lbl">Hasil DO (Delivery)</span>
              <div class="fu-kpi-icon-wrap" style="background:linear-gradient(135deg,#0d9488,#14b8a6); color:#ffffff; box-shadow:0 6px 14px rgba(13,148,136,0.28);">
                <i class="fa-solid fa-car-side"></i>
              </div>
            </div>
            <div class="fu-kpi-val" id="kpiDo">0</div>
            <div class="fu-kpi-sub">
              <span class="fu-badge-pill" style="background:#f0fdfa; color:#0f766e; border:1px solid #99f6e4;"><i class="fa-solid fa-truck-fast"></i> Unit Terkirim (DO)</span>
            </div>
          </div>
        </div>

        <!-- NOTIFIKASI WIRANIAGA SELESAI FOLLOW-UP (SIAP TAMBAH LEADS) -->
        <div id="quotaRefillNotificationBar" style="display:none; margin-bottom:18px;"></div>

        <!-- MASTER ACTION TOOLBAR -->
        <div class="fu-master-toolbar" style="padding:10px 14px; border-radius:14px; margin-bottom:12px;">
          <div class="fu-toolbar-left" style="gap:8px; flex-wrap:wrap;">
            <!-- Hidden File Input for Excel Import -->
            <input type="file" id="excelFileInput" accept=".xlsx, .xls, .csv" style="display:none;" onchange="handleExcelUpload(this)">

            <!-- SMART QUOTA DISTRIBUTION BUTTON (KACAB -> SPV ONLY) -->
            <button class="btn-fu btn-fu-crimson" onclick="openSmartDistributionModal()" title="Bagikan kuota database dari Pool Kacab ke SPV">
              <i class="fa-solid fa-sitemap"></i> Bagi Kuota ke SPV
            </button>

            <button class="btn-fu btn-fu-secondary" onclick="openRecallBySalesModal()" title="Tarik kembali alokasi database dari 1 SPV tertentu ke Pool Kacab">
              <i class="fa-solid fa-user-xmark" style="color:#ea580c;"></i> Tarik DB per SPV
            </button>

            <button class="btn-fu btn-fu-secondary" onclick="openBatchEditModal()" title="Ubah status Connected, Contacted, Prospect, SPK, dan Status Follow-Up sekaligus untuk banyak data atau 1 perusahaan">
              <i class="fa-solid fa-pen-to-square" style="color:#2563eb;"></i> Ubah Massal
            </button>

            <button class="btn-fu btn-fu-secondary" onclick="openAddCustomerModal()">
              <i class="fa-solid fa-user-plus" style="color:#0f172a;"></i> + Customer
            </button>
          </div>

          <div class="fu-toolbar-right" style="gap:6px; flex-wrap:wrap;">
            <button class="btn-fu btn-fu-secondary" id="btnImportExcel" onclick="document.getElementById('excelFileInput').click()" title="Impor data Excel/CSV ke database yang sedang aktif">
              <i class="fa-solid fa-file-excel" style="color:#059669;"></i> Impor Excel
            </button>

            <button class="btn-fu btn-fu-secondary" onclick="openSyncSettingsModal()">
              <i class="fa-solid fa-arrows-rotate" style="color:#0f9d58;"></i> Sync Sheet
            </button>

            <button class="btn-fu btn-fu-secondary" onclick="openTemplateManagerModal()">
              <i class="fa-brands fa-whatsapp" style="color:#16a34a;"></i> Template WA
            </button>

            <a href="/api/api_followup_sync.php?action=export_csv" class="btn-fu btn-fu-secondary">
              <i class="fa-solid fa-file-arrow-down" style="color:#0284c7;"></i> Ekspor CSV
            </a>

            <button class="btn-fu btn-fu-danger-outline" onclick="confirmResetDatabase()" title="Kosongkan database customer (pilih Database Khusus Sales, Radar GPS, atau Semua)">
              <i class="fa-solid fa-trash-can" style="color:#ef4444;"></i> Reset DB
            </button>
          </div>
        </div>

        <!-- BULK ACTION FLOATING BAR -->
        <div id="bulkActionBar" style="display:none; background:#0f172a; color:#ffffff; padding:14px 20px; border-radius:16px; margin-bottom:18px; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; box-shadow:0 10px 30px rgba(215,18,58,0.25);">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:32px; height:32px; border-radius:50%; background:rgba(16,185,129,0.2); color:#10b981; display:flex; align-items:center; justify-content:center; font-size:16px;">
              <i class="fa-solid fa-check"></i>
            </div>
            <span style="font-weight:800; font-size:13.5px;" id="selectedCountSpan">0 customer dipilih</span>
          </div>

          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <select id="bulkSalesSelect" class="fu-select" style="width:auto; padding:8px 14px; font-size:12px; font-weight:700; background:#ffffff; color:#0f172a; border-radius:10px;">
            </select>

            <button class="btn-fu btn-fu-crimson" onclick="executeBulkAssign()">
              <i class="fa-solid fa-user-tie"></i> Tugaskan ke SPV
            </button>

            <button class="btn-fu" style="background:#2563eb; color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(37,99,235,0.35);" onclick="openBatchEditModal('selected')" title="Ubah status respon, connected, prospect, spk untuk customer terpilih">
              <i class="fa-solid fa-pen-to-square"></i> Ubah Data Terpilih
            </button>

            <button class="btn-fu btn-fu-secondary" style="background:rgba(255,255,255,0.15); color:#ffffff !important; border-color:rgba(255,255,255,0.25);" onclick="executeAutoDistribute()">
              <i class="fa-solid fa-scale-balanced" style="color:#ffffff;"></i> Bagi Rata
            </button>

            <button class="btn-fu" style="background:#d97706; color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(245,158,11,0.35);" onclick="executeBulkUnassign()" title="Batalkan pembagian customer terpilih dari sales (kembalikan ke pool)">
              <i class="fa-solid fa-user-xmark"></i> Batalkan Penugasan
            </button>

            <button class="btn-fu" style="background:#ea580c; color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(234,88,12,0.35);" onclick="executeReleaseToPool()" title="Lepas data customer ini ke Pool Rebutan Prospek">
              <i class="fa-solid fa-fire"></i> Lepas ke Pool Rebutan
            </button>

            <button class="btn-fu" style="background:#ef4444; color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(239,68,68,0.3);" onclick="confirmBulkDelete()">
              <i class="fa-solid fa-trash-can"></i> Hapus Terpilih
            </button>
          </div>
        </div>

        <!-- UNIFIED DATABASE INDICATOR BAR -->
        <div class="fu-db-source-tabs" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:12px; background:#f8fafc; padding:8px 14px; border-radius:10px; border:1px solid #e2e8f0;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-size:11.5px; font-weight:700; color:#475569; display:flex; align-items:center; gap:6px;">
              <i class="fa-solid fa-database" style="color:#d7123a;"></i> Sumber Data:
            </span>
            <span style="padding:3px 10px; border-radius:999px; font-size:11px; font-weight:700; display:inline-flex; align-items:center; gap:5px; background:#fef2f2; color:#b91c1c; border:1px solid #fecaca;">
              <i class="fa-solid fa-layer-group"></i> Database Terpadu (Sales &amp; Radar GPS)
            </span>
          </div>
          <div style="font-size:11px; color:#64748b; font-weight:500;" id="dbSourceSubtitleText">
            <i class="fa-solid fa-circle-info" style="color:#0284c7;"></i> Data yang sudah di-FU otomatis terkunci ke Sales terkait
          </div>
        </div>

        <!-- FILTER CONTROLS & SEARCH CARD -->
        <div class="fu-filter-card">
          <div class="fu-input-with-icon">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" class="fu-input" placeholder="Cari nama, no WA, plat, atau unit..." oninput="masterState.filters.search = this.value; loadMasterCustomers();">
          </div>

          <div>
            <select id="filterSpvSelect" class="fu-select" onchange="masterState.filters.spv_filter = this.value; loadMasterStats(); loadMasterCustomers();">
              <option value="all">Semua Tim SPV</option>
            </select>
          </div>

          <div>
            <select id="filterSalesSelect" class="fu-select" onchange="masterState.filters.sales_id = this.value; loadMasterStats(); loadMasterCustomers();">
              <option value="all">Semua Sales PIC</option>
            </select>
          </div>

          <div>
            <select id="filterStatusSelect" class="fu-select" onchange="masterState.filters.status = this.value; loadMasterCustomers();">
              <option value="all">Semua Status Follow Up</option>
              <option value="uncontacted">⭕ Belum Diisi (Contacted & Connected Kosong)</option>
              <option value="belum_fu">Belum Di-Follow Up</option>
              <option value="sudah_fu">Sudah Di-Follow Up (Semua)</option>
              <option value="Menunggu Respon">Menunggu Respon</option>
              <option value="Tertarik / Jadwal Servis">Tertarik / Servis</option>
              <option value="Deal / Selesai">Deal / Selesai</option>
              <option value="Tidak Tertarik">Tidak Tertarik</option>
            </select>
          </div>

          <div>
            <select id="filterCategorySelect" class="fu-select" onchange="masterState.filters.category = this.value; loadMasterCustomers();">
              <option value="all">Semua Kategori</option>
            </select>
          </div>

          <div>
            <select id="filterTypeSelect" class="fu-select" onchange="masterState.filters.dataType = this.value; loadMasterCustomers();">
              <option value="all">Semua Tipe (Additional / Replacement)</option>
              <option value="Additional">Additional (Penambahan Unit)</option>
              <option value="Replacement">Replacement (Penggantian Mobil)</option>
            </select>
          </div>

          <div>
            <select id="filterPrioritySelect" class="fu-select" onchange="masterState.filters.priority = this.value; loadMasterCustomers();">
              <option value="all">Semua Priority Territory</option>
              <option value="Priority 1">🔴 Priority 1 Territory</option>
              <option value="Priority 2">⚪ Priority 2 Territory</option>
              <option value="Priority 3">🟡 Priority 3 Territory</option>
              <option value="Priority 4">🟣 Priority 4 Territory</option>
              <option value="none">➖ Tanpa Priority (Luar Wilayah)</option>
            </select>
          </div>
        </div>

        <!-- DEDICATED SALES PROGRESS SUMMARY STRIP (Appears when a specific sales is selected) -->
        <div id="salesFuProgressBanner" style="display:none; margin-bottom:12px;"></div>

        <!-- MASTER TABLE -->
        <div class="followup-table-wrap">
          <div style="padding:12px 16px; border-bottom:1.5px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; background:#f8fafc;">
            <h3 style="font-size:13.5px; font-weight:800; color:#0f172a; margin:0;">Database Customer Cabang Tunas Toyota Kiara Condong</h3>
            <span style="font-size:11.5px; color:#64748b; font-weight:600;" id="tableCountText">Total: 0 Customer</span>
          </div>

          <div class="followup-table-scroll-container">
            <table class="followup-table">
              <thead>
                <tr>
                  <th style="width:44px; text-align:center;">
                    <input type="checkbox" style="width:17px; height:17px; accent-color:#d7123a; cursor:pointer;" onchange="toggleSelectAll(this.checked)">
                  </th>
                  <th style="width:52px; text-align:center;">No.</th>
                  <th style="min-width:230px;">Customer &amp; Kontak</th>
                  <th style="min-width:210px;">Unit Mobil &amp; Usia</th>
                  <th style="min-width:180px;">Kategori &amp; Klaster</th>
                  <th style="min-width:160px;">Tipe &amp; Migrasi</th>
                  <th style="min-width:185px;">Status Terkini</th>
                  <th style="min-width:205px;">SPV &amp; Sales PIC</th>
                  <th style="max-width:150px;">Catatan</th>
                  <th style="text-align:right; min-width:120px;">Aksi</th>
                </tr>
              </thead>
              <tbody id="masterCustomerTbody">
                <tr>
                  <td colspan="10" style="text-align:center; padding:30px; color:#64748b;">
                    Memuat data...
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        <!-- PAGINATION BAR -->
        <div id="paginationContainer" class="fu-pagination-bar"></div>
      </div>
      </div> <!-- /#sectionCustomerDatabase -->

      <!-- ============================================================== -->
      <!-- SECTION 3: MAPPING RADAR GPS & WILAYAH (KACAB MONITORING)       -->
      <!-- ============================================================== -->
      <div id="sectionRadarMap" style="display:none;">
        <div id="kacabRadarContainer"></div>
      </div>
    </main>
  </div>

  <!-- SCRIPTS -->
  <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
  <script src="/custom_alert.js?v=26"></script>
  <script src="/js/kacab_global.js?v=20261209_v4"></script>
  <script src="/js/sales_superpowers.js?v=20261217_kacab_map_v12"></script>
  <script src="/js/followup_master.js?v=20261217_sold_units_v1"></script>
  <script src="/js/pwa-app.js?v=20261021_v20"></script>
</body>
</html>
