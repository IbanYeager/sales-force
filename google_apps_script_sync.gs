/**
 * Google Apps Script - 2-Way Realtime Sync & Pull 15k untuk Spreadsheet:
 * DATABASE SALES TUNAS TOYOTA KIARACONDONG 2026
 * Sheet Target: "Database" (gid=622548953)
 *
 * Cara Pasang:
 * 1. Buka Spreadsheet -> menu Ekstensi (Extensions) -> Apps Script
 * 2. Hapus kode lama, lalu paste seluruh kode ini dan Simpan (Ctrl+S)
 * 3. Untuk sinkronisasi 15rb dari Sales Force -> Spreadsheet:
 *    - Pilih fungsi `syncDatabaseFromSalesForce` lalu klik Run (atau lewat menu "Sales Force Sync" di Spreadsheet)
 * 4. Untuk 2-Way Realtime Webhook (Sales Force -> Spreadsheet):
 *    - Klik Terapkan (Deploy) -> Kelola deployment (Manage deployments) / Deployment baru -> Aplikasi Web (Anyone)
 */

const SALESFORCE_SYNC_URL = 'https://salesforcetunassft.com/api/api_followup.php?action=export_sheet_sync_json';
const TARGET_SHEET_GID = 622548953;
const TARGET_SHEET_NAME = 'Database';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Sales Force Sync')
    .addItem('Tarik Data Terbaru dari Sales Force (15rb)', 'syncDatabaseFromSalesForce')
    .addToUi();
}

function syncDatabaseFromSalesForce() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheets().find(function(s) { return s.getSheetId() === TARGET_SHEET_GID; }) || ss.getSheetByName(TARGET_SHEET_NAME);
  if (!sheet) {
    throw new Error('Sheet "Database" tidak ditemukan.');
  }

  // Hapus filter aktif jika ada agar seluruh baris bisa ditulis rapi
  var filter = sheet.getFilter();
  if (filter) {
    filter.remove();
  }

  var resp = UrlFetchApp.fetch(SALESFORCE_SYNC_URL, { muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) {
    throw new Error('Gagal mengambil data dari Sales Force (HTTP ' + resp.getResponseCode() + ')');
  }

  var payload = JSON.parse(resp.getContentText());
  if (!payload || !payload.success || !Array.isArray(payload.rows) || payload.rows.length === 0) {
    throw new Error('Data dari Sales Force kosong atau tidak valid.');
  }

  var rows = payload.rows;
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h || '').trim(); });
  var row2Formulas = sheet.getLastRow() >= 2 ? sheet.getRange(2, 1, 1, lastCol).getFormulas()[0] : [];

  // Mapping dinamis berdasarkan header baris 1 di tab Database
  var colToField = headers.map(function(h, idx) {
    if (row2Formulas[idx]) return null; // Pertahankan kolom formula
    return mapHeaderToField_(h);
  });

  var oldLastRow = sheet.getLastRow();
  var newLastRow = 1 + rows.length;

  // Tulis hanya kolom yang terpetakan (per batch 2.000 baris) agar aman & cepat
  var chunkSize = 2000;
  for (var colIdx = 0; colIdx < lastCol; colIdx++) {
    var field = colToField[colIdx];
    if (!field) continue;

    if (oldLastRow > 1) {
      sheet.getRange(2, colIdx + 1, oldLastRow - 1, 1).clearContent();
    }

    for (var i = 0; i < rows.length; i += chunkSize) {
      var end = Math.min(i + chunkSize, rows.length);
      var colChunk = [];
      for (var r = i; r < end; r++) {
        var v = rows[r][field];
        colChunk.push([(v === null || v === undefined) ? '' : v]);
      }
      sheet.getRange(2 + i, colIdx + 1, colChunk.length, 1).setValues(colChunk);
    }
  }

  // Hapus kelebihan baris di bawah data baru (misal sisa dari 23rb -> 15rb)
  var maxRows = sheet.getMaxRows();
  if (maxRows > newLastRow) {
    sheet.deleteRows(newLastRow + 1, maxRows - newLastRow);
  }

  SpreadsheetApp.flush();
  ss.toast('Sinkronisasi selesai: ' + rows.length + ' baris mengikuti Sales Force.', 'Sales Force Sync', 6);
}

