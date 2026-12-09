/**
 * Google Apps Script - 2-Way Realtime Sync & Fast Batch Pull untuk Spreadsheet:
 * DATABASE SALES TUNAS TOYOTA KIARACONDONG 2026
 * Sheet Target: "Database" (gid=622548953)
 *
 * Cara Pasang:
 * 1. Buka Spreadsheet -> menu Ekstensi (Extensions) -> Apps Script
 * 2. Hapus kode lama, lalu paste seluruh kode ini dan Simpan (Ctrl+S)
 * 3. Klik menu "Sales Force Sync" -> "Tarik Data Follow-Up & Reason (Sales Force)"
 *    (atau jalankan fungsi `syncDatabaseFromSalesForce` dari Apps Script)
 */

const SALESFORCE_SYNC_URL = 'https://salesforcetunassft.com/api/api_followup.php?action=export_sheet_sync_json';
const TARGET_SHEET_GID = 622548953;
const TARGET_SHEET_NAME = 'Database';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Sales Force Sync')
    .addItem('Tarik Data Follow-Up & Reason (Sales Force)', 'syncDatabaseFromSalesForce')
    .addToUi();
}

/**
 * Fast batch sync (~5-10 detik, anti-timeout):
 * Mencocokkan baris berdasarkan VIN (Col A) / No HP (Col J) / indeks baris,
 * lalu langsung menulis kolom AI (35) s/d AP (42) sekaligus per 5.000 baris.
 */
function syncDatabaseFromSalesForce() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheets().find(function(s) { return s.getSheetId() === TARGET_SHEET_GID; }) || ss.getSheetByName(TARGET_SHEET_NAME);
  if (!sheet) {
    throw new Error('Sheet "Database" tidak ditemukan.');
  }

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

  var sfRows = payload.rows;
  var byVin = {};
  var byPhone = {};
  for (var i = 0; i < sfRows.length; i++) {
    var item = sfRows[i];
    var v = String(item.vin || '').trim().toUpperCase();
    var p = normalizePhone_(item.phone || '');
    if (v && !byVin[v]) byVin[v] = item;
    if (p && !byPhone[p]) byPhone[p] = item;
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var numRows = lastRow - 1;

  // Baca hanya Col A (VIN) dan Col J (Phone) agar sangat cepat
  var keysData = sheet.getRange(2, 1, numRows, 10).getValues();
  // Baca kolom AI..AP saat ini sebagai fallback jika tidak ada match
  var existingFu = sheet.getRange(2, 35, numRows, 8).getValues();

  var outputFu = [];
  var matchedCount = 0;

  for (var r = 0; r < numRows; r++) {
    var rowVin = String(keysData[r][0] || '').trim().toUpperCase();
    var rowPhone = normalizePhone_(keysData[r][9] || '');
    var rec = (rowVin && byVin[rowVin]) || (rowPhone && byPhone[rowPhone]) || sfRows[r] || null;

    if (!rec) {
      outputFu.push(existingFu[r]);
      continue;
    }

    var conn = toBoolStr_(rec.connected) || 'FALSE';
    var cont = toBoolStr_(rec.contacted) || 'FALSE';
    var prosp = toBoolStr_(rec.prospect) || 'FALSE';
    var spk = toBoolStr_(rec.spk) || 'FALSE';
    var rawRem = String(rec.remarks || '').trim();
    var fuStatus = String(rec.followup_status || '').trim();

    if (fuStatus === 'Belum Dihubungi' && rawRem === '' && conn === 'FALSE' && cont === 'FALSE' && prosp === 'FALSE' && spk === 'FALSE') {
      outputFu.push(['', '', '', '', '', '', '', String(rec.sales_fu || '')]);
    } else {
      matchedCount++;
      var rem = normalizeRemarks_(rawRem, conn, cont, prosp, spk);
      var statusFu = (String(rec.sales_fu_status || '').trim() === 'Closed' || spk === 'TRUE' || rem === 'Customer menolak') ? 'Closed' : 'Open';
      var reasonFu = String(rec.reason_followup || '').trim();
      var salesFu = String(rec.sales_fu || '').trim();
      outputFu.push([conn, cont, prosp, spk, rem, statusFu, reasonFu, salesFu]);
    }
  }

  // Tulis kolom AI (35) s/d AP (42) per 5.000 baris (hanya ~3 panggilan API!)
  var batchSize = 5000;
  for (var start = 0; start < outputFu.length; start += batchSize) {
    var slice = outputFu.slice(start, start + batchSize);
    sheet.getRange(2 + start, 35, slice.length, 8).setValues(slice);
  }

  SpreadsheetApp.flush();
  ss.toast('Sinkronisasi selesai: ' + matchedCount + ' baris ter-follow-up & reason terisi.', 'Sales Force Sync', 8);
  try {
    SpreadsheetApp.getUi().alert('Sinkronisasi Selesai!\n\n' + matchedCount + ' baris data follow-up, status, reason follow up, dan sales FU berhasil diisi dari Sales Force.');
  } catch (e) {}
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

    if (reqRow >= 2 && reqRow <= lastRow) {
      var cellVin = String(sheet.getRange(reqRow, 1).getValue() || '').trim().toUpperCase();
      if (!reqVin || cellVin === reqVin) {
        targetRow = reqRow;
      }
    }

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
