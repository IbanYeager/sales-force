<?php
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

// Check table structure
$checkTable = $conn->query("SHOW TABLES LIKE 'target_do_bulanan'");
if ($checkTable && $checkTable->num_rows === 0) {
    $conn->query("CREATE TABLE IF NOT EXISTS target_do_bulanan (
        id_target_bulanan INT AUTO_INCREMENT PRIMARY KEY,
        sales_account_id INT NOT NULL,
        periode_bulan INT NOT NULL,
        periode_tahun INT DEFAULT 2026,
        target_spk INT NOT NULL DEFAULT 0,
        target_do INT NOT NULL DEFAULT 0,
        realisasi_spk INT NOT NULL DEFAULT 0,
        realisasi_do INT NOT NULL DEFAULT 0,
        plan_spk VARCHAR(255) DEFAULT '',
        target_total INT NOT NULL DEFAULT 0,
        UNIQUE KEY sales_month_year (sales_account_id, periode_bulan, periode_tahun)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $spv = isset($_GET['spv']) ? $conn->real_escape_string(trim($_GET['spv'])) : '';
    $current_month = isset($_GET['bulan']) ? intval($_GET['bulan']) : intval(date('n'));
    if ($current_month < 1 || $current_month > 12) {
        $current_month = intval(date('n'));
    }
    $current_year = date('Y');
    $nama_bulan_list = [
        1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
        5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
        9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember'
    ];
    $periode_str = $nama_bulan_list[$current_month] . " " . $current_year;

    // Sinkronisasi daftar wiraniaga & DO dari Google Sheet "Target  Sales" (gid=1262824378)
    $sheetData = null;
    $decDailyData = null;
    if (file_exists(__DIR__ . '/sheet_target_sales_helper.php')) {
        require_once __DIR__ . '/sheet_target_sales_helper.php';
        $forceSync = (isset($_GET['sync']) && $_GET['sync'] === '1');
        $sheetData = syncSalesAccountsFromTargetSheet($conn, $forceSync);
        if ($current_month === 12 && function_exists('fetchDecemberDailySpkDoPhp')) {
            $decDailyData = fetchDecemberDailySpkDoPhp($forceSync);
        }
    }

    // Sales Consultants Query - Strictly select Active Sales from Spreadsheet Roster
    $where_clause = "WHERE is_active = 1";
    if (!empty($spv) && strtolower($spv) !== 'semua' && strtolower($spv) !== 'all' && strtolower($spv) !== 'master') {
        $spv_lower = strtolower($spv);
        if ($spv_lower === 'rahma' || $spv_lower === 'bu rahma') {
            $where_clause .= " AND (nama_spv = 'Pak Ryan' AND (coaching_mentor = 'Bu Rahma' OR username IN ('fia','isna','neo','firzi','tian','dean','nuno','rahma')))";
        } elseif ($spv_lower === 'ryan_direct' || $spv_lower === 'pak ryan direct') {
            $where_clause .= " AND (nama_spv = 'Pak Ryan') AND (coaching_mentor IS NULL OR coaching_mentor = '' OR coaching_mentor != 'Bu Rahma') AND username NOT IN ('fia','isna','neo','firzi','tian','dean','nuno','rahma')";
        } elseif ($spv_lower === 'ryan' || $spv_lower === 'pak ryan') {
            $where_clause .= " AND (nama_spv = 'Pak Ryan' OR nama_spv LIKE '%Ryan%')";
        } else {
            $spv_clean = str_replace(['Pak ', 'Bu '], '', $spv);
            $where_clause .= " AND (nama_spv = '$spv' OR nama_spv LIKE '%$spv_clean%')";
        }
    }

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
        'rahma'      => ['target_spk' => 3, 'target_do' => 2],
    ];

    // BATCH PRE-FETCH ALL DATA IN 3 FAST QUERIES (Eliminating N+1 database roundtrips)
    $target_map = [];
    $q_tgt = $conn->query("SELECT id_target_bulanan, sales_account_id, target_spk, target_do, realisasi_spk, realisasi_do, plan_spk, is_manual_target_spk, is_manual_target_do, is_manual_spk, is_manual_do FROM target_do_bulanan WHERE periode_bulan = $current_month");
    if ($q_tgt) {
        while ($t = $q_tgt->fetch_assoc()) {
            $target_map[intval($t['sales_account_id'])] = $t;
        }
    }

    $dyn_map = [];
    $q_dyn = $conn->query("SELECT sales_account_id, SUM(CASE WHEN status != 'Ditolak' THEN 1 ELSE 0 END) as dyn_spk, SUM(CASE WHEN status = 'DO' THEN 1 ELSE 0 END) as dyn_do FROM tabel_spk WHERE (MONTH(created_at) = $current_month OR created_at IS NULL OR created_at = '') GROUP BY sales_account_id");
    if ($q_dyn) {
        while ($d = $q_dyn->fetch_assoc()) {
            $dyn_map[intval($d['sales_account_id'])] = $d;
        }
    }

    $all_eval_map = [];
    $q_all_eval = $conn->query("SELECT sales_account_id, periode_bulan, target_do, realisasi_do, target_spk, realisasi_spk FROM target_do_bulanan");
    if ($q_all_eval) {
        while ($e = $q_all_eval->fetch_assoc()) {
            $sid = intval($e['sales_account_id']);
            $m = intval($e['periode_bulan']);
            $all_eval_map[$sid][$m] = $e;
        }
    }

    $dyn_eval_map = [];
    $q_dyn_eval = $conn->query("SELECT sales_account_id, MONTH(created_at) as m, SUM(CASE WHEN status != 'Ditolak' THEN 1 ELSE 0 END) as dyn_spk, SUM(CASE WHEN status = 'DO' THEN 1 ELSE 0 END) as dyn_do FROM tabel_spk GROUP BY sales_account_id, MONTH(created_at)");
    if ($q_dyn_eval) {
        while ($de = $q_dyn_eval->fetch_assoc()) {
            $sid = intval($de['sales_account_id']);
            $m = intval($de['m'] ?: $current_month);
            $dyn_eval_map[$sid][$m] = $de;
        }
    }

    $q_sales = $conn->query("SELECT id as sales_account_id, username, nama_lengkap as nama_sales, tingkatan, nama_spv, created_at, is_active FROM sales_accounts $where_clause ORDER BY id ASC");

    $data = [];
    if ($q_sales && $q_sales->num_rows > 0) {
        while ($row = $q_sales->fetch_assoc()) {
            $sales_id = intval($row['sales_account_id']);
            $username_clean = strtolower(trim($row['username']));
            $tingkatan = $row['tingkatan'] ?? 'Executive';
            $created_at = $row['created_at'] ?? '2026-01-01';

            // Determine default targets per tingkatan
            $default_tgt_spk = 7;
            $default_tgt_do = 5;
            $default_do_eval = 20;

            if (stripos($tingkatan, 'magang') !== false) {
                $default_tgt_spk = 3;
                $default_tgt_do = 2;
                $default_do_eval = 8;
            } elseif (stripos($tingkatan, 'junior') !== false) {
                $default_tgt_spk = 5;
                $default_tgt_do = 3;
                $default_do_eval = 12;
            } elseif (stripos($tingkatan, 'executive') !== false) {
                $default_tgt_spk = 7;
                $default_tgt_do = 5;
                $default_do_eval = 20;
            } elseif (stripos($tingkatan, 'senior') !== false) {
                $default_tgt_spk = 8;
                $default_tgt_do = 7;
                $default_do_eval = 28;
            }

            if (isset($whiteboard_targets[$username_clean])) {
                $default_tgt_spk = $whiteboard_targets[$username_clean]['target_spk'];
                $default_tgt_do = $whiteboard_targets[$username_clean]['target_do'];
            }

            // Calculate active 4-month evaluation cycle
            $start_m = intval(date('n', strtotime($created_at)));
            if ($start_m < 1 || $start_m > 12) $start_m = 1;

            $cycles = [];
            for ($c = 0; $c < 3; $c++) {
                $cycle = [];
                for ($i = 0; $i < 4; $i++) {
                    $m_val = (($start_m + ($c * 4) + $i - 1) % 12) + 1;
                    $cycle[] = $m_val;
                }
                $cycles[] = $cycle;
            }

            $active_cycle = $cycles[0];
            foreach ($cycles as $cyc) {
                if (in_array($current_month, $cyc)) {
                    $active_cycle = $cyc;
                    break;
                }
            }

            // Read target & realisasi strictly from in-memory batch map
            $t_row = $target_map[$sales_id] ?? null;
            
            $tgt_spk = 0;
            $tgt_do = 0;
            $real_spk = 0;
            $real_do = 0;
            $plan = '';
            $id_tgt = 0;
            $is_manual_spk = 0;
            $is_manual_do = 0;
            $is_manual_target_spk = 0;
            $is_manual_target_do = 0;

            if ($t_row) {
                $tgt_spk = intval($t_row['target_spk']);
                $tgt_do = intval($t_row['target_do']);
                $real_spk = intval($t_row['realisasi_spk']);
                $real_do = intval($t_row['realisasi_do']);
                $plan = $t_row['plan_spk'] ?? '';
                $id_tgt = intval($t_row['id_target_bulanan']);
                $is_manual_spk = intval($t_row['is_manual_spk'] ?? 0);
                $is_manual_do = intval($t_row['is_manual_do'] ?? 0);
                $is_manual_target_spk = intval($t_row['is_manual_target_spk'] ?? 0);
                $is_manual_target_do = intval($t_row['is_manual_target_do'] ?? 0);
            }

            if ($tgt_spk === 0) $tgt_spk = $default_tgt_spk;
            if ($tgt_do === 0) $tgt_do = $default_tgt_do;

            if (empty($is_manual_spk) && $real_spk === 0) {
                $d_row = $dyn_map[$sales_id] ?? null;
                if ($d_row) {
                    $real_spk = max($real_spk, intval($d_row['dyn_spk'] ?? 0));
                    if (empty($is_manual_do) && $real_do === 0) {
                        $real_do = max($real_do, intval($d_row['dyn_do'] ?? 0));
                    }
                }
            }

            // Calculate 4-month evaluation sums from in-memory maps
            $target_do_eval = 0;
            $realisasi_do_eval = 0;
            $target_spk_eval = 0;
            $realisasi_spk_eval = 0;

            foreach ($active_cycle as $m_c) {
                if (isset($all_eval_map[$sales_id][$m_c])) {
                    $e_c = $all_eval_map[$sales_id][$m_c];
                    $target_do_eval += intval($e_c['target_do']);
                    $realisasi_do_eval += intval($e_c['realisasi_do']);
                    $target_spk_eval += intval($e_c['target_spk']);
                    $realisasi_spk_eval += intval($e_c['realisasi_spk']);
                }
                if (isset($dyn_eval_map[$sales_id][$m_c])) {
                    $de_c = $dyn_eval_map[$sales_id][$m_c];
                    $realisasi_spk_eval = max($realisasi_spk_eval, intval($de_c['dyn_spk'] ?? 0));
                    $realisasi_do_eval = max($realisasi_do_eval, intval($de_c['dyn_do'] ?? 0));
                }
            }

            if ($target_do_eval <= 0) {
                $target_do_eval = $default_do_eval;
            }

            $row['target_spk_bulan'] = $tgt_spk;
            $row['target_do_bulan'] = $tgt_do;
            $row['realisasi_spk_bulan'] = $real_spk;
            $row['realisasi_do_bulan'] = $real_do;
            
            $row['target_spk_eval'] = $target_spk_eval > 0 ? $target_spk_eval : ($default_tgt_spk * 4);
            $row['target_do_eval'] = $target_do_eval;
            $row['realisasi_spk_eval'] = $realisasi_spk_eval;
            $row['realisasi_do_eval'] = $realisasi_do_eval;

            $row['is_manual_target_spk'] = $is_manual_spk;
            $row['is_manual_target_do'] = $is_manual_do;

            $row['target_spk'] = $tgt_spk;
            $row['target_do'] = $tgt_do;
            $row['realisasi_spk'] = $real_spk;
            $row['realisasi_do'] = $real_do;
            $row['plan_spk'] = $plan;
            $row['id_target_bulanan'] = $id_tgt;
            $row['periode_label'] = $periode_str;
            $row['is_active'] = intval($row['is_active'] ?? 1);
            $row['status_sales'] = ($row['is_active'] === 1) ? 'Aktif' : 'Alumni / Resign';

            if ($sheetData && function_exists('normSalesKey')) {
                $nk = normSalesKey($row['nama_sales'] ?? '');
                if (isset($sheetData['by_norm'][$nk])) {
                    $sh = $sheetData['by_norm'][$nk];
                    $shMonth = $sh['months'][$current_month] ?? ['target' => 0, 'actual' => 0];
                    $mTgt = intval($shMonth['target'] ?? 0);
                    $mAct = intval($shMonth['actual'] ?? 0);
                    $row['target_do_bulan'] = $mTgt;
                    $row['realisasi_do_bulan'] = $mAct;
                    $row['target_do_eval'] = $mTgt;
                    $row['realisasi_do_eval'] = $mAct;
                    $row['target_do'] = $mTgt;
                    $row['realisasi_do'] = $mAct;
                    $row['join_month_idx'] = $sh['join_month_idx'];
                    $row['join_month_label'] = $sh['join_month_label'];
                }
                if ($current_month === 12 && $decDailyData && isset($decDailyData['by_norm'][$nk])) {
                    $dd = $decDailyData['by_norm'][$nk];
                    $row['target_spk_bulan'] = $dd['tgt_spk'];
                    $row['realisasi_spk_bulan'] = $dd['akt_spk'];
                    $row['target_spk'] = $dd['tgt_spk'];
                    $row['realisasi_spk'] = $dd['akt_spk'];
                    $row['target_do_bulan'] = $dd['tgt_do'];
                    $row['realisasi_do_bulan'] = $dd['akt_do'];
                    $row['target_do_eval'] = $dd['tgt_do'];
                    $row['realisasi_do_eval'] = $dd['akt_do'];
                    $row['target_do'] = $dd['tgt_do'];
                    $row['realisasi_do'] = $dd['akt_do'];
                }
            }

            $data[] = $row;
        }
    }

    // For December (bulan=12), strictly mirror the December sheet roster (names, SPK, DO) per SPV
    if ($current_month === 12 && $decDailyData && !empty($decDailyData['by_norm']) && function_exists('normSalesKey')) {
        $existingByNorm = [];
        foreach ($data as $dRow) {
            $nk0 = normSalesKey($dRow['nama_sales'] ?? '');
            if ($nk0) $existingByNorm[$nk0] = $dRow;
        }
        $decRows = [];
        $idxDec = 1;
        foreach ($decDailyData['by_norm'] as $nk => $dd) {
            $ddSpv = $dd['spv'] ?? 'Pak Ryan';
            if ($spv_lower !== '' && $spv_lower !== 'all' && $spv_lower !== 'semua') {
                if ((strpos($spv_lower, 'ryan') !== false || strpos($spv_lower, 'feryanto') !== false) && $ddSpv !== 'Pak Ryan') continue;
                if (strpos($spv_lower, 'alvin') !== false && $ddSpv !== 'Pak Alvin') continue;
            }
            $base = $existingByNorm[$nk] ?? [
                'id' => 9000 + $idxDec,
                'sales_account_id' => 0,
                'nama_sales' => $dd['nama'],
                'nama_spv' => $ddSpv,
                'tingkatan' => $dd['katagory'] ?: 'Executive',
                'is_active' => 1,
                'status_sales' => 'Aktif',
                'plan_spk' => '',
                'id_target_bulanan' => 0,
                'periode_label' => $periode_str,
                'target_spk_eval' => $dd['tgt_spk'],
                'realisasi_spk_eval' => $dd['akt_spk'],
                'target_do_eval' => $dd['tgt_do'],
                'realisasi_do_eval' => $dd['akt_do']
            ];
            $base['nama_sales'] = $dd['nama'];
            $base['nama_spv'] = $ddSpv;
            $base['target_spk_bulan'] = $dd['tgt_spk'];
            $base['realisasi_spk_bulan'] = $dd['akt_spk'];
            $base['target_spk'] = $dd['tgt_spk'];
            $base['realisasi_spk'] = $dd['akt_spk'];
            $base['target_do_bulan'] = $dd['tgt_do'];
            $base['realisasi_do_bulan'] = $dd['akt_do'];
            $base['target_do_eval'] = $dd['tgt_do'];
            $base['realisasi_do_eval'] = $dd['akt_do'];
            $base['target_do'] = $dd['tgt_do'];
            $base['realisasi_do'] = $dd['akt_do'];
            $decRows[] = $base;
            $idxDec++;
        }
        if (!empty($decRows)) {
            $data = $decRows;
        }
    }

    // Build SPV & Cabang DO Summary (Per Bulan, Per 4 Bulan, & Setahun) from Target Sales + Controlling Harian Dec
    $monthShortLabels = [1=>'Jan',2=>'Feb',3=>'Mar',4=>'Apr',5=>'Mei',6=>'Jun',7=>'Jul',8=>'Ags',9=>'Sep',10=>'Okt',11=>'Nov',12=>'Des'];
    $initBucket = function($label) use ($monthShortLabels) {
        $monthly = [];
        for ($m = 1; $m <= 12; $m++) {
            $monthly[$m] = ['bulan' => $m, 'label' => $monthShortLabels[$m], 'target_do' => 0, 'actual_do' => 0, 'gap_do' => 0, 'pct_do' => 0];
        }
        return [
            'spv_name' => $label,
            'sales_count' => 0,
            'monthly' => $monthly,
            'quads' => [
                'p1' => ['label' => 'Periode 1 (Jan-Apr)', 'target_do' => 0, 'actual_do' => 0, 'gap_do' => 0, 'pct_do' => 0],
                'p2' => ['label' => 'Periode 2 (Mei-Ags)', 'target_do' => 0, 'actual_do' => 0, 'gap_do' => 0, 'pct_do' => 0],
                'p3' => ['label' => 'Periode 3 (Sep-Des)', 'target_do' => 0, 'actual_do' => 0, 'gap_do' => 0, 'pct_do' => 0]
            ],
            'annual' => ['label' => 'Setahun (2026)', 'target_do' => 0, 'actual_do' => 0, 'gap_do' => 0, 'pct_do' => 0],
            'dec_daily' => ['target_spk' => 0, 'actual_spk' => 0, 'gap_spk' => 0, 'target_do' => 0, 'actual_do' => 0, 'gap_do' => 0]
        ];
    };

    $spvTeamsSummary = [
        'Pak Ryan' => $initBucket('Pak Ryan'),
        'Pak Alvin' => $initBucket('Pak Alvin')
    ];
    $cabangSummary = $initBucket('Total Cabang');

    if ($sheetData && !empty($sheetData['roster'])) {
        foreach ($sheetData['roster'] as $sr) {
            if (!empty($sr['is_resigned'])) continue;
            $tSpv = ($sr['spv'] === 'Pak Alvin') ? 'Pak Alvin' : 'Pak Ryan';
            $spvTeamsSummary[$tSpv]['sales_count']++;
            $cabangSummary['sales_count']++;

            $sMonths = $sr['months'] ?? [];
            for ($m = 1; $m <= 12; $m++) {
                $mt = isset($sMonths[$m]['target']) && $sMonths[$m]['target'] !== null ? intval($sMonths[$m]['target']) : 0;
                $ma = intval($sMonths[$m]['actual'] ?? 0);
                $spvTeamsSummary[$tSpv]['monthly'][$m]['target_do'] += $mt;
                $spvTeamsSummary[$tSpv]['monthly'][$m]['actual_do'] += $ma;
                $cabangSummary['monthly'][$m]['target_do'] += $mt;
                $cabangSummary['monthly'][$m]['actual_do'] += $ma;
            }

            $yrT = intval($sr['target_do_year'] ?? 0);
            $yrA = intval($sr['real_do_year'] ?? 0);
            $spvTeamsSummary[$tSpv]['annual']['target_do'] += $yrT;
            $spvTeamsSummary[$tSpv]['annual']['actual_do'] += $yrA;
            $cabangSummary['annual']['target_do'] += $yrT;
            $cabangSummary['annual']['actual_do'] += $yrA;

            $nk = $sr['norm'] ?? '';
            if ($nk === 'shovia') $nk = 'shoviasyafany';
            if ($decDailyData && isset($decDailyData['by_norm'][$nk])) {
                $dd = $decDailyData['by_norm'][$nk];
                $spvTeamsSummary[$tSpv]['dec_daily']['target_spk'] += intval($dd['tgt_spk']);
                $spvTeamsSummary[$tSpv]['dec_daily']['actual_spk'] += intval($dd['akt_spk']);
                $spvTeamsSummary[$tSpv]['dec_daily']['target_do'] += intval($dd['tgt_do']);
                $spvTeamsSummary[$tSpv]['dec_daily']['actual_do'] += intval($dd['akt_do']);
                $cabangSummary['dec_daily']['target_spk'] += intval($dd['tgt_spk']);
                $cabangSummary['dec_daily']['actual_spk'] += intval($dd['akt_spk']);
                $cabangSummary['dec_daily']['target_do'] += intval($dd['tgt_do']);
                $cabangSummary['dec_daily']['actual_do'] += intval($dd['akt_do']);
            }
        }
    }

    $finalizeBucket = function(&$b) {
        for ($m = 1; $m <= 12; $m++) {
            $t = $b['monthly'][$m]['target_do'];
            $a = $b['monthly'][$m]['actual_do'];
            $b['monthly'][$m]['gap_do'] = $a - $t;
            $b['monthly'][$m]['pct_do'] = $t > 0 ? round(($a / $t) * 100) : 0;
            $qKey = ($m <= 4) ? 'p1' : (($m <= 8) ? 'p2' : 'p3');
            $b['quads'][$qKey]['target_do'] += $t;
            $b['quads'][$qKey]['actual_do'] += $a;
        }
        foreach (['p1', 'p2', 'p3'] as $qk) {
            $qt = $b['quads'][$qk]['target_do'];
            $qa = $b['quads'][$qk]['actual_do'];
            $b['quads'][$qk]['gap_do'] = $qa - $qt;
            $b['quads'][$qk]['pct_do'] = $qt > 0 ? round(($qa / $qt) * 100) : 0;
        }
        $at = $b['annual']['target_do'];
        $aa = $b['annual']['actual_do'];
        $b['annual']['gap_do'] = $aa - $at;
        $b['annual']['pct_do'] = $at > 0 ? round(($aa / $at) * 100) : 0;
        $b['dec_daily']['gap_spk'] = $b['dec_daily']['actual_spk'] - $b['dec_daily']['target_spk'];
        $b['dec_daily']['gap_do'] = $b['dec_daily']['actual_do'] - $b['dec_daily']['target_do'];
        $b['monthly'] = array_values($b['monthly']);
    };

    // Override SPV monthly, 4-month (quad), and annual DO targets/actuals from Dashboard Cabang source:
    // Google Sheet "Target SPV 2026" (gid=191887309)
    $fetchTargetSpvSheet2026 = function() {
        $cacheFile = sys_get_temp_dir() . '/sft_target_spv_2026.csv';
        $csvText = '';
        if (file_exists($cacheFile) && (time() - filemtime($cacheFile)) < 300) {
            $csvText = @file_get_contents($cacheFile);
        }
        if (!$csvText || strlen($csvText) < 100) {
            $url = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/export?format=csv&gid=191887309';
            if (function_exists('curl_init')) {
                $ch = curl_init($url);
                curl_setopt_array($ch, [
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_FOLLOWLOCATION => true,
                    CURLOPT_TIMEOUT => 12,
                    CURLOPT_SSL_VERIFYPEER => false
                ]);
                $resp = curl_exec($ch);
                $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                curl_close($ch);
                if ($code === 200 && $resp && stripos($resp, '<!doctype') === false) {
                    $csvText = $resp;
                    @file_put_contents($cacheFile, $csvText);
                }
            }
            if (!$csvText) {
                $ctx = stream_context_create(['http' => ['timeout' => 12]]);
                $resp = @file_get_contents($url, false, $ctx);
                if ($resp && stripos($resp, '<!doctype') === false) {
                    $csvText = $resp;
                    @file_put_contents($cacheFile, $csvText);
                }
            }
        }
        if (!$csvText) return null;

        $lines = preg_split("/\r\n|\n|\r/", $csvText);
        $parsed = [];
        foreach ($lines as $line) {
            if (trim($line) === '') continue;
            $r = str_getcsv($line);
            $labelCol = strtoupper(trim($r[1] ?? ''));
            if (strpos($labelCol, 'TOTAL SPV') !== 0) continue;
            $rawSpv = strtolower(trim($r[0] ?? ''));
            $spvName = '';
            if (strpos($rawSpv, 'ryan') !== false || strpos($rawSpv, 'feryanto') !== false) $spvName = 'Pak Ryan';
            elseif (strpos($rawSpv, 'alvin') !== false) $spvName = 'Pak Alvin';
            elseif (strpos($rawSpv, 'riva') !== false) $spvName = 'Pak Riva';
            if (!$spvName || isset($parsed[$spvName])) continue;

            $months = [];
            $sumT = 0;
            $sumA = 0;
            for ($m = 1; $m <= 12; $m++) {
                $base = 2 + ($m - 1) * 4;
                $tgt = intval(preg_replace('/[^\d-]/', '', $r[$base] ?? '0'));
                $act = intval(preg_replace('/[^\d-]/', '', $r[$base + 1] ?? '0'));
                $months[$m] = ['target' => $tgt, 'actual' => $act];
                $sumT += $tgt;
                $sumA += $act;
            }
            $annT = isset($r[56]) && trim($r[56]) !== '' ? intval(preg_replace('/[^\d-]/', '', $r[56])) : $sumT;
            $annA = isset($r[57]) && trim($r[57]) !== '' ? intval(preg_replace('/[^\d-]/', '', $r[57])) : $sumA;
            $parsed[$spvName] = [
                'months' => $months,
                'annual_target' => $annT,
                'annual_actual' => $annA
            ];
        }
        return !empty($parsed) ? $parsed : null;
    };

    $spvSheet2026 = $fetchTargetSpvSheet2026();
    if ($spvSheet2026) {
        // Reset cabang monthly/annual DO totals to sum cleanly from Target SPV 2026
        for ($m = 1; $m <= 12; $m++) {
            $cabangSummary['monthly'][$m]['target_do'] = 0;
            $cabangSummary['monthly'][$m]['actual_do'] = 0;
        }
        $cabangSummary['annual']['target_do'] = 0;
        $cabangSummary['annual']['actual_do'] = 0;

        foreach ($spvSheet2026 as $spvName => $sData) {
            if (!isset($spvTeamsSummary[$spvName])) {
                $spvTeamsSummary[$spvName] = $initBucket($spvName);
            }
            for ($m = 1; $m <= 12; $m++) {
                $mt = $sData['months'][$m]['target'];
                $ma = $sData['months'][$m]['actual'];
                $spvTeamsSummary[$spvName]['monthly'][$m]['target_do'] = $mt;
                $spvTeamsSummary[$spvName]['monthly'][$m]['actual_do'] = $ma;
                $cabangSummary['monthly'][$m]['target_do'] += $mt;
                $cabangSummary['monthly'][$m]['actual_do'] += $ma;
            }
            $spvTeamsSummary[$spvName]['annual']['target_do'] = $sData['annual_target'];
            $spvTeamsSummary[$spvName]['annual']['actual_do'] = $sData['annual_actual'];
            $cabangSummary['annual']['target_do'] += $sData['annual_target'];
            $cabangSummary['annual']['actual_do'] += $sData['annual_actual'];
        }
    }

    foreach ($spvTeamsSummary as $k => &$tb) {
        $finalizeBucket($tb);
    }
    unset($tb);
    $finalizeBucket($cabangSummary);

    echo json_encode([
        "status" => "success",
        "periode" => $periode_str,
        "evaluasi_do_label" => "Per Evaluasi (4 Bulan)",
        "spv_summary" => [
            "teams" => $spvTeamsSummary,
            "total_cabang" => $cabangSummary
        ],
        "data" => $data
    ]);
    if ($conn) { $conn->close(); }
    exit();
}

