<?php
// api_followup_db.php - Database connection & migration engine for Follow-Up CRM in SFT
date_default_timezone_set('Asia/Jakarta');
error_reporting(0);
ini_set('display_errors', 0);

// Try MySQL connection first (from sft/api/koneksi.php)
$is_mysql = false;
$conn = null;

if (file_exists(__DIR__ . '/koneksi.php')) {
    include __DIR__ . '/koneksi.php';
    if (isset($conn) && $conn instanceof mysqli && !$conn->connect_error) {
        $is_mysql = true;
    }
}

// If MySQL is offline or not available, use SQLite PDO fallback
$sqlite_pdo = null;
if (!$is_mysql) {
    try {
        $sqlite_path = __DIR__ . '/followup_database.sqlite';
        $sqlite_pdo = new PDO("sqlite:" . $sqlite_path);
        $sqlite_pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $sqlite_pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    } catch (Exception $e) {
        $sqlite_pdo = null;
    }
}

/**
 * Universal query helper that works seamlessly on MySQL ($conn) or SQLite ($sqlite_pdo)
 */
function followup_query($sql, $params = []) {
    global $is_mysql, $conn, $sqlite_pdo;

    if ($is_mysql && $conn) {
        if (empty($params)) {
            $res = $conn->query($sql);
            if (!$res) return [];
            if ($res === true) return true;
            $data = [];
            while ($row = $res->fetch_assoc()) {
                $data[] = $row;
            }
            return $data;
        } else {
            $stmt = $conn->prepare($sql);
            if (!$stmt) return [];
            
            $types = "";
            $bindParams = [];
            foreach ($params as &$val) {
                if (is_int($val)) $types .= "i";
                elseif (is_double($val)) $types .= "d";
                else $types .= "s";
                $bindParams[] = &$val;
            }
            array_unshift($bindParams, $types);
            call_user_func_array([$stmt, 'bind_param'], $bindParams);
            $stmt->execute();
            $result = $stmt->get_result();
            if ($result) {
                $data = [];
                while ($row = $result->fetch_assoc()) {
                    $data[] = $row;
                }
                $stmt->close();
                return $data;
            }
            $last_id = $stmt->insert_id;
            $affected = $stmt->affected_rows;
            $stmt->close();
            return ['lastID' => $last_id, 'affected' => $affected];
        }
    } elseif ($sqlite_pdo) {
        $stmt = $sqlite_pdo->prepare($sql);
        $stmt->execute($params);
        if (stripos(trim($sql), 'SELECT') === 0 || stripos(trim($sql), 'PRAGMA') === 0 || stripos(trim($sql), 'SHOW') === 0) {
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        }
        return ['lastID' => $sqlite_pdo->lastInsertId(), 'affected' => $stmt->rowCount()];
    }
    return [];
}

/**
 * Execute single statement
 */
function followup_execute($sql, $params = []) {
    global $is_mysql, $conn, $sqlite_pdo;
    if ($is_mysql && $conn) {
        if (empty($params)) {
            return $conn->query($sql);
        }
        return followup_query($sql, $params);
    } elseif ($sqlite_pdo) {
        $stmt = $sqlite_pdo->prepare($sql);
        return $stmt->execute($params);
    }
    return false;
}

if (!function_exists('clean_phone_number')) {
    function clean_phone_number($phone) {
        if (!$phone) return '';
        $clean = preg_replace('/[^0-9]/', '', (string)$phone);
        if (str_starts_with($clean, '0')) {
            $clean = '62' . substr($clean, 1);
        } elseif (str_starts_with($clean, '8')) {
            $clean = '62' . $clean;
        }
        return $clean;
    }
}

