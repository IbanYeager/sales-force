<?php
// api/api_sheets_sync.php
// Engine Sinkronisasi 2 Arah Google Spreadsheet (SPK & DO) <-> SFT MySQL Database
// Mendukung Spreadsheet Rekap 12-Bulan (Januari - Desember) dan Format Bulanan Standar
// Spreadsheet Rekap ID: 1mWrUtYNW5Q8_hiPLMmJzCUlfgP4o-4cB2VsEx8nqqjc

error_reporting(0);
mysqli_report(MYSQLI_REPORT_OFF);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/koneksi.php';

$SPREADSHEET_ID = "1rAht0x-DgMRIM379r2qwoWjhfVAq6xIm846ZwvHujQs";
$DEFAULT_SPREADSHEET_URL = "https://docs.google.com/spreadsheets/d/{$SPREADSHEET_ID}/edit?usp=sharing";
$CSV_EXPORT_URL = "https://docs.google.com/spreadsheets/d/{$SPREADSHEET_ID}/gviz/tq?tqx=out:csv";
$APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwg7iocmbSQeqHekaheVs3Co4DZ5-azv37f-CmSbOETyQLgFyEGph5_j1CySWbn3IHJ/exec";

// Pastikan tabel sync log & config ada serta kolom is_active di sales_accounts
if ($conn && !$conn->connect_error) {
    $conn->query("CREATE TABLE IF NOT EXISTS tabel_sheets_sync_config (
        id INT PRIMARY KEY DEFAULT 1,
        spreadsheet_url VARCHAR(255) DEFAULT '$DEFAULT_SPREADSHEET_URL',
        spreadsheet_id VARCHAR(100) DEFAULT '$SPREADSHEET_ID',
        apps_script_webhook_url TEXT,
        auto_sync_enabled INT DEFAULT 1,
        last_sync_at DATETIME DEFAULT NULL,
        last_sync_status VARCHAR(50) DEFAULT 'Ready',
        last_sync_summary TEXT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    $c_check = $conn->query("SELECT spreadsheet_id FROM tabel_sheets_sync_config WHERE id = 1 LIMIT 1");
    if (!$c_check || $c_check->num_rows === 0) {
        $conn->query("INSERT INTO tabel_sheets_sync_config (id, spreadsheet_id, spreadsheet_url, apps_script_webhook_url, auto_sync_enabled) 
                      VALUES (1, '$SPREADSHEET_ID', '$DEFAULT_SPREADSHEET_URL', '$APPS_SCRIPT_URL', 1)");
    } else {
        $cur_row = $c_check->fetch_assoc();
        if (empty($cur_row['spreadsheet_id']) || $cur_row['spreadsheet_id'] === '1mWrUtYNW5Q8_hiPLMmJzCUlfgP4o-4cB2VsEx8nqqjc' || $cur_row['spreadsheet_id'] === '1P7_QcL88DFg7v3arU8m_keOtUNLoiE_4i74t65f6HFQ') {
            $conn->query("UPDATE tabel_sheets_sync_config SET 
                            spreadsheet_id = '$SPREADSHEET_ID', 
                            spreadsheet_url = '$DEFAULT_SPREADSHEET_URL' 
                          WHERE id = 1");
        }
    }

    try {
        $conn->query("ALTER TABLE sales_accounts ADD COLUMN is_active INT DEFAULT 1");
    } catch(Exception $e) {}
}

// Helper: Normalisasi Nama untuk Matching
function normalizeName($str) {
    $str = strtolower(trim($str));
    $str = preg_replace('/[^a-z0-9]/', '', $str);
    return $str;
}

// Function 1: TARIK DATA DARI GOOGLE SPREADSHEET KE DATABASE SFT
// Mendukung Spreadsheet Rekap 12-Bulan (Januari s/d Desember) & Format Standar Bulanan
function syncGoogleSheetsToDb($conn, $month = null, $year = null) {
    global $SPREADSHEET_ID, $CSV_EXPORT_URL;

    if (!$month) $month = intval(date('n'));
    if (!$year) $year = intval(date('Y'));

    // Cek parameter khusus dari query/request jika ada
    $custom_id = trim($_GET['sheet_id'] ?? $_POST['sheet_id'] ?? '');
    if (empty($custom_id)) {
        $custom_url = trim($_GET['url'] ?? $_POST['url'] ?? '');
        if (!empty($custom_url) && preg_match('/\/d\/([a-zA-Z0-9-_]+)/', $custom_url, $m_id)) {
            $custom_id = $m_id[1];
        }
    }

    $active_sheet_id = !empty($custom_id) ? $custom_id : $SPREADSHEET_ID;
    $auto_sync_enabled = 1;

    // Ambil URL/ID Spreadsheet dari Database jika ada
    if (empty($custom_id) && $conn) {
        $res_cfg = $conn->query("SELECT spreadsheet_id, auto_sync_enabled FROM tabel_sheets_sync_config WHERE id = 1 LIMIT 1");
        if ($res_cfg && $c_row = $res_cfg->fetch_assoc()) {
            if (isset($c_row['auto_sync_enabled'])) {
                $auto_sync_enabled = intval($c_row['auto_sync_enabled']);
            }
            $db_sheet_id = trim($c_row['spreadsheet_id']);
            if (!empty($db_sheet_id) && $db_sheet_id !== '1mWrUtYNW5Q8_hiPLMmJzCUlfgP4o-4cB2VsEx8nqqjc' && $db_sheet_id !== '1P7_QcL88DFg7v3arU8m_keOtUNLoiE_4i74t65f6HFQ') {
                $active_sheet_id = $db_sheet_id;
            }
        }
    }

    if (empty($active_sheet_id) || $active_sheet_id === '1mWrUtYNW5Q8_hiPLMmJzCUlfgP4o-4cB2VsEx8nqqjc' || $active_sheet_id === '1P7_QcL88DFg7v3arU8m_keOtUNLoiE_4i74t65f6HFQ') {
        $active_sheet_id = $SPREADSHEET_ID;
    }

    $cache_file = __DIR__ . '/../storage/sheets_target_cache.csv';
    $force_curl = (isset($_GET['force']) && $_GET['force'] === '1');
    $candidate_urls = [
        "https://docs.google.com/spreadsheets/d/{$active_sheet_id}/export?format=csv",
        "https://docs.google.com/spreadsheets/d/{$active_sheet_id}/gviz/tq?tqx=out:csv"
    ];

    $csvData = false;
    $lastErr = '';

    // Jika auto_sync dinonaktifkan (misal mode manual papan tulis), prioritaskan cache lokal yang valid
    if ($auto_sync_enabled === 0 && !$force_curl && file_exists($cache_file)) {
        $csvData = @file_get_contents($cache_file);
    } else {
        foreach ($candidate_urls as $fetch_url) {
            $ch = curl_init();
            curl_setopt_array($ch, [
                CURLOPT_URL => $fetch_url,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_SSL_VERIFYPEER => false,
                CURLOPT_SSL_VERIFYHOST => false,
                CURLOPT_IPRESOLVE => defined('CURL_IPRESOLVE_V4') ? CURL_IPRESOLVE_V4 : 1,
                CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                CURLOPT_CONNECTTIMEOUT => 3,
                CURLOPT_TIMEOUT => 4
            ]);
            $res = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $curlErr = curl_error($ch);
            curl_close($ch);

            if ($httpCode === 200 && !empty($res) && strlen($res) > 200 && stripos($res, 'Tim Pak') !== false) {
                $csvData = $res;
                if (!is_dir(dirname($cache_file))) {
                    @mkdir(dirname($cache_file), 0777, true);
                }
                @file_put_contents($cache_file, $res);
                break;
            } else {
                $lastErr = $curlErr ?: "HTTP $httpCode";
            }
        }
    }

    // Fallback ke cache lokal jika remote fetch gagal / rate-limited
    if (!$csvData && file_exists($cache_file)) {
        $csvData = @file_get_contents($cache_file);
    }

    if (!$csvData) {
        return [
            'status' => 'error',
            'message' => 'Gagal mengambil data dari Google Spreadsheet: ' . ($lastErr ?: 'Koneksi timeout')
        ];
    }

    $lines = preg_split('/\r\n|\r|\n/', trim($csvData));
    if (empty($lines)) {
        return [
            'status' => 'error',
            'message' => 'File spreadsheet kosong atau tidak dapat di-parse.'
        ];
    }

    // Ambil seluruh akun sales di database untuk pencocokan
    $sales_map = [];
    $res_sales = $conn->query("SELECT id, username, nama_lengkap, nama_spv, tingkatan, is_active FROM sales_accounts ORDER BY is_active DESC, id ASC");
    if ($res_sales) {
        while ($row = $res_sales->fetch_assoc()) {
            $spv_key = normalizeName($row['nama_spv']);
            $norm = normalizeName($row['nama_lengkap']);
            $user_norm = normalizeName($row['username']);
            $clean_name = normalizeName(preg_replace('/\s*\(.*?\)\s*/', '', $row['nama_lengkap']));

            $sales_map[$spv_key . '_' . $norm] = $row;
            $sales_map[$spv_key . '_' . $clean_name] = $row;
            $sales_map[$spv_key . '_' . $user_norm] = $row;
            if (!isset($sales_map[$norm])) $sales_map[$norm] = $row;
            if (!isset($sales_map[$clean_name])) $sales_map[$clean_name] = $row;
            if (!isset($sales_map[$user_norm])) $sales_map[$user_norm] = $row;
        }
    }

    // Daftar alias nama untuk akurasi 100%
    $aliases = [
        'pakryan_denia' => 'denia',
        'pakryan_denis' => 'denis',
        'pakryan_hadi' => 'hady',
        'pakryan_hady' => 'hadi',
        'pakalvin_ardian' => 'abdian',
        'pakalvin_udil' => 'udu',
        'pakalvin_yeni' => 'yenni',
        'pakalvin_rizki' => 'rizky',
        'pakalvin_rizky' => 'rizki',
        'pakalvin_deri' => 'dery',
        'pakalvin_dery' => 'deri',
        'pakriva_reny' => 'reni',
        'pakriva_reni' => 'reny',
        'pakriva_giyono' => 'giono',
        'pakriva_giono' => 'giyono',
        'pakriva_shovie' => 'shovia',
        'pakriva_shovia' => 'shovie',
        'burahma_fia' => 'fia',
        'burahma_isna' => 'isna',
        'burahma_neo' => 'neo',
        'burahma_firzi' => 'firzi',
        'burahma_tian' => 'tian'
    ];

    // Target baseline default jika belum ada target khusus
    $whiteboard_targets = [
        // Tim Pak Alvin
        'indah'      => ['target_spk' => 5, 'target_do' => 5],
        'dadi'       => ['target_spk' => 3, 'target_do' => 3],
        'topik'      => ['target_spk' => 3, 'target_do' => 3],
        'taufik'     => ['target_spk' => 3, 'target_do' => 3],
        'andri'      => ['target_spk' => 5, 'target_do' => 5],
        'abdian'     => ['target_spk' => 4, 'target_do' => 4],
        'ardian'     => ['target_spk' => 4, 'target_do' => 4],
        'fadhil'     => ['target_spk' => 3, 'target_do' => 3],
        'fadil'      => ['target_spk' => 3, 'target_do' => 3],
        'rizky'      => ['target_spk' => 5, 'target_do' => 5],
        'rizki'      => ['target_spk' => 5, 'target_do' => 5],
        'udu'        => ['target_spk' => 3, 'target_do' => 3],
        'udil'       => ['target_spk' => 3, 'target_do' => 3],
        'yeni'       => ['target_spk' => 5, 'target_do' => 5],
        'yenni'      => ['target_spk' => 5, 'target_do' => 5],
        'nova'       => ['target_spk' => 3, 'target_do' => 3],
        'deri'       => ['target_spk' => 5, 'target_do' => 5],
        'dery'       => ['target_spk' => 5, 'target_do' => 5],
        'rico'       => ['target_spk' => 3, 'target_do' => 3],
        'cici'       => ['target_spk' => 3, 'target_do' => 3],
        'aldo'       => ['target_spk' => 2, 'target_do' => 2],
        'erlan'      => ['target_spk' => 2, 'target_do' => 2],
        'intan'      => ['target_spk' => 2, 'target_do' => 2],
        'ahmad'      => ['target_spk' => 2, 'target_do' => 2],
        'kurnia'     => ['target_spk' => 2, 'target_do' => 2],
        'thia'       => ['target_spk' => 2, 'target_do' => 2],
        'luvita'     => ['target_spk' => 2, 'target_do' => 2],
        'david'      => ['target_spk' => 1, 'target_do' => 1],
        'maha'       => ['target_spk' => 1, 'target_do' => 1],
        // Tim Pak Ryan
        'egy'        => ['target_spk' => 7, 'target_do' => 7],
        'reza'       => ['target_spk' => 3, 'target_do' => 3],
        'erick'      => ['target_spk' => 5, 'target_do' => 5],
        'erik'       => ['target_spk' => 5, 'target_do' => 5],
        'denia'      => ['target_spk' => 4, 'target_do' => 4],
        'yani'       => ['target_spk' => 3, 'target_do' => 3],
        'deno'       => ['target_spk' => 3, 'target_do' => 3],
        'jajang'     => ['target_spk' => 5, 'target_do' => 5],
        'galih_ryan' => ['target_spk' => 3, 'target_do' => 3],
        'fanny'      => ['target_spk' => 3, 'target_do' => 3],
        'fani'       => ['target_spk' => 3, 'target_do' => 3],
        'dadan'      => ['target_spk' => 3, 'target_do' => 2],
        'juarna'     => ['target_spk' => 3, 'target_do' => 3],
        'wendy'      => ['target_spk' => 3, 'target_do' => 3],
        'agus'       => ['target_spk' => 3, 'target_do' => 3],
        'hadi'       => ['target_spk' => 2, 'target_do' => 1],
        'hady'       => ['target_spk' => 2, 'target_do' => 1],
        'tama'       => ['target_spk' => 2, 'target_do' => 1],
        'denis'      => ['target_spk' => 3, 'target_do' => 2],
        'igo'        => ['target_spk' => 2, 'target_do' => 2],
        // Tim Pak Riva
        'galih_riva' => ['target_spk' => 5, 'target_do' => 4],
        'giyono'     => ['target_spk' => 6, 'target_do' => 5],
        'giono'      => ['target_spk' => 6, 'target_do' => 5],
        'reny'       => ['target_spk' => 0, 'target_do' => 0],
        'reni'       => ['target_spk' => 0, 'target_do' => 0],
        'rizal'      => ['target_spk' => 3, 'target_do' => 3],
        'shovia'     => ['target_spk' => 3, 'target_do' => 2],
        'shovie'     => ['target_spk' => 3, 'target_do' => 2],
        'gugum'      => ['target_spk' => 3, 'target_do' => 2],
        'robby'      => ['target_spk' => 3, 'target_do' => 3],
        'puspa'      => ['target_spk' => 3, 'target_do' => 3],
        'ophie'      => ['target_spk' => 4, 'target_do' => 3],
        // Sub-Tim Bu Rahma
        'fia'        => ['target_spk' => 3, 'target_do' => 3],
        'isna'       => ['target_spk' => 3, 'target_do' => 3],
        'neo'        => ['target_spk' => 3, 'target_do' => 3],
        'dean'       => ['target_spk' => 5, 'target_do' => 2],
        'tian'       => ['target_spk' => 2, 'target_do' => 2],
        'firzi'      => ['target_spk' => 2, 'target_do' => 3],
        'nuno'       => ['target_spk' => 2, 'target_do' => 2],
        'rahma'      => ['target_spk' => 3, 'target_do' => 2]
    ];

    // Cek apakah format spreadsheet adalah Rekap 12-Bulan (Januari - Desember)
    $header_preview = ($lines[0] ?? '') . ' ' . ($lines[1] ?? '') . ' ' . ($lines[2] ?? '');
    $is_12_month_rekap = (stripos($header_preview, 'Januari') !== false && stripos($header_preview, 'Desember') !== false);

    $current_spv = "Pak Ryan";
    $synced_rows = [];
    $active_sheet_ids = [];
    $teams_breakdown = [];
    $total_spk = 0;
    $total_do = 0;
    $total_target_spk = 0;
    $total_target_do = 0;
    $recap_months_synced = [];

    if ($is_12_month_rekap) {
        // ── MODE A: PARSER SPREADSHEET REKAP 12-BULAN ──
        foreach ($lines as $lineIdx => $line) {
            if (trim($line) === '') continue;
            $cols = str_getcsv($line);

            $c0 = trim($cols[0] ?? '');
            $c1 = trim($cols[1] ?? '');

            // Deteksi SPV berdasarkan section header text
            $full_row_text = implode(' ', $cols);
            if (stripos($full_row_text, 'Tim Pak Ryan') !== false || preg_match('/^(tim\s+)?(pak\s+)?ryan$/i', $c0) || (stripos($c1, 'RYAN') !== false && !is_numeric($c0)) || (stripos($c0, 'Pak Ryan') !== false && !is_numeric($c0))) {
                $current_spv = "Pak Ryan";
                continue;
            } elseif (stripos($full_row_text, 'Tim Pak Alvin') !== false || preg_match('/^(tim\s+)?(pak\s+)?alvin$/i', $c0) || (stripos($full_row_text, 'Alvin') !== false && !is_numeric($c0))) {
                $current_spv = "Pak Alvin";
                continue;
            } elseif (stripos($full_row_text, 'Tim Bu Rahma') !== false || stripos($full_row_text, 'Bu Rahma') !== false || preg_match('/^(tim\s+)?(bu\s+)?rahma$/i', $c0) || (stripos($c0, 'Bu Rahma') !== false && !is_numeric($c0))) {
                // Bu Rahma adalah Calon SPV / coaching, secara resmi masuk ke Tim Pak Ryan
                $current_spv = "Pak Ryan";
                continue;
            } elseif (stripos($full_row_text, 'Tim Pak Riva') !== false || (stripos($full_row_text, 'Riva') !== false && !is_numeric($c0))) {
                // SPV Riva sudah tidak aktif, anggota dialihkan ke Tim Pak Ryan
                $current_spv = "Pak Ryan";
                continue;
            }

            // Fallback untuk layout lama berdasarkan baris index jika tidak ada header teks terpisah
            if (empty($c0) || !is_numeric($c0)) {
                if ($lineIdx == 35 || $lineIdx == 36 || $lineIdx == 37) {
                    $current_spv = "Pak Alvin";
                }
                continue; // Header, Total, atau baris kosong
            }

            $nama_sales = $c1;
            if (empty($nama_sales) || $nama_sales === 'Sales' || stripos($nama_sales, 'Total') !== false) continue;

            $cur_spv_key = normalizeName($current_spv);
            $norm_name = normalizeName($nama_sales);

            $matched = null;
            $lookup_key = $cur_spv_key . '_' . $norm_name;

            if (isset($sales_map[$lookup_key])) {
                $matched = $sales_map[$lookup_key];
            } elseif (isset($aliases[$lookup_key]) && isset($sales_map[$cur_spv_key . '_' . $aliases[$lookup_key]])) {
                $matched = $sales_map[$cur_spv_key . '_' . $aliases[$lookup_key]];
            } elseif (isset($aliases[$norm_name]) && isset($sales_map[$cur_spv_key . '_' . $aliases[$norm_name]])) {
                $matched = $sales_map[$cur_spv_key . '_' . $aliases[$norm_name]];
            } elseif (isset($sales_map[$norm_name])) {
                $matched = $sales_map[$norm_name];
            }

            $sales_id = null;
            if ($matched) {
                $sales_id = intval($matched['id']);
                $conn->query("UPDATE sales_accounts SET nama_spv = '$current_spv', is_active = 1 WHERE id = $sales_id");
            } else {
                // Auto-create akun jika ada anggota baru di spreadsheet
                $safe_spv_code = strtolower(str_replace(['Pak ', 'Bu '], '', $current_spv));
                $clean_user = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $nama_sales));
                if (empty($clean_user)) $clean_user = $norm_name;
                
                $chk_u = $conn->query("SELECT id FROM sales_accounts WHERE username = '$clean_user'");
                if (!$chk_u || $chk_u->num_rows === 0) {
                    $username = $clean_user;
                } else {
                    $spv_user = $clean_user . '_' . $safe_spv_code;
                    $chk_u2 = $conn->query("SELECT id FROM sales_accounts WHERE username = '$spv_user'");
                    if (!$chk_u2 || $chk_u2->num_rows === 0) {
                        $username = $spv_user;
                    } else {
                        $username = $spv_user . '_' . rand(10, 99);
                    }
                }
                $pass_hash = password_hash('123456', PASSWORD_DEFAULT);
                $conn->query("INSERT INTO sales_accounts (username, password, nama_lengkap, tingkatan, nama_spv, is_active) 
                              VALUES ('$username', '$pass_hash', '$nama_sales', 'Executive', '$current_spv', 1)");
                $sales_id = $conn->insert_id;
                $matched = ['id' => $sales_id, 'username' => $username, 'nama_lengkap' => $nama_sales, 'nama_spv' => $current_spv];
                $sales_map[$lookup_key] = $matched;
                $sales_map[$norm_name] = $matched;
            }

            $active_sheet_ids[] = $sales_id;

            // Target baseline
            $tgt_spk = 3;
            $tgt_do = 2;
            $wb_key = str_replace(['_', ' '], '', $norm_name);
            if (isset($whiteboard_targets[$wb_key])) {
                $tgt_spk = $whiteboard_targets[$wb_key]['target_spk'];
                $tgt_do = $whiteboard_targets[$wb_key]['target_do'];
            }

            // Sync seluruh bulan (1 s/d 12) yang memiliki data di spreadsheet
            $actual_spk_target_month = 0;
            $actual_do_target_month = 0;

            for ($m = 1; $m <= 12; $m++) {
                $col_spk = ($m - 1) * 2 + 2;
                $col_do = ($m - 1) * 2 + 3;

                $raw_spk = trim($cols[$col_spk] ?? '');
                $raw_do = trim($cols[$col_do] ?? '');

                // Jika kolom bulan ini ada isi angka atau ini adalah bulan yang sedang diminta
                if ($raw_spk !== '' || $raw_do !== '' || $m === $month) {
                    $val_spk = ($raw_spk !== '' && is_numeric($raw_spk)) ? intval($raw_spk) : 0;
                    $val_do = ($raw_do !== '' && is_numeric($raw_do)) ? intval($raw_do) : 0;

                    $sql = "INSERT INTO target_do_bulanan 
                            (sales_account_id, periode_bulan, periode_tahun, target_spk, target_do, realisasi_spk, realisasi_do, is_manual_spk, is_manual_do, is_manual_target_spk, is_manual_target_do)
                            VALUES ($sales_id, $m, $year, $tgt_spk, $tgt_do, $val_spk, $val_do, 1, 1, 1, 1)
                            ON DUPLICATE KEY UPDATE 
                            realisasi_spk = $val_spk, 
                            realisasi_do = $val_do,
                            is_manual_spk = 1,
                            is_manual_do = 1";
                    $conn->query($sql);

                    if (!in_array($m, $recap_months_synced)) {
                        $recap_months_synced[] = $m;
                    }

                    if ($m === $month) {
                        $actual_spk_target_month = $val_spk;
                        $actual_do_target_month = $val_do;
                    }
                }
            }

            // Catat agregat untuk bulan yang dipilih
            $total_spk += $actual_spk_target_month;
            $total_do += $actual_do_target_month;
            $total_target_spk += $tgt_spk;
            $total_target_do += $tgt_do;

            if (!isset($teams_breakdown[$current_spv])) {
                $teams_breakdown[$current_spv] = [
                    'spv' => $current_spv,
                    'total_sales' => 0,
                    'target_spk' => 0,
                    'target_do' => 0,
                    'actual_spk' => 0,
                    'actual_do' => 0
                ];
            }
            $teams_breakdown[$current_spv]['total_sales']++;
            $teams_breakdown[$current_spv]['target_spk'] += $tgt_spk;
            $teams_breakdown[$current_spv]['target_do'] += $tgt_do;
            $teams_breakdown[$current_spv]['actual_spk'] += $actual_spk_target_month;
            $teams_breakdown[$current_spv]['actual_do'] += $actual_do_target_month;

            $synced_rows[] = [
                'sales_id' => $sales_id,
                'nama' => $nama_sales,
                'spv' => $current_spv,
                'target_spk' => $tgt_spk,
                'target_do' => $tgt_do,
                'actual_spk' => $actual_spk_target_month,
                'actual_do' => $actual_do_target_month
            ];
        }

    } else {
        // ── MODE B: FALLBACK PARSER FORMAT STANDAR BULANAN (REAL-TIME SPK/DO) ──
        foreach ($lines as $line) {
            if (trim($line) === '') continue;
            $cols = str_getcsv($line);

            $full_row_text = implode(' ', $cols);
            $col0 = trim($cols[0] ?? '');
            $col1 = trim($cols[1] ?? '');

            // Deteksi pergantian Tim SPV secara fleksibel (di kolom 0, 1, atau seluruh baris teks)
            if (stripos($full_row_text, 'Tim Pak Ryan') !== false || preg_match('/^(tim\s+)?(pak\s+)?ryan$/i', $col0) || stripos($col0, 'Pak Ryan') !== false || stripos($col1, 'Pak Ryan') !== false) {
                $current_spv = "Pak Ryan"; continue;
            } elseif (stripos($full_row_text, 'Tim Pak Alvin') !== false || preg_match('/^(tim\s+)?(pak\s+)?alvin$/i', $col0) || stripos($col0, 'Pak Alvin') !== false || stripos($col1, 'Pak Alvin') !== false) {
                $current_spv = "Pak Alvin"; continue;
            } elseif (stripos($full_row_text, 'Tim Bu Rahma') !== false || preg_match('/^(tim\s+)?(bu\s+)?rahma$/i', $col0) || stripos($col0, 'Bu Rahma') !== false || stripos($col1, 'Bu Rahma') !== false || (stripos($full_row_text, 'Bu Rahma') !== false && !is_numeric($col0))) {
                // Bu Rahma adalah Calon SPV / coaching, secara resmi masuk ke Tim Pak Ryan
                $current_spv = "Pak Ryan"; continue;
            } elseif (stripos($full_row_text, 'Tim Pak Riva') !== false || stripos($col0, 'Pak Riva') !== false || stripos($col1, 'Pak Riva') !== false) {
                // SPV Riva sudah dihapus/tidak aktif
                $current_spv = "Pak Ryan"; continue;
            }

            // Validasi baris data: harus ada nomor urut di col0 dan nama sales di col1
            if (!is_numeric($col0) || empty($col1) || stripos($col1, 'Sales') !== false || stripos($col1, 'Total') !== false || stripos($col0, 'Jumlah') !== false) {
                continue;
            }

            $nama_sales = $col1;
            $raw_tgt_spk = trim($cols[2] ?? '');
            $raw_tgt_do = trim($cols[3] ?? '');
            $actual_spk = intval(trim($cols[4] ?? '0'));
            $actual_do = intval(trim($cols[5] ?? '0'));

            // Fallback target baseline jika target di sheet kosong
            $wb_key = str_replace(['_', ' '], '', normalizeName($nama_sales));
            if ($raw_tgt_spk === '') {
                $target_spk = $whiteboard_targets[$wb_key]['target_spk'] ?? 3;
            } else {
                $target_spk = intval($raw_tgt_spk);
            }
            if ($raw_tgt_do === '') {
                $target_do = $whiteboard_targets[$wb_key]['target_do'] ?? 2;
            } else {
                $target_do = intval($raw_tgt_do);
            }

            $total_spk += $actual_spk;
            $total_do += $actual_do;
            $total_target_spk += $target_spk;
            $total_target_do += $target_do;

            if (!isset($teams_breakdown[$current_spv])) {
                $teams_breakdown[$current_spv] = [
                    'spv' => $current_spv,
                    'total_sales' => 0,
                    'target_spk' => 0,
                    'target_do' => 0,
                    'actual_spk' => 0,
                    'actual_do' => 0
                ];
            }
            $teams_breakdown[$current_spv]['total_sales']++;
            $teams_breakdown[$current_spv]['target_spk'] += $target_spk;
            $teams_breakdown[$current_spv]['target_do'] += $target_do;
            $teams_breakdown[$current_spv]['actual_spk'] += $actual_spk;
            $teams_breakdown[$current_spv]['actual_do'] += $actual_do;

            $norm_name = normalizeName($nama_sales);
            $cur_spv_key = normalizeName($current_spv);
            $lookup_key = $cur_spv_key . '_' . $norm_name;
            $matched = null;

            if (isset($sales_map[$lookup_key])) {
                $matched = $sales_map[$lookup_key];
            } elseif (isset($aliases[$lookup_key]) && isset($sales_map[$cur_spv_key . '_' . $aliases[$lookup_key]])) {
                $matched = $sales_map[$cur_spv_key . '_' . $aliases[$lookup_key]];
            } elseif (isset($aliases[$norm_name]) && isset($sales_map[$cur_spv_key . '_' . $aliases[$norm_name]])) {
                $matched = $sales_map[$cur_spv_key . '_' . $aliases[$norm_name]];
            } elseif (isset($sales_map[$norm_name])) {
                $matched = $sales_map[$norm_name];
            }

            $sales_id = null;
            if ($matched) {
                $sales_id = intval($matched['id']);
                $conn->query("UPDATE sales_accounts SET nama_spv = '$current_spv', is_active = 1 WHERE id = $sales_id");
            } else {
                $safe_spv_code = strtolower(str_replace(['Pak ', 'Bu '], '', $current_spv));
                $clean_user = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $nama_sales));
                if (empty($clean_user)) $clean_user = $norm_name;
                
                $chk_u = $conn->query("SELECT id FROM sales_accounts WHERE username = '$clean_user'");
                if (!$chk_u || $chk_u->num_rows === 0) {
                    $username = $clean_user;
                } else {
                    $spv_user = $clean_user . '_' . $safe_spv_code;
                    $chk_u2 = $conn->query("SELECT id FROM sales_accounts WHERE username = '$spv_user'");
                    if (!$chk_u2 || $chk_u2->num_rows === 0) {
                        $username = $spv_user;
                    } else {
                        $username = $spv_user . '_' . rand(10, 99);
                    }
                }
                $pass_hash = password_hash('123456', PASSWORD_DEFAULT);
                $conn->query("INSERT INTO sales_accounts (username, password, nama_lengkap, tingkatan, nama_spv, is_active) 
                              VALUES ('$username', '$pass_hash', '$nama_sales', 'Executive', '$current_spv', 1)");
                $sales_id = $conn->insert_id;
                $matched = [
                    'id' => $sales_id,
                    'username' => $username,
                    'nama_lengkap' => $nama_sales,
                    'nama_spv' => $current_spv
                ];
                $sales_map[$lookup_key] = $matched;
                $sales_map[$norm_name] = $matched;
            }

            $active_sheet_ids[] = $sales_id;

            $sql = "INSERT INTO target_do_bulanan 
                    (sales_account_id, periode_bulan, periode_tahun, target_spk, target_do, realisasi_spk, realisasi_do, is_manual_spk, is_manual_do, is_manual_target_spk, is_manual_target_do) 
                    VALUES ($sales_id, $month, $year, $target_spk, $target_do, $actual_spk, $actual_do, 1, 1, 1, 1)
                    ON DUPLICATE KEY UPDATE 
                    target_spk = $target_spk,
                    target_do = $target_do,
                    realisasi_spk = $actual_spk,
                    realisasi_do = $actual_do,
                    is_manual_spk = 1,
                    is_manual_do = 1";
            $conn->query($sql);

            $synced_rows[] = [
                'sales_id' => $sales_id,
                'nama' => $nama_sales,
                'spv' => $current_spv,
                'target_spk' => $target_spk,
                'target_do' => $target_do,
                'actual_spk' => $actual_spk,
                'actual_do' => $actual_do
            ];
        }
    }

    // SINKRONISASI AKUN: Hapus atau nonaktifkan akun wiraniaga yang sudah TIDAK ADA lagi di Google Sheets
    // Proteksi: Sheet harus valid dan minimal berisi 10 wiraniaga agar tidak menghapus massal jika API Google Sheets error
    if (!empty($active_sheet_ids) && count($active_sheet_ids) >= 10) {
        $id_list_str = implode(',', $active_sheet_ids);
        
        $res_orphans = $conn->query("SELECT id, username, nama_lengkap FROM sales_accounts WHERE id NOT IN ($id_list_str) AND username NOT IN ('other_alvin', 'other')");
        if ($res_orphans && $res_orphans->num_rows > 0) {
            while ($orphan = $res_orphans->fetch_assoc()) {
                $orphan_id = intval($orphan['id']);
                
                // Cek apakah akun memiliki transaksi riil (SPK atau customer)
                $has_data = false;
                $chk_spk = $conn->query("SELECT id FROM tabel_spk WHERE sales_account_id = $orphan_id LIMIT 1");
                if ($chk_spk && $chk_spk->num_rows > 0) $has_data = true;
                
                $chk_cust = $conn->query("SELECT id FROM tabel_customer WHERE sales_account_id = $orphan_id LIMIT 1");
                if ($chk_cust && $chk_cust->num_rows > 0) $has_data = true;
                
                if (!$has_data) {
                    // Benar-benar hapus dari database karena belum ada transaksi SPK/Customer
                    $conn->query("DELETE FROM target_do_bulanan WHERE sales_account_id = $orphan_id");
                    $conn->query("DELETE FROM tabel_notifikasi WHERE sales_account_id = $orphan_id");
                    $conn->query("DELETE FROM tabel_trade_in WHERE sales_account_id = $orphan_id");
                    $conn->query("DELETE FROM sales_accounts WHERE id = $orphan_id");
                } else {
                    // Jika pernah ada transaksi SPK/Customer, de-aktivasi agar histori laporan penjualan tetap utuh,
                    // dan hapus target periode aktif agar tidak muncul di monitoring wiraniaga.
                    $conn->query("UPDATE sales_accounts SET is_active = 0 WHERE id = $orphan_id");
                    $conn->query("DELETE FROM target_do_bulanan WHERE sales_account_id = $orphan_id AND periode_bulan = $month AND periode_tahun = $year");
                }
            }
        }
    }

    $nama_bulan_list = [
        1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
        5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
        9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember'
    ];
    $bulan_str = $nama_bulan_list[$month] ?? "Bulan ke-$month";

    $now_str = date('Y-m-d H:i:s');
    $summary = "Berhasil sinkronisasi " . count($synced_rows) . " wiraniaga dari Google Spreadsheet untuk $bulan_str $year (Total: $total_spk SPK | $total_do DO)";
    if (!empty($recap_months_synced)) {
        sort($recap_months_synced);
        $m_names = array_map(function($m_num) use ($nama_bulan_list) { return $nama_bulan_list[$m_num] ?? $m_num; }, $recap_months_synced);
        $summary .= ". Bulan tersinkron: " . implode(', ', $m_names);
    }
    
    $conn->query("UPDATE tabel_sheets_sync_config SET 
        last_sync_at = '$now_str',
        last_sync_status = 'Success',
        last_sync_summary = '$summary'
        WHERE id = 1");

    return [
        'status' => 'success',
        'message' => $summary,
        'timestamp' => $now_str,
        'month' => $month,
        'month_name' => $bulan_str,
        'year' => $year,
        'synced_count' => count($synced_rows),
        'recap_months_synced' => $recap_months_synced,
        'totals' => [
            'total_target_spk' => $total_target_spk,
            'total_target_do' => $total_target_do,
            'total_actual_spk' => $total_spk,
            'total_actual_do' => $total_do
        ],
        'teams' => $teams_breakdown,
        'data' => $synced_rows
    ];
}

// Function 2: KIRIM DATA DARI SFT WEB KE GOOGLE SPREADSHEET (PUSH SATU SALES)
function pushTargetToGoogleSheets($conn, $sales_id, $target_spk, $target_do, $realisasi_spk, $realisasi_do) {
    global $APPS_SCRIPT_URL;
    if (!$conn || !$sales_id) return false;
    
    $q_sales = $conn->query("SELECT nama_lengkap, username, nama_spv FROM sales_accounts WHERE id = " . intval($sales_id) . " LIMIT 1");
    if (!$q_sales || $q_sales->num_rows === 0) return false;
    
    $sales = $q_sales->fetch_assoc();
    $nama_sales = $sales['nama_lengkap'];
    $nama_spv = $sales['nama_spv'];
    
    $clean_nama = preg_replace('/\s*\(.*?\)\s*/', '', $nama_sales);

    $webhook_url = $APPS_SCRIPT_URL;
    $res_cfg = $conn->query("SELECT apps_script_webhook_url FROM tabel_sheets_sync_config WHERE id = 1 LIMIT 1");
    if ($res_cfg && $c_row = $res_cfg->fetch_assoc()) {
        if (!empty($c_row['apps_script_webhook_url'])) {
            $webhook_url = $c_row['apps_script_webhook_url'];
        }
    }
    
    $payload = [
        'action' => 'update_sales',
        'spv' => $nama_spv,
        'nama_sales' => $clean_nama,
        'full_name' => $nama_sales,
        'username' => $sales['username'],
        'target_spk' => intval($target_spk),
        'target_do' => intval($target_do),
        'actual_spk' => intval($realisasi_spk),
        'actual_do' => intval($realisasi_do),
        'timestamp' => date('Y-m-d H:i:s')
    ];
    
    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $webhook_url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_TIMEOUT => 10
    ]);
    $resp = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    return [
        'success' => ($code === 200),
        'response' => $resp
    ];
}

