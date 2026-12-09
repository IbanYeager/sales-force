<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - AI Sentinel (Laporan SPK & DO)</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="../css/style_kacab.css?v=20260915_layout_perfect">

  <link rel="icon" type="image/x-icon" href="../favicon.ico">
  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#0f172a">
</head>

<body>
  <div class="kcb-shell">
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
          <a href="kelola_data.html" id="navKelola"><i class="fa-solid fa-database"></i> Kelola Master Data</a>
        </div>

        <!-- Kategori 2: Polreg & Wilayah Pameran -->
        <div class="kcb-nav-category">
          <span class="kcb-category-title"><i class="fa-solid fa-map"></i> Polreg &amp; Wilayah Pameran</span>
          <a href="polreg.html" id="navPolreg"><i class="fa-solid fa-map"></i> Peta Polreg &amp; Market Share</a>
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

    <main class="kcb-main">
      <div class="kcb-topbar">
        <div>
          <div class="kcb-breadcrumb">
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-robot"></i> Laporan &amp; Otomasi WA</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">AI Sentinel (SPK &amp; DO)</span>
          </div>
          <h2>AI Sentinel — Pengiriman Laporan SPK &amp; DO Harian</h2>
          <p class="page-sub">Evaluasi ritme target 5-harian SPK &amp; DO serta otomasi pengiriman laporan harian ke WhatsApp</p>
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

      <section class="kcb-card" id="aiSentinelContainer" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:18px 20px; box-shadow:0 1px 3px rgba(15,23,42,0.05); margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:14px; border-bottom:1px solid #f1f5f9; padding-bottom:12px;">
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <h3 style="font-size:15px; font-weight:800; color:#0f172a; margin:0;">
                <i class="fa-solid fa-shield-halved" style="color:#eb0a1e; margin-right:6px;"></i>AI Sentinel Target SPK &amp; DO Harian (Otomasi Laporan WA)
              </h3>
              <span id="sentinelStatusBadge" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; font-weight:700; padding:2px 8px; border-radius:6px; font-size:10.5px;">
                <i class="fa-solid fa-spinner fa-spin"></i> Menganalisis Ritme...
              </span>
            </div>
            <p style="font-size:12px; color:#64748b; margin:3px 0 0 0;">
              Evaluasi target minimal <strong>SPK</strong> per interval 5 hari &amp; laporan DO harian. Jadwal update WhatsApp: 🌅 <strong id="scheduleTextPagi">07:00 Pagi</strong>, ☀️ <strong id="scheduleTextSiang">12:00 Siang</strong>, 🌆 <strong id="scheduleTextSore">17:00 Sore</strong>.
            </p>
          </div>

          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:6px; background:#f8fafc; border:1px solid #e2e8f0; padding:4px 10px; border-radius:8px; font-size:12px;">
              <span style="font-weight:600; color:#475569;"><i class="fa-solid fa-calendar-day" style="color:#64748b;"></i> Periode:</span>
              <select id="selectSimulasiHari" onchange="changeSentinelDay(this.value)" style="border:none; background:transparent; font-weight:700; color:#0f172a; outline:none; cursor:pointer;">
                <option value="">Memuat tanggal hari ini...</option>
              </select>
            </div>

            <button type="button" onclick="syncGoogleSheetNow()" id="btnSyncGoogleSheet" style="background:#059669; color:white; font-weight:600; font-size:12px; border:none; padding:7px 12px; border-radius:8px; display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <i class="fa-solid fa-file-excel"></i> Tarik Google Sheet
            </button>

            <button type="button" onclick="toggleSentinelSettings()" style="background:#f1f5f9; color:#0f172a; font-weight:600; font-size:12px; border:1px solid #cbd5e1; padding:7px 12px; border-radius:8px; display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <i class="fa-solid fa-clock" style="color:#64748b;"></i> Atur Jadwal
            </button>

            <button type="button" onclick="sendKacabAiReportWA()" style="background:#16a34a; color:white; font-weight:600; font-size:12px; border:none; padding:7px 12px; border-radius:8px; display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
              <i class="fa-brands fa-whatsapp" style="font-size:14px;"></i> Kirim WA Manual
            </button>
          </div>
        </div>

        <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div style="font-size:12px; color:#166534; font-weight:700; display:flex; align-items:center; gap:6px;">
            <i class="fa-solid fa-cloud-arrow-down" style="color:#0f9d58;"></i>
            <span>Google Sheet Sinkronisasi:</span>
            <span id="googleSheetSyncStatus" style="font-weight:800; color:#14532d;">Memuat status sinkronisasi...</span>
          </div>
          <a href="https://docs.google.com/spreadsheets/d/1rAht0x-DgMRIM379r2qwoWjhfVAq6xIm846ZwvHujQs/edit?usp=sharing" target="_blank" style="font-size:11.5px; color:#0f9d58; text-decoration:none; font-weight:800; display:inline-flex; align-items:center; gap:4px;">
            <i class="fa-solid fa-arrow-up-right-from-square"></i> Buka Google Spreadsheet
          </a>
        </div>

        <div style="display:flex; align-items:center; gap:8px; margin-bottom:14px; background:#f8fafc; padding:6px; border-radius:12px; border:1px solid #e2e8f0; width:fit-content; flex-wrap:wrap;">
          <span style="font-size:11.5px; font-weight:800; color:#475569; padding:0 8px;"><i class="fa-solid fa-business-time" style="color:#6366f1;"></i> Sesi Laporan:</span>
          <button type="button" class="sentinel-session-tab active" id="tabSessPagi" onclick="switchSentinelSessionTab('pagi')" style="padding:6px 14px; border-radius:8px; border:none; font-size:12px; font-weight:800; cursor:pointer; background:#6366f1; color:white; display:flex; align-items:center; gap:6px;">
            <span id="tabLabelPagi">🌅 Pagi (Briefing 07:00)</span>
          </button>
          <button type="button" class="sentinel-session-tab" id="tabSessSiang" onclick="switchSentinelSessionTab('siang')" style="padding:6px 14px; border-radius:8px; border:none; font-size:12px; font-weight:800; cursor:pointer; background:#e2e8f0; color:#475569; display:flex; align-items:center; gap:6px;">
            <span id="tabLabelSiang">☀️ Siang (Update 12:00)</span>
          </button>
          <button type="button" class="sentinel-session-tab" id="tabSessSore" onclick="switchSentinelSessionTab('sore')" style="padding:6px 14px; border-radius:8px; border:none; font-size:12px; font-weight:800; cursor:pointer; background:#e2e8f0; color:#475569; display:flex; align-items:center; gap:6px;">
            <span id="tabLabelSore">🌆 Sore (Closing 17:00)</span>
          </button>
        </div>

        <div id="sentinelSettingsPanel" style="display:none; background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:12px; padding:16px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
            <div style="font-size:13px; font-weight:800; color:#1e293b;">
              <i class="fa-solid fa-clock-rotate-left" style="color:#4f46e5;"></i> Pengaturan 3 Jadwal Jam Pengiriman Otomatis ke WhatsApp Kacab
            </div>
            <span id="schedulerActiveBadge" style="font-size:11px; background:#dcfce7; color:#166534; font-weight:800; padding:3px 8px; border-radius:6px; border:1px solid #bbf7d0;">
              <i class="fa-solid fa-circle-check"></i> Scheduler 3 Sesi Aktif (07:00 | 12:00 | 17:00)
            </span>
          </div>

          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin-bottom:12px;">
            <div>
              <label style="font-size:11px; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Nomor WhatsApp Kacab:</label>
              <input type="text" id="kacabWaNumberInput" placeholder="081234567890" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:12px; font-weight:700; color:#0f172a; box-sizing:border-box;">
            </div>
            <div>
              <label style="font-size:11px; font-weight:700; color:#475569; display:block; margin-bottom:4px;">🌅 Jam Pagi (Briefing Sales):</label>
              <input type="time" id="kacabSchedulePagiInput" value="07:00" style="width:100%; padding:7px 10px; border-radius:8px; border:1.5px solid #6366f1; font-size:13px; font-weight:800; color:#1e1b4b; background:#eef2ff; box-sizing:border-box; cursor:pointer;">
            </div>
            <div>
              <label style="font-size:11px; font-weight:700; color:#475569; display:block; margin-bottom:4px;">☀️ Jam Siang (Update SPK/DO):</label>
              <input type="time" id="kacabScheduleSiangInput" value="12:00" style="width:100%; padding:7px 10px; border-radius:8px; border:1.5px solid #0284c7; font-size:13px; font-weight:800; color:#0c4a6e; background:#f0f9ff; box-sizing:border-box; cursor:pointer;">
            </div>
            <div>
              <label style="font-size:11px; font-weight:700; color:#475569; display:block; margin-bottom:4px;">🌆 Jam Sore (Closing Harian):</label>
              <input type="time" id="kacabScheduleSoreInput" value="17:00" style="width:100%; padding:7px 10px; border-radius:8px; border:1.5px solid #d97706; font-size:13px; font-weight:800; color:#78350f; background:#fffbeb; box-sizing:border-box; cursor:pointer;">
            </div>
            <div>
              <label style="font-size:11px; font-weight:700; color:#475569; display:block; margin-bottom:4px;">Token Gateway (Opsional Fonnte):</label>
              <input type="password" id="kacabGatewayTokenInput" placeholder="Masukkan token Fonnte API" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:12px; box-sizing:border-box;">
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <p style="font-size:11.5px; color:#64748b; margin:0;">
              <i class="fa-solid fa-circle-info"></i> Laporan otomatis dikirim 3x sehari ke WhatsApp Kacab sesuai jadwal waktu di atas.
            </p>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-sm" onclick="saveSentinelSettings()" style="background:#4f46e5; color:white; font-weight:700; font-size:11.5px; border:none; padding:7px 14px; border-radius:8px; cursor:pointer;">
                <i class="fa-solid fa-floppy-disk"></i> Simpan 3 Jadwal &amp; No. WA
              </button>
              <button class="btn btn-sm" onclick="testCronExecutionNow(event)" style="background:#0284c7; color:white; font-weight:700; font-size:11.5px; border:none; padding:7px 14px; border-radius:8px; cursor:pointer;">
                <i class="fa-solid fa-bolt"></i> Test Kirim Sesi Ini
              </button>
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span style="font-size:12px; font-weight:800; color:#334155; text-transform:uppercase; letter-spacing:0.5px;">
            <i class="fa-solid fa-list-check" style="color:#6366f1; margin-right:4px;"></i> Status Ritme: <span id="sentinelPeriodLabel" style="color:#0f172a;"><i class="fa-solid fa-spinner fa-spin"></i> Menyesuaikan tanggal real-time...</span>
          </span>
          <span style="font-size:11px; color:#94a3b8;"><i class="fa-solid fa-bolt"></i> Evaluasi otomatis real-time</span>
        </div>

        <div id="sentinelListContainer">
          <p class="loading-state" style="padding:15px;"><i class="fa-solid fa-spinner fa-spin"></i> AI sedang menganalisis seluruh data wiraniaga cabang...</p>
        </div>
      </section>
    </main>
  </div>

  <script src="../js/kacab_global.js?v=20261209_v4"></script>
  <script src="../js/ai_sentinel_page.js?v=20261209_v2"></script>
  <script src="../js/pwa-app.js?v=20261021_v20"></script>
</body>

</html>
