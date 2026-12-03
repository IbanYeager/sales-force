<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SPV Desktop - Database Follow-Up (CRM)</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="../css/style_spv.css?v=20260915_layout_perfect">
  <link rel="stylesheet" href="../css/followup.css?v=20260922_searchable_filter">
  <link rel="stylesheet" href="../css/radar.css?v=20261202_radar">

  <link rel="icon" type="image/x-icon" href="../favicon.ico">
  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#CC0000">
</head>

<body>
  <div class="spv-shell">
    <!-- SIDEBAR -->
    <aside class="spv-sidebar">
      <div class="spv-brand-container">
        <div class="spv-brand-logo">
          <img
            src="https://static.wixstatic.com/media/bce131_784db0a25e784dd7a840402d11e94630~mv2.png/v1/fill/w_680,h_72,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Logo%20Tunas%20Toyota.png"
            alt="Tunas Toyota Logo" class="tunas-logo">
        </div>
        <div class="spv-brand-title">
          <span class="panel-tag"><i class="fa-solid fa-user-tie"></i> SPV PANEL</span>
          <p class="panel-sub">Desktop Supervisor</p>
        </div>
      </div>

      <div class="spv-search-wrap">
        <div class="spv-search-box">
          <i class="fa-solid fa-magnifying-glass spv-search-icon"></i>
          <input type="text" class="spv-search-input" id="spvSearchInput" placeholder="Cari menu & fitur..." autocomplete="off" spellcheck="false">
          <button type="button" class="spv-search-clear" id="spvSearchClear" style="display:none;" title="Bersihkan pencarian">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>

      <nav class="spv-nav">
        <!-- Kategori 1: Overview & Target -->
        <div class="spv-nav-category">
          <span class="spv-category-title"><i class="fa-solid fa-chart-line"></i> Overview &amp; Target</span>
          <a href="index_spv.html" id="navDash"><i class="fa-solid fa-gauge"></i>Dashboard SPV</a>
          <a href="target.html" id="navTarget"><i class="fa-solid fa-bullseye"></i>Target &amp; Pencapaian</a>
          <a href="penjualan_kircon.html" id="navPenjualan"><i class="fa-solid fa-table-list"></i>Penjualan Kircon</a>
          <a href="penjualan_tco.html" id="navTco"><i class="fa-solid fa-gem"></i>Penjualan &amp; Polreg TCO</a>
          <a href="polreg.html" id="navPolreg"><i class="fa-solid fa-map"></i>Peta Polreg Wilayah</a>
          <a href="penjualan_merchandise.html" id="navMerchandise"><i class="fa-solid fa-shirt"></i>Penjualan Merchandise</a>
        </div>

        <!-- Kategori 2: Pipeline & Approval -->
        <div class="spv-nav-category">
          <span class="spv-category-title"><i class="fa-solid fa-funnel-dollar"></i> Pipeline &amp; Approval</span>
          <a href="followup_database.html" id="navFollowup" class="active"><i class="fa-solid fa-bullhorn"></i>Database Follow-Up (CRM)</a>
          <a href="approval.html" id="navApproval"><i class="fa-solid fa-check-to-slot"></i>Otorisasi &amp; Approval<span class="nav-badge" id="navApprovalBadge" style="display:none;">0</span></a>
          <a href="ao_report_spv.html" id="navAO"><i class="fa-solid fa-chalkboard-user"></i>AO Report Cabang</a>
        </div>

        <!-- Kategori 3: Supervisi Tim Sales -->
        <div class="spv-nav-category">
          <span class="spv-category-title"><i class="fa-solid fa-users-gear"></i> Supervisi Tim Sales</span>
          <a href="wiraniaga.html" id="navWiraniaga"><i class="fa-solid fa-users"></i>Tim Wiraniaga</a>
          <a href="aktivitas.html" id="navAktivitas"><i class="fa-solid fa-list-check"></i>Monitoring Aktivitas<span class="nav-badge nav-badge-blue" id="navAktivitasBadge" style="display:none;">0</span></a>
          <a href="riwayat_foto_aktivitas.html" id="navFotoAktivitas"><i class="fa-solid fa-images"></i>Galeri Foto Aktivitas</a>
          <a href="spv_coaching.html" id="navCoaching"><i class="fa-solid fa-chalkboard-user"></i>Coaching Radar</a>
          <a href="briefing_generator.html" id="navBriefing"><i class="fa-solid fa-wand-magic-sparkles"></i>Briefing Auto-Gen</a>
          <a href="peta_canvassing.html" id="navCanvassing"><i class="fa-solid fa-map-location-dot"></i>Canvassing Heatmap</a>
        </div>

        <!-- Kategori 4: Stok & Operasional -->
        <div class="spv-nav-category">
          <span class="spv-category-title"><i class="fa-solid fa-warehouse"></i> Stok &amp; Operasional</span>
          <a href="inventory.html" id="navInventory"><i class="fa-solid fa-warehouse"></i>Live Stok Unit</a>
          <a href="olx.html" id="navOlx"><i class="fa-solid fa-repeat"></i>Trade-In &amp; OLX</a>
          <a href="mtoyota_service.html" id="navMtoyota"><i class="fa-solid fa-car-on"></i>m-Toyota &amp; Service</a>
          <a href="kelola_data.html" id="navKelola"><i class="fa-solid fa-database"></i>Kelola Data Cabang</a>
        </div>

        <div class="spv-search-empty" id="spvSearchEmpty" style="display:none;">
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
    <main class="spv-main">
      <div class="spv-topbar">
        <div>
          <h2>Master Database Follow-Up Customer</h2>
          <p class="page-sub">Kelola data pembeli mobil, bagi tugas follow-up ke wiraniaga, dan monitor progres closing</p>
        </div>
        <div class="spv-user">
          <div class="avatar-status">
            <img id="spvAvatar" src="../image/default-avatar.png" alt="Avatar" onerror="this.src='https://ui-avatars.com/api/?name=SPV+Toyota&background=0D1B3E&color=fff'">
            <span class="dot"></span>
          </div>
          <div class="meta">
            <span class="name" id="spvNama">Supervisor Tunas</span>
            <span class="role" id="spvRole">SPV Kiara Condong</span>
          </div>
        </div>
      </div>

      <!-- VIEW SWITCHER SEGMENTED CONTROL -->
      <div class="fu-view-nav-wrap">
        <div class="fu-view-segmented">
          <button class="fu-view-tab active" id="tabDatabaseView" onclick="switchFollowupView('database')">
            <i class="fa-solid fa-table-list"></i> Database &amp; Penugasan Tim <span class="badge-count" id="badgeTotalCust">0</span>
          </button>
          <button class="fu-view-tab" id="tabRadarView" onclick="switchFollowupView('radar')">
            <i class="fa-solid fa-map-location-dot"></i> Monitoring Hasil Follow Up Database
          </button>
        </div>
      </div>

      <div id="sectionCustomerDatabase">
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
            <span class="fu-badge-pill pill-blue"><i class="fa-solid fa-building"></i> Tim Supervisi</span>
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
            <span class="fu-kpi-lbl">Deal / Selesai</span>
            <div class="fu-kpi-icon-wrap fu-kpi-icon-emerald">
              <i class="fa-solid fa-circle-check"></i>
            </div>
          </div>
          <div class="fu-kpi-val" id="kpiDeal">0</div>
          <div class="fu-kpi-sub">
            <span class="fu-badge-pill pill-emerald"><i class="fa-solid fa-trophy"></i> Closing Selesai</span>
          </div>
        </div>
      </div>

      <!-- NOTIFIKASI WIRANIAGA SELESAI FOLLOW-UP (SIAP TAMBAH LEADS) -->
      <div id="quotaRefillNotificationBar" style="display:none; margin-bottom:18px;"></div>

      <!-- MASTER ACTION TOOLBAR -->
      <div class="fu-master-toolbar">
        <div class="fu-toolbar-left">
          <!-- Hidden File Input for Excel Import -->
          <input type="file" id="excelFileInput" accept=".xlsx, .xls, .csv" style="display:none;" onchange="handleExcelUpload(this)">

          <button class="btn-fu btn-fu-emerald" id="btnImportExcel" onclick="document.getElementById('excelFileInput').click()" title="Impor data Excel/CSV ke database yang sedang aktif">
            <i class="fa-solid fa-file-excel"></i> Impor Excel / CSV
          </button>

          <!-- SMART QUOTA DISTRIBUTION BUTTON -->
          <button class="btn-fu btn-fu-crimson" onclick="openSmartDistributionModal()">
            <i class="fa-solid fa-bolt-lightning"></i> Bagi Kuota (50 / 100)
          </button>

          <button class="btn-fu btn-fu-secondary" style="background:#fff7ed; color:#c2410c !important; border:1px solid #fed7aa;" onclick="openRecallBySalesModal()" title="Batalkan dan tarik semua database dari 1 sales tertentu">
            <i class="fa-solid fa-user-xmark" style="color:#ea580c;"></i> Tarik DB per Sales
          </button>

          <button class="btn-fu btn-fu-secondary" style="background:#eff6ff; color:#1d4ed8 !important; border:1px solid #bfdbfe;" onclick="openBatchEditModal()" title="Ubah status Connected, Contacted, Prospect, SPK, dan Status Follow-Up sekaligus untuk banyak data atau 1 perusahaan">
            <i class="fa-solid fa-pen-to-square" style="color:#2563eb;"></i> Ubah Data Massal
          </button>

          <button class="btn-fu btn-fu-secondary" onclick="openAddCustomerModal()">
            <i class="fa-solid fa-user-plus"></i> + Customer
          </button>
        </div>

        <div class="fu-toolbar-right">
          <button class="btn-fu btn-fu-secondary" onclick="openTemplateManagerModal()">
            <i class="fa-brands fa-whatsapp" style="color:#25D366; font-size:14px;"></i> Template WA
          </button>

          <button class="btn-fu btn-fu-secondary" onclick="openSyncSettingsModal()">
            <i class="fa-solid fa-arrows-rotate" style="color:#0f9d58; font-size:13px;"></i> Sync Sheet
          </button>

          <a href="../api/api_followup_sync.php?action=export_csv" class="btn-fu btn-fu-secondary">
            <i class="fa-solid fa-file-arrow-down" style="color:#0284c7; font-size:13px;"></i> Ekspor CSV
          </a>

          <button class="btn-fu btn-fu-danger-outline" onclick="confirmResetDatabase()" title="Kosongkan database customer (pilih Database Khusus Sales, Radar GPS, atau Semua)">
            <i class="fa-solid fa-trash-can" style="color:#ef4444; font-size:13px;"></i> Reset DB
          </button>
        </div>
      </div>

      <!-- BULK ACTION FLOATING / STICKY BAR -->
      <div id="bulkActionBar" style="display:none; background:linear-gradient(135deg, #0d1b3e 0%, #16305f 100%); color:#ffffff; padding:14px 20px; border-radius:16px; margin-bottom:18px; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; box-shadow:0 10px 30px rgba(13,27,62,0.35);">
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
            <i class="fa-solid fa-user-check"></i> Tugaskan ke Sales
          </button>

          <button class="btn-fu" style="background:#2563eb; color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(37,99,235,0.35);" onclick="openBatchEditModal('selected')" title="Ubah status respon, connected, prospect, spk untuk customer terpilih">
            <i class="fa-solid fa-pen-to-square"></i> Ubah Data Terpilih
          </button>

          <button class="btn-fu btn-fu-secondary" style="background:rgba(255,255,255,0.15); color:#ffffff !important; border-color:rgba(255,255,255,0.25);" onclick="executeAutoDistribute()">
            <i class="fa-solid fa-scale-balanced" style="color:#ffffff;"></i> Bagi Rata
          </button>

          <button class="btn-fu" style="background:linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(245,158,11,0.35);" onclick="executeBulkUnassign()" title="Batalkan pembagian customer terpilih dari sales (kembalikan ke pool)">
            <i class="fa-solid fa-user-xmark"></i> Batalkan Penugasan
          </button>

          <button class="btn-fu" style="background:linear-gradient(135deg, #ea580c 0%, #c2410c 100%); color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(234,88,12,0.35);" onclick="executeReleaseToPool()" title="Lepas data customer ini ke Pool Rebutan Prospek">
            <i class="fa-solid fa-fire"></i> Lepas ke Pool Rebutan
          </button>

          <button class="btn-fu" style="background:#ef4444; color:#ffffff !important; border:none; box-shadow:0 4px 12px rgba(239,68,68,0.3);" onclick="confirmBulkDelete()">
            <i class="fa-solid fa-trash-can"></i> Hapus Terpilih
          </button>
        </div>
      </div>

      <!-- UNIFIED DATABASE INDICATOR BAR -->
      <div class="fu-db-source-tabs" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom:16px; background:#ffffff; padding:10px 16px; border-radius:16px; border:1.5px solid #e2e8f0; box-shadow:0 4px 14px rgba(0,0,0,0.03);">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:12.5px; font-weight:800; color:#0f172a; margin-right:6px; display:flex; align-items:center; gap:6px;">
            <i class="fa-solid fa-database" style="color:#d7123a;"></i> Sumber Data:
          </span>
          <span style="padding:7px 14px; border-radius:10px; font-size:12.5px; font-weight:800; display:inline-flex; align-items:center; gap:6px; background:linear-gradient(135deg, #d7123a 0%, #991b1b 100%); color:#ffffff; box-shadow:0 4px 12px rgba(215,18,58,0.22);">
            <i class="fa-solid fa-layer-group"></i> Database Terpadu (Penugasan Sales &amp; Radar GPS)
          </span>
        </div>
        <div style="font-size:11.5px; color:#64748b; font-weight:600;" id="dbSourceSubtitleText">
          <i class="fa-solid fa-shield-halved" style="color:#0284c7;"></i> Hanya menampilkan database yang dibagikan Kacab kepada tim Anda — bagikan ke wiraniaga tim Anda
        </div>
      </div>

      <!-- FILTER CONTROLS & SEARCH CARD -->
      <div class="fu-filter-card">
        <div class="fu-input-with-icon">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" class="fu-input" placeholder="Cari nama, no WA, plat, atau unit..." oninput="masterState.filters.search = this.value; loadMasterCustomers();">
        </div>

        <div>
          <select id="filterSalesSelect" class="fu-select" onchange="masterState.filters.sales_id = this.value; loadMasterStats(); loadMasterCustomers();">
            <option value="all">Semua Sales PIC</option>
          </select>
        </div>

        <div>
          <select id="filterStatusSelect" class="fu-select" onchange="masterState.filters.status = this.value; loadMasterCustomers();">
            <option value="all">Semua Status Follow Up</option>
            <option value="uncontacted">â­• Belum Diisi (Contacted & Connected Kosong)</option>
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

      <!-- NOTIFY SALES QUICK BAR -->
      <div style="background:linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border:1.5px solid #bbf7d0; border-radius:16px; padding:12px 18px; margin-bottom:18px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; align-items:center; gap:10px; font-size:13px; font-weight:800; color:#166534;">
          <div style="width:36px; height:36px; border-radius:10px; background:#10b981; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 4px 10px rgba(16,185,129,0.3);">
            <i class="fa-brands fa-whatsapp"></i>
          </div>
          <div>
            <div style="line-height:1.2;">Kirim Instruksi Tugas ke WhatsApp Sales:</div>
            <div style="font-size:11px; color:#15803d; font-weight:600;">Kirim ringkasan nama &amp; kontak customer langsung ke chat WA wiraniaga</div>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <select id="assignTaskSalesSelect" class="fu-select" style="width:auto; padding:8px 14px; font-size:12px; font-weight:700; background:#ffffff;">
          </select>
          <button class="btn-fu btn-fu-emerald" onclick="sendTaskNotificationToSales(document.getElementById('assignTaskSalesSelect').value)">
            <i class="fa-solid fa-paper-plane"></i> Kirim Tugas via WA
          </button>
        </div>
      </div>

      <!-- DEDICATED SALES PROGRESS SUMMARY STRIP (Appears when a specific sales is selected) -->
      <div id="salesFuProgressBanner" style="display:none; margin-bottom:12px;"></div>

      <!-- MASTER TABLE -->
      <div class="followup-table-wrap">
        <div style="padding:12px 16px; border-bottom:1.5px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; background:#f8fafc;">
          <h3 style="font-size:13.5px; font-weight:800; color:#0f172a; margin:0;">Database Customer Follow-Up</h3>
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
                <th style="min-width:190px;">Sales PIC</th>
                <th style="max-width:150px;">Catatan</th>
                <th style="text-align:right; min-width:120px;">Aksi</th>
              </tr>
            </thead>
            <tbody id="masterCustomerTbody">
              <tr>
                <td colspan="9" style="text-align:center; padding:30px; color:#64748b;">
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

      <!-- MAPPING RADAR TIM SPV -->
      <div id="sectionRadarMap" style="display:none;">
        <div id="spvRadarContainer"></div>
      </div>
    </main>
  </div>

  <!-- SCRIPTS -->
  <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
  <script src="../custom_alert.js?v=26"></script>
  <script src="/js/spv_global.js"></script>
  <script src="/js/sales_superpowers.js?v=20261202_monitoring_v3"></script>
  <script src="/js/followup_master.js?v=20261202_monitoring_v2"></script>
  <script src="/js/pwa-app.js?v=20261021_v20"></script>
</body>
</html>