if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $action = isset($data['action']) ? $data['action'] : '';

    if ($action === 'save_target_single') {
        $sales_account_id = intval($data['sales_account_id'] ?? 0);
        $periode_bulan = intval($data['periode_bulan'] ?? date('n'));
        $target_spk = intval($data['target_spk'] ?? 0);
        $target_do = intval($data['target_do'] ?? 0);
        $realisasi_spk = intval($data['realisasi_spk'] ?? 0);
        $realisasi_do = intval($data['realisasi_do'] ?? 0);
        $plan_spk = $conn->real_escape_string(trim($data['plan_spk'] ?? ''));

        if ($sales_account_id === 0) {
            echo json_encode(["status" => "error", "message" => "ID sales tidak valid!"]);
            $conn->close();
            exit();
        }

        $check = $conn->query("SELECT id_target_bulanan FROM target_do_bulanan WHERE sales_account_id = $sales_account_id AND periode_bulan = $periode_bulan");
        if ($check && $check->num_rows > 0) {
            $row = $check->fetch_assoc();
            $id = $row['id_target_bulanan'];
            $sql = "UPDATE target_do_bulanan SET target_spk = $target_spk, target_do = $target_do, realisasi_spk = $realisasi_spk, realisasi_do = $realisasi_do, plan_spk = '$plan_spk', is_manual_spk = 1, is_manual_do = 1, is_manual_target_spk = 1, is_manual_target_do = 1 WHERE id_target_bulanan = $id";
        } else {
            $periode_tahun = date('Y');
            $sql = "INSERT INTO target_do_bulanan (sales_account_id, periode_bulan, periode_tahun, target_spk, target_do, realisasi_spk, realisasi_do, plan_spk, is_manual_spk, is_manual_do, is_manual_target_spk, is_manual_target_do) 
                    VALUES ($sales_account_id, $periode_bulan, $periode_tahun, $target_spk, $target_do, $realisasi_spk, $realisasi_do, '$plan_spk', 1, 1, 1, 1)";
        }

        if ($conn->query($sql)) {
            // Push ke Google Spreadsheet secara otomatis (Two-Way Sync)
            if (file_exists(__DIR__ . '/api_sheets_sync.php')) {
                require_once __DIR__ . '/api_sheets_sync.php';
                if (function_exists('pushTargetToGoogleSheets')) {
                    pushTargetToGoogleSheets($conn, $sales_account_id, $target_spk, $target_do, $realisasi_spk, $realisasi_do);
                }
            }
            echo json_encode(["status" => "success", "message" => "Target & Actual bulanan berhasil disimpan & disinkronkan ke Google Spreadsheet!"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Gagal menyimpan: " . $conn->error]);
        }
        $conn->close();
        exit();
    }

    if ($action === 'update_tingkatan') {
        $sales_account_id = intval($data['sales_account_id'] ?? 0);
        $tingkatan = $conn->real_escape_string(trim($data['tingkatan'] ?? 'Executive'));

        if ($sales_account_id > 0) {
            $conn->query("UPDATE sales_accounts SET tingkatan = '$tingkatan' WHERE id = $sales_account_id");
            
            $tgt_spk = 7; $tgt_do = 5;
            if (stripos($tingkatan, 'magang') !== false) { $tgt_spk = 3; $tgt_do = 2; }
            elseif (stripos($tingkatan, 'junior') !== false) { $tgt_spk = 5; $tgt_do = 3; }
            elseif (stripos($tingkatan, 'executive') !== false) { $tgt_spk = 7; $tgt_do = 5; }
            elseif (stripos($tingkatan, 'senior') !== false) { $tgt_spk = 8; $tgt_do = 7; }

            $cur_m = intval(date('n'));
            $conn->query("UPDATE target_do_bulanan SET target_spk = $tgt_spk, target_do = $tgt_do WHERE sales_account_id = $sales_account_id AND periode_bulan = $cur_m AND (is_manual_target_spk = 0 OR is_manual_target_spk IS NULL)");

            // Push ke Google Spreadsheet
            if (file_exists(__DIR__ . '/api_sheets_sync.php')) {
                require_once __DIR__ . '/api_sheets_sync.php';
                if (function_exists('pushTargetToGoogleSheets')) {
                    $q_chk = $conn->query("SELECT realisasi_spk, realisasi_do FROM target_do_bulanan WHERE sales_account_id = $sales_account_id AND periode_bulan = $cur_m LIMIT 1");
                    $r_spk = 0; $r_do = 0;
                    if ($q_chk && $c_r = $q_chk->fetch_assoc()) {
                        $r_spk = intval($c_r['realisasi_spk']);
                        $r_do = intval($c_r['realisasi_do']);
                    }
                    pushTargetToGoogleSheets($conn, $sales_account_id, $tgt_spk, $tgt_do, $r_spk, $r_do);
                }
            }

            echo json_encode(["status" => "success", "message" => "Tingkatan wiraniaga dan target berhasil diperbarui & disinkronkan ke Google Spreadsheet!"]);
        } else {
            echo json_encode(["status" => "error", "message" => "ID sales tidak valid!"]);
        }
        $conn->close();
        exit();
    }

    echo json_encode(["status" => "error", "message" => "Aksi tidak dikenali!"]);
    $conn->close();
    exit();
}
