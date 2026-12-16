<!DOCTYPE html>
<html lang="id">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sales App - Target & Pencapaian</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="../css/style.css" />
  <link rel="stylesheet" href="../css/target.css">
  <script src="../js/sidebar_desktop.js?v={{ time() }}"></script>

  <link rel="manifest" href="../manifest.json">
  <meta name="theme-color" content="#CC0000">
</head>

<body>
  <div class="mobile-app">
    <header class="header-page">
      <a href="../index.html"><i class="fa-solid fa-arrow-left"></i></a>
      <h2>Target & Pencapaian</h2>
    </header>

    <div class="container" style="margin-top:18px;">

      <!-- Tombol Input Pencapaian Baru -->
      <button class="btn-input-achievement" onclick="openInputModal()">
        <i class="fa-solid fa-circle-plus"></i> Input Pencapaian (SPK & DO)
      </button>

      <!-- ================= CARD UTAMA SPK ================= -->
      <div class="card target-card"
        style="padding:18px; margin-bottom:18px; border-left: 4px solid var(--accent-blue);">
        <div class="target-header"
          style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-weight:800; color:var(--accent-blue); font-size:13px;"><i class="fa-solid fa-file-invoice"
              style="margin-right:6px;"></i>Target SPK Bulan Ini</span>
          <span class="target-period" id="detailPeriodeSpk"
            style="font-size:11px; color:var(--text-muted);">Memuat...</span>
        </div>

        <div class="target-body" style="display:flex; align-items:center; gap:16px;">
          <div class="progress-circle" id="circleProgressSpk" style="box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.15);">
            <span id="detailPersentaseSpk">0%</span>
          </div>
          <div class="target-text">
            <h3 style="margin-bottom:4px; font-size:18px; font-weight:800;"><span id="detailRealisasiSpk">0</span> <span
                class="target-total" style="font-size:13px; font-weight:600; color:var(--text-muted);">/ <span
                  id="detailTargetSpk">0</span> SPK</span></h3>
            <p id="detailSisaPesanSpk" style="font-size:11px; margin:0; color:var(--text-muted);">Memuat data target...
            </p>
          </div>
        </div>

        <div style="margin-top:12px; border-top:1px solid var(--border-color); padding-top:10px;">
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">SPK Terkumpul</span>
              <span style="font-size:12px; color:var(--accent-blue); font-weight:800;" id="txtRealisasiSpk">0
                unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Target SPK</span>
              <span style="font-size:12px; color:var(--text-dark); font-weight:800;" id="txtTargetSpk">0 unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Sisa SPK</span>
              <span style="font-size:12px; color:var(--primary-red); font-weight:800;" id="txtSisaSpk">0 unit</span>
            </div>
          </div>
        </div>

        <!-- RENCANA SPK / PLAN UNIT -->
        <div style="margin-top:12px; border-top:1px dashed var(--border-color); padding-top:12px;">
          <label style="font-size:11px; font-weight:700; color:var(--accent-blue); display:block; margin-bottom:6px;"><i
              class="fa-solid fa-note-sticky"></i> PLAN SPK / RENCANA UNIT BULAN INI</label>
          <div style="display:flex; gap:8px;">
            <input type="text" id="inputPlanSpk" class="form-control"
              style="font-size:12px; border:2px solid #bfdbfe; border-radius:8px; padding: 6px 12px; width: 100%;"
              placeholder="Cth: Avanza / Veloz">
            <button class="btn btn-primary" onclick="savePlanSpk()"
              style="padding: 6px 14px; border-radius: 8px; font-size:12px; white-space: nowrap;"><i
                class="fa-solid fa-save"></i> Simpan</button>
          </div>
        </div>
      </div>

      <!-- ================= CARD DO BULAN INI ================= -->
      <div class="card target-card" style="padding:18px; margin-bottom:18px; border-left: 4px solid #059669;">
        <div class="target-header"
          style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-weight:800; color:#059669; font-size:13px;"><i class="fa-solid fa-boxes-packing"
              style="margin-right:6px;"></i>Target DO Bulan Ini</span>
          <span class="target-period" id="detailPeriodeDoBulan"
            style="font-size:11px; color:var(--text-muted);">Memuat...</span>
        </div>

        <div class="target-body" style="display:flex; align-items:center; gap:16px;">
          <div class="progress-circle" id="circleProgressDoBulan"
            style="box-shadow: 0 0 0 4px rgba(5, 150, 105, 0.15);">
            <span id="detailPersentaseDoBulan">0%</span>
          </div>
          <div class="target-text">
            <h3 style="margin-bottom:4px; font-size:18px; font-weight:800;"><span id="detailRealisasiDoBulan">0</span>
              <span class="target-total" style="font-size:13px; font-weight:600; color:var(--text-muted);">/ <span
                  id="detailTargetDoBulan">0</span> Unit</span>
            </h3>
            <p id="detailSisaPesanDoBulan" style="font-size:11px; margin:0; color:var(--text-muted);">Memuat data
              target...</p>
          </div>
        </div>

        <div style="margin-top:12px; border-top:1px solid var(--border-color); padding-top:10px;">
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">DO Terkumpul (Bulan Ini)</span>
              <span style="font-size:12px; color:#059669; font-weight:800;" id="txtRealisasiDoBulan">0 unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Target DO Bulan Ini</span>
              <span style="font-size:12px; color:var(--text-dark); font-weight:800;" id="txtTargetDoBulan">0 unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Sisa DO Bulan Ini</span>
              <span style="font-size:12px; color:var(--primary-red); font-weight:800;" id="txtSisaDoBulan">0 unit</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ================= CARD UTAMA DO EVALUASI ================= -->
      <div class="card target-card"
        style="padding:18px; margin-bottom:18px; border-left: 4px solid var(--green-success);">
        <div class="target-header"
          style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-weight:800; color:var(--green-success); font-size:13px;"><i
              class="fa-solid fa-truck-ramp-box" style="margin-right:6px;"></i>Target DO (Per Evaluasi 4 Bulan)</span>
          <span class="target-period" id="detailPeriodeDo"
            style="font-size:11px; color:var(--text-muted);">Memuat...</span>
        </div>

        <div class="target-body" style="display:flex; align-items:center; gap:16px;">
          <div class="progress-circle" id="circleProgressDo" style="box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.15);">
            <span id="detailPersentaseDo">0%</span>
          </div>
          <div class="target-text">
            <h3 style="margin-bottom:4px; font-size:18px; font-weight:800;"><span id="detailRealisasiDo">0</span> <span
                class="target-total" style="font-size:13px; font-weight:600; color:var(--text-muted);">/ <span
                  id="detailTargetDo">0</span> Unit</span></h3>
            <p id="detailSisaPesanDo" style="font-size:11px; margin:0; color:var(--text-muted);">Memuat data target...
            </p>
          </div>
        </div>

        <div style="margin-top:12px; border-top:1px solid var(--border-color); padding-top:10px;">
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">DO Terkumpul</span>
              <span style="font-size:12px; color:var(--green-success); font-weight:800;" id="txtRealisasiDo">0
                unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Target DO</span>
              <span style="font-size:12px; color:var(--text-dark); font-weight:800;" id="txtTargetDo">0 unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Sisa DO</span>
              <span style="font-size:12px; color:var(--primary-red); font-weight:800;" id="txtSisaDo">0 unit</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ================= CARD DO TAHUNAN (TARGET SALES SHEET) ================= -->
      <div class="card target-card"
        style="padding:18px; margin-bottom:18px; border-left: 4px solid #f59e0b;">
        <div class="target-header"
          style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-weight:800; color:#b45309; font-size:13px;"><i
              class="fa-solid fa-award" style="margin-right:6px;"></i>Total DO Tahunan (Target Sales 2026)</span>
          <span class="target-period" style="font-size:11px; color:var(--text-muted);">Januari - Desember 2026</span>
        </div>

        <div class="target-body" style="display:flex; align-items:center; gap:16px;">
          <div class="progress-circle" id="circleProgressDoTahunan" style="box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.15);">
            <span id="detailPersentaseDoTahunan">0%</span>
          </div>
          <div class="target-text">
            <h3 style="margin-bottom:4px; font-size:18px; font-weight:800;"><span id="detailRealisasiDoTahunan">0</span> <span
                class="target-total" style="font-size:13px; font-weight:600; color:var(--text-muted);">/ <span
                  id="detailTargetDoTahunan">0</span> Unit</span></h3>
            <p id="detailSisaPesanDoTahunan" style="font-size:11px; margin:0; color:var(--text-muted);">Memuat data tahunan...
            </p>
          </div>
        </div>

        <div style="margin-top:12px; border-top:1px solid var(--border-color); padding-top:10px;">
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Total DO Terkumpul (2026)</span>
              <span style="font-size:12px; color:#b45309; font-weight:800;" id="txtRealisasiDoTahunan">0 unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Target DO Setahun</span>
              <span style="font-size:12px; color:var(--text-dark); font-weight:800;" id="txtTargetDoTahunan">0 unit</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px; color:var(--text-muted); font-weight:600;">Sisa Target Setahun</span>
              <span style="font-size:12px; color:var(--primary-red); font-weight:800;" id="txtSisaDoTahunan">0 unit</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ================= CARD PROGRESS BULANAN ================= -->
      <div class="card" style="padding:0;">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);">
          <div class="section-title" style="margin:0;font-size:14px;">Progress Bulanan (DO Jan&ndash;Nov &amp; SPK/DO Bulan Ini)</div>
        </div>

        <!-- Wadah untuk menampung elemen bulanan yang digenerate dari JS -->
        <div style="padding:14px 18px;display:flex;flex-direction:column;gap:12px;" id="mingguanContainer">
          <p style="font-size:12px; text-align:center; color:var(--text-muted);">Memuat rincian bulanan dari database...
          </p>
        </div>
      </div>

          </div>
  </div>

  <!-- ================= INPUT MODAL SHEET (SPK & DO SALES) ================= -->
  <div class="modal-overlay" id="inputModal" onclick="closeInputModal()">
    <div class="modal-content spkdo-content" onclick="event.stopPropagation()">

      <div class="spkdo-head">
        <h3>Input Pencapaian<br>SPK &amp; DO Sales</h3>
        <button type="button" class="spkdo-x" onclick="closeInputModal()"><i
            class="fa-solid fa-xmark"></i></button>
      </div>

      <form id="formInputSpkDo" onsubmit="submitPencapaian(event)" style="display:flex; flex-direction:column; gap:14px; margin-top:6px;">
        <div>
          <label for="inputBulan" style="display:block; font-size:12px; font-weight:700; color:#475569; margin-bottom:6px;">Bulan Pencapaian</label>
          <select id="inputBulan" class="form-control" onchange="this.dataset.userPicked='1'; loadCurrentMonthValues();" style="width:100%; padding:10px 12px; border-radius:10px; border:1.5px solid #cbd5e1; font-weight:700; font-size:13px;">
            <option value="1">Januari</option>
            <option value="2">Februari</option>
            <option value="3">Maret</option>
            <option value="4">April</option>
            <option value="5">Mei</option>
            <option value="6">Juni</option>
            <option value="7">Juli</option>
            <option value="8">Agustus</option>
            <option value="9">September</option>
            <option value="10">Oktober</option>
            <option value="11">November</option>
            <option value="12">Desember</option>
          </select>
        </div>

        <div style="background:#eff6ff; border:1.5px solid #bfdbfe; border-radius:12px; padding:12px;">
          <label for="inputRealisasiSpk" style="display:block; font-size:12px; font-weight:800; color:#1d4ed8; margin-bottom:8px;">
            <i class="fa-solid fa-file-signature"></i> Jumlah SPK Bulan Ini
          </label>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" onclick="adjustVal('inputRealisasiSpk', -1)" style="width:40px; height:40px; border-radius:10px; border:1px solid #93c5fd; background:#fff; font-weight:800; font-size:16px; color:#1d4ed8; cursor:pointer;">-</button>
            <input type="number" id="inputRealisasiSpk" min="0" value="0" required style="flex:1; text-align:center; height:40px; border-radius:10px; border:1.5px solid #93c5fd; font-size:16px; font-weight:800; color:#0f172a;">
            <button type="button" onclick="adjustVal('inputRealisasiSpk', 1)" style="width:40px; height:40px; border-radius:10px; border:none; background:#2563eb; font-weight:800; font-size:16px; color:#fff; cursor:pointer;">+</button>
          </div>
        </div>

        <div style="background:#ecfdf5; border:1.5px solid #a7f3d0; border-radius:12px; padding:12px;">
          <label for="inputRealisasiDo" style="display:block; font-size:12px; font-weight:800; color:#047857; margin-bottom:8px;">
            <i class="fa-solid fa-truck-ramp-box"></i> Jumlah DO Bulan Ini
          </label>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" onclick="adjustVal('inputRealisasiDo', -1)" style="width:40px; height:40px; border-radius:10px; border:1px solid #6ee7b7; background:#fff; font-weight:800; font-size:16px; color:#047857; cursor:pointer;">-</button>
            <input type="number" id="inputRealisasiDo" min="0" value="0" required style="flex:1; text-align:center; height:40px; border-radius:10px; border:1.5px solid #6ee7b7; font-size:16px; font-weight:800; color:#0f172a;">
            <button type="button" onclick="adjustVal('inputRealisasiDo', 1)" style="width:40px; height:40px; border-radius:10px; border:none; background:#059669; font-weight:800; font-size:16px; color:#fff; cursor:pointer;">+</button>
          </div>
        </div>

        <p style="font-size:11.5px; color:#64748b; margin:0; line-height:1.4;">
          <i class="fa-solid fa-link" style="color:#2563eb;"></i> Angka yang disimpan akan otomatis tersinkron ke target pada tampilan <strong>SPV</strong> dan <strong>Kacab</strong>.
        </p>

        <div style="display:flex; gap:8px; margin-top:4px;">
          <button type="button" class="spkdo-close" onclick="closeInputModal()" style="flex:1; margin-top:0;">Batal</button>
          <button type="submit" id="submitBtn" style="flex:1.5; padding:12px; border-radius:12px; border:none; background:#cc1426; color:#fff; font-weight:800; font-size:13px; cursor:pointer;">
            <i class="fa-solid fa-save" style="margin-right:8px;"></i>Simpan
          </button>
        </div>
      </form>
    </div>
  </div>



  <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
  <script src="../js/target.js?v=20261216_sync_sheets_v2"></script>
  <script>
    if (typeof loadTargetPageData === 'function') {
      loadTargetPageData();
    }
  </script>
</body>

</html>