if (!function_exists('get_sales_list')) {
    function get_sales_list($spv = '') {
        global $is_mysql, $conn;
        $salesList = [];

        if ($is_mysql && $conn) {
            try {
                $isRyanScope = (!empty($spv) && (stripos($spv, 'ryan') !== false || stripos($spv, 'fery') !== false));
                $ryanTenNames = ['egy', 'erick', 'rahma', 'jajang', 'yani', 'indah', 'rizki', 'deno', 'fia', 'isna'];
                $where = "1=1";
                if ($isRyanScope) {
                    $inList = "'" . implode("','", $ryanTenNames) . "'";
                    $where .= " AND (nama_spv = '" . $conn->real_escape_string($spv) . "' OR nama_spv LIKE '%Ryan%' OR LOWER(TRIM(nama_lengkap)) IN ($inList))";
                } elseif (!empty($spv) && strtolower($spv) !== 'semua' && strtolower($spv) !== 'all' && strtolower($spv) !== 'master') {
                    $spvClean = str_replace('Pak ', '', $conn->real_escape_string($spv));
                    $where .= " AND (nama_spv = '" . $conn->real_escape_string($spv) . "' OR nama_spv LIKE '%$spvClean%')";
                }
                $res = $conn->query("SELECT id, nama_lengkap as name, no_hp as phone, tingkatan as role, foto, nama_spv FROM sales_accounts WHERE $where ORDER BY nama_spv ASC, nama_lengkap ASC");
                $seenRyanKeys = [];
                if ($res && $res->num_rows > 0) {
                    while ($r = $res->fetch_assoc()) {
                        $nmLower = strtolower(trim($r['name'] ?? ''));
                        if ($isRyanScope) {
                            $matchedKey = null;
                            foreach ($ryanTenNames as $rk) {
                                if ($nmLower === $rk || strpos($nmLower, $rk . ' ') === 0) {
                                    $matchedKey = $rk;
                                    break;
                                }
                            }
                            if ($matchedKey === null || isset($seenRyanKeys[$matchedKey])) {
                                continue;
                            }
                            $seenRyanKeys[$matchedKey] = true;
                        }
                        $f = trim($r['foto'] ?? '');
                        if ($f !== '' && str_starts_with($f, 'http://') && !str_contains($f, 'localhost')) {
                            $f = 'https://' . substr($f, 7);
                        }
                        $salesList[] = [
                            'id' => (int)$r['id'],
                            'name' => $r['name'],
                            'phone' => clean_phone_number($r['phone'] ?: '6281223344551'),
                            'role' => $r['role'] ?: 'Sales Consultant',
                            'foto' => $f,
                            'spv' => $isRyanScope ? 'Pak Ryan' : ($r['nama_spv'] ?: 'Umum'),
                            'target_monthly' => 30
                        ];
                    }
                }
            } catch (Throwable $e) {}
        }

        if (empty($salesList)) {
            $salesList = [
                ['id' => 1, 'name' => 'Rian Pratama', 'phone' => '6281223344551', 'role' => 'Senior Sales Executive', 'spv' => 'Pak Riva', 'target_monthly' => 35],
                ['id' => 2, 'name' => 'Siti Nurhaliza', 'phone' => '6281399887766', 'role' => 'Sales Executive', 'spv' => 'Pak Ryan', 'target_monthly' => 30],
                ['id' => 3, 'name' => 'Dimas Anggoro', 'phone' => '6285712345678', 'role' => 'Sales Executive', 'spv' => 'Pak Ryan', 'target_monthly' => 25],
                ['id' => 4, 'name' => 'Agus Setiawan', 'phone' => '6287811223344', 'role' => 'Sales Counter & CRM', 'spv' => 'Pak Alvin', 'target_monthly' => 40],
                ['id' => 5, 'name' => 'Putri Maharani', 'phone' => '6282155667788', 'role' => 'Sales Executive', 'spv' => 'Pak Riva', 'target_monthly' => 30]
            ];
        }

        return $salesList;
    }
}