function mapHeaderToField_(header) {
  var h = String(header || '').toLowerCase().trim();
  if (!h) return null;

  if (/^(id|kode|customer.?code)/.test(h)) return 'customer_code';
  if (/^(customer name|nama by single vin|nama customer|nama|pelanggan)/.test(h)) return 'name';
  if (/^(no tlp|decision maker phone|contact person 1|no wa|telepon|phone|no_hp|hp)/.test(h)) return 'phone';
  if (/^(model mobil target|recommended_model|1\.\s*model)/.test(h)) return 'recommended_model';
  if (/^(model mobil|car_model)/.test(h)) return 'car_model';
  if (/^(tipe kendaraan|latest_model|model_kendaraan_terakhir|mobil.*saat ini|unit.*saat ini|last_car_model)/.test(h)) return 'last_car_model';
  if (/^(tahun produksi|vehicle age|usia_kendaraan_terakhir|usia.*kendaraan|usia|tahun|car_age)/.test(h)) return 'car_age';
  if (/^(operation description|cluster_name|cluster|klaster)/.test(h)) return 'cluster_name';
  if (/^(pkb status|priority_class|temperatur|1\.\s*temperatur)/.test(h)) return 'priority_class';
  if (/^(priority|prioritas)/.test(h)) return 'priority';
  if (/^(alamat_kecamatan|kecamatan|wilayah|domisili|district)/.test(h)) return 'district';
  if (/^(police reg no|no\.?\s*pol|plat|plate_number)/.test(h)) return 'plate_number';
  if (/^(no rangka|latest_vin|vin_kendaraan_terakhir|vin|no_rangka)/.test(h)) return 'vin';
  if (/^pkb no/.test(h)) return 'pkb_no';
  if (/^connected/.test(h)) return 'connected';
  if (/^contacted/.test(h)) return 'contacted';
  if (/^prospect/.test(h)) return 'prospect';
  if (/^spk$/.test(h) || /^spk\b/.test(h)) return 'spk';
  if (/^do_unit/.test(h)) return 'do_unit';
  if (/^remarks/.test(h)) return 'remarks';
  if (/^(status.*fu|sales_fu_status)/.test(h)) return 'sales_fu_status';
  if (/^followup_status/.test(h)) return 'followup_status';
  if (/^(reason|alasan)/.test(h)) return 'reason_followup';
  if (/^(sales\s*fu|sales_fu|sales\s*pic|wiraniaga|pic)/.test(h)) return 'sales_fu';
  if (/^(assigned_spv|spv)/.test(h)) return 'assigned_spv';
  if (/^(tanggal.*pengisian|tanggal.*fu|followup_date)/.test(h)) return 'followup_date';
  if (/all spk|all_spk/.test(h)) return 'all_spk';
  if (/all do|all_do/.test(h)) return 'all_do';
  if (/^(type|data\s*type|data_type|tipe\s*pembelian)/.test(h)) return 'data_type';
  if (/customer\s*migration|customer_migration|migrasi/.test(h)) return 'customer_migration';
  if (/vehicle\s*model\s*spk|vehicle_model_spk|model.*spk/.test(h)) return 'vehicle_model_spk';
  if (/vehicle\s*match|vehicle_match/.test(h)) return 'vehicle_match';
  if (/cust\.?\s*type|cust_type|fleet_or_retail/.test(h)) return 'cust_type';
  if (/outlet_name|nama.*outlet|cabang/.test(h)) return 'outlet_name';

  return null;
}

