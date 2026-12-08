<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kacab Desktop - Galeri Foto Aktivitas</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="/css/style_kacab.css?v={{ time() }}">
  <link rel="stylesheet" href="../css/riwayat_foto_aktivitas.css?v={{ time() }}">

  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#0f172a">
  <style>
    .kcb-gallery-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 20px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
    }
    .gallery-top-hero {
      background: #0f172a !important;
      border: 1px solid #1e293b;
    }
    .view-mode-btn:hover, .view-mode-btn.active {
      background: #eb0a1e !important;
      color: #ffffff !important;
      border-color: #eb0a1e !important;
    }
    @media print {
      .kcb-sidebar, .kcb-topbar, .gallery-filter-toolbar, .view-mode-btn, .hero-right-actions, #galleryLightbox, .gallery-toast-notification {
        display: none !important;
      }
      .kcb-shell {
        display: block !important;
      }
      .kcb-main {
        margin: 0 !important;
        padding: 0 !important;
      }
      .kcb-gallery-card {
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
      }
      .gallery-top-hero {
        background: #0f172a !important;
        color: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        margin-bottom: 20px !important;
      }
      .compact-photo-grid {
        grid-template-columns: repeat(4, 1fr) !important;
        gap: 10px !important;
      }
      .gallery-photo-card {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
        height: 180px !important;
      }
    }
  </style>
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
            <span class="kcb-breadcrumb-item"><i class="fa-solid fa-users-gear"></i> Monitoring Tim & Sales</span>
            <span class="kcb-breadcrumb-sep">/</span>
            <span class="kcb-breadcrumb-item active">Riwayat Foto Aktivitas</span>
          </div>
          <h2 id="pageTitle">Galeri Foto Aktivitas</h2>
          <p class="page-sub">Dokumentasi foto kegiatan pameran, event, dan aktivitas lapangan seluruh sales cabang</p>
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

      <div class="kcb-gallery-card">
        <!-- Top Hero Header Bar -->
        <div class="gallery-top-hero">
          <div class="hero-left">
            <h1>
              <i class="fa-solid fa-images" style="color: #eb0a1e;"></i>
              Galeri Dokumentasi Foto Cabang
            </h1>
            <p>Khusus dokumentasi foto kegiatan pameran &amp; event cabang Kiaracondong</p>
          </div>

          <div class="hero-right-actions">
            <button type="button" class="btn-bulk-upload-trigger" onclick="openBulkUploadModal()" title="Upload Banyak Foto Aktivitas Sekaligus" style="background: linear-gradient(135deg, #eb0a1e, #b30816); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); border-radius: 20px; font-size: 11.5px; font-weight: 800; padding: 6px 16px; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; box-shadow: 0 4px 12px rgba(235,10,30,0.35); transition: all 0.2s;">
              <i class="fa-solid fa-cloud-arrow-up"></i> Upload Banyak Foto
            </button>
            <div style="background: rgba(255,255,255,0.15); padding: 6px 14px; border-radius: 20px; font-size: 11.5px; font-weight: 800; color: #ffffff; border: 1px solid rgba(216,164,55,0.3);">
              <i class="fa-solid fa-camera"></i> <span id="photoTotalCount">...</span> Foto
            </div>
            <button type="button" class="view-mode-btn active" id="btnGridCompact" onclick="setViewDensity('compact')" title="Grid Rapat (Banyak Foto Sekaligus)">
              <i class="fa-solid fa-grip"></i>
            </button>
            <button type="button" class="view-mode-btn" id="btnGridNormal" onclick="setViewDensity('normal')" title="Grid Sedang">
              <i class="fa-solid fa-table-cells-large"></i>
            </button>
          </div>
        </div>

        <!-- Toolbar Filter Galeri Foto Kacab -->
        <div class="gallery-filter-toolbar" style="margin-top: 14px; margin-bottom: 14px; display: flex; flex-wrap: wrap; gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px 14px; align-items: center;">
          <div class="search-box" style="min-width: 220px; flex: 1.5; display: flex; align-items: center; gap: 8px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px;">
            <i class="fa-solid fa-magnifying-glass" style="color: #94a3b8;"></i>
            <input type="text" id="gallerySearchInput" placeholder="Cari foto sales, keterangan, lokasi..." oninput="handleGallerySearch(this.value)" style="border:none; outline:none; font-size:12.5px; width:100%; color:#1e293b;">
          </div>

          <div class="select-box" style="display: flex; align-items: center; gap: 6px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 10px;">
            <i class="fa-solid fa-location-dot" style="color: #c8102e; font-size: 12px;"></i>
            <select id="galleryFilterLocation" onchange="applyGalleryDropdownFilters()" style="border:none; outline:none; font-size:12px; font-weight:600; color:#1e293b; background:transparent; cursor:pointer;">
              <option value="">Semua Lokasi Pameran</option>
              <option value="tsm">MALL TSM</option>
              <option value="paskal">MALL PASKAL 23</option>
              <option value="citylink">FESTIVAL CITYLINK</option>
              <option value="miko">MIKO MALL</option>
              <option value="borma">BORMA MARGACINTA / KIRCON</option>
              <option value="kings">THE KINGS</option>
              <option value="cimall">CIMAHI MALL</option>
            </select>
          </div>

          <div class="select-box" style="display: flex; align-items: center; gap: 6px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 10px;">
            <i class="fa-solid fa-user-tie" style="color: #d97706; font-size: 12px;"></i>
            <select id="galleryFilterSpv" onchange="onGallerySpvChange()" style="border:none; outline:none; font-size:12px; font-weight:600; color:#1e293b; background:transparent; cursor:pointer;">
              <option value="">Semua SPV</option>
            </select>
          </div>

          <div class="select-box" style="display: flex; align-items: center; gap: 6px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 10px; min-width: 160px;">
            <i class="fa-solid fa-users" style="color: #2563eb; font-size: 12px;"></i>
            <select id="galleryFilterSales" onchange="applyGalleryDropdownFilters()" style="border:none; outline:none; font-size:12px; font-weight:600; color:#1e293b; background:transparent; cursor:pointer; width:100%;">
              <option value="">Semua Wiraniaga</option>
            </select>
          </div>

          <div class="select-box" style="display: flex; align-items: center; gap: 6px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 10px;">
            <i class="fa-solid fa-clock" style="color: #059669; font-size: 12px;"></i>
            <select id="galleryFilterSession" onchange="applyGalleryDropdownFilters()" style="border:none; outline:none; font-size:12px; font-weight:600; color:#1e293b; background:transparent; cursor:pointer;">
              <option value="">Semua Sesi</option>
              <option value="Pagi">Pagi</option>
              <option value="Siang">Siang</option>
              <option value="Sore">Sore</option>
              <option value="Malam">Malam</option>
            </select>
          </div>

          <div style="display: flex; gap: 8px; align-items: center; margin-left: auto;">
            <button type="button" onclick="openBulkUploadModal()" style="background: linear-gradient(135deg, #eb0a1e, #b30816); color: #ffffff; border: none; font-weight: 700; font-size: 12px; border-radius: 8px; padding: 7px 14px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; box-shadow: 0 2px 8px rgba(235,10,30,0.3);">
              <i class="fa-solid fa-cloud-arrow-up"></i> Upload Foto
            </button>
            <button type="button" onclick="printGalleryReport()" style="background: #0f172a; color: #ffffff; border: 1px solid #334155; font-weight: 600; font-size: 12px; border-radius: 8px; padding: 7px 14px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer;">
              <i class="fa-solid fa-print"></i> Cetak Rekap PDF
            </button>
            <button type="button" onclick="confirmDeleteAllPhotos()" style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; font-weight: 700; font-size: 12px; border-radius: 8px; padding: 7px 14px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; transition: all 0.2s;" title="Hapus seluruh foto dokumentasi aktivitas dari galeri">
              <i class="fa-solid fa-trash-can"></i> Hapus Semua Foto
            </button>
          </div>
        </div>

        <!-- Loading State -->
        <div id="galleryLoading" style="text-align:center; padding: 50px 20px; font-size: 13px; color: var(--text-muted);">
          <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 30px; margin-bottom: 12px; color: #eb0a1e;"></i><br>
          Memuat seluruh foto aktivitas cabang...
        </div>

        <!-- Timeline & Photo Wall Container -->
        <div id="galleryContainer"></div>
      </div>
    </main>
  </div>

  <!-- Fullscreen Lightbox Modal -->
  <div id="galleryLightbox" class="gallery-lightbox-modal">
    <div class="lightbox-top-bar">
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <span style="font-size: 13px; font-weight: 800;" id="lightboxDateLabel">Foto Aktivitas</span>
      </div>
      <div style="display: flex; gap: 10px; align-items: center;">
        <button type="button" id="lightboxShareWABtn" style="background: #25D366; border: none; color: #fff; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 2px 8px rgba(37,211,102,0.4);" onclick="shareCurrentPhoto()" title="Kirim Foto ke WhatsApp">
          <i class="fa-brands fa-whatsapp"></i>
        </button>
        <a id="lightboxDownloadBtn" href="#" download style="background: rgba(255,255,255,0.15); border: none; color: #fff; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 14px; text-decoration: none;" title="Unduh Foto">
          <i class="fa-solid fa-download"></i>
        </a>
        <button type="button" id="lightboxDeleteBtn" style="background: rgba(220, 38, 38, 0.9); border: none; color: #fff; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 14px; box-shadow: 0 2px 8px rgba(220,38,38,0.4);" onclick="deleteCurrentLightboxPhoto(event)" title="Hapus Foto">
          <i class="fa-solid fa-trash-can"></i>
        </button>
        <button type="button" style="background: rgba(100, 116, 139, 0.85); border: none; color: #fff; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 16px;" onclick="closeGalleryLightbox()" title="Tutup">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>

    <div class="lightbox-img-stage">
      <button type="button" class="lightbox-nav-btn prev" onclick="prevLightboxPhoto(event)">
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      
      <img id="lightboxMainImage" src="" alt="Foto Aktivitas Sales">

      <button type="button" class="lightbox-nav-btn next" onclick="nextLightboxPhoto(event)">
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>

    <div class="lightbox-bottom-info">
      <div>
        <div style="font-size: 12px; opacity: 0.9;" id="lightboxFilenameLabel">Foto Kegiatan</div>
      </div>
      <div style="font-size: 12px; font-weight: 700; opacity: 0.9;" id="lightboxIndexCounter">
        Foto 1 dari 121
      </div>
    </div>
  </div>

  <!-- Floating Gallery Toast Notification -->
  <div id="galleryToast" class="gallery-toast-notification"></div>

  <!-- Modal Bulk Upload Foto Aktivitas Kacab -->
  @include('pages_kacab.modal_upload_banyak_foto')

  <script src="../custom_alert.js"></script>
  <script src="../js/kacab_global.js"></script>
  <script src="../js/riwayat_foto_aktivitas.js?v=20260923_kacab_sync"></script>
  <script src="../js/kacab_bulk_upload.js?v={{ time() }}"></script>
  <script src="../js/pwa-app.js?v=20261021_v20"></script>
</body>

</html>