// Function 3: KIRIM SELURUH DATA DATABASE KE GOOGLE SPREADSHEET (PUSH ALL)
function pushAllTargetsToGoogleSheets($conn, $month = null, $year = null) {
    global $APPS_SCRIPT_URL;
    if (!$month) $month = intval(date('n'));
    if (!$year) $year = intval(date('Y'));

    $webhook_url = $APPS_SCRIPT_URL;
    $res_cfg = $conn->query("SELECT apps_script_webhook_url FROM tabel_sheets_sync_config WHERE id = 1 LIMIT 1");
    if ($res_cfg && $c_row = $res_cfg->fetch_assoc()) {
        if (!empty($c_row['apps_script_webhook_url'])) {
            $webhook_url = $c_row['apps_script_webhook_url'];
        }
    }

    $sales_data = [];
    $query = "SELECT s.id, s.nama_lengkap, s.username, s.nama_spv,
                     COALESCE(t.target_spk, 0) as target_spk,
                     COALESCE(t.target_do, 0) as target_do,
                     COALESCE(t.realisasi_spk, 0) as actual_spk,
                     COALESCE(t.realisasi_do, 0) as actual_do
              FROM sales_accounts s
              LEFT JOIN target_do_bulanan t ON s.id = t.sales_account_id AND t.periode_bulan = $month 
              WHERE s.is_active = 1
              ORDER BY s.nama_spv ASC, s.nama_lengkap ASC";
    
    $res = $conn->query($query);
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $clean_nama = preg_replace('/\s*\(.*?\)\s*/', '', $row['nama_lengkap']);
            $sales_data[] = [
                'sales_id' => intval($row['id']),
                'nama_sales' => $clean_nama,
                'full_name' => $row['nama_lengkap'],
                'username' => $row['username'],
                'spv' => $row['nama_spv'],
                'target_spk' => intval($row['target_spk']),
                'target_do' => intval($row['target_do']),
                'actual_spk' => intval($row['actual_spk']),
                'actual_do' => intval($row['actual_do'])
            ];
        }
    }

    $payload = [
        'action' => 'batch_update',
        'month' => $month,
        'year' => $year,
        'timestamp' => date('Y-m-d H:i:s'),
        'sales_count' => count($sales_data),
        'data' => $sales_data
    ];

    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $webhook_url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_TIMEOUT => 25
    ]);
    $resp = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    return [
        'status' => ($code === 200) ? 'success' : 'error',
        'message' => ($code === 200) ? 'Seluruh target berhasil di-push ke Google Spreadsheet!' : "Gagal push ke Spreadsheet (HTTP $code)",
        'count' => count($sales_data),
        'response' => $resp
    ];
}