if (!function_exists('get_sales_filter_clause')) {
    function get_sales_filter_clause($sales_id, $sales_name_param = '') {
        $salesList = followup_query("SELECT id, username, nama_lengkap, nama_spv, is_active FROM sales_accounts");
        $salesList = is_array($salesList) ? $salesList : [];

        $targetIds = [];
        $targetNames = [];
        $likeTokens = [];

        $checkId = (int)$sales_id;
        if ($checkId > 0) {
            $targetIds[] = $checkId;
        }

        $seedNames = [];
        if (!empty($sales_name_param)) {
            $seedNames[] = trim($sales_name_param);
        }

        foreach ($salesList as $s) {
            if ((int)$s['id'] === $checkId) {
                if (!empty($s['nama_lengkap'])) $seedNames[] = trim($s['nama_lengkap']);
                if (!empty($s['username'])) $seedNames[] = trim($s['username']);
                break;
            }
        }

        $coreTokens = [];
        $ignoredWords = ['tunas', 'toyota', 'kiaracondong', 'sales', 'ryan', 'alvin', 'riva', 'kacab', 'spv', 'admin', 'user'];

        foreach ($seedNames as $sn) {
            $lower = strtolower($sn);
            $clean = trim(preg_replace('/(_ryan|_alvin|_riva|_kacab|_spv|\d+|\([^)]*\))/i', '', $lower));
            $words = preg_split('/[\s_]+/', $clean);
            $firstWord = $words[0] ?? '';
            if ($firstWord && strlen($firstWord) >= 3 && !in_array($firstWord, $ignoredWords, true)) {
                $coreTokens[] = $firstWord;
            }
            if (count($words) <= 2 && strlen($clean) >= 3 && !in_array($clean, $ignoredWords, true)) {
                $coreTokens[] = $clean;
            }
        }
        $coreTokens = array_unique(array_filter($coreTokens));

        foreach ($salesList as $s) {
            $sId = (int)$s['id'];
            $sName = strtolower(trim($s['nama_lengkap'] ?? ''));
            $sUser = strtolower(trim($s['username'] ?? ''));
            $sWords = array_merge(
                preg_split('/[\s_]+/', $sName),
                preg_split('/[\s_]+/', $sUser)
            );
            $sWords = array_map('trim', array_filter($sWords));

            $matched = false;
            foreach ($coreTokens as $token) {
                if (in_array($token, $sWords, true) || $sName === $token || $sUser === $token) {
                    $matched = true;
                    break;
                }
            }

            if ($matched) {
                $targetIds[] = $sId;
                if (!empty($s['nama_lengkap'])) $targetNames[] = strtolower(trim($s['nama_lengkap']));
                if (!empty($s['username'])) $targetNames[] = strtolower(trim($s['username']));
            }
        }

        foreach ($coreTokens as $token) {
            $likeTokens[] = $token;
            $targetNames[] = $token;
        }

        $targetIds = array_values(array_unique($targetIds));
        $targetNames = array_values(array_unique(array_filter($targetNames)));
        $likeTokens = array_values(array_unique(array_filter($likeTokens)));

        $clauses = [];
        $params = [];

        if (!empty($targetIds)) {
            $placeholders = implode(',', array_fill(0, count($targetIds), '?'));
            $clauses[] = "assigned_sales_id IN ($placeholders)";
            foreach ($targetIds as $tid) $params[] = $tid;
        }

        if (!empty($targetNames)) {
            $placeholders = implode(',', array_fill(0, count($targetNames), '?'));
            $clauses[] = "LOWER(sales_fu) IN ($placeholders)";
            foreach ($targetNames as $tn) $params[] = $tn;
        }

        foreach ($likeTokens as $lt) {
            $clauses[] = "sales_fu LIKE ?";
            $params[] = "%$lt%";
        }

        $sql = !empty($clauses) ? "(" . implode(" OR ", $clauses) . ")" : "1=1";
        return [$sql, $params, $targetIds, $likeTokens];
    }
}

/**
 * Auto-initialize database tables
 */