// =========================================================================
// 2-WAY REALTIME WEBHOOK (doPost) - TETAP DIPERTAHANKAN
// =========================================================================

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = payload.sheet_name || 'Database';
    var sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        message: 'Sheet "' + sheetName + '" tidak ditemukan'
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var lastRow = sheet.getLastRow();
    var targetRow = 0;
    var reqRow = parseInt(payload.sheet_row_index || 0, 10);
    var reqVin = String(payload.vin || '').trim().toUpperCase();
    var reqPhone = normalizePhone_(payload.phone || '');

    // 1. Fast O(1) lookup by sheet_row_index (verifikasi no rangka jika ada)
    if (reqRow >= 2 && reqRow <= lastRow) {
      var cellVin = String(sheet.getRange(reqRow, 1).getValue() || '').trim().toUpperCase();
      if (!reqVin || cellVin === reqVin) {
        targetRow = reqRow;
      }
    }

    // 2. Fallback scan by no rangka (Col A) atau No Tlp/Hp (Col J)
    if (!targetRow && (reqVin || reqPhone)) {
      var dataRange = sheet.getRange(2, 1, lastRow - 1, 10).getValues();
      for (var i = 0; i < dataRange.length; i++) {
        var rowVin = String(dataRange[i][0] || '').trim().toUpperCase();
        var rowPhone = normalizePhone_(dataRange[i][9] || '');
        if ((reqVin && rowVin === reqVin) || (!reqVin && reqPhone && rowPhone === reqPhone)) {
          targetRow = i + 2;
          break;
        }
      }
    }

    if (!targetRow) {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        message: 'Baris customer tidak ditemukan di sheet Database'
      })).setMimeType(ContentService.MimeType.JSON);
    }

    // Kolom AI (35) s/d AP (42):
    // 35: Connected | 36: Contacted | 37: Prospect | 38: SPK
    // 39: Remarks   | 40: Status FU | 41: Reason Follow up | 42: Sales FU
    var connected = toBoolStr_(payload.connected);
    var contacted = toBoolStr_(payload.contacted);
    var prospect = toBoolStr_(payload.prospect);
    var spk = toBoolStr_(payload.spk);
    var remarks = normalizeRemarks_(payload.remarks, connected, contacted, prospect, spk);
    var statusFu = (String(payload.status_fu || payload.sales_fu_status || 'Open').trim() === 'Closed') ? 'Closed' : 'Open';
    var reasonFu = String(payload.reason_followup || '').trim();
    var salesFu = String(payload.sales_fu || payload.sales_name || '').trim();

    if (connected !== '') sheet.getRange(targetRow, 35).setValue(connected);
    if (contacted !== '') sheet.getRange(targetRow, 36).setValue(contacted);
    if (prospect !== '') sheet.getRange(targetRow, 37).setValue(prospect);
    if (spk !== '') sheet.getRange(targetRow, 38).setValue(spk);
    if (remarks !== '') sheet.getRange(targetRow, 39).setValue(remarks);
    if (statusFu !== '') sheet.getRange(targetRow, 40).setValue(statusFu);
    if (reasonFu !== '') sheet.getRange(targetRow, 41).setValue(reasonFu);
    if (salesFu !== '') sheet.getRange(targetRow, 42).setValue(salesFu);

    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      row: targetRow,
      connected: connected,
      reason_followup: reasonFu,
      sales_fu: salesFu
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function toBoolStr_(val) {
  var s = String(val || '').trim().toUpperCase();
  if (s === 'TRUE' || s === 'IYA' || s === 'YA' || s === '1') return 'TRUE';
  if (s === 'FALSE' || s === 'TIDAK' || s === '0') return 'FALSE';
  return '';
}

function normalizePhone_(p) {
  var d = String(p || '').replace(/[^0-9]/g, '');
  if (d.indexOf('0') === 0) d = '62' + d.substring(1);
  else if (d.indexOf('8') === 0) d = '62' + d;
  return d;
}

function normalizeRemarks_(raw, connected, contacted, prospect, spk) {
  var s = String(raw || '').trim();
  var valid = [
    'Customer janjian',
    'Customer menolak',
    'Customer pending',
    'Customer tertarik',
    'Customer tidak aktif',
    'Customer Tidak diangkat',
    'SPK berhasil'
  ];
  for (var i = 0; i < valid.length; i++) {
    if (s.toLowerCase() === valid[i].toLowerCase()) return valid[i];
  }
  if (s.toLowerCase().indexOf('menunggu respon') !== -1 || s.toLowerCase().indexOf('tunggu') !== -1 || s.toLowerCase().indexOf('cek harga') !== -1) {
    return 'Customer pending';
  }
  if (s.toLowerCase().indexOf('simulasi') !== -1 || s.toLowerCase().indexOf('test drive') !== -1) {
    return 'Customer tertarik';
  }
  if (s.toLowerCase().indexOf('dealer') !== -1 || s.toLowerCase().indexOf('merk lain') !== -1) {
    return 'Customer menolak';
  }
  if (spk === 'TRUE') return 'SPK berhasil';
  if (prospect === 'TRUE') return 'Customer tertarik';
  if (prospect === 'FALSE') return 'Customer menolak';
  if (contacted === 'FALSE') return 'Customer Tidak diangkat';
  if (connected === 'FALSE') return 'Customer tidak aktif';
  if (connected === 'TRUE') return 'Customer pending';
  return '';
}