// Execute Routing jika file dipanggil langsung via HTTP
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'api_sheets_sync.php') {
    $action = isset($_GET['action']) ? $_GET['action'] : (isset($_POST['action']) ? $_POST['action'] : 'pull');

    if ($action === 'pull' || $action === 'sync' || $action === 'sync_all') {
        $month = isset($_GET['bulan']) ? intval($_GET['bulan']) : intval(date('n'));
        $year = isset($_GET['tahun']) ? intval($_GET['tahun']) : intval(date('Y'));
        $res = syncGoogleSheetsToDb($conn, $month, $year);
        echo json_encode($res);
        if ($conn) $conn->close();
        exit();
    }

    if ($action === 'push_all') {
        $month = isset($_GET['bulan']) ? intval($_GET['bulan']) : intval(date('n'));
        $year = isset($_GET['tahun']) ? intval($_GET['tahun']) : intval(date('Y'));
        $res = pushAllTargetsToGoogleSheets($conn, $month, $year);
        echo json_encode($res);
        if ($conn) $conn->close();
        exit();
    }

    if ($action === 'push_single') {
        $data = json_decode(file_get_contents("php://input"), true) ?: $_POST;
        $sales_id = intval($data['sales_id'] ?? 0);
        $target_spk = intval($data['target_spk'] ?? 0);
        $target_do = intval($data['target_do'] ?? 0);
        $actual_spk = intval($data['actual_spk'] ?? 0);
        $actual_do = intval($data['actual_do'] ?? 0);

        $res = pushTargetToGoogleSheets($conn, $sales_id, $target_spk, $target_do, $actual_spk, $actual_do);
        echo json_encode(['status' => $res ? 'success' : 'error', 'data' => $res]);
        if ($conn) $conn->close();
        exit();
    }

    if ($action === 'status') {
        $res_cfg = $conn->query("SELECT * FROM tabel_sheets_sync_config WHERE id = 1 LIMIT 1");
        $cfg = $res_cfg ? $res_cfg->fetch_assoc() : [];
        echo json_encode([
            'status' => 'success',
            'config' => $cfg
        ]);
        if ($conn) $conn->close();
        exit();
    }

    echo json_encode(['status' => 'error', 'message' => 'Aksi tidak valid']);
    if ($conn) $conn->close();
    exit();
}
?>