function init_followup_tables() {
    global $is_mysql;

    if ($is_mysql) {
        // MySQL Tables
        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_customers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                customer_code VARCHAR(100) UNIQUE,
                name VARCHAR(255) NOT NULL,
                phone VARCHAR(50) NOT NULL,
                email VARCHAR(150),
                car_model VARCHAR(255) NOT NULL,
                last_car_model VARCHAR(255),
                car_age VARCHAR(100),
                recommended_model VARCHAR(255),
                alt_model_2 VARCHAR(255),
                alt_model_3 VARCHAR(255),
                cluster_name VARCHAR(150),
                priority VARCHAR(100),
                district VARCHAR(150),
                service_compliance VARCHAR(100),
                outlet_do VARCHAR(255),
                outlet_service VARCHAR(255),
                plate_number VARCHAR(50),
                vin VARCHAR(100),
                purchase_date VARCHAR(50),
                service_due_date VARCHAR(50),
                stnk_due_date VARCHAR(50),
                insurance_due_date VARCHAR(50),
                assigned_sales_id INT,
                followup_category VARCHAR(150) DEFAULT 'Servis Berkala',
                followup_status VARCHAR(100) DEFAULT 'Belum Dihubungi',
                last_contacted_at DATETIME,
                last_template_used VARCHAR(255),
                notes TEXT,
                connected VARCHAR(20) DEFAULT 'FALSE',
                contacted VARCHAR(20) DEFAULT 'FALSE',
                prospect VARCHAR(20) DEFAULT 'FALSE',
                spk VARCHAR(20) DEFAULT 'FALSE',
                remarks VARCHAR(100) DEFAULT '',
                sales_fu_status VARCHAR(50) DEFAULT 'Open',
                reason_followup TEXT,
                followup_date DATETIME,
                custom_fields TEXT,
                sync_source VARCHAR(50) DEFAULT 'system',
                sheet_row_index INT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        // Safe column migration for MySQL
        $cols = [
            'connected' => "VARCHAR(20) DEFAULT 'FALSE'",
            'contacted' => "VARCHAR(20) DEFAULT 'FALSE'",
            'prospect' => "VARCHAR(20) DEFAULT 'FALSE'",
            'spk' => "VARCHAR(20) DEFAULT 'FALSE'",
            'remarks' => "VARCHAR(100) DEFAULT ''",
            'sales_fu_status' => "VARCHAR(50) DEFAULT 'Open'",
            'reason_followup' => "TEXT",
            'followup_date' => "DATETIME",
            'is_orphan' => "TINYINT(1) DEFAULT 0",
            'ex_sales_name' => "VARCHAR(150) NULL",
            'released_at' => "DATETIME NULL",
            'vehicle_filter' => "VARCHAR(100) DEFAULT 'OTHERS'",
            'cust_type' => "VARCHAR(50) DEFAULT 'RETAIL'",
            'priority_class' => "VARCHAR(50) DEFAULT 'MEDIUM'",
            'outlet_name' => "VARCHAR(255) DEFAULT 'TUNAS TOYOTA KIARA CONDONG'",
            'sales_fu' => "VARCHAR(150) NULL",
            'assigned_spv' => "VARCHAR(100) NULL",
            'do_unit' => "VARCHAR(20) DEFAULT 'FALSE'",
            'all_spk' => "VARCHAR(50) NULL",
            'all_do' => "VARCHAR(50) NULL",
            'data_type' => "VARCHAR(50) NULL",
            'customer_migration' => "VARCHAR(100) NULL",
            'vehicle_model_spk' => "VARCHAR(100) NULL",
            'vehicle_match' => "VARCHAR(50) NULL",
            'car_year' => "VARCHAR(50) NULL",
            'address' => "TEXT NULL",
            'city' => "VARCHAR(150) NULL",
            'kilometer' => "VARCHAR(50) NULL",
            'pkb_no' => "VARCHAR(100) NULL",
            'pkb_date' => "VARCHAR(50) NULL",
            'service_advisor' => "VARCHAR(150) NULL",
            'mechanic' => "VARCHAR(150) NULL",
            'foreman' => "VARCHAR(150) NULL",
            'operation_desc' => "TEXT NULL",
            'ths_type' => "VARCHAR(50) NULL",
            'booking_type' => "VARCHAR(50) NULL",
            'order_type' => "VARCHAR(50) NULL",
            'decision_maker' => "VARCHAR(255) NULL",
            'dm_phone' => "VARCHAR(50) NULL",
            'contact_person' => "VARCHAR(255) NULL",
            'cp_phone' => "VARCHAR(50) NULL",
            'deliver_date' => "VARCHAR(50) NULL",
            'pkb_status' => "VARCHAR(100) NULL",
            'lat' => "DOUBLE NULL",
            'lng' => "DOUBLE NULL",
            'geo_district' => "VARCHAR(150) NULL",
            'geo_address' => "TEXT NULL"
        ];
        foreach ($cols as $colName => $colDef) {
            $check = followup_query("SHOW COLUMNS FROM followup_customers LIKE '$colName'");
            if (empty($check)) {
                followup_execute("ALTER TABLE followup_customers ADD COLUMN $colName $colDef");
                if ($colName === 'assigned_spv') {
                    followup_execute("UPDATE followup_customers fc JOIN sales_accounts sa ON fc.assigned_sales_id = sa.id SET fc.assigned_spv = sa.nama_spv WHERE (fc.assigned_spv IS NULL OR fc.assigned_spv = '') AND sa.nama_spv IS NOT NULL AND sa.nama_spv != ''");
                }
            }
        }

        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_templates (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                category VARCHAR(100) NOT NULL,
                content TEXT NOT NULL,
                is_default INT DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                customer_id INT NOT NULL,
                sales_id INT,
                sales_name VARCHAR(150),
                action_type VARCHAR(100) NOT NULL,
                old_status VARCHAR(100),
                new_status VARCHAR(100),
                note TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_settings (
                setting_key VARCHAR(100) PRIMARY KEY,
                setting_value TEXT,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");
    } else {
        // SQLite Tables Fallback
        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_code TEXT UNIQUE,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                email TEXT,
                car_model TEXT NOT NULL,
                last_car_model TEXT,
                car_age TEXT,
                recommended_model TEXT,
                alt_model_2 TEXT,
                alt_model_3 TEXT,
                cluster_name TEXT,
                priority TEXT,
                district TEXT,
                service_compliance TEXT,
                outlet_do TEXT,
                outlet_service TEXT,
                plate_number TEXT,
                vin TEXT,
                purchase_date TEXT,
                service_due_date TEXT,
                stnk_due_date TEXT,
                insurance_due_date TEXT,
                assigned_sales_id INTEGER,
                followup_category TEXT DEFAULT 'Servis Berkala',
                followup_status TEXT DEFAULT 'Belum Dihubungi',
                last_contacted_at DATETIME,
                last_template_used TEXT,
                notes TEXT,
                connected TEXT DEFAULT 'FALSE',
                contacted TEXT DEFAULT 'FALSE',
                prospect TEXT DEFAULT 'FALSE',
                spk TEXT DEFAULT 'FALSE',
                remarks TEXT DEFAULT '',
                sales_fu_status TEXT DEFAULT 'Open',
                reason_followup TEXT,
                followup_date DATETIME,
                custom_fields TEXT,
                sync_source TEXT DEFAULT 'system',
                sheet_row_index INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ");

        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_templates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                content TEXT NOT NULL,
                is_default INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ");

        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id INTEGER NOT NULL,
                sales_id INTEGER,
                sales_name TEXT,
                action_type TEXT NOT NULL,
                old_status TEXT,
                new_status TEXT,
                note TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ");

        followup_execute("
            CREATE TABLE IF NOT EXISTS followup_settings (
                setting_key TEXT PRIMARY KEY,
                setting_value TEXT,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ");

        // Safe column migration for SQLite
        $sqlite_cols = [
            'connected' => "TEXT DEFAULT 'FALSE'",
            'contacted' => "TEXT DEFAULT 'FALSE'",
            'prospect' => "TEXT DEFAULT 'FALSE'",
            'spk' => "TEXT DEFAULT 'FALSE'",
            'remarks' => "TEXT DEFAULT ''",
            'sales_fu_status' => "TEXT DEFAULT 'Open'",
            'reason_followup' => "TEXT",
            'followup_date' => "DATETIME",
            'is_orphan' => "INTEGER DEFAULT 0",
            'ex_sales_name' => "TEXT NULL",
            'released_at' => "DATETIME NULL",
            'vehicle_filter' => "TEXT DEFAULT 'OTHERS'",
            'cust_type' => "TEXT DEFAULT 'RETAIL'",
            'priority_class' => "TEXT DEFAULT 'MEDIUM'",
            'outlet_name' => "TEXT DEFAULT 'TUNAS TOYOTA KIARA CONDONG'",
            'sales_fu' => "TEXT NULL",
            'assigned_spv' => "TEXT NULL",
            'do_unit' => "TEXT DEFAULT 'FALSE'",
            'all_spk' => "TEXT NULL",
            'all_do' => "TEXT NULL",
            'data_type' => "TEXT NULL",
            'customer_migration' => "TEXT NULL",
            'vehicle_model_spk' => "TEXT NULL",
            'vehicle_match' => "TEXT NULL"
        ];
        foreach ($sqlite_cols as $colName => $colDef) {
            try {
                followup_execute("ALTER TABLE followup_customers ADD COLUMN $colName $colDef");
            } catch (Exception $e) {}
        }
    }

    $defaultSheetUrl = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit?gid=622548953#gid=622548953';
    $defaultScriptUrl = 'https://script.google.com/macros/s/AKfycbwIJPz6HNdNIrpNMnGNGS4c5Ojr0mLKoSTx9_fDTMVxmWey6OdGoMHXOxdA5sjvx_-v0w/exec';

    // Seed default settings if empty or update default sheet url
    $chkSet = followup_query("SELECT setting_key FROM followup_settings LIMIT 1");
    if (empty($chkSet)) {
        $settings = [
            ['dealer_name', 'Tunas Toyota Kiara Condong'],
            ['dealer_address', 'Jl. Kiaracondong No. 440, Bandung, Jawa Barat'],
            ['dealer_phone', '(022) 731-8888'],
            ['google_sheet_url', $defaultSheetUrl],
            ['google_apps_script_url', $defaultScriptUrl],
            ['auto_sync_interval', '15'],
            ['last_sync_time', ''],
            ['sync_status', 'Siap Digunakan']
        ];
        foreach ($settings as $s) {
            followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES (?, ?)", [$s[0], $s[1]]);
        }
    } else {
        $currUrl = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'google_sheet_url' LIMIT 1");
        if (empty($currUrl) || empty($currUrl[0]['setting_value']) || strpos($currUrl[0]['setting_value'], '1pqfrHV6Ycl-5UAJXtEe_9h9Y6XIyvHTicOOraFkbO8g') !== false) {
            if ($is_mysql && $conn) {
                followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('google_sheet_url', ?) ON DUPLICATE KEY UPDATE setting_value = ?", [$defaultSheetUrl, $defaultSheetUrl]);
            } else {
                followup_execute("INSERT OR REPLACE INTO followup_settings (setting_key, setting_value) VALUES ('google_sheet_url', ?)", [$defaultSheetUrl]);
            }
        }
    }

    // Ensure followup_templates has created_by and sales_id columns safely
    $tmplCols = [
        'sales_id' => $is_mysql ? "INT DEFAULT NULL" : "INTEGER DEFAULT NULL",
        'created_by' => $is_mysql ? "VARCHAR(150) DEFAULT ''" : "TEXT DEFAULT ''"
    ];
    foreach ($tmplCols as $colName => $colDef) {
        try {
            if ($is_mysql) {
                $check = followup_query("SHOW COLUMNS FROM followup_templates LIKE '$colName'");
                if (empty($check)) {
                    followup_execute("ALTER TABLE followup_templates ADD COLUMN $colName $colDef");
                }
            } else {
                followup_execute("ALTER TABLE followup_templates ADD COLUMN $colName $colDef");
            }
        } catch (Throwable $e) {}
    }

    // Seed or update default templates
    $templates = [
        [
            'Follow Up Repurchase & Upgrade Unit (Attack List)',
            'tradein',
            "Halo Bpk/Ibu *{nama_customer}*,\n\nSalam hormat dari saya *{nama_sales}* - *{dealer}* 🚗✨\n\nSemoga mobil kesayangan Bpk/Ibu{teks_kendaraan_lama} selalu memberikan kenyamanan bagi keluarga.\n\nBulan ini dealer kami memiliki *Special Loyalty Upgrade Program* khusus pelanggan setia Toyota. Kami menyiapkan penawaran trade-in spesial dengan taksiran harga tertinggi untuk upgrade ke unit *{model_rekomendasi}*.\n\nKeuntungan Spesial:\n✅ Subsidi Trade-in & Ekstra Cashback\n✅ Bunga Spesial 0% / DP & Angsuran Ringan\n✅ Layanan appraisal gratis ke rumah Bpk/Ibu{teks_kecamatan}\n\nBoleh saya kirimkan detail promo & simulasi perhitungannya Bpk/Ibu? Terima kasih! 🙏",
            1
        ],
        [
            'Customer Satisfaction (CSAT) & Tanya Kabar',
            'csat',
            "Selamat pagi/siang Bpk/Ibu *{nama_customer}*,\n\nSaya *{nama_sales}*, konsultan sales Bpk/Ibu di *{dealer}*.\n\n{tanya_pengalaman_berkendara} 🥰\n\nJika ada pertanyaan mengenai fitur kendaraan, jadwal servis berkala, ataupun rencana penambahan/upgrade unit baru, jangan ragu untuk kontak saya ya Bpk/Ibu.\n\nSalam hormat untuk Bpk/Ibu dan keluarga tercinta! 🙏",
            0
        ],
        [
            'Servis Berkala & Booking Bengkel',
            'servis',
            "Halo Bpk/Ibu *{nama_customer}*,\n\nSalam hangat dari saya *{nama_sales}* - *{dealer}* 🚗✨\n\nSemoga mobil kesayangan Bpk/Ibu{teks_kendaraan_lama} selalu dalam kondisi prima dan nyaman digunakan.\n\nKami menginfokan bahwa kendaraan Bpk/Ibu sudah waktunya untuk mendapatkan *Servis Berkala* di bengkel resmi Tunas Toyota Kiara Condong untuk menjaga performa mesin tetap optimal dan garansi tetap aktif.\n\nApakah kami bantu jadwalkan Booking Servis di bengkel resmi agar tidak perlu antre?\n\nMohon kabari kami jika ingin dijadwalkan ya Bpk/Ibu. Terima kasih! 🙏😊",
            0
        ],
        [
            'Pengingat Perpanjangan STNK & Pajak Tahunan',
            'stnk',
            "Halo Bpk/Ibu *{nama_customer}*,\n\nSaya *{nama_sales}* dari *{dealer}*.\n\nSekadar info pengingat ramah, STNK kendaraan Bpk/Ibu{teks_stnk_unit} diperkirakan akan jatuh tempo pada *{jatuh_tempo_stnk}*.\n\nJika Bpk/Ibu membutuhkan bantuan perpanjangan STNK / Pajak tanpa antre di Samsat, kami dari Tunas Toyota Kiara Condong siap membantu prosesnya.\n\nSilakan hubungi saya untuk info berkas yang diperlukan ya Bpk/Ibu. Terima kasih! 🚘",
            0
        ]
    ];

    $chkTmpl = followup_query("SELECT id FROM followup_templates LIMIT 1");
    if (empty($chkTmpl)) {
        foreach ($templates as $t) {
            followup_execute("INSERT INTO followup_templates (title, category, content, is_default) VALUES (?, ?, ?, ?)", [$t[0], $t[1], $t[2], $t[3]]);
        }
    }
}

// Run table initialization and column migrations if migration version not up-to-date
$migration_ver_file = __DIR__ . '/.followup_db_migrated_v6';
if (!file_exists($migration_ver_file)) {
    try {
        init_followup_tables();
        @touch($migration_ver_file);
    } catch (Exception $e) {
        error_log("Followup DB Migration Error: " . $e->getMessage());
    }
}
