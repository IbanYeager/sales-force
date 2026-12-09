/**
 * Google Apps Script — Sinkronisasi Otomatis Google Spreadsheet <- Sales Force (15rb)
 * Cara pasang:
 * 1. Di Google Spreadsheet, klik menu: Ekstensi -> Apps Script
 * 2. Hapus kode lama / tambahkan di file baru, lalu tempel kode ini dan Simpan (Ctrl+S).
 * 3. Jalankan fungsi `syncDatabaseFromSalesForce` (atau lewat menu "Sales Force Sync" di Spreadsheet).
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
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheets().find(s => s.getSheetId() === TARGET_SHEET_GID) || ss.getSheetByName(TARGET_SHEET_NAME);
  if (!sheet) {
    throw new Error('Sheet "Database" tidak ditemukan.');
  }

  // Hapus filter aktif jika ada agar seluruh baris bisa ditulis rapi
  const filter = sheet.getFilter();
  if (filter) {
    filter.remove();
  }

  const resp = UrlFetchApp.fetch(SALESFORCE_SYNC_URL, { muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) {
    throw new Error('Gagal mengambil data dari Sales Force (HTTP ' + resp.getResponseCode() + ')');
  }

  const payload = JSON.parse(resp.getContentText());
  if (!payload || !payload.success || !Array.isArray(payload.rows) || payload.rows.length === 0) {
    throw new Error('Data dari Sales Force kosong atau tidak valid.');
  }

  const rows = payload.rows;
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());

  // Mapping dinamis berdasarkan header baris 1 di tab Database
  const colToField = headers.map(h => mapHeaderToField_(h));

  // Siapkan array 2D sesuai urutan kolom existing di Spreadsheet
  const values = rows.map(r => colToField.map(field => {
    if (!field) return '';
    const v = r[field];
    return (v === null || v === undefined) ? '' : v;
  }));

  // Bersihkan isi data lama (baris 2 ke bawah) tanpa menghapus header baris 1
  const oldLastRow = sheet.getLastRow();
  if (oldLastRow > 1) {
    sheet.getRange(2, 1, oldLastRow - 1, lastCol).clearContent();
  }

  // Tulis per batch 2.000 baris agar aman dari batas timeout Apps Script
  const chunkSize = 2000;
  for (let i = 0; i < values.length; i += chunkSize) {
    const chunk = values.slice(i, i + chunkSize);
    sheet.getRange(2 + i, 1, chunk.length, lastCol).setValues(chunk);
  }

  // Hapus kelebihan baris kosong di bawah data baru (misal sisa dari 23rb -> 15rb)
  const newLastRow = 1 + values.length;
  const maxRows = sheet.getMaxRows();
  if (maxRows > newLastRow) {
    sheet.deleteRows(newLastRow + 1, maxRows - newLastRow);
  }

  SpreadsheetApp.flush();
  ss.toast('Sinkronisasi selesai: ' + values.length + ' baris mengikuti Sales Force.', 'Sales Force Sync', 6);
}

function mapHeaderToField_(header) {
  const h = String(header || '').toLowerCase().trim();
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
