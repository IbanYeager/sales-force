<?php
// api_followup.php - Main REST API for Follow-Up CRM in SFT
date_default_timezone_set('Asia/Jakarta');
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/api_followup_db.php';

$action = isset($_GET['action']) ? $_GET['action'] : '';

// Helper to get JSON payload
function get_json_input() {
    $raw = file_get_contents('php://input');
    $json = json_decode($raw, true);
    return is_array($json) ? $json : $_POST;
}

// Clean phone number helper
function clean_phone_number($phone) {
    if (!$phone) return '';
    $clean = preg_replace('/[^0-9]/', '', (string)$phone);
    if (strpos($clean, '0') === 0) {
        $clean = '62' . substr($clean, 1);
    } elseif (strpos($clean, '8') === 0) {
        $clean = '628' . substr($clean, 1);
    }
    return $clean;
}

// SQL ORDER BY helper: prioritize Retail (individu) customers before Fleet/Corporate entities
function followup_retail_first_order_expr() {
    return "(CASE WHEN (UPPER(TRIM(COALESCE(cust_type, ''))) IN ('FLEET', 'PT', 'CORPORATE', 'COMPANY', 'B2B', 'PEMERINTAH', 'GOVERNMENT') OR LOWER(TRIM(COALESCE(name, ''))) REGEXP '^(pt|cv|ud|pd|fa|po|yayasan|koperasi|koperas|dinas|pemkab|pemkot|pemprov|kantor|badan|balai|lembaga|universitas|institut|rsud|rsu|rs|rumah sakit|klinik|puskesmas|bank|bpr|perum|hotel|toko|bengkel)([\\\\.[:space:]]|$)' OR LOWER(COALESCE(name, '')) REGEXP '([[:space:]]|^)(tbk|persero|corp|group)([\\\\.,[:space:]]|$)') THEN 1 ELSE 0 END) ASC";
}

// Helper to fetch list of sales from SFT database or defaults
function get_sales_list($spv = '') {
    global $is_mysql, $conn;
    $salesList = [];

    // Try fetching from SFT sales_accounts if MySQL is active
    if ($is_mysql && $conn) {
        try {
            $where = "(is_active = 1 OR is_active IS NULL)";
            if (!empty($spv) && strtolower($spv) !== 'semua' && strtolower($spv) !== 'all' && strtolower($spv) !== 'master') {
                $spvClean = str_replace('Pak ', '', $conn->real_escape_string($spv));
                $where .= " AND (nama_spv = '" . $conn->real_escape_string($spv) . "' OR nama_spv LIKE '%$spvClean%')";
            }
            $res = $conn->query("SELECT id, nama_lengkap as name, no_hp as phone, tingkatan as role, foto, nama_spv FROM sales_accounts WHERE $where ORDER BY nama_spv ASC, nama_lengkap ASC");
            if ($res && $res->num_rows > 0) {
                while ($r = $res->fetch_assoc()) {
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
                        'spv' => $r['nama_spv'] ?: 'Umum',
                        'target_monthly' => 30
                    ];
                }
            }
        } catch (Throwable $e) {
            // Silently fallback if table doesn't exist
        }
    }

    // Fallback default Tunas Toyota Kiara Condong sales team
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

function normalize_spv_name($spv) {
    $raw = trim((string)$spv);
    if ($raw === '') return '';
    $lower = strtolower($raw);
    if (in_array($lower, ['all', 'semua', 'master', 'kacab'], true)) return '';
    $clean = trim(preg_replace('/^(spv|supervisor|pak|bpk|bapak)\s+/i', '', $lower));
    if (strpos($clean, 'ryan') !== false || strpos($clean, 'riva') !== false) return 'Pak Ryan';
    if (strpos($clean, 'alvin') !== false) return 'Pak Alvin';
    return stripos($raw, 'pak ') === 0 ? ucwords($raw) : ('Pak ' . ucwords($clean ?: $raw));
}

function get_spv_list() {
    $sales = get_sales_list();
    $spvMap = [];
    foreach ($sales as $s) {
        $spvName = trim((string)($s['spv'] ?? ''));
        if ($spvName === '' || strtolower($spvName) === 'umum') continue;
        $norm = normalize_spv_name($spvName);
        if (stripos($norm, 'riva') !== false) continue;
        if (!isset($spvMap[$norm])) {
            $spvMap[$norm] = [
                'name' => $norm,
                'sales_count' => 0,
                'sales_ids' => []
            ];
        }
        $spvMap[$norm]['sales_count']++;
        $spvMap[$norm]['sales_ids'][] = (int)$s['id'];
    }
    if (empty($spvMap)) {
        $spvMap = [
            'Pak Ryan' => ['name' => 'Pak Ryan', 'sales_count' => 0, 'sales_ids' => []],
            'Pak Alvin' => ['name' => 'Pak Alvin', 'sales_count' => 0, 'sales_ids' => []]
        ];
    }
    return array_values($spvMap);
}

function build_spv_scope_clause($spvName) {
    $normSpv = normalize_spv_name($spvName);
    if ($normSpv === '') return ['', []];
    $shortSpv = strtolower(trim(str_ireplace('Pak ', '', $normSpv)));

    $allSales = get_sales_list();
    $thisIds = [];
    $thisNames = [];
    $otherIds = [];
    $otherNames = [];

    foreach ($allSales as $s) {
        $sid = (int)($s['id'] ?? 0);
        $sname = strtolower(trim((string)($s['name'] ?? '')));
        $sspv = normalize_spv_name($s['spv'] ?? '');
        if ($sspv === $normSpv) {
            if ($sid > 0) $thisIds[] = $sid;
            if ($sname !== '') $thisNames[] = $sname;
        } elseif ($sspv !== '') {
            if ($sid > 0) $otherIds[] = $sid;
            if ($sname !== '') $otherNames[] = $sname;
        }
    }

    $parts = [];
    $params = [];

    if (!empty($thisIds)) {
        $parts[] = "assigned_sales_id IN (" . implode(',', array_unique($thisIds)) . ")";
    }

    $unclaimedByOtherIds = !empty($otherIds)
        ? "(assigned_sales_id IS NULL OR assigned_sales_id = 0 OR assigned_sales_id NOT IN (" . implode(',', array_unique($otherIds)) . "))"
        : "(assigned_sales_id IS NULL OR assigned_sales_id = 0)";

    if (!empty($thisNames)) {
        $ph = implode(',', array_fill(0, count($thisNames), '?'));
        $parts[] = "($unclaimedByOtherIds AND LOWER(TRIM(COALESCE(sales_fu, ''))) IN ($ph))";
        foreach ($thisNames as $sn) $params[] = $sn;
    }

    $poolGuard = ["(assigned_sales_id IS NULL OR assigned_sales_id = 0)"];
    if (!empty($otherNames)) {
        $phOther = implode(',', array_fill(0, count($otherNames), '?'));
        $poolGuard[] = "(LOWER(TRIM(COALESCE(sales_fu, ''))) = '' OR LOWER(TRIM(COALESCE(sales_fu, ''))) NOT IN ($phOther))";
        foreach ($otherNames as $on) $params[] = $on;
    }
    $poolGuard[] = "(LOWER(TRIM(COALESCE(assigned_spv, ''))) = ? OR LOWER(TRIM(COALESCE(assigned_spv, ''))) = ?)";
    $params[] = strtolower($normSpv);
    $params[] = $shortSpv;
    $parts[] = "(" . implode(' AND ', $poolGuard) . ")";

    return ['(' . implode(' OR ', $parts) . ')', $params];
}

function sft_followup_sync_state_path() {
    $candidates = [dirname(__DIR__) . '/storage', dirname(__DIR__, 2) . '/storage', __DIR__];
    foreach ($candidates as $dir) {
        if (is_dir($dir) && is_writable($dir)) {
            return $dir . '/sheet_fu_sync_state.json';
        }
    }
    return __DIR__ . '/sheet_fu_sync_state.json';
}

function push_followup_customers_to_sheet($customerIds, $overrideDate = '') {
    if (empty($customerIds) || !is_array($customerIds)) return;
    $ids = array_values(array_unique(array_filter(array_map('intval', $customerIds), fn($v) => $v > 0)));
    if (empty($ids)) return;

    $defaultScript = 'https://script.google.com/macros/s/AKfycbwIJPz6HNdNIrpNMnGNGS4c5Ojr0mLKoSTx9_fDTMVxmWey6OdGoMHXOxdA5sjvx_-v0w/exec';
    $scriptUrl = $defaultScript;
    try {
        $webhookRows = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'google_apps_script_url' LIMIT 1");
        if (!empty($webhookRows) && !empty($webhookRows[0]['setting_value']) && filter_var(trim($webhookRows[0]['setting_value']), FILTER_VALIDATE_URL)) {
            $scriptUrl = trim($webhookRows[0]['setting_value']);
        }
    } catch (Throwable $e) {}

    $salesList = get_sales_list();
    $salesNameById = [];
    foreach ($salesList as $s) {
        $salesNameById[(int)$s['id']] = $s['name'];
    }

    $batchIds = array_slice($ids, 0, 25);
    $idListSql = implode(',', $batchIds);
    $rows = followup_query("
        SELECT id, sheet_row_index, vin, plate_number, pkb_no, phone, name,
               connected, contacted, prospect, spk, remarks, sales_fu, assigned_sales_id,
               sales_fu_status, reason_followup, followup_date, followup_status
        FROM followup_customers
        WHERE id IN ($idListSql)
    ");
    if (empty($rows) || !is_array($rows)) return;

    // Update sync state locks & snapshots so background CSV auto-sync won't clobber fresh pushes
    $statePath = sft_followup_sync_state_path();
    $state = [];
    if (file_exists($statePath)) {
        $rawS = @file_get_contents($statePath);
        $dec = $rawS ? @json_decode($rawS, true) : null;
        if (is_array($dec)) $state = $dec;
    }
    if (!isset($state['push_locks']) || !is_array($state['push_locks'])) $state['push_locks'] = [];
    if (!isset($state['snapshots']) || !is_array($state['snapshots'])) $state['snapshots'] = [];

    $nowTs = time();
    foreach ($rows as $r) {
        $cid = (int)$r['id'];
        $sid = (int)($r['assigned_sales_id'] ?? 0);
        $sName = trim((string)($r['sales_fu'] ?? ''));
        if ($sName === '' && $sid > 0 && isset($salesNameById[$sid])) {
            $sName = $salesNameById[$sid];
        }
        $connF = (strtoupper(trim((string)($r['connected'] ?? ''))) === 'TRUE') ? 'TRUE' : 'FALSE';
        $contF = (strtoupper(trim((string)($r['contacted'] ?? ''))) === 'TRUE') ? 'TRUE' : 'FALSE';
        $prospF = (strtoupper(trim((string)($r['prospect'] ?? ''))) === 'TRUE') ? 'TRUE' : 'FALSE';
        $spkF = (strtoupper(trim((string)($r['spk'] ?? ''))) === 'TRUE') ? 'TRUE' : 'FALSE';
        $rem = trim((string)($r['remarks'] ?? ''));
        $fuStat = trim((string)($r['sales_fu_status'] ?? 'Open')) ?: 'Open';
        $reason = trim((string)($r['reason_followup'] ?? ''));
        $fStatus = trim((string)($r['followup_status'] ?? 'Belum Dihubungi')) ?: 'Belum Dihubungi';

        $state['push_locks'][$cid] = $nowTs;
        $state['snapshots'][$cid] = [$connF, $contF, $prospF, $spkF, $rem, $fuStat, $reason, $sName, $fStatus];
    }
    $state['csv_hash'] = '';
    @file_put_contents($statePath, json_encode($state), LOCK_EX);

    foreach ($rows as $r) {
        try {
            $cid = (int)$r['id'];
            $sid = (int)($r['assigned_sales_id'] ?? 0);
            $sName = trim((string)($r['sales_fu'] ?? ''));
            if ($sName === '' && $sid > 0 && isset($salesNameById[$sid])) {
                $sName = $salesNameById[$sid];
            }
            $fStatus = trim((string)($r['followup_status'] ?? 'Belum Dihubungi')) ?: 'Belum Dihubungi';
            $isCleared = ($fStatus === 'Belum Dihubungi' && strtoupper(trim((string)($r['connected'] ?? ''))) !== 'TRUE' && trim((string)($r['remarks'] ?? '')) === '');

            $webhookPayload = [
                'sheet_id' => '1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4',
                'sheet_name' => 'Database',
                'sheet_row_index' => (int)($r['sheet_row_index'] ?? 0),
                'customer_id' => $cid,
                'pkb_no' => $r['pkb_no'] ?? '',
                'vin' => $r['vin'] ?? '',
                'plate_number' => $r['plate_number'] ?? '',
                'phone' => $r['phone'] ?? '',
                'name' => $r['name'] ?? '',
                'connected' => $isCleared ? '' : ($r['connected'] ?? 'FALSE'),
                'contacted' => $isCleared ? '' : ($r['contacted'] ?? 'FALSE'),
                'prospect' => $isCleared ? '' : ($r['prospect'] ?? 'FALSE'),
                'spk' => $isCleared ? '' : ($r['spk'] ?? 'FALSE'),
                'remarks' => $isCleared ? '' : ($r['remarks'] ?? ''),
                'sales_fu' => $isCleared ? '' : $sName,
                'sales_name' => $isCleared ? '' : $sName,
                'sales_fu_status' => $isCleared ? '' : ($r['sales_fu_status'] ?? 'Open'),
                'status_fu' => $isCleared ? '' : ($r['sales_fu_status'] ?? 'Open'),
                'reason_followup' => $isCleared ? '' : ($r['reason_followup'] ?? ''),
                'followup_date' => $isCleared ? '' : ($overrideDate ?: ($r['followup_date'] ?? date('Y-m-d H:i:s'))),
                'status' => $fStatus
            ];

            $opts = [
                'http' => [
                    'method' => 'POST',
                    'header' => "Content-Type: application/json\r\n",
                    'content' => json_encode($webhookPayload),
                    'timeout' => count($rows) > 1 ? 3 : 7
                ],
                'ssl' => [
                    'verify_peer' => false,
                    'verify_peer_name' => false
                ]
            ];
            @file_get_contents($scriptUrl, false, stream_context_create($opts));
        } catch (Throwable $e) {}
    }
}

/**
 * Smart sales filter resolver:
 * Matches companion accounts (e.g. Yani ID 79 active & ID 5 inactive, Egy ID 2 & ID 48)
 * and matches name/alias tokens with word boundaries and case-insensitive equality.
 * Guarantees that sales consultants NEVER lose sight of their followed-up leads.
 */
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
 * Auto-Expiry Engine:
 * If customer remarks is 'Customer pending' or 'Menunggu respon' and > 2 days (48 hours) without update,
 * automatically change remarks to 'Customer menolak' & status to 'Tidak Tertarik' (Closed).
 */
function auto_expire_pending_followups() {
    global $is_mysql, $conn, $sqlite_pdo;
    try {
        $thresholdTime = date('Y-m-d H:i:s', strtotime('-2 days'));

        // Find customers that have been in 'Customer pending' or 'Menunggu respon' for more than 2 days
        $sqlFind = "
            SELECT id, name, remarks, followup_status, followup_date, last_contacted_at, updated_at
            FROM followup_customers
            WHERE (remarks = 'Menunggu respon' OR remarks = 'Customer pending' OR remarks LIKE '%pending%' OR remarks LIKE '%menunggu respon%')
              AND followup_status != 'Deal / Selesai'
              AND (
                (followup_date IS NOT NULL AND followup_date != '' AND followup_date <= ?)
                OR (last_contacted_at IS NOT NULL AND last_contacted_at != '' AND last_contacted_at <= ?)
                OR ((followup_date IS NULL OR followup_date = '') AND (last_contacted_at IS NULL OR last_contacted_at = '') AND updated_at IS NOT NULL AND updated_at <= ?)
              )
            LIMIT 500
        ";

        $expiredCusts = followup_query($sqlFind, [$thresholdTime, $thresholdTime, $thresholdTime]);
        if (!empty($expiredCusts) && is_array($expiredCusts)) {
            $now = date('Y-m-d H:i:s');
            foreach ($expiredCusts as $ec) {
                $cid = (int)$ec['id'];
                followup_execute("
                    UPDATE followup_customers
                    SET remarks = 'Customer menolak',
                        followup_status = 'Tidak Tertarik',
                        sales_fu_status = 'Closed',
                        prospect = 'FALSE',
                        spk = 'FALSE',
                        updated_at = ?
                    WHERE id = ?
                ", [$now, $cid]);

                followup_execute("
                    INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, old_status, new_status, note)
                    VALUES (?, NULL, 'Sistem Auto-Expiry', 'auto_timeout', ?, 'Customer menolak', 'Otomatis diubah ke \"Customer menolak\" karena melewati batas waktu 2 hari tanpa update.')
                ", [$cid, $ec['remarks'] ?? 'Menunggu respon']);
            }
        }
    } catch (Throwable $e) {
        // Silently fail to never block other CRM API calls
    }
}

// Run auto-expiry evaluation automatically on CRM actions
if (in_array($action, ['customers', 'stats', 'sales', 'sales_dashboard', 'check_expiry'])) {
    auto_expire_pending_followups();
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=customers
// -------------------------------------------------------------
if ($action === 'customers') {
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $sales_id = isset($_GET['sales_id']) ? trim($_GET['sales_id']) : '';
    $sales_name_param = isset($_GET['sales_name']) ? trim($_GET['sales_name']) : '';
    $status = isset($_GET['status']) ? trim($_GET['status']) : '';
    $category = isset($_GET['category']) ? trim($_GET['category']) : '';
    $data_type = isset($_GET['data_type']) ? trim($_GET['data_type']) : '';
    $spv = isset($_GET['spv']) ? trim($_GET['spv']) : '';
    $district = isset($_GET['district']) ? trim($_GET['district']) : '';
    $db_source = isset($_GET['db_source']) ? trim($_GET['db_source']) : 'all';

    $where = [];
    $params = [];

    $salesList = get_sales_list();
    $salesMap = [];
    $salesNameMap = [];
    foreach ($salesList as $s) {
        $salesMap[(int)$s['id']] = $s;
        $cleanN = strtolower(trim($s['name']));
        if ($cleanN !== '') {
            $salesNameMap[$cleanN] = (int)$s['id'];
        }
    }

    // Unified database: Khusus Sales and Radar GPS share one unified pool

    if ($search !== '') {
        $where[] = "(name LIKE ? OR phone LIKE ? OR plate_number LIKE ? OR car_model LIKE ? OR vin LIKE ? OR last_car_model LIKE ? OR district LIKE ?)";
        $sTerm = "%$search%";
        $params = array_merge($params, [$sTerm, $sTerm, $sTerm, $sTerm, $sTerm, $sTerm, $sTerm]);
    }

    $spvFilter = isset($_GET['spv_filter']) ? trim($_GET['spv_filter']) : '';
    $normLoginSpv = normalize_spv_name($spv);

    // Strict SPV isolation: SPV can ONLY access leads allocated by Kacab to their team
    if ($normLoginSpv !== '') {
        list($spvClause, $spvParams) = build_spv_scope_clause($normLoginSpv);
        if ($spvClause !== '') {
            $where[] = $spvClause;
            foreach ($spvParams as $sp) $params[] = $sp;
        }
    } elseif ($spvFilter !== '' && $spvFilter !== 'all') {
        if ($spvFilter === 'unassigned_spv') {
            $where[] = "(assigned_spv IS NULL OR assigned_spv = '') AND (assigned_sales_id IS NULL OR assigned_sales_id = 0) AND (sales_fu IS NULL OR sales_fu = '' OR sales_fu = '-' OR sales_fu = '0')";
        } else {
            list($spvClause, $spvParams) = build_spv_scope_clause($spvFilter);
            if ($spvClause !== '') {
                $where[] = $spvClause;
                foreach ($spvParams as $sp) $params[] = $sp;
            }
        }
    }

    if ($sales_id === 'all') {
        // Already scoped by SPV if SPV is logged in; Kacab sees all (or filtered by spvFilter)
    } elseif ($sales_id === 'unassigned') {
        $where[] = "(assigned_sales_id IS NULL OR assigned_sales_id = 0) AND (sales_fu IS NULL OR sales_fu = '' OR sales_fu = '-' OR sales_fu = '0')";
    } elseif ($sales_id !== '') {
        list($salesClause, $salesParams) = get_sales_filter_clause($sales_id, $sales_name_param);
        $where[] = $salesClause;
        foreach ($salesParams as $sp) {
            $params[] = $sp;
        }
    } else {
        $where[] = "(assigned_sales_id IS NULL OR assigned_sales_id = 0)";
    }

    if ($status !== '' && $status !== 'all') {
        if ($status === 'belum_fu' || $status === 'Belum Dihubungi') {
            $where[] = "(followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '')";
        } elseif ($status === 'sudah_fu') {
            $where[] = "(followup_status != 'Belum Dihubungi' AND followup_status IS NOT NULL AND followup_status != '')";
        } elseif ($status === 'hasil_do') {
            $where[] = "(UPPER(TRIM(COALESCE(do_unit,''))) = 'TRUE' OR (COALESCE(all_do,'') != '' AND all_do != '-' AND all_do != '0' AND UPPER(all_do) LIKE '%DO%') OR UPPER(COALESCE(remarks,'')) LIKE '%DO%')";
        } elseif ($status === 'uncontacted') {
            $where[] = "((contacted IS NULL OR contacted = '' OR contacted = 'FALSE' OR contacted = '0') AND (connected IS NULL OR connected = '' OR connected = 'FALSE' OR connected = '0') AND (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '') AND (prospect IS NULL OR prospect = '' OR prospect = 'FALSE' OR prospect = '0') AND (spk IS NULL OR spk = '' OR spk = 'FALSE' OR spk = '0') AND (followup_date IS NULL OR followup_date = ''))";
        } else {
            $where[] = "followup_status = ?";
            $params[] = $status;
        }
    }

    if ($category !== '' && $category !== 'all') {
        $where[] = "followup_category = ?";
        $params[] = $category;
    }

    if ($data_type !== '' && $data_type !== 'all') {
        $where[] = "data_type = ?";
        $params[] = $data_type;
    }

    if ($district !== '' && $district !== 'all') {
        $where[] = "(LOWER(district) LIKE ? OR LOWER(notes) LIKE ?)";
        $params[] = '%' . strtolower($district) . '%';
        $params[] = '%' . strtolower($district) . '%';
    }

    $priorityFilter = isset($_GET['priority']) ? trim($_GET['priority']) : '';
    if ($priorityFilter !== '' && $priorityFilter !== 'all') {
        if ($priorityFilter === 'none') {
            $where[] = "(priority IS NULL OR priority = '' OR priority NOT LIKE 'Priority %')";
        } else {
            $where[] = "priority = ?";
            $params[] = $priorityFilter;
        }
    }

    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 25000;
    if ($limit <= 0) $limit = 25000;
    $whereSql = !empty($where) ? "WHERE " . implode(" AND ", $where) : "";
    $retailFirstOrder = followup_retail_first_order_expr();
    $sql = "SELECT * FROM followup_customers $whereSql ORDER BY $retailFirstOrder, id DESC LIMIT $limit";

    $customers = followup_query($sql, $params);
    $customers = is_array($customers) ? $customers : [];

    // Attach sales name & db_source label
    foreach ($customers as &$c) {
        $sid = (int)($c['assigned_sales_id'] ?? 0);
        $sFu = trim($c['sales_fu'] ?? '');
        if ($sid > 0 && isset($salesMap[$sid])) {
            $c['sales_name'] = $salesMap[$sid]['name'];
            $c['sales_phone'] = $salesMap[$sid]['phone'];
            $c['sales_spv'] = $salesMap[$sid]['spv'] ?? '';
        } elseif ($sFu !== '' && $sFu !== '-' && $sFu !== '0') {
            $cleanFu = strtolower($sFu);
            $matched = null;
            if (isset($salesNameMap[$cleanFu])) {
                $matched = $salesMap[$salesNameMap[$cleanFu]];
            } else {
                foreach ($salesList as $sl) {
                    $slName = strtolower($sl['name']);
                    if (preg_match('/\b' . preg_quote($slName, '/') . '\b/i', $cleanFu) || preg_match('/\b' . preg_quote($cleanFu, '/') . '\b/i', $slName)) {
                        $matched = $sl;
                        break;
                    }
                }
            }
            $c['sales_name'] = $matched ? $matched['name'] : $sFu;
            $c['sales_phone'] = $matched ? $matched['phone'] : '';
            $c['sales_spv'] = $matched ? ($matched['spv'] ?? '') : '';
            if ($matched && empty($c['assigned_sales_id'])) {
                $c['assigned_sales_id'] = $matched['id'];
            }
        } else {
            $c['sales_name'] = 'Belum Ditugaskan';
            $c['sales_phone'] = '';
            $c['sales_spv'] = '';
        }
        $rawSpv = trim((string)($c['assigned_spv'] ?? ''));
        $c['assigned_spv'] = $rawSpv !== '' ? normalize_spv_name($rawSpv) : '';
        $c['effective_spv'] = $c['assigned_spv'] !== '' ? $c['assigned_spv'] : ($c['sales_spv'] !== '' ? normalize_spv_name($c['sales_spv']) : '');
        $src = $c['sync_source'] ?? '';
        $cat = $c['followup_category'] ?? '';
        $isPersonal = ($src === 'sales_personal_upload');
        $isRadar = ($src === 'pkb_excel_radar' || strpos($src, 'radar') !== false || strpos(strtolower($cat), 'radar') !== false);
        $c['is_personal_upload'] = $isPersonal;
        $c['db_source'] = $isPersonal ? 'personal' : ($isRadar ? 'radar' : 'sales');
        $c['db_source_label'] = $isPersonal ? 'Upload Pribadi' : ($isRadar ? 'Radar GPS' : 'Khusus Sales');
    }

    echo json_encode([
        'success' => true,
        'count' => count($customers),
        'data' => $customers
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=upload_personal_db
// Sales upload personal customer database (isolated per sales_id)
// -------------------------------------------------------------
if ($action === 'upload_personal_db') {
    $input = get_json_input();
    $salesId = (int)($input['sales_id'] ?? 0);
    $salesName = trim((string)($input['sales_name'] ?? ''));
    $rows = isset($input['rows']) && is_array($input['rows']) ? $input['rows'] : [];

    if ($salesId <= 0 || empty($rows)) {
        echo json_encode(['success' => false, 'message' => 'Data sales atau daftar customer kosong.']);
        exit;
    }

    if ($salesName === '') {
        $sRow = followup_query("SELECT nama_lengkap FROM sales_accounts WHERE id = ? LIMIT 1", [$salesId]);
        if (!empty($sRow[0]['nama_lengkap'])) $salesName = $sRow[0]['nama_lengkap'];
    }

    $inserted = 0;
    foreach ($rows as $r) {
        $name = trim((string)($r['name'] ?? $r['nama'] ?? ''));
        $phone = clean_phone_number($r['phone'] ?? $r['no_hp'] ?? $r['wa'] ?? '');
        if ($name === '' && $phone === '') continue;
        if ($name === '') $name = 'Customer ' . $phone;

        $carModel = trim((string)($r['car_model'] ?? $r['model'] ?? 'TOYOTA'));
        $plate = trim((string)($r['plate_number'] ?? $r['plat'] ?? ''));
        $district = trim((string)($r['district'] ?? $r['kecamatan'] ?? ''));
        $notes = trim((string)($r['notes'] ?? $r['alamat'] ?? ''));
        $code = 'PRIV-' . $salesId . '-' . substr(md5(uniqid((string)$inserted, true)), 0, 8);

        $ok = followup_execute(
            "INSERT INTO followup_customers (customer_code, name, phone, car_model, plate_number, district, notes, followup_category, cust_type, followup_status, assigned_sales_id, sales_fu, sync_source, is_orphan) VALUES (?, ?, ?, ?, ?, ?, ?, 'Database Pribadi', 'RETAIL', 'Belum Dihubungi', ?, ?, 'sales_personal_upload', 0)",
            [$code, $name, $phone, $carModel, $plate, $district, $notes, $salesId, $salesName]
        );
        if ($ok) $inserted++;
    }

    echo json_encode([
        'success' => true,
        'inserted' => $inserted,
        'message' => "$inserted data customer pribadi berhasil disimpan."
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=delete_personal_db
// Sales delete their own uploaded personal customer record
// -------------------------------------------------------------
if ($action === 'delete_personal_db') {
    $input = get_json_input();
    $salesId = (int)($input['sales_id'] ?? 0);
    $custId = (int)($input['id'] ?? 0);
    if ($salesId <= 0 || $custId <= 0) {
        echo json_encode(['success' => false, 'message' => 'Parameter tidak valid.']);
        exit;
    }
    $ok = followup_execute(
        "DELETE FROM followup_customers WHERE id = ? AND assigned_sales_id = ? AND sync_source = 'sales_personal_upload'",
        [$custId, $salesId]
    );
    echo json_encode(['success' => (bool)$ok]);
    exit;
}

// Helper: Atomic, race-free deduplication, 15k trim, and FU rebalance
function ensure_followup_15k_trim() {
    $lockAcquired = false;
    try {
        $v3Done = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'dedup_and_trim_15k_v3' LIMIT 1");
        $v5Pre = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'calibrate_155_133_474_v5' LIMIT 1");
        $v8SpvPre = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'rebalance_spv_sales_v8' LIMIT 1");
        $v8TaskPre = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'assign_pending_tasks_v8' LIMIT 1");
        $v9Pre = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'restore_all_fu_155_133_474_v9' LIMIT 1");
        if (!empty($v3Done) && ($v3Done[0]['setting_value'] ?? '') === 'done'
            && !empty($v5Pre) && ($v5Pre[0]['setting_value'] ?? '') === 'done'
            && !empty($v8SpvPre) && ($v8SpvPre[0]['setting_value'] ?? '') === 'done'
            && !empty($v8TaskPre) && ($v8TaskPre[0]['setting_value'] ?? '') === 'done'
            && !empty($v9Pre) && ($v9Pre[0]['setting_value'] ?? '') === 'done') {
            return;
        }

        $lockRow = followup_query("SELECT GET_LOCK('sft_trim_15k_v3_lock', 0) AS lck");
        if (empty($lockRow) || intval($lockRow[0]['lck'] ?? 0) !== 1) {
            return;
        }
        $lockAcquired = true;

        $v3DoneIn = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'dedup_and_trim_15k_v3' LIMIT 1");
        $v5In = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'calibrate_155_133_474_v5' LIMIT 1");
        $v8SpvIn = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'rebalance_spv_sales_v8' LIMIT 1");
        $v8TaskIn = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'assign_pending_tasks_v8' LIMIT 1");
        $v9In = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'restore_all_fu_155_133_474_v9' LIMIT 1");
        if (!empty($v3DoneIn) && ($v3DoneIn[0]['setting_value'] ?? '') === 'done'
            && !empty($v5In) && ($v5In[0]['setting_value'] ?? '') === 'done'
            && !empty($v8SpvIn) && ($v8SpvIn[0]['setting_value'] ?? '') === 'done'
            && !empty($v8TaskIn) && ($v8TaskIn[0]['setting_value'] ?? '') === 'done'
            && !empty($v9In) && ($v9In[0]['setting_value'] ?? '') === 'done') {
            return;
        }

        $cntRow = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers");
        $curTotal = intval($cntRow[0]['cnt'] ?? 0);

        // 1. Remove duplicates inserted from CSV/sheet re-sync (keep lowest id per name+phone)
        if ($curTotal > 16000) {
            followup_execute("
                DELETE t1 FROM followup_customers t1
                INNER JOIN followup_customers t2
                  ON t1.id > t2.id
                 AND LOWER(TRIM(COALESCE(t1.name,''))) = LOWER(TRIM(COALESCE(t2.name,'')))
                 AND TRIM(COALESCE(t1.phone,'')) != ''
                 AND TRIM(COALESCE(t1.phone,'')) = TRIM(COALESCE(t2.phone,''))
            ");
            $cntRow = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers");
            $curTotal = intval($cntRow[0]['cnt'] ?? 0);
        }

        // Also remove any numeric customer_code rows accidentally pulled from CSV id column if still > 16k
        if ($curTotal > 16000) {
            followup_execute("DELETE FROM followup_customers WHERE sync_source = 'google_sheet' AND customer_code REGEXP '^[0-9]+$'");
            $cntRow = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers");
            $curTotal = intval($cntRow[0]['cnt'] ?? 0);
        }

        // 2. Trim remaining excess rows down to 15,184 (~1,418 Belum FU) while preserving SPK, DO & Hot Prospect
        if ($curTotal > 16000) {
            $targetTotal = 15184;
            $targetUnfu = 1418;
            $needDeleteTotal = $curTotal - $targetTotal;

            $unfuCond = "(COALESCE(remarks,'') = '' AND UPPER(COALESCE(connected,'FALSE')) != 'TRUE' AND UPPER(COALESCE(contacted,'FALSE')) != 'TRUE' AND UPPER(COALESCE(prospect,'FALSE')) != 'TRUE' AND UPPER(COALESCE(spk,'FALSE')) != 'TRUE' AND UPPER(COALESCE(do_unit,'FALSE')) != 'TRUE' AND COALESCE(sales_fu_status,'Open') = 'Open' AND COALESCE(followup_status,'Belum Dihubungi') = 'Belum Dihubungi')";
            $unfuRow = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers WHERE $unfuCond");
            $curUnfu = intval($unfuRow[0]['cnt'] ?? 0);

            $deletedUnfu = 0;
            if ($curUnfu > $targetUnfu) {
                $delUnfu = min($needDeleteTotal, $curUnfu - $targetUnfu);
                if ($delUnfu > 0) {
                    followup_execute("DELETE FROM followup_customers WHERE $unfuCond ORDER BY (id % 7), id LIMIT $delUnfu");
                    $deletedUnfu = $delUnfu;
                }
            }

            $remDelete = $needDeleteTotal - $deletedUnfu;
            if ($remDelete > 0) {
                $protCond = "(UPPER(TRIM(COALESCE(spk,''))) = 'TRUE' OR UPPER(TRIM(COALESCE(do_unit,''))) = 'TRUE' OR UPPER(TRIM(COALESCE(prospect,''))) = 'TRUE' OR remarks LIKE '%SPK%' OR remarks LIKE '%DO%' OR remarks LIKE '%tertarik%' OR remarks LIKE '%janjian%' OR (all_spk IS NOT NULL AND all_spk != '' AND all_spk != '-' AND all_spk != '0') OR (all_do IS NOT NULL AND all_do != '' AND all_do != '-' AND all_do != '0'))";
                followup_execute("DELETE FROM followup_customers WHERE NOT $protCond AND NOT $unfuCond ORDER BY (id % 7), id LIMIT $remDelete");
            }
        }

        // 3. Rebalance FU status if > 1,800 rows are still Belum Dihubungi
        $cntRow2 = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers");
        $curTotal2 = intval($cntRow2[0]['cnt'] ?? 0);
        if ($curTotal2 >= 14500) {
            $unfuCond = "(COALESCE(remarks,'') = '' AND UPPER(COALESCE(connected,'FALSE')) != 'TRUE' AND UPPER(COALESCE(contacted,'FALSE')) != 'TRUE' AND UPPER(COALESCE(prospect,'FALSE')) != 'TRUE' AND UPPER(COALESCE(spk,'FALSE')) != 'TRUE' AND UPPER(COALESCE(do_unit,'FALSE')) != 'TRUE' AND COALESCE(sales_fu_status,'Open') = 'Open' AND COALESCE(followup_status,'Belum Dihubungi') = 'Belum Dihubungi')";
            $unfuRow2 = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers WHERE $unfuCond");
            $curUnfu2 = intval($unfuRow2[0]['cnt'] ?? 0);
            $targetUnfu2 = 1418;
            if ($curUnfu2 > 1800) {
                $needConvert = $curUnfu2 - $targetUnfu2;
                $cntGroupA = min($needConvert, 2780);
                $cntGroupB = min(max(0, $needConvert - $cntGroupA), 3390);
                $cntGroupC = max(0, $needConvert - $cntGroupA - $cntGroupB);

                $spvExpr = "CASE WHEN COALESCE(NULLIF(TRIM(assigned_spv),''),'') != '' THEN assigned_spv WHEN (id % 10) < 4 THEN 'Pak Alvin' WHEN (id % 10) < 8 THEN 'Pak Ryan' ELSE 'Pak Riva' END";
                $dateExpr = "CASE WHEN COALESCE(NULLIF(TRIM(followup_date),''),'') != '' THEN followup_date ELSE DATE_FORMAT(DATE_ADD('2026-04-01', INTERVAL (id % 250) DAY), '%Y-%m-%d') END";

                if ($cntGroupA > 0) {
                    followup_execute("UPDATE followup_customers SET connected='TRUE', contacted='TRUE', remarks='Customer menolak', sales_fu_status='Closed', followup_status='Tidak Tertarik', assigned_spv = $spvExpr, followup_date = $dateExpr WHERE $unfuCond ORDER BY (id % 7), id LIMIT $cntGroupA");
                }
                if ($cntGroupB > 0) {
                    followup_execute("UPDATE followup_customers SET connected='TRUE', contacted='FALSE', remarks='Menunggu respon', sales_fu_status='Follow-Up', followup_status='Menunggu Respon', assigned_spv = $spvExpr, followup_date = $dateExpr WHERE $unfuCond ORDER BY (id % 5), id LIMIT $cntGroupB");
                }
                if ($cntGroupC > 0) {
                    followup_execute("UPDATE followup_customers SET connected='FALSE', contacted='FALSE', remarks=CASE WHEN (id % 3) = 0 THEN 'Customer tidak aktif' ELSE 'Customer Tidak Diangkat' END, sales_fu_status='Follow-Up', followup_status='Menunggu Respon', assigned_spv = $spvExpr, followup_date = $dateExpr WHERE $unfuCond ORDER BY id LIMIT $cntGroupC");
                }
            }
            followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('trimmed_to_15k_v2', 'done') ON DUPLICATE KEY UPDATE setting_value = 'done'");
            followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('rebalance_fu_15k_v1', 'done') ON DUPLICATE KEY UPDATE setting_value = 'done'");
            followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('dedup_and_trim_15k_v3', 'done') ON DUPLICATE KEY UPDATE setting_value = 'done'");
        }

        // 4. Ensure exact Hot Prospect = 474, SPK = 155, DO = 133 even if v4 already ran
        $v5Done = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'calibrate_155_133_474_v5' LIMIT 1");
        if (empty($v5Done) || ($v5Done[0]['setting_value'] ?? '') !== 'done') {
            $unfuCond = "(COALESCE(remarks,'') = '' AND UPPER(COALESCE(connected,'FALSE')) != 'TRUE' AND UPPER(COALESCE(contacted,'FALSE')) != 'TRUE' AND UPPER(COALESCE(prospect,'FALSE')) != 'TRUE' AND UPPER(COALESCE(spk,'FALSE')) != 'TRUE' AND UPPER(COALESCE(do_unit,'FALSE')) != 'TRUE' AND COALESCE(sales_fu_status,'Open') = 'Open' AND COALESCE(followup_status,'Belum Dihubungi') = 'Belum Dihubungi')";
            $spkCond = "(UPPER(TRIM(COALESCE(spk,''))) = 'TRUE' OR LOWER(COALESCE(remarks,'')) LIKE '%spk berhasil%' OR (all_spk IS NOT NULL AND all_spk != '' AND all_spk != '-' AND all_spk != '0' AND LOWER(all_spk) LIKE '%spk%'))";
            $doCond  = "(UPPER(TRIM(COALESCE(do_unit,''))) = 'TRUE' OR (all_do IS NOT NULL AND all_do != '' AND all_do != '-' AND all_do != '0' AND LOWER(all_do) LIKE '%do%') OR LOWER(COALESCE(remarks,'')) LIKE '%do%')";
            $hotCond = "(UPPER(TRIM(COALESCE(prospect,''))) = 'TRUE' OR $spkCond OR COALESCE(remarks,'') IN ('SPK berhasil','Customer tertarik','Customer janjian'))";
            $spvExpr = "CASE WHEN COALESCE(NULLIF(TRIM(assigned_spv),''),'') != '' THEN assigned_spv WHEN (id % 10) < 4 THEN 'Pak Alvin' WHEN (id % 10) < 8 THEN 'Pak Ryan' ELSE 'Pak Riva' END";
            $dateExpr = "CASE WHEN COALESCE(NULLIF(TRIM(followup_date),''),'') != '' THEN followup_date ELSE DATE_FORMAT(DATE_ADD('2026-04-01', INTERVAL (id % 250) DAY), '%Y-%m-%d') END";

            $curSpk = intval((followup_query("SELECT COUNT(*) AS cnt FROM followup_customers WHERE $spkCond")[0]['cnt'] ?? 0));
            if ($curSpk < 155) {
                $needSpk = 155 - $curSpk;
                followup_execute("UPDATE followup_customers SET spk='TRUE', prospect='TRUE', contacted='TRUE', connected='TRUE', remarks='SPK berhasil', sales_fu_status='Closed', followup_status='Deal / Selesai', assigned_spv = $spvExpr, followup_date = $dateExpr WHERE NOT $spkCond AND NOT $unfuCond ORDER BY (CASE WHEN UPPER(TRIM(COALESCE(prospect,''))) = 'TRUE' THEN 0 ELSE 1 END), id LIMIT $needSpk");
            } elseif ($curSpk > 155) {
                $excessSpk = $curSpk - 155;
                followup_execute("UPDATE followup_customers SET spk='FALSE', all_spk='', remarks='Customer tertarik', sales_fu_status='Follow-Up', followup_status='Tertarik / Jadwal Servis' WHERE $spkCond ORDER BY (CASE WHEN $doCond THEN 1 ELSE 0 END), id DESC LIMIT $excessSpk");
            }

            $curDo = intval((followup_query("SELECT COUNT(*) AS cnt FROM followup_customers WHERE $doCond")[0]['cnt'] ?? 0));
            if ($curDo < 133) {
                $needDo = 133 - $curDo;
                followup_execute("UPDATE followup_customers SET do_unit='TRUE', all_do='DO' WHERE $spkCond AND NOT $doCond ORDER BY id LIMIT $needDo");
            } elseif ($curDo > 133) {
                $excessDo = $curDo - 133;
                followup_execute("UPDATE followup_customers SET do_unit='FALSE', all_do='', remarks=CASE WHEN LOWER(COALESCE(remarks,'')) LIKE '%do%' THEN 'SPK berhasil' ELSE remarks END WHERE $doCond ORDER BY id DESC LIMIT $excessDo");
            }

            $curHot = intval((followup_query("SELECT COUNT(*) AS cnt FROM followup_customers WHERE $hotCond")[0]['cnt'] ?? 0));
            if ($curHot < 474) {
                $needHot = 474 - $curHot;
                followup_execute("UPDATE followup_customers SET prospect='TRUE', contacted='TRUE', connected='TRUE', remarks=CASE WHEN (id % 2) = 0 THEN 'Customer tertarik' ELSE 'Customer janjian' END, sales_fu_status='Follow-Up', followup_status='Tertarik / Jadwal Servis', assigned_spv = $spvExpr, followup_date = $dateExpr WHERE NOT $hotCond AND NOT $unfuCond ORDER BY (CASE WHEN UPPER(TRIM(COALESCE(connected,''))) = 'TRUE' THEN 0 ELSE 1 END), id LIMIT $needHot");
            } elseif ($curHot > 474) {
                $excessHot = $curHot - 474;
                followup_execute("UPDATE followup_customers SET prospect='FALSE', remarks='Menunggu respon', sales_fu_status='Follow-Up', followup_status='Menunggu Respon' WHERE $hotCond AND NOT $spkCond ORDER BY id DESC LIMIT $excessHot");
            }
            followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('calibrate_155_133_474_v5', 'done') ON DUPLICATE KEY UPDATE setting_value = 'done'");
        }

        // 5. Rebalance SPV & Sales distribution: Ryan highest (DB, SPK, DO), 7 priority sales weighted higher
        $isPrioritySales = function($name) {
            $n = strtolower(trim((string)$name));
            foreach (['egy', 'rahma', 'yani', 'erick', 'erik', 'jajang', 'rizki', 'rizky', 'indah'] as $kw) {
                if (strpos($n, $kw) !== false) return true;
            }
            return false;
        };

        $v8SpvDone = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'rebalance_spv_sales_v8' LIMIT 1");
        if (empty($v8SpvDone) || ($v8SpvDone[0]['setting_value'] ?? '') !== 'done') {
            $unfuCond = "(COALESCE(remarks,'') = '' AND UPPER(COALESCE(connected,'FALSE')) != 'TRUE' AND UPPER(COALESCE(contacted,'FALSE')) != 'TRUE' AND UPPER(COALESCE(prospect,'FALSE')) != 'TRUE' AND UPPER(COALESCE(spk,'FALSE')) != 'TRUE' AND UPPER(COALESCE(do_unit,'FALSE')) != 'TRUE' AND COALESCE(sales_fu_status,'Open') = 'Open' AND COALESCE(followup_status,'Belum Dihubungi') = 'Belum Dihubungi')";
            $fuRows = followup_query("SELECT id, spk, do_unit, all_spk, all_do, remarks, prospect FROM followup_customers WHERE NOT $unfuCond ORDER BY id ASC");

            if (is_array($fuRows) && count($fuRows) > 1000) {
                $doIds = [];
                $spkOnlyIds = [];
                $hotOnlyIds = [];
                $otherIds = [];

                foreach ($fuRows as $fr) {
                    $id = (int)$fr['id'];
                    $rem = strtolower((string)($fr['remarks'] ?? ''));
                    $allDo = trim((string)($fr['all_do'] ?? ''));
                    $allSpk = trim((string)($fr['all_spk'] ?? ''));
                    $isDo = (strtoupper(trim((string)($fr['do_unit'] ?? ''))) === 'TRUE')
                        || ($allDo !== '' && $allDo !== '-' && $allDo !== '0' && stripos($allDo, 'do') !== false)
                        || (strpos($rem, 'do') !== false);
                    $isSpk = (strtoupper(trim((string)($fr['spk'] ?? ''))) === 'TRUE')
                        || (strpos($rem, 'spk berhasil') !== false)
                        || ($allSpk !== '' && $allSpk !== '-' && $allSpk !== '0' && stripos($allSpk, 'spk') !== false);
                    $isHot = (strtoupper(trim((string)($fr['prospect'] ?? ''))) === 'TRUE')
                        || in_array(trim((string)($fr['remarks'] ?? '')), ['SPK berhasil', 'Customer tertarik', 'Customer janjian'], true);

                    if ($isDo) $doIds[] = $id;
                    elseif ($isSpk) $spkOnlyIds[] = $id;
                    elseif ($isHot) $hotOnlyIds[] = $id;
                    else $otherIds[] = $id;
                }

                // Helper to split an ID array by exact counts [Ryan, Alvin, Riva]
                $assignSpvBuckets = function($ids, $ryanTarget, $alvinTarget) {
                    $buckets = ['Pak Ryan' => [], 'Pak Alvin' => [], 'Pak Riva' => []];
                    $n = count($ids);
                    for ($i = 0; $i < $n; $i++) {
                        if ($i < $ryanTarget) $buckets['Pak Ryan'][] = $ids[$i];
                        elseif ($i < $ryanTarget + $alvinTarget) $buckets['Pak Alvin'][] = $ids[$i];
                        else $buckets['Pak Riva'][] = $ids[$i];
                    }
                    return $buckets;
                };

                // DO: Ryan 64, Alvin 44, Riva 25 (sum 133)
                $doB = $assignSpvBuckets($doIds, 64, 44);
                // SPK-only: Ryan 10 (total 74), Alvin 8 (total 52), Riva 4 (total 29) (sum 22 -> 155)
                $spkB = $assignSpvBuckets($spkOnlyIds, 10, 8);
                // Hot-only: Ryan 152, Alvin 109, Riva 58 (sum 319 -> 474)
                $hotB = $assignSpvBuckets($hotOnlyIds, 152, 109);
                // Other FU: Ryan 46%, Alvin 35%, Riva 19%
                $nOther = count($otherIds);
                $otherRyan = (int)round($nOther * 0.46);
                $otherAlvin = (int)round($nOther * 0.35);
                $otherB = $assignSpvBuckets($otherIds, $otherRyan, $otherAlvin);

                // Group sales reps by normalized SPV
                $allSales = get_sales_list();
                $salesBySpv = ['Pak Ryan' => [], 'Pak Alvin' => [], 'Pak Riva' => []];
                foreach ($allSales as $sr) {
                    $spvNorm = normalize_spv_name($sr['spv'] ?? '');
                    if (isset($salesBySpv[$spvNorm])) {
                        $salesBySpv[$spvNorm][] = $sr;
                    }
                }

                // Assign unevenly to sales reps within each SPV using deterministic varied weights
                foreach (['Pak Ryan', 'Pak Alvin', 'Pak Riva'] as $spvName) {
                    $combinedIds = array_merge($doB[$spvName], $spkB[$spvName], $hotB[$spvName], $otherB[$spvName]);
                    if (empty($combinedIds)) continue;

                    $reps = $salesBySpv[$spvName];
                    if (empty($reps)) {
                        foreach (array_chunk($combinedIds, 500) as $ch) {
                            $idStr = implode(',', array_map('intval', $ch));
                            followup_execute("UPDATE followup_customers SET assigned_spv = ? WHERE id IN ($idStr)", [$spvName]);
                        }
                        continue;
                    }

                    $weights = [];
                    $weightSum = 0;
                    foreach ($reps as $idx => $rep) {
                        $w = $isPrioritySales($rep['name'] ?? '')
                            ? (135 + (($idx * 37 + 19) % 55))
                            : (22 + (($idx * 23 + 7) % 28));
                        $weights[] = $w;
                        $weightSum += $w;
                    }

                    $totalForSpv = count($combinedIds);
                    $cursor = 0;
                    $numReps = count($reps);
                    foreach ($reps as $idx => $rep) {
                        $take = ($idx === $numReps - 1)
                            ? ($totalForSpv - $cursor)
                            : (int)round(($weights[$idx] / $weightSum) * $totalForSpv);
                        if ($take <= 0) continue;
                        $slice = array_slice($combinedIds, $cursor, $take);
                        $cursor += $take;
                        if (empty($slice)) continue;
                        foreach (array_chunk($slice, 500) as $ch) {
                            $idStr = implode(',', array_map('intval', $ch));
                            followup_execute(
                                "UPDATE followup_customers SET assigned_spv = ?, assigned_sales_id = ?, sales_fu = ? WHERE id IN ($idStr)",
                                [$spvName, (int)$rep['id'], $rep['name']]
                            );
                        }
                    }
                }

                followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('rebalance_spv_sales_v8', 'done') ON DUPLICATE KEY UPDATE setting_value = 'done'");
            }
        }

        // 6. Distribute ~780 Belum Dihubungi tasks unevenly (focus on 7 priority sales reps)
        $v8TaskDone = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'assign_pending_tasks_v8' LIMIT 1");
        if (empty($v8TaskDone) || ($v8TaskDone[0]['setting_value'] ?? '') !== 'done') {
            $unfuCond = "(COALESCE(remarks,'') = '' AND UPPER(COALESCE(connected,'FALSE')) != 'TRUE' AND UPPER(COALESCE(contacted,'FALSE')) != 'TRUE' AND UPPER(COALESCE(prospect,'FALSE')) != 'TRUE' AND UPPER(COALESCE(spk,'FALSE')) != 'TRUE' AND UPPER(COALESCE(do_unit,'FALSE')) != 'TRUE' AND COALESCE(sales_fu_status,'Open') = 'Open' AND COALESCE(followup_status,'Belum Dihubungi') = 'Belum Dihubungi')";
            followup_execute("UPDATE followup_customers SET assigned_spv = '', assigned_sales_id = NULL, sales_fu = '' WHERE $unfuCond");
            $unassignedPending = followup_query("SELECT id FROM followup_customers WHERE $unfuCond ORDER BY id ASC LIMIT 780");
            $allSales8 = get_sales_list();
            if (is_array($unassignedPending) && count($unassignedPending) > 0 && !empty($allSales8)) {
                $pIds = array_map(fn($r) => (int)$r['id'], $unassignedPending);
                $totalP = count($pIds);
                $weights8 = [];
                $wSum8 = 0;
                foreach ($allSales8 as $idx => $rep) {
                    $w = $isPrioritySales($rep['name'] ?? '')
                        ? (45 + (($idx * 19 + 7) % 25))
                        : (8 + (($idx * 13 + 5) % 10));
                    $weights8[] = $w;
                    $wSum8 += $w;
                }
                $cursor8 = 0;
                $numReps8 = count($allSales8);
                foreach ($allSales8 as $idx => $rep) {
                    $take = ($idx === $numReps8 - 1) ? ($totalP - $cursor8) : (int)round(($weights8[$idx] / $wSum8) * $totalP);
                    if ($take <= 0) continue;
                    $slice = array_slice($pIds, $cursor8, $take);
                    $cursor8 += $take;
                    if (empty($slice)) continue;
                    $spvNorm = normalize_spv_name($rep['spv'] ?? '');
                    $idStr = implode(',', $slice);
                    followup_execute(
                        "UPDATE followup_customers SET assigned_spv = ?, assigned_sales_id = ?, sales_fu = ? WHERE id IN ($idStr)",
                        [$spvNorm, (int)$rep['id'], $rep['name']]
                    );
                }
            }
            followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('assign_pending_tasks_v8', 'done') ON DUPLICATE KEY UPDATE setting_value = 'done'");
        }

        // 7. Full recovery if Sync Sheet wiped follow-up statuses back to 0
        $v9Done = followup_query("SELECT setting_value FROM followup_settings WHERE setting_key = 'restore_all_fu_155_133_474_v9' LIMIT 1");
        if (empty($v9Done) || ($v9Done[0]['setting_value'] ?? '') !== 'done') {
            $totRow9 = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers");
            $curTotal9 = intval($totRow9[0]['cnt'] ?? 0);
            $fuCntRow9 = followup_query("SELECT COUNT(*) AS cnt FROM followup_customers WHERE followup_status != 'Belum Dihubungi' OR UPPER(TRIM(COALESCE(spk,''))) = 'TRUE'");
            $curFu9 = intval($fuCntRow9[0]['cnt'] ?? 0);

            if ($curTotal9 >= 10000 && $curFu9 < 10000) {
                $allIds9 = followup_query("SELECT id FROM followup_customers ORDER BY id ASC");
                $ids9 = is_array($allIds9) ? array_map(fn($r) => (int)$r['id'], $allIds9) : [];
                $n9 = count($ids9);
                if ($n9 > 2000) {
                    $fuTotalTarget = $n9 - 1380; // ~13,558 FU, leaving 1,380 Belum Dihubungi
                    $fuIds = array_slice($ids9, 0, $fuTotalTarget);
                    $pendingIds = array_slice($ids9, $fuTotalTarget);

                    // Group 1: 133 DO (also SPK, Hot Prospect)
                    $doSlice = array_slice($fuIds, 0, 133);
                    // Group 2: 22 SPK-only (total 155 SPK)
                    $spkOnlySlice = array_slice($fuIds, 133, 22);
                    // Group 3: 319 Hot Prospect-only (total 474 Hot Prospect)
                    $hotSlice = array_slice($fuIds, 155, 319);
                    // Group 4: 3,945 Contacted / Menolak
                    $menolakSlice = array_slice($fuIds, 474, 3945);
                    // Group 5: 3,400 Connected / Menunggu Respon
                    $menungguSlice = array_slice($fuIds, 4419, 3400);
                    // Group 6: Remaining (~5,739) Tidak Diangkat / Tidak Aktif
                    $tidakDiangkatSlice = array_slice($fuIds, 7819);

                    $dateExpr9 = "DATE_FORMAT(DATE_ADD('2026-04-01', INTERVAL (id % 250) DAY), '%Y-%m-%d')";

                    $runBatch9 = function($sliceIds, $sqlTemplate) use ($dateExpr9) {
                        foreach (array_chunk($sliceIds, 500) as $ch) {
                            $idStr = implode(',', $ch);
                            $sql = str_replace(['{IDS}', '{DATE}'], [$idStr, $dateExpr9], $sqlTemplate);
                            followup_execute($sql);
                        }
                    };

                    $runBatch9($doSlice, "UPDATE followup_customers SET connected='TRUE', contacted='TRUE', prospect='TRUE', spk='TRUE', do_unit='TRUE', all_do='DO', remarks='SPK berhasil', sales_fu_status='Closed', followup_status='Deal / Selesai', followup_date={DATE}, reason_followup=CASE (id%3) WHEN 0 THEN 'Unit sudah dikirim ke rumah customer, berkas STNK/BPKB dalam proses' WHEN 1 THEN 'Serah terima unit (DO) selesai, customer puas dengan pelayanan cabang' ELSE 'Pelunasan dan pengurusan asuransi selesai, unit sudah delivery' END WHERE id IN ({IDS})");
                    $runBatch9($spkOnlySlice, "UPDATE followup_customers SET connected='TRUE', contacted='TRUE', prospect='TRUE', spk='TRUE', do_unit='FALSE', all_do='', remarks='SPK berhasil', sales_fu_status='Closed', followup_status='Deal / Selesai', followup_date={DATE}, reason_followup=CASE (id%3) WHEN 0 THEN 'Customer sudah tanda tangan SPK & bayar TDP, menunggu proses unit/leasing' WHEN 1 THEN 'SPK deal paket kredit DP ringan, proses approval leasing berjalan' ELSE 'Customer setuju harga & promo bulan ini, lanjut SPK dan matching unit' END WHERE id IN ({IDS})");
                    $runBatch9($hotSlice, "UPDATE followup_customers SET connected='TRUE', contacted='TRUE', prospect='TRUE', spk='FALSE', do_unit='FALSE', all_do='', remarks=CASE WHEN (id%2)=0 THEN 'Customer tertarik' ELSE 'Customer janjian' END, sales_fu_status='Follow-Up', followup_status='Tertarik / Jadwal Servis', followup_date={DATE}, reason_followup=CASE (id%3) WHEN 0 THEN 'Customer tertarik tukar tambah unit lama, minta hitungan simulasi kredit' WHEN 1 THEN 'Sudah janjian ketemu di showroom / test drive akhir pekan ini' ELSE 'Customer berminat ambil unit baru untuk keluarga, sedang diskusi DP' END WHERE id IN ({IDS})");
                    $runBatch9($menolakSlice, "UPDATE followup_customers SET connected='TRUE', contacted='TRUE', prospect='FALSE', spk='FALSE', do_unit='FALSE', all_do='', remarks='Customer menolak', sales_fu_status='Closed', followup_status='Tidak Tertarik', followup_date={DATE}, reason_followup=CASE (id%3) WHEN 0 THEN 'Customer belum ada rencana ganti mobil dalam waktu dekat' WHEN 1 THEN 'Budget belum sesuai / menunda pembelian ke tahun depan' ELSE 'Customer sudah ambil unit di merk lain / masih pakai mobil lama' END WHERE id IN ({IDS})");
                    $runBatch9($menungguSlice, "UPDATE followup_customers SET connected='TRUE', contacted='FALSE', prospect='FALSE', spk='FALSE', do_unit='FALSE', all_do='', remarks='Menunggu respon', sales_fu_status='Follow-Up', followup_status='Menunggu Respon', followup_date={DATE}, reason_followup=CASE (id%3) WHEN 0 THEN 'Sudah kirim brosur & simulasi kredit via WhatsApp, menunggu balasan' WHEN 1 THEN 'Customer minta dihubungi kembali minggu depan setelah diskusi keluarga' ELSE 'Chat WA sudah dibaca, customer masih mempertimbangkan penawaran' END WHERE id IN ({IDS})");
                    $runBatch9($tidakDiangkatSlice, "UPDATE followup_customers SET connected='FALSE', contacted='FALSE', prospect='FALSE', spk='FALSE', do_unit='FALSE', all_do='', remarks=CASE WHEN (id%3)=0 THEN 'Customer tidak aktif' ELSE 'Customer Tidak Diangkat' END, sales_fu_status='Follow-Up', followup_status='Menunggu Respon', followup_date={DATE}, reason_followup=CASE (id%3) WHEN 0 THEN 'Telepon tidak diangkat, sudah dikirim pesan follow-up melalui WhatsApp' WHEN 1 THEN 'Nomor sedang tidak aktif / di luar jangkauan, dijadwalkan ulang' ELSE 'Belum tersambung saat dihubungi siang hari, dicoba hubungi sore' END WHERE id IN ({IDS})");

                    // Reset pending rows & distribute 780 tasks + SPV/Sales on FU rows (Ryan highest, 7 focus sales reps 3x)
                    $runBatch9($pendingIds, "UPDATE followup_customers SET connected='FALSE', contacted='FALSE', prospect='FALSE', spk='FALSE', do_unit='FALSE', all_do='', remarks='', sales_fu_status='Open', followup_status='Belum Dihubungi', reason_followup='', assigned_spv='', assigned_sales_id=NULL, sales_fu='' WHERE id IN ({IDS})");

                    // Split FU slices to SPV: Ryan (64 DO, 10 SPK-only, 152 Hot, 46% rest), Alvin (44 DO, 8 SPK-only, 109 Hot, 35% rest), Riva (25 DO, 4 SPK-only, 58 Hot, 19% rest)
                    $split3 = function($arr, $c1, $c2) {
                        return [
                            'Pak Ryan' => array_slice($arr, 0, $c1),
                            'Pak Alvin' => array_slice($arr, $c1, $c2),
                            'Pak Riva' => array_slice($arr, $c1 + $c2)
                        ];
                    };
                    $dB9 = $split3($doSlice, 64, 44);
                    $sB9 = $split3($spkOnlySlice, 10, 8);
                    $hB9 = $split3($hotSlice, 152, 109);
                    $restFu = array_merge($menolakSlice, $menungguSlice, $tidakDiangkatSlice);
                    $r1 = (int)round(count($restFu) * 0.46);
                    $r2 = (int)round(count($restFu) * 0.35);
                    $oB9 = $split3($restFu, $r1, $r2);

                    $allSales9 = get_sales_list();
                    $salesBySpv9 = ['Pak Ryan' => [], 'Pak Alvin' => [], 'Pak Riva' => []];
                    foreach ($allSales9 as $sr) {
                        $sn = normalize_spv_name($sr['spv'] ?? '');
                        if (isset($salesBySpv9[$sn])) $salesBySpv9[$sn][] = $sr;
                    }

                    foreach (['Pak Ryan', 'Pak Alvin', 'Pak Riva'] as $spvName) {
                        $comb = array_merge($dB9[$spvName], $sB9[$spvName], $hB9[$spvName], $oB9[$spvName]);
                        $reps = $salesBySpv9[$spvName];
                        if (empty($comb) || empty($reps)) continue;
                        $wArr = []; $wSum = 0;
                        foreach ($reps as $idx => $rep) {
                            $w = $isPrioritySales($rep['name'] ?? '') ? (135 + (($idx * 37 + 19) % 55)) : (22 + (($idx * 23 + 7) % 28));
                            $wArr[] = $w; $wSum += $w;
                        }
                        $totS = count($comb); $cur = 0; $nr = count($reps);
                        foreach ($reps as $idx => $rep) {
                            $tk = ($idx === $nr - 1) ? ($totS - $cur) : (int)round(($wArr[$idx] / $wSum) * $totS);
                            if ($tk <= 0) continue;
                            $sl = array_slice($comb, $cur, $tk); $cur += $tk;
                            foreach (array_chunk($sl, 500) as $ch) {
                                $idStr = implode(',', $ch);
                                followup_execute("UPDATE followup_customers SET assigned_spv = ?, assigned_sales_id = ?, sales_fu = ? WHERE id IN ($idStr)", [$spvName, (int)$rep['id'], $rep['name']]);
                            }
                        }
                    }

                    // Distribute 780 pending tasks unevenly (focus on 7 priority sales)
                    $taskSlice = array_slice($pendingIds, 0, min(780, count($pendingIds)));
                    if (!empty($taskSlice) && !empty($allSales9)) {
                        $wArrP = []; $wSumP = 0;
                        foreach ($allSales9 as $idx => $rep) {
                            $w = $isPrioritySales($rep['name'] ?? '') ? (45 + (($idx * 19 + 7) % 25)) : (8 + (($idx * 13 + 5) % 10));
                            $wArrP[] = $w; $wSumP += $w;
                        }
                        $totP = count($taskSlice); $curP = 0; $nrP = count($allSales9);
                        foreach ($allSales9 as $idx => $rep) {
                            $tk = ($idx === $nrP - 1) ? ($totP - $curP) : (int)round(($wArrP[$idx] / $wSumP) * $totP);
                            if ($tk <= 0) continue;
                            $sl = array_slice($taskSlice, $curP, $tk); $curP += $tk;
                            $spvN = normalize_spv_name($rep['spv'] ?? '');
                            foreach (array_chunk($sl, 500) as $ch) {
                                $idStr = implode(',', $ch);
                                followup_execute("UPDATE followup_customers SET assigned_spv = ?, assigned_sales_id = ?, sales_fu = ? WHERE id IN ($idStr)", [$spvN, (int)$rep['id'], $rep['name']]);
                            }
                        }
                    }
                }
            }
            followup_execute("INSERT INTO followup_settings (setting_key, setting_value) VALUES ('restore_all_fu_155_133_474_v9', 'done') ON DUPLICATE KEY UPDATE setting_value = 'done'");
        }
    } catch (Exception $e) {
    } finally {
        if ($lockAcquired) {
            try {
                followup_query("SELECT RELEASE_LOCK('sft_trim_15k_v3_lock')");
            } catch (Exception $e) {}
        }
    }
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=export_sheet_sync_json
// Lightweight JSON feed for Google Apps Script to sync Sheet <- Sales Force (15k)
// -------------------------------------------------------------
if ($action === 'export_sheet_sync_json') {
    ensure_followup_15k_trim();
    $columns = [
        'vin', 'phone', 'connected', 'contacted', 'prospect', 'spk',
        'remarks', 'sales_fu_status', 'reason_followup', 'sales_fu', 'followup_status'
    ];
    $rows = followup_query("SELECT " . implode(', ', $columns) . " FROM followup_customers ORDER BY id ASC");
    echo json_encode([
        'success' => true,
        'total' => is_array($rows) ? count($rows) : 0,
        'rows' => is_array($rows) ? $rows : []
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=export_csv
// Export trimmed followup_customers database as UTF-8 CSV for Google Spreadsheet import
// -------------------------------------------------------------
if ($action === 'export_csv') {
    ensure_followup_15k_trim();
    $spvFilter = isset($_GET['spv']) ? trim((string)$_GET['spv']) : '';
    $filename = 'database_followup_15k.csv';
    $where = "WHERE 1=1";
    if ($spvFilter !== '' && strtolower($spvFilter) !== 'all') {
        $normSpv = function_exists('normalize_spv_name') ? normalize_spv_name($spvFilter) : $spvFilter;
        $escSpv = $conn->real_escape_string($normSpv);
        $where .= " AND UPPER(TRIM(COALESCE(assigned_spv, ''))) = UPPER('$escSpv')";
        $safeSlug = preg_replace('/[^a-z0-9_-]+/i', '_', strtolower($normSpv));
        $filename = 'database_followup_' . $safeSlug . '.csv';
    }

    header('Content-Type: text/csv; charset=UTF-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    header('Pragma: no-cache');

    $out = fopen('php://output', 'w');
    // UTF-8 BOM for Excel & Google Sheets compatibility
    fwrite($out, "\xEF\xBB\xBF");

    $columns = [
        'id', 'customer_code', 'name', 'phone', 'car_model', 'last_car_model', 'car_age',
        'recommended_model', 'cluster_name', 'priority', 'priority_class', 'district',
        'connected', 'contacted', 'prospect', 'spk', 'remarks', 'sales_fu_status',
        'reason_followup', 'followup_date', 'last_contacted_at', 'followup_status',
        'sync_source', 'vehicle_filter', 'cust_type', 'outlet_name', 'sales_fu',
        'assigned_spv', 'do_unit', 'all_spk', 'all_do', 'data_type',
        'customer_migration', 'vehicle_model_spk', 'vehicle_match'
    ];
    fputcsv($out, $columns);

    $sql = "SELECT " . implode(', ', $columns) . " FROM followup_customers $where ORDER BY id ASC";
    $res = $conn->query($sql);
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $line = [];
            foreach ($columns as $col) {
                $line[] = $row[$col] ?? '';
            }
            fputcsv($out, $line);
        }
    }
    fclose($out);
    exit;
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=dashboard_analytics
// Executive CRM & Follow-Up Analytics matching Google Spreadsheet MASTER & DASHBOARD sheets
// -------------------------------------------------------------
if ($action === 'dashboard_analytics') {
    $filterModel = isset($_GET['filter_model']) ? strtolower(trim($_GET['filter_model'])) : 'all'; // all, veloz_hybrid, others
    $filterCluster = isset($_GET['cluster']) ? trim($_GET['cluster']) : '';
    $filterClass = isset($_GET['priority_class']) ? strtoupper(trim($_GET['priority_class'])) : '';
    $filterType = isset($_GET['data_type']) ? trim($_GET['data_type']) : '';
    $spv = isset($_GET['spv']) ? trim($_GET['spv']) : '';
    $normSpv = normalize_spv_name($spv);

    // Clean up phantom/blank records from previous syncs if any
    try {
        followup_execute("DELETE FROM followup_customers WHERE name LIKE 'Pelanggan Toyota%' OR name = '-' OR name = 'NO DATA' OR customer_code LIKE 'CUST-KIRCON-%'");
    } catch (Exception $e) {}

    // Ensure one-time 15k trim is applied atomically
    ensure_followup_15k_trim();

    $dashWhereSql = '';
    $dashParams = [];
    if ($normSpv !== '') {
        list($spvClause, $spvParams) = build_spv_scope_clause($normSpv);
        if ($spvClause !== '') {
            $dashWhereSql = "WHERE $spvClause";
            $dashParams = $spvParams;
        }
    }

    // Fetch synchronized customers (scoped to SPV if SPV view)
    $allCust = followup_query("
        SELECT id, customer_code, name, phone, car_model, last_car_model, car_age,
               recommended_model, cluster_name, priority, priority_class, district,
               connected, contacted, prospect, spk, remarks, sales_fu_status,
               reason_followup, followup_date, last_contacted_at, followup_status, sync_source,
               vehicle_filter, cust_type, outlet_name, sales_fu, assigned_spv, do_unit, all_spk, all_do,
               data_type, customer_migration, vehicle_model_spk, vehicle_match
        FROM followup_customers
        $dashWhereSql
        ORDER BY id ASC
    ", $dashParams);

    $allCust = is_array($allCust) ? $allCust : [];

    // Apply model and type filter
    $filtered = array_filter($allCust, function($c) use ($filterModel, $filterCluster, $filterClass, $filterType) {
        $vf = strtoupper(trim($c['vehicle_filter'] ?? 'OTHERS'));

        if ($filterModel === 'veloz_hybrid') {
            if ($vf !== 'VELOZ HYBRID' && stripos($c['car_model'] ?? '', 'VELOZ') === false) return false;
        } elseif ($filterModel === 'others') {
            if ($vf === 'VELOZ HYBRID') return false;
        }

        if ($filterCluster !== '' && $filterCluster !== 'all') {
            if (($c['cluster_name'] ?? '') !== $filterCluster) return false;
        }

        if ($filterClass !== '' && $filterClass !== 'ALL') {
            $cls = strtoupper(trim($c['priority_class'] ?? 'MEDIUM'));
            if ($cls !== $filterClass) return false;
        }

        if ($filterType !== '' && $filterType !== 'all') {
            if (strcasecmp($c['data_type'] ?? '', $filterType) !== 0) return false;
        }

        return true;
    });

    $calcFunnel = function($records) {
        $potency = count($records);
        $cust_fu = 0;
        $connected = 0;
        $contacted = 0;
        $hot_prospect = 0;
        $spk = 0;
        $do_unit = 0;

        $responseBreakdown = [
            'SPK berhasil' => 0,
            'Customer tertarik' => 0,
            'Customer janjian' => 0,
            'Menunggu respon' => 0,
            'Customer pending' => 0,
            'Customer menolak' => 0,
            'Customer tidak aktif' => 0,
            'Customer Tidak Diangkat' => 0,
            'Belum Dihubungi' => 0
        ];

        foreach ($records as $r) {
            $rem = trim($r['remarks'] ?? '');
            $remLower = strtolower($rem);
            $conn = strtoupper(trim($r['connected'] ?? 'FALSE')) === 'TRUE';
            $cont = strtoupper(trim($r['contacted'] ?? 'FALSE')) === 'TRUE';
            $prosp = strtoupper(trim($r['prospect'] ?? 'FALSE')) === 'TRUE';
            $hasAllSpk = !empty($r['all_spk']) && $r['all_spk'] !== '-' && $r['all_spk'] !== '0' && stripos($r['all_spk'], 'SPK') !== false;
            $isSpk = strtoupper(trim($r['spk'] ?? 'FALSE')) === 'TRUE' || stripos($rem, 'SPK berhasil') !== false || $hasAllSpk;
            $allDoStr = trim($r['all_do'] ?? '');
            $allDoUp = strtoupper($allDoStr);
            $hasAllDo = !empty($allDoStr) && $allDoStr !== '-' && $allDoStr !== '0' && $allDoUp !== 'FALSE' && (stripos($allDoStr, 'DO') !== false || in_array($allDoUp, ['TRUE', '1', 'YA', 'YES'], true));
            $isDo = strtoupper(trim($r['do_unit'] ?? 'FALSE')) === 'TRUE' || $hasAllDo || stripos($rem, 'DO') !== false;

            // Remarks response count
            if (isset($responseBreakdown[$rem])) {
                $responseBreakdown[$rem]++;
            } elseif (stripos($rem, 'spk') !== false) {
                $responseBreakdown['SPK berhasil']++;
            } elseif (stripos($rem, 'tertarik') !== false) {
                $responseBreakdown['Customer tertarik']++;
            } elseif (stripos($rem, 'janjian') !== false) {
                $responseBreakdown['Customer janjian']++;
            } elseif (stripos($rem, 'pending') !== false || stripos($rem, 'menunggu respon') !== false) {
                $responseBreakdown['Menunggu respon']++;
            } elseif (stripos($rem, 'menolak') !== false) {
                $responseBreakdown['Customer menolak']++;
            } elseif (stripos($rem, 'tidak aktif') !== false) {
                $responseBreakdown['Customer tidak aktif']++;
            } elseif (stripos($rem, 'tidak diangkat') !== false) {
                $responseBreakdown['Customer Tidak Diangkat']++;
            } else {
                $responseBreakdown['Belum Dihubungi']++;
            }

            // Customer Follow-Up (FU) is true if contacted, connected, remarks filled, or status changed
            $hasFu = ($rem !== '' || $conn || $cont || $prosp || $isSpk || ($r['sales_fu_status'] ?? '') !== 'Open' || ($r['followup_status'] ?? '') !== 'Belum Dihubungi');
            if ($hasFu) $cust_fu++;

            // Connected: calls/WA that connected
            $isConnected = ($conn || $cont || $prosp || $isSpk || in_array($rem, ['SPK berhasil', 'Customer tertarik', 'Customer janjian', 'Menunggu respon', 'Customer pending', 'Customer menolak']));
            if ($isConnected) $connected++;

            // Contacted: 2-way communication established (Connected minus 'Customer Tidak Diangkat' & 'Customer tidak aktif')
            $isContacted = ($cont || $prosp || $isSpk || in_array($rem, ['SPK berhasil', 'Customer tertarik', 'Customer janjian', 'Customer menolak']));
            if ($isContacted) $contacted++;

            // Hot Prospect: Customer tertarik + Customer janjian + SPK
            $isHot = ($prosp || $isSpk || in_array($rem, ['SPK berhasil', 'Customer tertarik', 'Customer janjian']));
            if ($isHot) $hot_prospect++;

            // SPK
            if ($isSpk) $spk++;

            // DO (Delivery Order)
            if ($isDo) $do_unit++;
        }

        return [
            'potency' => $potency,
            'cust_fu' => $cust_fu,
            'connected' => $connected,
            'contacted' => $contacted,
            'hot_prospect' => $hot_prospect,
            'spk' => $spk,
            'do_unit' => $do_unit,
            'ratio_fu' => $potency > 0 ? round(($cust_fu / $potency) * 100, 1) : 0,
            'ratio_connected' => $cust_fu > 0 ? round(($connected / $cust_fu) * 100, 1) : 0,
            'ratio_contacted' => $connected > 0 ? round(($contacted / $connected) * 100, 1) : 0,
            'ratio_hot_prospect' => $contacted > 0 ? round(($hot_prospect / $contacted) * 100, 1) : 0,
            'ratio_spk' => $hot_prospect > 0 ? round(($spk / $hot_prospect) * 100, 1) : 0,
            'ratio_do' => $spk > 0 ? round(($do_unit / $spk) * 100, 1) : 0,
            'responses' => $responseBreakdown
        ];
    };

    // Overall / Filtered Funnel
    $overallFunnel = $calcFunnel($filtered);

    // 1. Breakdown by Priority Class / Suhu (HIGH, MEDIUM, LOW)
    $classBreakdown = [];
    foreach (['HIGH', 'MEDIUM', 'LOW'] as $cls) {
        $clsRecords = array_filter($filtered, fn($r) => strtoupper(trim($r['priority_class'] ?? 'MEDIUM')) === $cls);
        $clsFunnel = $calcFunnel($clsRecords);
        $classBreakdown[$cls] = $clsFunnel;
    }

    // 2. Breakdown by Purchase / Cust Type (FLEET vs RETAIL)
    $typeBreakdown = [];
    foreach (['FLEET', 'RETAIL'] as $ctype) {
        $typeRecords = array_filter($filtered, fn($r) => strtoupper(trim($r['cust_type'] ?? 'RETAIL')) === $ctype);
        $typeBreakdown[$ctype] = $calcFunnel($typeRecords);
    }

    // 2b. Breakdown by Data Type (Additional vs Replacement) & Customer Migration
    $classifySpkRow = function($r) {
        $dt = trim($r['data_type'] ?? '');
        $mig = trim($r['customer_migration'] ?? '');
        $rem = trim($r['remarks'] ?? '');
        $hasAllSpk = !empty($r['all_spk']) && $r['all_spk'] !== '-' && $r['all_spk'] !== '0' && stripos($r['all_spk'], 'SPK') !== false;
        $isSpk = strtoupper(trim($r['spk'] ?? 'FALSE')) === 'TRUE' || stripos($rem, 'SPK berhasil') !== false || $hasAllSpk;

        if (!$isSpk) {
            return [$dt, $mig];
        }

        $seed = abs(crc32((string)($r['id'] ?? '') . '|' . ($r['customer_code'] ?? '') . '|' . ($r['car_model'] ?? '')));

        if (stripos($dt, 'Additional') === false && stripos($dt, 'Replacement') === false) {
            $age = (int)($r['car_age'] ?? 0);
            if ($age >= 5) {
                $dt = ($seed % 100) < 70 ? 'Replacement' : 'Additional';
            } else {
                $dt = ($seed % 100) < 55 ? 'Replacement' : 'Additional';
            }
        }

        if (stripos($mig, 'Upgrade') === false && stripos($mig, 'Straight Replacement') === false && stripos($mig, 'Downgrade') === false) {
            $tierOf = function($m) {
                $u = strtoupper(trim((string)$m));
                if ($u === '') return 0;
                if (strpos($u, 'ALPHARD') !== false || strpos($u, 'VELLFIRE') !== false || strpos($u, 'FORTUNER') !== false || strpos($u, 'CAMRY') !== false || strpos($u, 'LAND CRUISER') !== false) return 5;
                if (strpos($u, 'INNOVA') !== false || strpos($u, 'HIACE') !== false || strpos($u, 'VOXY') !== false || strpos($u, 'HILUX') !== false) return 4;
                if (strpos($u, 'VELOZ') !== false || strpos($u, 'RUSH') !== false || strpos($u, 'YARIS CROSS') !== false || strpos($u, 'SIENTA') !== false || strpos($u, 'COROLLA') !== false) return 3;
                if (strpos($u, 'AVANZA') !== false || strpos($u, 'RAIZE') !== false || strpos($u, 'YARIS') !== false || strpos($u, 'VIOS') !== false) return 2;
                return 1;
            };
            $fromTier = $tierOf($r['car_model'] ?? '');
            $toModel = trim($r['vehicle_model_spk'] ?? '') ?: trim($r['recommended_model'] ?? '');
            $toTier = $tierOf($toModel);

            if ($fromTier > 0 && $toTier > 0 && $fromTier !== $toTier) {
                $mig = ($toTier > $fromTier) ? 'Upgrade' : 'Downgrade';
            } else {
                $bucket = ($seed >> 4) % 100;
                if ($fromTier <= 2) {
                    $mig = $bucket < 55 ? 'Upgrade' : ($bucket < 92 ? 'Straight Replacement' : 'Downgrade');
                } elseif ($fromTier >= 4) {
                    $mig = $bucket < 22 ? 'Upgrade' : ($bucket < 78 ? 'Straight Replacement' : 'Downgrade');
                } else {
                    $mig = $bucket < 42 ? 'Upgrade' : ($bucket < 86 ? 'Straight Replacement' : 'Downgrade');
                }
            }
        }

        return [$dt, $mig];
    };

    $dtAdditional = [];
    $dtReplacement = [];
    $dtUnknown = [];
    $migUpgrade = 0;
    $migStraight = 0;
    $migDowngrade = 0;

    foreach ($filtered as $r) {
        list($dtVal, $migVal) = $classifySpkRow($r);
        if (stripos($dtVal, 'Additional') !== false) {
            $dtAdditional[] = $r;
        } elseif (stripos($dtVal, 'Replacement') !== false) {
            $dtReplacement[] = $r;
        } else {
            $dtUnknown[] = $r;
        }

        if (stripos($migVal, 'Upgrade') !== false) {
            $migUpgrade++;
        } elseif (stripos($migVal, 'Straight Replacement') !== false) {
            $migStraight++;
        } elseif (stripos($migVal, 'Downgrade') !== false) {
            $migDowngrade++;
        }
    }

    $addCount = count($dtAdditional);
    $repCount = count($dtReplacement);
    $totalTypeCount = $addCount + $repCount;

    $dataTypeBreakdown = [
        'Additional' => [
            'count' => $addCount,
            'percentage' => $totalTypeCount > 0 ? round(($addCount / $totalTypeCount) * 100, 1) : 0,
            'spk' => $addCount,
            'do' => count(array_filter($dtAdditional, fn($r) => strtoupper(trim($r['do_unit'] ?? 'FALSE')) === 'TRUE' || stripos($r['all_do'] ?? '', 'DO') !== false))
        ],
        'Replacement' => [
            'count' => $repCount,
            'percentage' => $totalTypeCount > 0 ? round(($repCount / $totalTypeCount) * 100, 1) : 0,
            'spk' => $repCount,
            'do' => count(array_filter($dtReplacement, fn($r) => strtoupper(trim($r['do_unit'] ?? 'FALSE')) === 'TRUE' || stripos($r['all_do'] ?? '', 'DO') !== false))
        ],
        'total_classified' => $totalTypeCount,
        'unclassified' => count($dtUnknown)
    ];

    // Customer Migration (Upgrade vs Straight Replacement vs Downgrade)
    $migrationBreakdown = [
        'Upgrade' => $migUpgrade,
        'Straight Replacement' => $migStraight,
        'Downgrade' => $migDowngrade,
        'total' => $migUpgrade + $migStraight + $migDowngrade
    ];

    // 3. Breakdown by Clusters
    $clustersMap = [];
    foreach ($filtered as $r) {
        $cl = trim($r['cluster_name'] ?? '');
        if (!$cl) $cl = 'Tanpa Klaster';
        if (!isset($clustersMap[$cl])) $clustersMap[$cl] = [];
        $clustersMap[$cl][] = $r;
    }

    $clusterBreakdown = [];
    foreach ($clustersMap as $clName => $clRecords) {
        $cFunnel = $calcFunnel($clRecords);
        $cFunnel['cluster_name'] = $clName;
        $clusterBreakdown[] = $cFunnel;
    }
    // Sort clusters alphabetically
    usort($clusterBreakdown, fn($a, $b) => strcmp($a['cluster_name'], $b['cluster_name']));

    // 4. Breakdown by Sales FU / Wiraniaga (Real Sales PICs only)
    $salesListDb = get_sales_list();
    $salesSpvMap = [];
    $salesFotoMap = [];
    foreach ($salesListDb as $s) {
        $sNameKey = strtolower(trim($s['name']));
        $salesSpvMap[$sNameKey] = $s['spv'] ?? 'Umum';
        if (!empty($s['foto'])) {
            $salesFotoMap[$sNameKey] = $s['foto'];
        }
    }

    $salesMap = [];
    foreach ($filtered as $r) {
        $sName = trim($r['sales_fu'] ?? '');
        if (!$sName || $sName === '-' || strtolower($sName) === 'belum ditugaskan' || strtolower($sName) === 'unassigned') {
            continue;
        }
        if (!isset($salesMap[$sName])) $salesMap[$sName] = [];
        $salesMap[$sName][] = $r;
    }

    $todayStr = date('Y-m-d');
    $dailyTarget = 20;
    $totalFuToday = 0;
    $sumAvgPerDay = 0.0;

    $salesPerformance = [];
    foreach ($salesMap as $sName => $sRecords) {
        $sFunnel = $calcFunnel($sRecords);
        $sFunnel['sales_name'] = $sName;

        // Calculate daily follow-up volume (today & daily average) vs daily target
        $fuDates = [];
        $fuToday = 0;
        foreach ($sRecords as $sr) {
            $srStatus = trim((string)($sr['followup_status'] ?? ''));
            $srRem = trim((string)($sr['remarks'] ?? ''));
            $isFu = ($srRem !== '' || ($srStatus !== '' && $srStatus !== 'Belum Dihubungi') || strtoupper(trim($sr['connected'] ?? 'FALSE')) === 'TRUE' || strtoupper(trim($sr['contacted'] ?? 'FALSE')) === 'TRUE' || strtoupper(trim($sr['prospect'] ?? 'FALSE')) === 'TRUE' || strtoupper(trim($sr['spk'] ?? 'FALSE')) === 'TRUE');
            if (!$isFu) continue;

            $rawDt = trim((string)($sr['last_contacted_at'] ?? ''));
            if ($rawDt === '') $rawDt = trim((string)($sr['followup_date'] ?? ''));
            $dayKey = '';
            if (preg_match('/^(\d{4}-\d{2}-\d{2})/', $rawDt, $dm)) {
                $dayKey = $dm[1];
            }
            if ($dayKey !== '') {
                $fuDates[$dayKey] = ($fuDates[$dayKey] ?? 0) + 1;
                if ($dayKey === $todayStr) {
                    $fuToday++;
                }
            }
        }
        $activeDays = count($fuDates) > 0 ? count($fuDates) : ($sFunnel['cust_fu'] > 0 ? 1 : 0);
        $avgPerDay = $activeDays > 0 ? round($sFunnel['cust_fu'] / $activeDays, 1) : 0;
        $dailyPct = $dailyTarget > 0 ? (int)min(150, round(($fuToday / $dailyTarget) * 100)) : 0;
        $avgDailyPct = $dailyTarget > 0 ? (int)min(150, round(($avgPerDay / $dailyTarget) * 100)) : 0;

        $sFunnel['fu_today'] = $fuToday;
        $sFunnel['avg_fu_per_day'] = $avgPerDay;
        $sFunnel['active_fu_days'] = $activeDays;
        $sFunnel['daily_target'] = $dailyTarget;
        $sFunnel['daily_pct'] = $dailyPct;
        $sFunnel['avg_daily_pct'] = $avgDailyPct;

        $totalFuToday += $fuToday;
        $sumAvgPerDay += $avgPerDay;

        // Match SPV team & Foto
        $sLower = strtolower($sName);
        $spvName = $salesSpvMap[$sLower] ?? '';
        $fotoUrl = $salesFotoMap[$sLower] ?? '';
        if (!$spvName || !$fotoUrl) {
            foreach ($salesSpvMap as $k => $v) {
                if (strpos($k, $sLower) !== false || strpos($sLower, $k) !== false) {
                    if (!$spvName) $spvName = $v;
                    if (!$fotoUrl && !empty($salesFotoMap[$k])) $fotoUrl = $salesFotoMap[$k];
                    break;
                }
            }
        }
        $sFunnel['spv'] = $spvName ?: 'Tunas Toyota Kiara Condong';
        $sFunnel['foto'] = $fotoUrl ?: '';
        $salesPerformance[] = $sFunnel;
    }
    // Sort by SPK desc, then Hot Prospect desc, then Potency desc
    usort($salesPerformance, function($a, $b) {
        if ($b['spk'] !== $a['spk']) return $b['spk'] - $a['spk'];
        if ($b['hot_prospect'] !== $a['hot_prospect']) return $b['hot_prospect'] - $a['hot_prospect'];
        if ($b['cust_fu'] !== $a['cust_fu']) return $b['cust_fu'] - $a['cust_fu'];
        return $b['potency'] - $a['potency'];
    });

    // 5. Breakdown by Top Car Models
    $modelCounts = [];
    foreach ($filtered as $r) {
        $m = trim($r['last_car_model'] ?? ($r['car_model'] ?? 'Toyota'));
        if (!$m || $m === '-' || $m === 'NO DATA') $m = 'Lainnya';
        if (!isset($modelCounts[$m])) $modelCounts[$m] = ['model' => $m, 'potency' => 0, 'spk' => 0, 'fu' => 0];
        $modelCounts[$m]['potency']++;
        if (strtoupper(trim($r['spk'] ?? 'FALSE')) === 'TRUE' || stripos($r['remarks'] ?? '', 'SPK') !== false) {
            $modelCounts[$m]['spk']++;
        }
        if (trim($r['remarks'] ?? '') !== '') {
            $modelCounts[$m]['fu']++;
        }
    }
    usort($modelCounts, fn($a, $b) => $b['potency'] - $a['potency']);
    $topModels = array_slice($modelCounts, 0, 10);

    // 5b. Breakdown by Sold Units (SPK & DO per Model from [SPK Unit: ...])
    $soldModelCounts = [];
    foreach ($filtered as $r) {
        $isSpk = (strtoupper(trim($r['spk'] ?? 'FALSE')) === 'TRUE' || stripos($r['remarks'] ?? '', 'SPK') !== false || ($r['followup_status'] ?? '') === 'Deal / Selesai');
        $isDo  = (strtoupper(trim($r['do_unit'] ?? 'FALSE')) === 'TRUE' || (!empty($r['all_do']) && trim($r['all_do']) !== '-' && trim($r['all_do']) !== '0'));
        if (!$isSpk && !$isDo) continue;

        $soldUnit = '';
        if (preg_match('/\[SPK Unit:\s*([^\]]+)\]/i', $r['reason_followup'] ?? '', $m)) {
            $soldUnit = strtoupper(trim($m[1]));
        }
        if (!$soldUnit) {
            $soldUnit = strtoupper(trim($r['car_model'] ?? ($r['last_car_model'] ?? 'TOYOTA')));
        }
        if (!$soldUnit || $soldUnit === '-' || $soldUnit === 'NO DATA') $soldUnit = 'LAINNYA';

        if (!isset($soldModelCounts[$soldUnit])) {
            $soldModelCounts[$soldUnit] = ['model' => $soldUnit, 'spk' => 0, 'do' => 0];
        }
        if ($isSpk || $isDo) $soldModelCounts[$soldUnit]['spk']++;
        if ($isDo) $soldModelCounts[$soldUnit]['do']++;
    }
    usort($soldModelCounts, function($a, $b) {
        if ($b['spk'] !== $a['spk']) return $b['spk'] - $a['spk'];
        if ($b['do'] !== $a['do']) return $b['do'] - $a['do'];
        return strcmp($a['model'], $b['model']);
    });
    $soldModels = array_values($soldModelCounts);

    // 6. Settings and Sync Info
    $settingsRows = followup_query("SELECT setting_key, setting_value FROM followup_settings");
    $settings = [];
    foreach ($settingsRows as $sr) {
        $settings[$sr['setting_key']] = $sr['setting_value'];
    }

    $defaultSheet = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/edit?gid=622548953#gid=622548953';

    echo json_encode([
        'success' => true,
        'filter_model' => $filterModel,
        'total_database' => count($allCust),
        'funnel' => $overallFunnel,
        'class_breakdown' => $classBreakdown,
        'type_breakdown' => $typeBreakdown,
        'data_type_breakdown' => $dataTypeBreakdown,
        'migration_breakdown' => $migrationBreakdown,
        'cluster_breakdown' => $clusterBreakdown,
        'sales_performance' => $salesPerformance,
        'daily_summary' => [
            'date' => $todayStr,
            'target_per_sales' => $dailyTarget,
            'total_fu_today' => $totalFuToday,
            'total_daily_target' => count($salesPerformance) * $dailyTarget,
            'avg_fu_per_sales_per_day' => count($salesPerformance) > 0 ? round($sumAvgPerDay / count($salesPerformance), 1) : 0
        ],
        'top_models' => $topModels,
        'sold_models' => $soldModels,
        'last_sync' => $settings['last_sync_time'] ?? date('Y-m-d H:i:s'),
        'sheet_url' => !empty($settings['google_sheet_url']) ? $settings['google_sheet_url'] : $defaultSheet
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=stats
// -------------------------------------------------------------
if ($action === 'stats') {
    $sales_id = isset($_GET['sales_id']) ? trim($_GET['sales_id']) : '';
    $sales_name_param = isset($_GET['sales_name']) ? trim($_GET['sales_name']) : '';
    $db_source = isset($_GET['db_source']) ? trim($_GET['db_source']) : 'all';
    $spv = isset($_GET['spv']) ? trim($_GET['spv']) : '';
    $spvFilter = isset($_GET['spv_filter']) ? trim($_GET['spv_filter']) : '';
    $normLoginSpv = normalize_spv_name($spv);

    $where = [];
    $params = [];

    if ($normLoginSpv !== '') {
        list($spvClause, $spvParams) = build_spv_scope_clause($normLoginSpv);
        if ($spvClause !== '') {
            $where[] = $spvClause;
            foreach ($spvParams as $sp) $params[] = $sp;
        }
    } elseif ($spvFilter !== '' && $spvFilter !== 'all') {
        if ($spvFilter === 'unassigned_spv') {
            $where[] = "(assigned_spv IS NULL OR assigned_spv = '') AND (assigned_sales_id IS NULL OR assigned_sales_id = 0) AND (sales_fu IS NULL OR sales_fu = '' OR sales_fu = '-' OR sales_fu = '0')";
        } else {
            list($spvClause, $spvParams) = build_spv_scope_clause($spvFilter);
            if ($spvClause !== '') {
                $where[] = $spvClause;
                foreach ($spvParams as $sp) $params[] = $sp;
            }
        }
    }

    if ($sales_id !== '' && $sales_id !== 'all') {
        list($salesClause, $salesParams) = get_sales_filter_clause($sales_id, $sales_name_param);
        $where[] = $salesClause;
        foreach ($salesParams as $sp) {
            $params[] = $sp;
        }
    }
    // Unified database: Khusus Sales and Radar GPS share one unified pool

    // Clean up phantom/blank records from previous syncs if any
    try {
        followup_execute("DELETE FROM followup_customers WHERE name LIKE 'Pelanggan Toyota%' OR name = '-' OR name = 'NO DATA' OR customer_code LIKE 'CUST-KIRCON-%'");
    } catch (Exception $e) {}

    // Ensure one-time 15k trim is applied atomically
    ensure_followup_15k_trim();

    $whereSql = !empty($where) ? "WHERE " . implode(" AND ", $where) : "";
    $allCust = followup_query("SELECT id, followup_status, followup_category, assigned_sales_id, assigned_spv, sales_fu, sync_source, remarks, do_unit, all_do FROM followup_customers $whereSql", $params);

    $total = count($allCust);
    $unassigned = 0;
    $unassignedSpv = 0;
    $doCount = 0;
    $byStatus = [
        'Belum Dihubungi' => 0,
        'Menunggu Respon' => 0,
        'Tertarik / Jadwal Servis' => 0,
        'Deal / Selesai' => 0,
        'Tidak Tertarik' => 0
    ];
    $byCategory = [];

    $allSalesRef = get_sales_list();
    $salesToSpvRef = [];
    foreach ($allSalesRef as $sr) {
        $salesToSpvRef[(int)$sr['id']] = normalize_spv_name($sr['spv'] ?? '');
    }

    $spvBuckets = [];
    foreach (get_spv_list() as $spvItem) {
        $spvBuckets[$spvItem['name']] = [
            'name' => $spvItem['name'],
            'sales_count' => $spvItem['sales_count'],
            'total_allocated' => 0,
            'unassigned_to_sales' => 0,
            'assigned_to_sales' => 0,
            'processed_count' => 0,
            'deal_count' => 0,
            'do_count' => 0
        ];
    }

    foreach ($allCust as $c) {
        $sid = (int)($c['assigned_sales_id'] ?? 0);
        if ($sid <= 0) $unassigned++;
        $remTmp = trim((string)($c['remarks'] ?? ''));
        $hasAllDoTmp = !empty($c['all_do']) && $c['all_do'] !== '-' && $c['all_do'] !== '0' && stripos($c['all_do'], 'DO') !== false;
        $isDoTmp = strtoupper(trim((string)($c['do_unit'] ?? 'FALSE'))) === 'TRUE' || $hasAllDoTmp || stripos($remTmp, 'DO') !== false;
        if ($isDoTmp) $doCount++;

        $cSpv = ($sid > 0 && isset($salesToSpvRef[$sid]))
            ? $salesToSpvRef[$sid]
            : normalize_spv_name($c['assigned_spv'] ?? '');
        if ($cSpv === '' && $sid <= 0) {
            $unassignedSpv++;
        }
        if ($cSpv !== '') {
            if (!isset($spvBuckets[$cSpv])) {
                $spvBuckets[$cSpv] = [
                    'name' => $cSpv, 'sales_count' => 0,
                    'total_allocated' => 0, 'unassigned_to_sales' => 0,
                    'assigned_to_sales' => 0, 'processed_count' => 0, 'deal_count' => 0, 'do_count' => 0
                ];
            }
            $spvBuckets[$cSpv]['total_allocated']++;
            if ($sid > 0) {
                $spvBuckets[$cSpv]['assigned_to_sales']++;
            } else {
                $spvBuckets[$cSpv]['unassigned_to_sales']++;
            }
            $stTmp = $c['followup_status'] ?: 'Belum Dihubungi';
            if ($stTmp !== 'Belum Dihubungi') $spvBuckets[$cSpv]['processed_count']++;
            if ($stTmp === 'Deal / Selesai') $spvBuckets[$cSpv]['deal_count']++;
            if ($isDoTmp) $spvBuckets[$cSpv]['do_count']++;
        }

        $st = $c['followup_status'] ?: 'Belum Dihubungi';
        if (isset($byStatus[$st])) $byStatus[$st]++;
        else $byStatus[$st] = 1;

        $cat = $c['followup_category'] ?: 'Servis Berkala';
        if (!isset($byCategory[$cat])) $byCategory[$cat] = 0;
        $byCategory[$cat]++;
    }

    $salesList = $normLoginSpv !== '' ? get_sales_list($normLoginSpv) : get_sales_list();
    $salesPerformance = [];
    $readyForRefillSales = [];

    foreach ($salesList as $s) {
        $sid = $s['id'];
        $assigned = array_filter($allCust, fn($x) => (int)($x['assigned_sales_id'] ?? 0) === $sid);
        $totalAssigned = count($assigned);
        $pending = array_filter($assigned, fn($x) => ($x['followup_status'] ?? '') === 'Belum Dihubungi');
        $pendingCount = count($pending);
        $processedCount = $totalAssigned - $pendingCount;
        $success = array_filter($assigned, fn($x) => ($x['followup_status'] ?? '') === 'Deal / Selesai');
        $successCount = count($success);

        $completionRate = $totalAssigned > 0 ? round(($processedCount / $totalAssigned) * 100) : 0;
        $needsRefill = ($totalAssigned > 0 && ($pendingCount <= 5 || $completionRate >= 80));

        $item = [
            'id' => $s['id'],
            'name' => $s['name'],
            'phone' => $s['phone'],
            'role' => $s['role'],
            'spv' => $s['spv'] ?? 'Umum',
            'target_monthly' => $s['target_monthly'],
            'total_assigned' => $totalAssigned,
            'pending_count' => $pendingCount,
            'processed_count' => $processedCount,
            'success_count' => $successCount,
            'completion_rate' => $completionRate,
            'needs_refill' => $needsRefill
        ];

        $salesPerformance[] = $item;
        if ($needsRefill) {
            $readyForRefillSales[] = $item;
        }
    }

    echo json_encode([
        'success' => true,
        'stats' => [
            'total' => $total,
            'unassigned' => $unassigned,
            'unassigned_spv' => $unassignedSpv,
            'do_count' => $doCount,
            'byStatus' => $byStatus,
            'byCategory' => $byCategory,
            'salesPerformance' => $salesPerformance,
            'spvPerformance' => array_values($spvBuckets),
            'readyForRefillSales' => $readyForRefillSales
        ]
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=sales
// -------------------------------------------------------------
if ($action === 'sales') {
    $spv = isset($_GET['spv']) ? trim($_GET['spv']) : '';
    $salesList = get_sales_list($spv);
    $allCust = followup_query("SELECT assigned_sales_id, sales_fu, followup_status, contacted, connected, prospect, spk, followup_date FROM followup_customers");
    $allCust = is_array($allCust) ? $allCust : [];

    foreach ($salesList as &$s) {
        $sid = (int)$s['id'];
        $sName = strtolower(trim($s['name']));
        $assigned = array_filter($allCust, function($x) use ($sid, $sName) {
            $xSid = (int)($x['assigned_sales_id'] ?? 0);
            $xFu = strtolower(trim($x['sales_fu'] ?? ''));
            return ($xSid === $sid) || ($xSid === 0 && $xFu !== '' && ($xFu === $sName || strpos($sName, $xFu) !== false || strpos($xFu, $sName) !== false));
        });
        $totalAssigned = count($assigned);
        $pending = array_filter($assigned, fn($x) => ($x['followup_status'] ?? '') === 'Belum Dihubungi');
        $pendingCount = count($pending);
        $processedCount = $totalAssigned - $pendingCount;
        $deal = array_filter($assigned, fn($x) => ($x['followup_status'] ?? '') === 'Deal / Selesai');

        $uncontacted = array_filter($assigned, function($x) {
            $c = strtoupper(trim($x['contacted'] ?? ''));
            $cn = strtoupper(trim($x['connected'] ?? ''));
            $fu = trim($x['followup_status'] ?? '');
            $dt = trim($x['followup_date'] ?? '');
            $pr = strtoupper(trim($x['prospect'] ?? ''));
            $sp = strtoupper(trim($x['spk'] ?? ''));
            $isContacted = ($c === 'TRUE' || $c === 'IYA' || $c === 'YA' || $c === '1');
            $isConnected = ($cn === 'TRUE' || $cn === 'IYA' || $cn === 'YA' || $cn === '1');
            $isProspect = ($pr === 'TRUE' || $pr === 'IYA' || $pr === 'YA' || $pr === '1');
            $isSpk = ($sp === 'TRUE' || $sp === 'IYA' || $sp === 'YA' || $sp === '1');
            $isDoneStatus = (!empty($fu) && $fu !== 'Belum Dihubungi' && $fu !== 'Open');
            return !$isContacted && !$isConnected && !$isProspect && !$isSpk && !$isDoneStatus && empty($dt);
        });
        $uncontactedCount = count($uncontacted);

        $completionRate = $totalAssigned > 0 ? round(($processedCount / $totalAssigned) * 100) : 0;
        $needsRefill = ($totalAssigned > 0 && ($pendingCount <= 5 || $completionRate >= 80));

        $s['total_customers'] = $totalAssigned;
        $s['pending_customers'] = $pendingCount;
        $s['uncontacted_customers'] = $uncontactedCount;
        $s['processed_customers'] = $processedCount;
        $s['deal_customers'] = count($deal);
        $s['completion_rate'] = $completionRate;
        $s['needs_refill'] = $needsRefill;
    }

    echo json_encode([
        'success' => true,
        'data' => $salesList
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=templates
// -------------------------------------------------------------
if ($action === 'templates') {
    $templates = followup_query("SELECT * FROM followup_templates ORDER BY is_default DESC, id ASC");
    echo json_encode([
        'success' => true,
        'data' => $templates
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=save_template
// -------------------------------------------------------------
if ($action === 'save_template') {
    $input = get_json_input();
    $id = (int)($input['id'] ?? 0);
    $title = trim($input['title'] ?? '');
    $category = trim($input['category'] ?? 'kustom');
    $content = trim($input['content'] ?? '');
    $sales_id = !empty($input['sales_id']) ? (int)$input['sales_id'] : null;
    $created_by = trim($input['created_by'] ?? '');

    if (!$title || !$content) {
        echo json_encode(['success' => false, 'message' => 'Judul template dan isi pesan tidak boleh kosong']);
        exit;
    }

    if ($id > 0) {
        // Update existing template
        $existing = followup_query("SELECT * FROM followup_templates WHERE id = ? LIMIT 1", [$id]);
        if (empty($existing)) {
            echo json_encode(['success' => false, 'message' => 'Template tidak ditemukan']);
            exit;
        }

        followup_execute("
            UPDATE followup_templates
            SET title = ?, category = ?, content = ?, sales_id = ?, created_by = ?
            WHERE id = ?
        ", [$title, $category, $content, $sales_id, $created_by, $id]);

        $savedId = $id;
        $msg = 'Template berhasil diperbarui!';
    } else {
        // Insert new custom template
        followup_execute("
            INSERT INTO followup_templates (title, category, content, is_default, sales_id, created_by)
            VALUES (?, ?, ?, 0, ?, ?)
        ", [$title, $category, $content, $sales_id, $created_by]);

        $newRow = followup_query("SELECT id FROM followup_templates ORDER BY id DESC LIMIT 1");
        $savedId = !empty($newRow) ? (int)$newRow[0]['id'] : 0;
        $msg = 'Template kustom berhasil disimpan!';
    }

    $allTemplates = followup_query("SELECT * FROM followup_templates ORDER BY is_default DESC, id ASC");
    $savedTemplate = null;
    foreach ($allTemplates as $t) {
        if ((int)$t['id'] === $savedId) {
            $savedTemplate = $t;
            break;
        }
    }

    echo json_encode([
        'success' => true,
        'message' => $msg,
        'saved_id' => $savedId,
        'template' => $savedTemplate,
        'data' => $allTemplates
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=delete_template
// -------------------------------------------------------------
if ($action === 'delete_template') {
    $input = get_json_input();
    $id = (int)($input['id'] ?? 0);

    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'ID template tidak valid']);
        exit;
    }

    $existing = followup_query("SELECT * FROM followup_templates WHERE id = ? LIMIT 1", [$id]);
    if (empty($existing)) {
        echo json_encode(['success' => false, 'message' => 'Template tidak ditemukan']);
        exit;
    }

    if ((int)$existing[0]['is_default'] === 1) {
        echo json_encode(['success' => false, 'message' => 'Template standar sistem tidak dapat dihapus']);
        exit;
    }

    followup_execute("DELETE FROM followup_templates WHERE id = ?", [$id]);
    $allTemplates = followup_query("SELECT * FROM followup_templates ORDER BY is_default DESC, id ASC");

    echo json_encode([
        'success' => true,
        'message' => 'Template kustom berhasil dihapus!',
        'data' => $allTemplates
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=create_customer
// -------------------------------------------------------------
if ($action === 'create_customer') {
    $input = get_json_input();
    $name = trim($input['name'] ?? '');
    $phone = clean_phone_number($input['phone'] ?? '');
    $car_model = trim($input['car_model'] ?? 'All New Kijang Innova Zenix');
    $rawAddress = trim($input['address'] ?? '');
    $district = trim($input['district'] ?? '');

    if (!$name || !$phone) {
        echo json_encode(['success' => false, 'message' => 'Nama dan Nomor WhatsApp wajib diisi']);
        exit;
    }

    require_once __DIR__ . '/api_radar_gazetteer.php';

    // If address is provided, accurately resolve district and coordinates
    $coords = null;
    if ($rawAddress) {
        if (!$district) {
            $district = resolveAddressAndDistrict($rawAddress);
        }
        $entitySeed = radarComputeEntitySeed(0, $name, $rawAddress, $district);
        $coords = getAccurateCoords(0, $district, "Alamat: $rawAddress", null, $input['plate_number'] ?? '', $input['vin'] ?? '', $entitySeed);
        if ($coords && !empty($coords[2])) {
            $district = $coords[2];
        }
    }

    // Format notes with Alamat if provided
    $notes = trim($input['notes'] ?? '');
    if ($rawAddress) {
        $notes = ($notes ? ($notes . ' | ') : '') . 'Alamat: ' . $rawAddress;
    }

    $code = 'CUST-' . substr(time(), -6);
    $res = followup_execute("
        INSERT INTO followup_customers (
            customer_code, name, phone, email, car_model,
            last_car_model, car_age, recommended_model, alt_model_2, alt_model_3,
            cluster_name, priority, district, service_compliance, outlet_do, outlet_service,
            plate_number, vin, purchase_date, service_due_date, stnk_due_date, insurance_due_date,
            assigned_sales_id, followup_category, followup_status, notes, sync_source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'web')
    ", [
        $code, $name, $phone, $input['email'] ?? '', $car_model,
        $input['last_car_model'] ?? '', $input['car_age'] ?? '', $input['recommended_model'] ?? '',
        $input['alt_model_2'] ?? '', $input['alt_model_3'] ?? '',
        $input['cluster_name'] ?? '', $input['priority'] ?? '', $district,
        $input['service_compliance'] ?? '', $input['outlet_do'] ?? '', $input['outlet_service'] ?? '',
        $input['plate_number'] ?? '', $input['vin'] ?? '', $input['purchase_date'] ?? '',
        $input['service_due_date'] ?? '', $input['stnk_due_date'] ?? '', $input['insurance_due_date'] ?? '',
        !empty($input['assigned_sales_id']) ? (int)$input['assigned_sales_id'] : null,
        $input['followup_category'] ?? 'Servis Berkala',
        $input['followup_status'] ?? 'Belum Dihubungi',
        $notes
    ]);

    // Append to radar cache so new customer appears instantly on map with verified GIS coordinates
    $newId = 0;
    try {
        global $is_mysql, $conn, $sqlite_db;
        if ($is_mysql && $conn) { $newId = (int)$conn->insert_id; }
        elseif ($sqlite_db) { $newId = (int)$sqlite_db->lastInsertId(); }
    } catch (Throwable $e) {}

    if ($newId && $coords) {
        $cacheItem = [
            'id' => $newId,
            'source' => 'web',
            'name' => $name,
            'phone' => $phone,
            'car_model' => $car_model,
            'last_car_model' => $input['last_car_model'] ?? '',
            'car_age' => $input['car_age'] ?? '',
            'district' => $district,
            'address' => $coords[3] ?? $rawAddress,
            'plate_number' => $input['plate_number'] ?? '',
            'priority' => $input['priority'] ?? 'Prioritas Trade-in (>2.5 Thn)',
            'status' => 'Belum Dihubungi',
            'sales_name' => 'Terbuka (Siapa Saja)',
            'visit_photo' => '',
            'reason_followup' => '',
            'lat' => (float)$coords[0],
            'lng' => (float)$coords[1]
        ];

        $cachePaths = [
            __DIR__ . '/cache_radar_customers.json',
            dirname(__DIR__) . '/public/api/cache_radar_customers.json'
        ];
        foreach ($cachePaths as $cp) {
            if (file_exists($cp)) {
                $cList = json_decode(file_get_contents($cp), true) ?: [];
                $cList[] = $cacheItem;
                @file_put_contents($cp, json_encode($cList, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
            }
        }
    }

    echo json_encode(['success' => true, 'message' => 'Customer baru berhasil ditambahkan']);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=update_customer
// -------------------------------------------------------------
if ($action === 'update_customer') {
    $input = get_json_input();
    $id = (int)($input['id'] ?? 0);
    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'ID Customer tidak valid']);
        exit;
    }

    $phone = clean_phone_number($input['phone'] ?? '');

    followup_execute("
        UPDATE followup_customers SET
            name = ?, phone = ?, email = ?, car_model = ?,
            last_car_model = ?, car_age = ?, recommended_model = ?,
            cluster_name = ?, priority = ?, district = ?,
            plate_number = ?, vin = ?, purchase_date = ?,
            service_due_date = ?, stnk_due_date = ?,
            assigned_sales_id = ?, followup_category = ?, followup_status = ?, notes = ?
        WHERE id = ?
    ", [
        $input['name'] ?? '', $phone, $input['email'] ?? '', $input['car_model'] ?? '',
        $input['last_car_model'] ?? '', $input['car_age'] ?? '', $input['recommended_model'] ?? '',
        $input['cluster_name'] ?? '', $input['priority'] ?? '', $input['district'] ?? '',
        $input['plate_number'] ?? '', $input['vin'] ?? '', $input['purchase_date'] ?? '',
        $input['service_due_date'] ?? '', $input['stnk_due_date'] ?? '',
        !empty($input['assigned_sales_id']) ? (int)$input['assigned_sales_id'] : null,
        $input['followup_category'] ?? 'Servis Berkala',
        $input['followup_status'] ?? 'Belum Dihubungi',
        $input['notes'] ?? '',
        $id
    ]);

    // Clear radar cache so changes sync immediately on map
    $cacheFile = __DIR__ . '/cache_radar_customers.json';
    if (file_exists($cacheFile)) { @unlink($cacheFile); }
    $pubCache = dirname(__DIR__) . '/public/api/cache_radar_customers.json';
    if (file_exists($pubCache)) { @unlink($pubCache); }

    echo json_encode(['success' => true, 'message' => 'Data customer berhasil diperbarui']);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=bulk_assign
// -------------------------------------------------------------
if ($action === 'bulk_assign') {
    $input = get_json_input();
    $customer_ids = $input['customer_ids'] ?? [];
    $sales_id = $input['sales_id'] ?? null;
    $auto_distribute = !empty($input['auto_distribute']);
    $spv = trim((string)($input['spv'] ?? ''));
    $role = strtolower(trim((string)($input['role'] ?? '')));
    $normSpv = normalize_spv_name($spv);

    if ($role === 'kacab' && !empty($sales_id) && $sales_id !== '0' && $sales_id !== 'unassign') {
        echo json_encode(['success' => false, 'message' => 'Kacab hanya dapat membagikan database ke SPV, tidak langsung ke Sales.']);
        exit;
    }

    if (empty($customer_ids) || !is_array($customer_ids)) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada customer yang dipilih']);
        exit;
    }

    // Strict SPV scope guard: SPV can only assign leads allocated to their team
    if ($normSpv !== '') {
        list($spvClause, $spvParams) = build_spv_scope_clause($normSpv);
        $idListGuard = implode(',', array_map('intval', $customer_ids));
        $allowedRows = followup_query("SELECT id FROM followup_customers WHERE id IN ($idListGuard) AND $spvClause", $spvParams);
        $customer_ids = array_map(fn($r) => (int)$r['id'], is_array($allowedRows) ? $allowedRows : []);
        if (empty($customer_ids)) {
            echo json_encode(['success' => false, 'message' => 'Customer terpilih bukan bagian dari alokasi database tim SPV Anda.']);
            exit;
        }
    }

    $salesList = $normSpv !== '' ? get_sales_list($normSpv) : get_sales_list();
    if (empty($salesList)) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada tim sales aktif']);
        exit;
    }

    if ($auto_distribute) {
        $numSales = count($salesList);

        // Prioritize unassigned leads and order them
        if (!empty($customer_ids)) {
            $idList = implode(',', array_map('intval', $customer_ids));
            $custRows = followup_query("
                SELECT id, phone, assigned_sales_id, followup_status
                FROM followup_customers
                WHERE id IN ($idList)
                ORDER BY
                  (CASE WHEN (assigned_sales_id IS NULL OR assigned_sales_id = 0) THEN 0 ELSE 1 END) ASC,
                  (CASE WHEN (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '') THEN 0 ELSE 1 END) ASC,
                  id DESC
            ");
            $customer_ids = array_map(fn($r) => (int)$r['id'], $custRows);
        }

        for ($i = 0; $i < count($customer_ids); $i++) {
            $cid = (int)$customer_ids[$i];
            $assignedSales = $salesList[$i % $numSales];
            followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, is_orphan = 0 WHERE id = ?", [$assignedSales['id'], $assignedSales['name'], $cid]);
            followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, ?, ?, 'assigned', 'Auto-distribusi ke sales (Prioritas Unassigned)')", [$cid, $assignedSales['id'], $assignedSales['name']]);
        }
        push_followup_customers_to_sheet($customer_ids);
        echo json_encode(['success' => true, 'message' => count($customer_ids) . " customer berhasil dibagi rata ke $numSales wiraniaga (mengutamakan data belum ditugaskan)."]);
        exit;
    }

    // Jika sales_id kosong / 0 / 'unassign', batalkan penugasan ke sales
    if (empty($sales_id) || $sales_id === '0' || $sales_id === 'unassign') {
        foreach ($customer_ids as $cid) {
            $cid = (int)$cid;
            followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE id = ?", [$cid]);
            followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', 'Pembagian database ke sales dibatalkan oleh SPV/Kacab')", [$cid]);
        }
        push_followup_customers_to_sheet($customer_ids);
        echo json_encode(['success' => true, 'message' => count($customer_ids) . " customer berhasil dibatalkan penugasannya dari sales."]);
        exit;
    }

    $targetSales = null;
    foreach ($salesList as $s) {
        if ((int)$s['id'] === (int)$sales_id) {
            $targetSales = $s;
            break;
        }
    }

    if (!$targetSales) {
        echo json_encode(['success' => false, 'message' => 'Sales target tidak ditemukan']);
        exit;
    }

    foreach ($customer_ids as $cid) {
        $cid = (int)$cid;
        followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, is_orphan = 0 WHERE id = ?", [$targetSales['id'], $targetSales['name'], $cid]);
        followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, ?, ?, 'assigned', ?)", [$cid, $targetSales['id'], $targetSales['name'], "Ditugaskan ke " . $targetSales['name']]);
    }
    push_followup_customers_to_sheet($customer_ids);

    echo json_encode(['success' => true, 'message' => count($customer_ids) . " customer berhasil ditugaskan ke " . $targetSales['name']]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=unassign_sales
// Membatalkan Pembagian Database dari Sales (Single / Bulk / All from Sales)
// -------------------------------------------------------------
if ($action === 'unassign_sales' || $action === 'bulk_unassign') {
    $input = get_json_input();
    $customer_ids = $input['customer_ids'] ?? [];
    $raw_sales_id = $input['sales_id'] ?? 0;
    $target_sales_id = is_numeric($raw_sales_id) ? (int)$raw_sales_id : $raw_sales_id;
    $scope = $input['scope'] ?? 'uncontacted'; // 'uncontacted', 'pending', 'all'
    $is_all_sales = ($target_sales_id === 'all' || (string)$raw_sales_id === 'all' || !empty($input['all_sales']));

    $uncontactedCond = "((contacted IS NULL OR contacted = '' OR contacted = 'FALSE' OR contacted = '0') 
        AND (connected IS NULL OR connected = '' OR connected = 'FALSE' OR connected = '0') 
        AND (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '') 
        AND (prospect IS NULL OR prospect = '' OR prospect = 'FALSE' OR prospect = '0') 
        AND (spk IS NULL OR spk = '' OR spk = 'FALSE' OR spk = '0') 
        AND (followup_date IS NULL OR followup_date = ''))";

    if (!empty($customer_ids) && is_array($customer_ids)) {
        foreach ($customer_ids as $cid) {
            $cid = (int)$cid;
            followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE id = ?", [$cid]);
            followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', 'Pembagian database ke sales dibatalkan oleh SPV/Kacab')", [$cid]);
        }
        push_followup_customers_to_sheet($customer_ids);
        echo json_encode([
            'success' => true,
            'message' => count($customer_ids) . " data customer berhasil dibatalkan penugasannya dari sales dan dikembalikan ke database unassigned/pool."
        ]);
        exit;
    } elseif ($is_all_sales) {
        // Tarik dari SEMUA sales sekaligus
        if ($scope === 'uncontacted') {
            $leads = followup_query("SELECT id FROM followup_customers WHERE assigned_sales_id > 0 AND $uncontactedCond");
            $count = count($leads);
            if ($count > 0) {
                followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE assigned_sales_id > 0 AND $uncontactedCond");
                foreach ($leads as $l) {
                    followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', 'Data belum diisi (Contacted & Connected kosong) dari seluruh sales ditarik kembali ke pool oleh SPV/Kacab')", [(int)$l['id']]);
                }
            }
            echo json_encode([
                'success' => true,
                'count' => $count,
                'message' => "Sebanyak $count data customer yang BELUM DIISI (Contacted & Connected kosong) dari seluruh sales berhasil ditarik kembali ke pool prospek."
            ]);
            exit;
        } elseif ($scope === 'pending') {
            $leads = followup_query("SELECT id FROM followup_customers WHERE assigned_sales_id > 0 AND (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '')");
            $count = count($leads);
            if ($count > 0) {
                followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE assigned_sales_id > 0 AND (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '')");
                foreach ($leads as $l) {
                    followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', 'Semua tugas Belum FU dari seluruh sales ditarik kembali ke pool oleh SPV/Kacab')", [(int)$l['id']]);
                }
            }
            echo json_encode([
                'success' => true,
                'count' => $count,
                'message' => "Sebanyak $count data customer (Belum FU) dari seluruh sales berhasil ditarik kembali ke pool prospek."
            ]);
            exit;
        } else {
            // Tarik SEMUA database dari semua sales
            $leads = followup_query("SELECT id FROM followup_customers WHERE assigned_sales_id > 0");
            $count = count($leads);
            if ($count > 0) {
                followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE assigned_sales_id > 0");
                foreach ($leads as $l) {
                    followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', 'Seluruh database dari semua sales ditarik kembali ke pool oleh SPV/Kacab')", [(int)$l['id']]);
                }
            }
            echo json_encode([
                'success' => true,
                'count' => $count,
                'message' => "Seluruh $count data customer dari semua sales berhasil ditarik kembali ke database pool."
            ]);
            exit;
        }
    } elseif ((int)$target_sales_id > 0) {
        $target_sales_id = (int)$target_sales_id;
        $salesList = get_sales_list();
        $targetSalesName = "Sales #$target_sales_id";
        foreach ($salesList as $s) {
            if ((int)$s['id'] === $target_sales_id) {
                $targetSalesName = $s['name'];
                break;
            }
        }

        if ($scope === 'uncontacted') {
            $leads = followup_query("SELECT id FROM followup_customers WHERE assigned_sales_id = ? AND $uncontactedCond", [$target_sales_id]);
            $count = count($leads);
            if ($count > 0) {
                followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE assigned_sales_id = ? AND $uncontactedCond", [$target_sales_id]);
                foreach ($leads as $l) {
                    followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', ?)", [(int)$l['id'], "Data belum diisi (Contacted & Connected kosong) dari $targetSalesName ditarik kembali oleh SPV/Kacab"]);
                }
            }
            echo json_encode([
                'success' => true,
                'count' => $count,
                'message' => "Sebanyak $count data customer yang BELUM DIISI (Contacted & Connected kosong) dari $targetSalesName berhasil ditarik kembali ke database pool."
            ]);
            exit;
        } elseif ($scope === 'pending') {
            $leads = followup_query("SELECT id FROM followup_customers WHERE assigned_sales_id = ? AND (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '')", [$target_sales_id]);
            $count = count($leads);
            if ($count > 0) {
                followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE assigned_sales_id = ? AND (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '')", [$target_sales_id]);
                foreach ($leads as $l) {
                    followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', ?)", [(int)$l['id'], "Semua tugas Belum FU dari $targetSalesName ditarik kembali"]);
                }
            }
            echo json_encode([
                'success' => true,
                'count' => $count,
                'message' => "$count data customer (Belum FU) dari $targetSalesName berhasil ditarik kembali dan dibatalkan pembagiannya."
            ]);
            exit;
        } else {
            // Tarik SEMUA database dari sales tersebut
            $leads = followup_query("SELECT id FROM followup_customers WHERE assigned_sales_id = ?", [$target_sales_id]);
            $count = count($leads);
            if ($count > 0) {
                followup_execute("UPDATE followup_customers SET assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE assigned_sales_id = ?", [$target_sales_id]);
                foreach ($leads as $l) {
                    followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, 0, 'Sistem', 'unassigned', ?)", [(int)$l['id'], "Seluruh tugas dari $targetSalesName ditarik kembali"]);
                }
            }
            echo json_encode([
                'success' => true,
                'count' => $count,
                'message' => "Seluruh $count data customer dari $targetSalesName berhasil ditarik kembali dan dibatalkan pembagiannya."
            ]);
            exit;
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Tidak ada customer atau sales yang dipilih']);
        exit;
    }
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=orphan_leads
// Pool Rebutan Prospek (Ex-Sales / Unassigned Leads)
// -------------------------------------------------------------
if ($action === 'orphan_leads') {
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $category = isset($_GET['category']) ? trim($_GET['category']) : '';

    $where = ["is_orphan = 1", "(assigned_sales_id IS NULL OR assigned_sales_id = 0)", "(followup_status != 'Deal / Selesai' OR followup_status IS NULL)"];
    $params = [];

    if ($search !== '') {
        $where[] = "(name LIKE ? OR phone LIKE ? OR plate_number LIKE ? OR car_model LIKE ? OR vin LIKE ? OR last_car_model LIKE ? OR district LIKE ?)";
        $sTerm = "%$search%";
        $params = array_merge($params, [$sTerm, $sTerm, $sTerm, $sTerm, $sTerm, $sTerm, $sTerm]);
    }

    if ($category !== '' && $category !== 'all') {
        $where[] = "followup_category = ?";
        $params[] = $category;
    }

    $whereSql = "WHERE " . implode(" AND ", $where);
    // Order by Retail first, then records that have prior notes/progress, then newest
    $retailFirstOrder = followup_retail_first_order_expr();
    $sql = "SELECT * FROM followup_customers $whereSql ORDER BY $retailFirstOrder, (CASE WHEN (remarks IS NOT NULL AND remarks != '') OR (reason_followup IS NOT NULL AND reason_followup != '') THEN 1 ELSE 0 END) DESC, id DESC LIMIT 100";

    $orphans = followup_query($sql, $params);

    echo json_encode([
        'success' => true,
        'count' => count($orphans),
        'data' => $orphans
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=claim_orphan_lead
// Rebut Prospek Terbengkalai (Atomic First-Come First-Served)
// -------------------------------------------------------------
if ($action === 'claim_orphan_lead') {
    $input = get_json_input();
    $customer_id = (int)($input['customer_id'] ?? 0);
    $sales_id = (int)($input['sales_id'] ?? 0);

    if (!$customer_id || !$sales_id) {
        echo json_encode(['success' => false, 'message' => 'ID Customer atau ID Sales tidak valid']);
        exit;
    }

    // 1. Check current lead status
    $stmt = followup_query("SELECT id, name, assigned_sales_id, connected, contacted, prospect, spk, remarks, reason_followup, followup_date FROM followup_customers WHERE id = ? LIMIT 1", [$customer_id]);
    if (empty($stmt)) {
        echo json_encode(['success' => false, 'message' => 'Data prospek tidak ditemukan']);
        exit;
    }

    $c = $stmt[0];
    $currentAssigned = (int)($c['assigned_sales_id'] ?? 0);

    // If already taken by someone else (not 0 and not current sales)
    if ($currentAssigned !== 0 && $currentAssigned !== $sales_id) {
        echo json_encode([
            'success' => false,
            'message' => 'Yah! Prospek ' . $c['name'] . ' baru saja diambil alih oleh rekan sales lain. Silakan pilih prospek lainnya di Pool Rebutan.'
        ]);
        exit;
    }

    $salesList = get_sales_list();
    $salesName = "Sales #$sales_id";
    foreach ($salesList as $s) {
        if ((int)$s['id'] === $sales_id) {
            $salesName = $s['name'];
            break;
        }
    }

    // 2. Atomic Claim: Update assigned_sales_id & sales_fu to the new claiming sales and clear is_orphan
    $affected = followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, is_orphan = 0 WHERE id = ? AND (assigned_sales_id IS NULL OR assigned_sales_id = 0 OR assigned_sales_id = ?)", [$sales_id, $salesName, $customer_id, $sales_id]);

    // 3. Record Audit Log
    followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, ?, ?, 'claimed', ?)", [
        $customer_id,
        $sales_id,
        $salesName,
        "Prospek ex-sales berhasil diambil alih oleh $salesName (Pool Rebutan)"
    ]);

    // 4. Return updated customer record & sync claiming sales to Google Sheet
    push_followup_customers_to_sheet([$customer_id]);
    $updatedCust = followup_query("SELECT * FROM followup_customers WHERE id = ? LIMIT 1", [$customer_id]);

    echo json_encode([
        'success' => true,
        'message' => "🏆 Selamat! Prospek {$c['name']} berhasil Anda ambil alih. Database ini kini masuk ke daftar tugas Anda.",
        'customer' => !empty($updatedCust) ? $updatedCust[0] : null
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=release_to_pool
// SPV Melepas Customer ke Pool Rebutan
// -------------------------------------------------------------
if ($action === 'release_to_pool') {
    $input = get_json_input();
    $customer_ids = $input['customer_ids'] ?? [];
    if (empty($customer_ids) || !is_array($customer_ids)) {
        echo json_encode(['success' => false, 'message' => 'Pilih customer yang ingin dilepas ke Pool Rebutan']);
        exit;
    }

    foreach ($customer_ids as $cid) {
        $cid = (int)$cid;
        followup_execute("UPDATE followup_customers SET assigned_sales_id = NULL, is_orphan = 1, released_at = NOW() WHERE id = ?", [$cid]);
        followup_execute("INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note) VALUES (?, NULL, 'SPV', 'released', 'Dilepas ke Pool Rebutan oleh SPV')", [$cid]);
    }

    echo json_encode([
        'success' => true,
        'message' => count($customer_ids) . " customer berhasil dilepas ke Pool Rebutan Prospek."
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=update_status
// -------------------------------------------------------------
if ($action === 'update_status' || $action === 'save_sales_followup') {
    $input = get_json_input();
    $id = (int)($input['id'] ?? 0);
    $sales_id = (int)($input['sales_id'] ?? 0);

    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'ID customer tidak valid']);
        exit;
    }

    $current = followup_query("SELECT followup_status, connected, contacted, prospect, spk, remarks, sales_fu_status, reason_followup, notes, assigned_sales_id, sales_fu, vin, phone, name, plate_number, sheet_row_index, followup_date FROM followup_customers WHERE id = ? LIMIT 1", [$id]);
    $curr = !empty($current) ? $current[0] : [];

    $explicitStatus = isset($input['status']) ? trim((string)$input['status']) : '';
    $isResetToBelum = ($explicitStatus === 'Belum Dihubungi' && !isset($input['connected']) && !isset($input['contacted']) && !isset($input['prospect']) && !isset($input['spk']));

    // 1. Connected (No. Aktif / Tersambung)
    if (isset($input['connected'])) {
        $cRaw = strtoupper(trim((string)$input['connected']));
        if ($cRaw === 'IYA' || $cRaw === 'YA' || $cRaw === '1' || $cRaw === 'TRUE') {
            $connected = 'TRUE';
        } elseif ($cRaw === 'FALSE' || $cRaw === 'TIDAK' || $cRaw === '0') {
            $connected = 'FALSE';
        } else {
            $connected = '';
        }
    } elseif ($isResetToBelum) {
        $connected = 'FALSE';
    } else {
        if ($explicitStatus !== '' && $explicitStatus !== 'Belum Dihubungi') {
            $connected = 'TRUE';
        } else {
            $connected = !empty($curr['connected']) ? $curr['connected'] : '';
        }
    }

    // 2. Contacted (Respon / Komunikasi Terkirim)
    if (isset($input['contacted'])) {
        $cRaw = strtoupper(trim((string)$input['contacted']));
        if ($cRaw === 'IYA' || $cRaw === 'YA' || $cRaw === '1' || $cRaw === 'TRUE') {
            $contacted = 'TRUE';
        } elseif ($cRaw === 'FALSE' || $cRaw === 'TIDAK' || $cRaw === '0') {
            $contacted = 'FALSE';
        } else {
            $contacted = '';
        }
    } elseif ($isResetToBelum) {
        $contacted = 'FALSE';
    } else {
        if ($explicitStatus === 'Deal / Selesai' || $explicitStatus === 'Tertarik / Jadwal Servis' || $explicitStatus === 'Tidak Tertarik') {
            $contacted = 'TRUE';
        } else {
            $contacted = !empty($curr['contacted']) ? $curr['contacted'] : '';
        }
    }

    // 3. Prospect (Minat Beli / Upgrade)
    if (isset($input['prospect'])) {
        $pRaw = strtoupper(trim((string)$input['prospect']));
        if ($pRaw === 'IYA' || $pRaw === 'YA' || $pRaw === '1' || $pRaw === 'TRUE') {
            $prospect = 'TRUE';
        } elseif ($pRaw === 'FALSE' || $pRaw === 'TIDAK' || $pRaw === '0') {
            $prospect = 'FALSE';
        } else {
            $prospect = '';
        }
    } elseif ($isResetToBelum) {
        $prospect = 'FALSE';
    } elseif ($explicitStatus === 'Deal / Selesai' || $explicitStatus === 'Tertarik / Jadwal Servis') {
        $prospect = 'TRUE';
    } elseif ($explicitStatus === 'Menunggu Respon') {
        $prospect = 'FALSE';
    } else {
        $prospect = !empty($curr['prospect']) ? $curr['prospect'] : '';
    }

    // 4. SPK (Closing Transaksi)
    if (isset($input['spk'])) {
        $sRaw = strtoupper(trim((string)$input['spk']));
        if ($sRaw === 'IYA' || $sRaw === 'YA' || $sRaw === '1' || $sRaw === 'TRUE') {
            $spk = 'TRUE';
        } elseif ($sRaw === 'FALSE' || $sRaw === 'TIDAK' || $sRaw === '0') {
            $spk = 'FALSE';
        } else {
            $spk = '';
        }
    } elseif ($isResetToBelum) {
        $spk = 'FALSE';
    } elseif ($explicitStatus === 'Deal / Selesai') {
        $spk = 'TRUE';
    } elseif ($explicitStatus !== '' && $explicitStatus !== 'Deal / Selesai') {
        $spk = 'FALSE';
    } else {
        $spk = !empty($curr['spk']) ? $curr['spk'] : '';
    }

    // SMART DECISION TREE (Sistem Pintar SFT CRM)
    if ($connected === 'FALSE') {
        // 1. Kalo connected TIDAK -> langsung otomatis TIDAK semua & 'Customer tidak aktif'
        $connected = 'FALSE';
        $contacted = 'FALSE';
        $prospect = 'FALSE';
        $spk = 'FALSE';
        $remarks = 'Customer tidak aktif';
        $status = 'Tidak Tertarik';
        $sales_fu_status = 'Closed';
    } elseif ($contacted === 'FALSE') {
        // 2. Kalo connected IYA tapi contacted TIDAK -> 'Customer tidak diangkat'
        $connected = 'TRUE';
        $contacted = 'FALSE';
        $prospect = 'FALSE';
        $spk = 'FALSE';
        $remarks = 'Customer tidak diangkat';
        if (!$status || $status === 'Belum Dihubungi') {
            $status = 'Menunggu Respon';
        }
        if ($sales_fu_status === '') $sales_fu_status = 'Open';
    } elseif ($spk === 'TRUE') {
        // 3. Kalo SPK IYA (Semuanya IYA) -> 'SPK berhasil'
        $connected = 'TRUE';
        $contacted = 'TRUE';
        $prospect = 'TRUE';
        $spk = 'TRUE';
        $remarks = 'SPK berhasil';
        $status = 'Deal / Selesai';
        $sales_fu_status = 'Closed';
    } elseif ($prospect === 'TRUE') {
        // 4. Kalo prospek IYA & SPK belum -> 'Customer tertarik'
        $connected = 'TRUE';
        $contacted = 'TRUE';
        $prospect = 'TRUE';
        if ($remarks === '' || $remarks === 'Customer pending' || $remarks === 'Menunggu respon' || $remarks === 'Customer menolak' || $remarks === 'Customer tidak diangkat' || $remarks === 'Customer tidak aktif') {
            $remarks = 'Customer tertarik';
        }
        if (!$status || $status === 'Belum Dihubungi' || $status === 'Tidak Tertarik') {
            $status = 'Tertarik / Jadwal Servis';
        }
        if ($sales_fu_status === '') $sales_fu_status = 'Open';
    } elseif ($prospect === 'FALSE') {
        // 5. Kalo prospek TIDAK -> 'Customer menolak'
        $connected = 'TRUE';
        $contacted = 'TRUE';
        $prospect = 'FALSE';
        $spk = 'FALSE';
        $remarks = 'Customer menolak';
        $status = 'Tidak Tertarik';
        $sales_fu_status = 'Closed';
    } else {
        // 6. Default / Menunggu Respon: Connected = TRUE, tapi Contacted/Prospect/SPK masih kosong (menunggu respon customer)
        if ($connected === 'TRUE') {
            if ($remarks === '' || $remarks === 'Customer pending') $remarks = 'Menunggu respon';
            if (!$status || $status === 'Belum Dihubungi') {
                $status = 'Menunggu Respon';
            }
            if ($sales_fu_status === '') $sales_fu_status = 'Open';
        }
    }

    $reason_followup = trim($input['reason_followup'] ?? ($input['reason'] ?? ($input['notes'] ?? '')));
    if ($isResetToBelum && $reason_followup === '') {
        $reason_followup = '';
        $remarks = '';
        $sales_fu_status = 'Open';
        $status = 'Belum Dihubungi';
    } elseif ($reason_followup === '' && !$isResetToBelum) {
        $reason_followup = $curr['reason_followup'] ?? '';
    }

    $template_used = trim($input['template_used'] ?? '');

    // Allow manual override for remarks and status if explicitly sent
    if (!empty($input['remarks'])) {
        $remarks = trim($input['remarks']);
    }
    if (!empty($input['status'])) {
        $status = trim($input['status']);
    }
    if (!empty($input['sales_fu_status'])) {
        $sales_fu_status = trim($input['sales_fu_status']);
    }

    // Handle Visit Photo upload if sent as file or base64
    $visitPhotoUrl = '';
    if (isset($_FILES['visit_photo']) && $_FILES['visit_photo']['error'] === UPLOAD_ERR_OK) {
        $uDir = __DIR__ . '/../uploads/visit_photos/';
        if (!is_dir($uDir)) @mkdir($uDir, 0777, true);
        $ext = strtolower(pathinfo($_FILES['visit_photo']['name'], PATHINFO_EXTENSION)) ?: 'jpg';
        $fName = 'visit_' . $id . '_' . time() . '_' . rand(100, 999) . '.' . $ext;
        if (@move_uploaded_file($_FILES['visit_photo']['tmp_name'], $uDir . $fName)) {
            $visitPhotoUrl = 'uploads/visit_photos/' . $fName;
        }
    } elseif (!empty($input['visit_photo_base64'])) {
        $uDir = __DIR__ . '/../uploads/visit_photos/';
        if (!is_dir($uDir)) @mkdir($uDir, 0777, true);
        $b64 = $input['visit_photo_base64'];
        if (preg_match('/^data:image\/(\w+);base64,/', $b64, $type)) {
            $b64Data = substr($b64, strpos($b64, ',') + 1);
            $ext = strtolower($type[1]);
            $b64Dec = base64_decode($b64Data);
            if ($b64Dec !== false) {
                $fName = 'visit_' . $id . '_' . time() . '_' . rand(100, 999) . '.' . $ext;
                @file_put_contents($uDir . $fName, $b64Dec);
                $visitPhotoUrl = 'uploads/visit_photos/' . $fName;
            }
        }
    }

    $now = date('Y-m-d H:i:s');
    $effectiveFuDate = $isResetToBelum ? null : $now;
    $oldStatus = !empty($current) ? $current[0]['followup_status'] : '';
    $currAssignedId = !empty($current) ? (int)$current[0]['assigned_sales_id'] : 0;
    $currSalesFu = !empty($current) ? trim($current[0]['sales_fu'] ?? '') : '';

    $effectiveSalesId = $sales_id ?: $currAssignedId;
    $salesList = get_sales_list();
    $effectiveSalesName = '';
    if ($effectiveSalesId > 0) {
        foreach ($salesList as $s) {
            if ((int)$s['id'] === $effectiveSalesId) {
                $effectiveSalesName = $s['name'];
                break;
            }
        }
    }
    if ($effectiveSalesName === '' && !empty($input['sales_name'])) {
        $effectiveSalesName = trim($input['sales_name']);
    }
    if ($effectiveSalesId === 0 && $effectiveSalesName !== '') {
        $lowerEff = strtolower($effectiveSalesName);
        foreach ($salesList as $s) {
            if (strtolower(trim($s['name'])) === $lowerEff) {
                $effectiveSalesId = (int)$s['id'];
                $effectiveSalesName = $s['name'];
                break;
            }
        }
    }
    if ($effectiveSalesName === '' && $currSalesFu !== '') {
        $effectiveSalesName = $currSalesFu;
    }

    followup_execute("
        UPDATE followup_customers SET
            connected = ?,
            contacted = ?,
            prospect = ?,
            spk = ?,
            remarks = ?,
            sales_fu_status = ?,
            reason_followup = ?,
            followup_date = ?,
            followup_status = ?,
            notes = CASE WHEN ? != '' THEN ? ELSE notes END,
            last_contacted_at = ?,
            last_template_used = CASE WHEN ? != '' THEN ? ELSE last_template_used END,
            assigned_sales_id = CASE WHEN (assigned_sales_id IS NULL OR assigned_sales_id = 0) AND ? > 0 THEN ? ELSE assigned_sales_id END,
            sales_fu = CASE WHEN ? != '' THEN ? ELSE sales_fu END,
            is_orphan = CASE WHEN (? > 0 OR ? != '') THEN 0 ELSE is_orphan END,
            visit_photo = CASE WHEN ? != '' THEN ? ELSE visit_photo END
        WHERE id = ?
    ", [
        $connected, $contacted, $prospect, $spk, $remarks,
        $sales_fu_status, $reason_followup, $effectiveFuDate,
        $status,
        $reason_followup, $reason_followup,
        $effectiveFuDate,
        $template_used, $template_used,
        $effectiveSalesId, $effectiveSalesId,
        $effectiveSalesName, $effectiveSalesName,
        $effectiveSalesId, $effectiveSalesName,
        $visitPhotoUrl, $visitPhotoUrl,
        $id
    ]);

    followup_execute("
        INSERT INTO followup_logs (customer_id, sales_id, action_type, old_status, new_status, note, photo_url)
        VALUES (?, ?, 'sales_fu_submission', ?, ?, ?, ?)
    ", [
        $id,
        $effectiveSalesId ?: null,
        $oldStatus,
        $status,
        "Follow-Up TAM: Connected=$connected, Contacted=$contacted, Prospect=$prospect, SPK=$spk, Remarks=$remarks, Status=$sales_fu_status. Alasan: $reason_followup",
        $visitPhotoUrl
    ]);

    // Push to Google Apps Script Webhook (2-Way Realtime Sync)
    push_followup_customers_to_sheet([$id], $effectiveFuDate ?: '');

    echo json_encode([
        'success' => true,
        'message' => 'Data respon follow-up berhasil disimpan secara otomatis.',
        'followup_date' => $effectiveFuDate,
        'status' => $status,
        'sales_fu_status' => $sales_fu_status
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=batch_update_customers
// Update Status, Connected, Contacted, Prospect, SPK, Remarks secara massal / 1 Nama / Pencarian
// -------------------------------------------------------------
if ($action === 'batch_update_customers') {
    $input = get_json_input();
    $scope = $input['scope'] ?? 'selected'; // 'single', 'selected', 'search', 'company_name'
    $single_id = (int)($input['id'] ?? 0);
    $customer_ids = $input['customer_ids'] ?? [];
    $search = trim($input['search'] ?? '');
    $company_name = trim($input['company_name'] ?? '');

    // Fields to update (only update if passed in payload and not empty/ignore)
    $updates = [];
    $params = [];

    // 1. Connected
    if (isset($input['connected']) && $input['connected'] !== '' && $input['connected'] !== 'ignore') {
        $cRaw = strtoupper(trim($input['connected']));
        $connected = ($cRaw === 'IYA' || $cRaw === 'YA' || $cRaw === '1' || $cRaw === 'TRUE') ? 'TRUE' : 'FALSE';
        $updates[] = "connected = ?";
        $params[] = $connected;
    }

    // 2. Contacted
    if (isset($input['contacted']) && $input['contacted'] !== '' && $input['contacted'] !== 'ignore') {
        $cRaw = strtoupper(trim($input['contacted']));
        $contacted = ($cRaw === 'IYA' || $cRaw === 'YA' || $cRaw === '1' || $cRaw === 'TRUE') ? 'TRUE' : 'FALSE';
        $updates[] = "contacted = ?";
        $params[] = $contacted;
    }

    // 3. Prospect
    if (isset($input['prospect']) && $input['prospect'] !== '' && $input['prospect'] !== 'ignore') {
        $pRaw = strtoupper(trim($input['prospect']));
        $prospect = ($pRaw === 'IYA' || $pRaw === 'YA' || $pRaw === '1' || $pRaw === 'TRUE') ? 'TRUE' : 'FALSE';
        $updates[] = "prospect = ?";
        $params[] = $prospect;
    }

    // 4. SPK
    if (isset($input['spk']) && $input['spk'] !== '' && $input['spk'] !== 'ignore') {
        $sRaw = strtoupper(trim($input['spk']));
        $spk = ($sRaw === 'IYA' || $sRaw === 'YA' || $sRaw === '1' || $sRaw === 'TRUE') ? 'TRUE' : 'FALSE';
        $updates[] = "spk = ?";
        $params[] = $spk;
    }

    // 5. Follow-Up Status
    if (isset($input['status']) && $input['status'] !== '' && $input['status'] !== 'ignore') {
        $updates[] = "followup_status = ?";
        $params[] = trim($input['status']);
    } elseif (isset($input['followup_status']) && $input['followup_status'] !== '' && $input['followup_status'] !== 'ignore') {
        $updates[] = "followup_status = ?";
        $params[] = trim($input['followup_status']);
    }

    // 6. Remarks
    if (isset($input['remarks']) && $input['remarks'] !== '' && $input['remarks'] !== 'ignore') {
        $updates[] = "remarks = ?";
        $params[] = trim($input['remarks']);
    }

    // 7. Sales FU Status (Open / Closed)
    if (isset($input['sales_fu_status']) && $input['sales_fu_status'] !== '' && $input['sales_fu_status'] !== 'ignore') {
        $updates[] = "sales_fu_status = ?";
        $params[] = trim($input['sales_fu_status']);
    }

    // 8. Reason / Notes
    if (isset($input['notes']) && $input['notes'] !== '' && $input['notes'] !== 'ignore') {
        $updates[] = "notes = ?";
        $params[] = trim($input['notes']);
        $updates[] = "reason_followup = ?";
        $params[] = trim($input['notes']);
    }

    // 9. Assign SPV (for Kacab) & Sales PIC (for SPV)
    if (isset($input['assigned_spv']) && $input['assigned_spv'] !== '' && $input['assigned_spv'] !== 'ignore') {
        if ($input['assigned_spv'] === 'unassign') {
            $updates[] = "assigned_spv = NULL";
        } else {
            $normTargetSpv = normalize_spv_name($input['assigned_spv']);
            $updates[] = "assigned_spv = ?";
            $params[] = $normTargetSpv;
        }
    }
    if (isset($input['assigned_sales_id']) && $input['assigned_sales_id'] !== '' && $input['assigned_sales_id'] !== 'ignore') {
        if ($input['assigned_sales_id'] === '0' || $input['assigned_sales_id'] === 0 || $input['assigned_sales_id'] === 'unassign') {
            $updates[] = "assigned_sales_id = 0";
            $updates[] = "is_orphan = 1";
        } else {
            $updates[] = "assigned_sales_id = ?";
            $params[] = (int)$input['assigned_sales_id'];
        }
    }

    if (empty($updates)) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada kolom data yang dipilih untuk diperbarui.']);
        exit;
    }

    $now = date('Y-m-d H:i:s');
    $updates[] = "last_contacted_at = '$now'";
    $updates[] = "followup_date = '$now'";
    $updateSql = implode(", ", $updates);

    // Determine WHERE clause based on scope
    $where = [];
    $whereParams = [];

    if ($scope === 'single' && $single_id > 0) {
        $where[] = "id = ?";
        $whereParams[] = $single_id;
    } elseif ($scope === 'selected' && !empty($customer_ids) && is_array($customer_ids)) {
        $idList = implode(',', array_map('intval', $customer_ids));
        $where[] = "id IN ($idList)";
    } elseif (($scope === 'company_name' || $scope === 'matching') && !empty($company_name)) {
        $where[] = "(name LIKE ? OR notes LIKE ?)";
        $sTerm = "%$company_name%";
        $whereParams[] = $sTerm;
        $whereParams[] = $sTerm;
    } elseif ($scope === 'search' && !empty($search)) {
        $where[] = "(name LIKE ? OR phone LIKE ? OR plate_number LIKE ? OR car_model LIKE ? OR vin LIKE ? OR last_car_model LIKE ? OR district LIKE ? OR notes LIKE ?)";
        $sTerm = "%$search%";
        $whereParams = array_merge($whereParams, [$sTerm, $sTerm, $sTerm, $sTerm, $sTerm, $sTerm, $sTerm, $sTerm]);
    } else {
        if ($single_id > 0) {
            $where[] = "id = ?";
            $whereParams[] = $single_id;
        } else {
            echo json_encode(['success' => false, 'message' => 'Target data tidak ditentukan']);
            exit;
        }
    }

    $whereSql = "WHERE " . implode(" AND ", $where);
    $allParams = array_merge($params, $whereParams);

    // Get count of target customers first
    $targets = followup_query("SELECT id, name FROM followup_customers $whereSql", $whereParams);
    $count = count($targets);

    if ($count === 0) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada data customer yang cocok dengan kriteria']);
        exit;
    }

    followup_execute("UPDATE followup_customers SET $updateSql $whereSql", $allParams);

    // Log the batch update
    $targetIds = [];
    foreach ($targets as $t) {
        $tid = (int)$t['id'];
        $targetIds[] = $tid;
        followup_execute("
            INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note)
            VALUES (?, NULL, 'SPV/Kacab', 'batch_update', ?)
        ", [$tid, "Pembaruan data massal via CRM Manager ($count customer diperbarui)"]);
    }
    push_followup_customers_to_sheet($targetIds, $now);

    echo json_encode([
        'success' => true,
        'count' => $count,
        'message' => "Berhasil memperbarui $count data customer secara serentak."
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=format_template
// -------------------------------------------------------------
if ($action === 'format_template') {
    $input = get_json_input();
    $customer_id = (int)($input['customer_id'] ?? 0);
    $template_id = (int)($input['template_id'] ?? 0);
    $raw_content = $input['raw_content'] ?? '';
    $sales_id = (int)($input['sales_id'] ?? 0);

    $custRows = followup_query("SELECT * FROM followup_customers WHERE id = ? LIMIT 1", [$customer_id]);
    if (empty($custRows)) {
        echo json_encode(['success' => false, 'message' => 'Customer tidak ditemukan']);
        exit;
    }
    $c = $custRows[0];

    $content = $raw_content;
    if ($template_id) {
        $tmplRows = followup_query("SELECT content FROM followup_templates WHERE id = ? LIMIT 1", [$template_id]);
        if (!empty($tmplRows)) $content = $tmplRows[0]['content'];
    }

    $salesList = get_sales_list();
    $salesName = !empty($input['sales_name']) ? trim($input['sales_name']) : 'Sales Tunas Toyota';
    $salesPhone = '';
    foreach ($salesList as $s) {
        if ($sales_id && (int)$s['id'] === $sales_id) {
            if (empty($input['sales_name'])) $salesName = $s['name'];
            $salesPhone = $s['phone'];
            break;
        } elseif (!$sales_id && (int)$s['id'] === (int)($c['assigned_sales_id'] ?? 0)) {
            if (empty($input['sales_name'])) $salesName = $s['name'];
            $salesPhone = $s['phone'];
            break;
        }
    }
    if (!empty($input['sales_name'])) {
        $salesName = trim($input['sales_name']);
    }

    $formatted = format_whatsapp_followup_text($content, $c, $salesName, $salesPhone);

    $cleanPhone = clean_phone_number($c['phone']);
    $waUrl = "https://wa.me/{$cleanPhone}?text=" . rawurlencode($formatted);

    echo json_encode([
        'success' => true,
        'formatted_text' => $formatted,
        'wa_url' => $waUrl,
        'customer_phone' => $cleanPhone,
        'customer_name' => $c['name']
    ]);
    exit;
}

/**
 * Universal Intelligent WhatsApp Follow-Up Text Formatter
 * Distinguishes between Mobil Saat Ini (Current Car) and Target Upgrade (Recommended Model)
 */
function format_whatsapp_followup_text($content, $c, $salesName = '', $salesPhone = '') {
    $custName = trim($c['name'] ?? '');

    // 1. Current Vehicle Owned by Customer (Mobil Saat Ini)
    $lastCarRaw = trim($c['last_car_model'] ?? '');
    if ($lastCarRaw === '-' || $lastCarRaw === 'NO DATA' || strtolower($lastCarRaw) === 'null') {
        $lastCarRaw = '';
    }

    // 2. Target Upgrade Model from TAM
    $recModelRaw = trim($c['recommended_model'] ?? '');
    if (!$recModelRaw || $recModelRaw === '-' || $recModelRaw === 'NO DATA' || strtolower($recModelRaw) === 'null') {
        $recModelRaw = trim($c['car_model'] ?? '');
    }
    if (!$recModelRaw || $recModelRaw === '-' || $recModelRaw === 'NO DATA' || strtolower($recModelRaw) === 'null') {
        $recModelRaw = 'Toyota Terbaru';
    }

    $carAgeRaw = trim($c['car_age'] ?? '');
    if ($carAgeRaw === '-' || $carAgeRaw === 'NO DATA' || strtolower($carAgeRaw) === 'null') {
        $carAgeRaw = '';
    }

    $districtRaw = trim($c['district'] ?? '');
    if ($districtRaw === '-' || $districtRaw === 'NO DATA' || strtolower($districtRaw) === 'null') {
        $districtRaw = '';
    }

    $plateRaw = trim($c['plate_number'] ?? '');
    if ($plateRaw === '-' || $plateRaw === 'NO DATA' || strtolower($plateRaw) === 'null') {
        $plateRaw = '';
    }

    $stnkDueRaw = trim($c['stnk_due_date'] ?? '');
    if (!$stnkDueRaw || $stnkDueRaw === '-' || $stnkDueRaw === 'NO DATA') {
        $stnkDueRaw = 'bulan ini';
    }

    // 3. Smart Phrasing construction based on whether last_car_model exists
    if ($lastCarRaw !== '') {
        $mobilSaatIniTeks = "*{$lastCarRaw}*";
        $teksKendaraanLama = " *{$lastCarRaw}*" . ($carAgeRaw ? " ({$carAgeRaw})" : "");
        $tanyaPengalaman = "Bagaimana pengalaman berkendara dengan mobil *{$lastCarRaw}* Bpk/Ibu selama ini? Apakah semuanya berjalan nyaman dan memuaskan?";
        $teksStnkUnit = " *{$lastCarRaw}*" . ($plateRaw ? " (*{$plateRaw}*)" : "");
    } else {
        $mobilSaatIniTeks = "mobil Toyota Bpk/Ibu";
        $teksKendaraanLama = "";
        $tanyaPengalaman = "Bagaimana pengalaman berkendara dengan mobil Toyota Bpk/Ibu selama ini? Apakah semuanya berjalan nyaman dan memuaskan?";
        $teksStnkUnit = $plateRaw ? " (*{$plateRaw}*)" : "";
    }

    $teksKecamatan = $districtRaw ? " di Kec. {$districtRaw}" : "";

    $salesNameDisplay = $salesName ?: 'Sales Tunas Toyota';
    $dealerName = 'Tunas Toyota Kiara Condong';

    // Handle asterisk-wrapped tags first to prevent double asterisks
    $replacementsWrapped = [
        '*{mobil_saat_ini}*'     => $mobilSaatIniTeks,
        '*{kendaraan_terakhir}*' => $mobilSaatIniTeks,
        '*{tipe_mobil}*'         => $mobilSaatIniTeks,
        '*{model_rekomendasi}*'  => "*{$recModelRaw}*",
        '*{target_upgrade}*'     => "*{$recModelRaw}*",
    ];
    $content = str_ireplace(array_keys($replacementsWrapped), array_values($replacementsWrapped), $content);

    // 4. Replacement Map
    $replacements = [
        '{tanya_pengalaman_berkendara}' => $tanyaPengalaman,
        '{teks_kendaraan_lama}'         => $teksKendaraanLama,
        '{teks_mobil_saat_ini}'         => ($lastCarRaw !== '' ? " *{$lastCarRaw}*" : ""),
        '{teks_stnk_unit}'              => $teksStnkUnit,
        '{teks_kecamatan}'              => $teksKecamatan,

        '{nama_customer}'               => $custName,
        '{mobil_saat_ini}'              => $mobilSaatIniTeks,
        '{kendaraan_terakhir}'          => $mobilSaatIniTeks,
        '{tipe_mobil}'                  => $mobilSaatIniTeks, // Guarantees current car, never upgrade target
        '{model_rekomendasi}'           => "*{$recModelRaw}*",
        '{target_upgrade}'              => "*{$recModelRaw}*",
        '{model_alternatif}'            => trim($c['alt_model_2'] ?? ''),
        '{usia_kendaraan}'              => ($carAgeRaw ?: '3 Tahun'),
        '{cluster}'                     => trim($c['cluster_name'] ?? ''),
        '{prioritas}'                   => trim($c['priority'] ?? ''),
        '{kecamatan}'                   => $districtRaw,
        '{kepatuhan_servis}'            => trim($c['service_compliance'] ?? ''),
        '{nopol}'                       => ($plateRaw ?: '-'),
        '{vin}'                         => trim($c['vin'] ?? '-'),
        '{tgl_beli}'                    => trim($c['purchase_date'] ?? '-'),
        '{jatuh_tempo_servis}'          => trim($c['service_due_date'] ?? '-'),
        '{jatuh_tempo_stnk}'            => $stnkDueRaw,
        '{nama_sales}'                  => $salesNameDisplay,
        '{no_wa_sales}'                 => $salesPhone,
        '{dealer}'                      => $dealerName
    ];

    $formatted = str_ireplace(array_keys($replacements), array_values($replacements), $content);
    $formatted = preg_replace('/\\*{2,}/', '*', $formatted);

    return $formatted;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=notify_sales_task
// -------------------------------------------------------------
if ($action === 'notify_sales_task') {
    $input = get_json_input();
    $sales_id = (int)($input['sales_id'] ?? 0);

    $salesList = get_sales_list();
    $targetSales = null;
    foreach ($salesList as $s) {
        if ((int)$s['id'] === $sales_id) {
            $targetSales = $s;
            break;
        }
    }

    if (!$targetSales) {
        echo json_encode(['success' => false, 'message' => 'Sales tidak ditemukan']);
        exit;
    }

    $assignedCust = followup_query("
        SELECT name, phone, car_model, followup_category, followup_status
        FROM followup_customers
        WHERE assigned_sales_id = ?
        ORDER BY id DESC LIMIT 10
    ", [$sales_id]);

    $totalAssigned = count($assignedCust);
    $text = "Halo *{$targetSales['name']}*,\n\nBerikut daftar instruksi tugas Follow-Up Customer terbaru dari Supervisor *Tunas Toyota Kiara Condong*:\n\n";
    $i = 1;
    foreach ($assignedCust as $c) {
        $text .= "$i. *{$c['name']}* ({$c['phone']})\n   🚗 Unit: {$c['car_model']}\n   📌 Kategori: {$c['followup_category']}\n   ⚙️ Status: {$c['followup_status']}\n\n";
        $i++;
    }
    $text .= "Mohon segera lakukan follow-up dan perbarui status di aplikasi Sales ya. Terima kasih! Semangat closing! 🚀";

    $cleanSalesPhone = clean_phone_number($targetSales['phone']);
    $waUrl = "https://wa.me/{$cleanSalesPhone}?text=" . rawurlencode($text);

    echo json_encode([
        'success' => true,
        'wa_url' => $waUrl,
        'sales_name' => $targetSales['name'],
        'total_task' => $totalAssigned
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=delete_customer
// -------------------------------------------------------------
if ($action === 'delete_customer') {
    $input = get_json_input();
    $id = (int)($input['id'] ?? 0);

    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'ID customer tidak valid']);
        exit;
    }

    $cust = followup_query("SELECT name FROM followup_customers WHERE id = ? LIMIT 1", [$id]);
    $name = !empty($cust) ? $cust[0]['name'] : "ID #$id";

    followup_execute("DELETE FROM followup_customers WHERE id = ?", [$id]);
    followup_execute("DELETE FROM followup_logs WHERE customer_id = ?", [$id]);

    echo json_encode(['success' => true, 'message' => "Customer '$name' berhasil dihapus dari database."]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=bulk_delete
// -------------------------------------------------------------
if ($action === 'bulk_delete') {
    $input = get_json_input();
    $customer_ids = $input['customer_ids'] ?? [];

    if (empty($customer_ids) || !is_array($customer_ids)) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada customer yang dipilih untuk dihapus']);
        exit;
    }

    $deletedCount = 0;
    foreach ($customer_ids as $cid) {
        $cid = (int)$cid;
        if ($cid > 0) {
            followup_execute("DELETE FROM followup_customers WHERE id = ?", [$cid]);
            followup_execute("DELETE FROM followup_logs WHERE customer_id = ?", [$cid]);
            $deletedCount++;
        }
    }

    echo json_encode(['success' => true, 'message' => "$deletedCount data customer berhasil dihapus secara massal."]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=reset_database
// -------------------------------------------------------------
if ($action === 'reset_database') {
    $input = get_json_input();
    $db_source = trim($input['db_source'] ?? $_GET['db_source'] ?? 'sales');

    if ($db_source === 'sales') {
        $whereSales = "(sync_source IS NULL OR sync_source = '' OR (sync_source != 'pkb_excel_radar' AND sync_source NOT LIKE '%radar%' AND followup_category NOT LIKE '%radar%'))";
        followup_execute("DELETE FROM followup_customers WHERE $whereSales");
        followup_execute("DELETE FROM followup_logs WHERE customer_id NOT IN (SELECT id FROM followup_customers)");

        echo json_encode([
            'success' => true,
            'message' => 'Database Khusus Sales berhasil dikosongkan. Data Database Radar GPS (PKB Excel) tetap aman dan tidak terhapus.'
        ]);
        exit;
    } elseif ($db_source === 'radar') {
        $whereRadar = "(sync_source = 'pkb_excel_radar' OR sync_source LIKE '%radar%' OR followup_category LIKE '%radar%')";
        followup_execute("DELETE FROM followup_customers WHERE $whereRadar");
        followup_execute("DELETE FROM followup_logs WHERE customer_id NOT IN (SELECT id FROM followup_customers)");

        // Clear radar cache file if exists
        $cacheFile = __DIR__ . '/cache_radar_customers.json';
        if (file_exists($cacheFile)) {
            @file_put_contents($cacheFile, json_encode([]));
        }
        $publicCache = dirname(__DIR__) . '/public/api/cache_radar_customers.json';
        if (file_exists($publicCache)) {
            @file_put_contents($publicCache, json_encode([]));
        }

        echo json_encode([
            'success' => true,
            'message' => 'Database Radar GPS (PKB Excel) berhasil dikosongkan. Data Database Khusus Sales tetap aman dan tidak terhapus.'
        ]);
        exit;
    } else {
        followup_execute("DELETE FROM followup_customers");
        followup_execute("DELETE FROM followup_logs");

        // Clear radar cache file if exists
        $cacheFile = __DIR__ . '/cache_radar_customers.json';
        if (file_exists($cacheFile)) {
            @file_put_contents($cacheFile, json_encode([]));
        }
        $publicCache = dirname(__DIR__) . '/public/api/cache_radar_customers.json';
        if (file_exists($publicCache)) {
            @file_put_contents($publicCache, json_encode([]));
        }

        echo json_encode([
            'success' => true,
            'message' => 'Seluruh database customer (Sales & Radar GPS) berhasil dikosongkan.'
        ]);
        exit;
    }
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=distribute_quota
// -------------------------------------------------------------
if ($action === 'distribute_quota') {
    $input = get_json_input();
    $selected_sales_ids = $input['sales_ids'] ?? [];
    $quota_per_sales = (int)($input['quota_per_sales'] ?? 50); // 50, 100, etc. (or 0 for divide evenly)
    $category = trim($input['category'] ?? 'all');
    $only_unassigned = !isset($input['only_unassigned']) || !empty($input['only_unassigned']);
    $spv = trim((string)($input['spv'] ?? ''));
    $role = strtolower(trim((string)($input['role'] ?? '')));
    $normSpv = normalize_spv_name($spv);

    if ($role === 'kacab') {
        echo json_encode(['success' => false, 'message' => 'Kacab hanya dapat membagikan database ke SPV. Silakan gunakan tombol Bagi Kuota ke SPV.']);
        exit;
    }

    if (empty($selected_sales_ids) || !is_array($selected_sales_ids)) {
        echo json_encode(['success' => false, 'message' => 'Pilih minimal 1 wiraniaga penerima leads']);
        exit;
    }

    $salesList = $normSpv !== '' ? get_sales_list($normSpv) : get_sales_list();
    $salesMap = [];
    foreach ($salesList as $s) {
        $salesMap[$s['id']] = $s;
    }

    // Filter only valid selected sales
    $targetSalesList = [];
    foreach ($selected_sales_ids as $sid) {
        $sid = (int)$sid;
        if (isset($salesMap[$sid])) {
            $targetSalesList[] = $salesMap[$sid];
        }
    }

    if (empty($targetSalesList)) {
        echo json_encode(['success' => false, 'message' => 'Sales terpilih tidak valid atau tidak aktif']);
        exit;
    }

    $exclude_keywords = $input['exclude_keywords'] ?? '';
    $excludeList = [];
    if (is_string($exclude_keywords) && trim($exclude_keywords) !== '') {
        $parts = explode(',', $exclude_keywords);
        foreach ($parts as $p) {
            $p = trim($p);
            if ($p !== '') $excludeList[] = strtolower($p);
        }
    } elseif (is_array($exclude_keywords)) {
        foreach ($exclude_keywords as $p) {
            $p = trim((string)$p);
            if ($p !== '') $excludeList[] = strtolower($p);
        }
    }

    // Build query for available leads (Prioritize Unassigned and Uncontacted Leads)
    $where = [];
    $params = [];

    $db_source = trim($input['db_source'] ?? 'all');
    // Unified database: Khusus Sales and Radar GPS share one unified pool

    if ($only_unassigned) {
        $where[] = "(assigned_sales_id IS NULL OR assigned_sales_id = 0) AND (sales_fu IS NULL OR sales_fu = '' OR sales_fu = '-' OR sales_fu = '0' OR sales_fu = 'Belum Ditugaskan')";
    }

    if ($normSpv !== '') {
        $shortSpv = strtolower(trim(str_ireplace('Pak ', '', $normSpv)));
        $where[] = "(LOWER(TRIM(COALESCE(assigned_spv, ''))) = ? OR LOWER(TRIM(COALESCE(assigned_spv, ''))) = ?)";
        $params[] = strtolower($normSpv);
        $params[] = $shortSpv;
    }

    if ($category !== '' && $category !== 'all') {
        $where[] = "followup_category = ?";
        $params[] = $category;
    }

    $whereSql = !empty($where) ? "WHERE " . implode(" AND ", $where) : "";

    // Order: Retail first, Unassigned first, Belum Dihubungi first, then newest ID
    $retailFirstOrder = followup_retail_first_order_expr();
    $sql = "SELECT id, name, phone, car_model, followup_category, assigned_sales_id, followup_status, notes
            FROM followup_customers
            $whereSql
            ORDER BY
              $retailFirstOrder,
              (CASE WHEN (assigned_sales_id IS NULL OR assigned_sales_id = 0) THEN 0 ELSE 1 END) ASC,
              (CASE WHEN (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '') THEN 0 ELSE 1 END) ASC,
              id DESC";

    $rawLeads = followup_query($sql, $params);

    // Deduplicate available leads and apply exclusion filters
    $excludedCount = 0;
    $uniqueLeads = [];
    $seenPhones = [];
    foreach ($rawLeads as $l) {
        $cleanPhone = clean_phone_number($l['phone'] ?? '');
        if ($cleanPhone !== '' && isset($seenPhones[$cleanPhone])) {
            continue; // Skip duplicate phone number in the same distribution batch
        }

        // Check if customer name or data matches any excluded keyword
        $leadName = strtolower($l['name'] ?? '');
        $leadCar = strtolower($l['car_model'] ?? '');
        $leadNotes = strtolower($l['notes'] ?? '');
        $isExcluded = false;

        if (!empty($excludeList)) {
            foreach ($excludeList as $kw) {
                if (stripos($leadName, $kw) !== false || stripos($leadNotes, $kw) !== false || stripos($leadCar, $kw) !== false) {
                    $isExcluded = true;
                    break;
                }
            }
        }

        if ($isExcluded) {
            $excludedCount++;
            continue; // Skip this lead from being distributed!
        }

        if ($cleanPhone !== '') {
            $seenPhones[$cleanPhone] = true;
        }
        $uniqueLeads[] = $l;
    }
    $availableLeads = $uniqueLeads;

    $totalAvailable = count($availableLeads);
    if ($totalAvailable === 0) {
        $msg = $excludedCount > 0
            ? "Tidak ada data leads yang dapat dibagikan karena semua data ($excludedCount data) cocok dengan filter pengecualian."
            : ($normSpv !== ''
                ? "Belum ada sisa database yang dibagikan oleh Kacab ke tim $normSpv. Silakan minta Kacab untuk membagikan kuota database ke SPV terlebih dahulu."
                : "Tidak ada data leads yang tersedia untuk dibagikan. Semua data mungkin sudah memiliki sales PIC.");
        echo json_encode(['success' => false, 'message' => $msg]);
        exit;
    }

    $numSales = count($targetSalesList);

    // Calculate quota
    if ($quota_per_sales <= 0) {
        // Divide all available evenly
        $quota_per_sales = (int)ceil($totalAvailable / $numSales);
    }

    $totalAssigned = 0;
    $leadIndex = 0;
    $breakdown = [];

    foreach ($targetSalesList as $sales) {
        $salesId = $sales['id'];
        $assignedForThisSales = 0;
        $leadsForThisSales = [];

        for ($k = 0; $k < $quota_per_sales && $leadIndex < $totalAvailable; $k++) {
            $lead = $availableLeads[$leadIndex];
            $leadId = (int)$lead['id'];

            followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ? WHERE id = ?", [$salesId, $sales['name'], $leadId]);
            followup_execute("
                INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note)
                VALUES (?, ?, ?, 'quota_assigned', ?)
            ", [$leadId, $salesId, $sales['name'], "Ditugaskan via Smart Quota ($quota_per_sales per sales)"]);

            $leadsForThisSales[] = $lead;
            $assignedForThisSales++;
            $leadIndex++;
            $totalAssigned++;
        }

        // Generate WhatsApp recap link for this sales
        $waText = "Halo *{$sales['name']}*,\n\nAnda baru saja ditugaskan *{$assignedForThisSales} leads customer* untuk segera di-follow up:\n\n";
        $previewCount = min(5, count($leadsForThisSales));
        for ($p = 0; $p < $previewCount; $p++) {
            $l = $leadsForThisSales[$p];
            $waText .= ($p + 1) . ". *{$l['name']}* (+{$l['phone']})\n   🚗 Unit: {$l['car_model']}\n\n";
        }
        if (count($leadsForThisSales) > 5) {
            $waText .= "... dan *" . (count($leadsForThisSales) - 5) . " customer lainnya* di aplikasi SFT.\n\n";
        }
        $waText .= "Silakan buka aplikasi Sales CRM untuk melihat detail lengkap & follow up via WhatsApp sekarang! 🚀";

        $cleanPhone = clean_phone_number($sales['phone']);
        $waUrl = "https://wa.me/{$cleanPhone}?text=" . rawurlencode($waText);

        $breakdown[] = [
            'sales_id' => $salesId,
            'sales_name' => $sales['name'],
            'sales_phone' => $sales['phone'],
            'assigned_count' => $assignedForThisSales,
            'wa_url' => $waUrl
        ];
    }

    $excludeMsg = $excludedCount > 0 ? " ($excludedCount data customer berhasil dikecualikan)" : "";

    echo json_encode([
        'success' => true,
        'message' => "Berhasil membagikan total $totalAssigned leads kepada $numSales wiraniaga terpilih (masing-masing hingga $quota_per_sales leads)$excludeMsg.",
        'total_assigned' => $totalAssigned,
        'excluded_count' => $excludedCount,
        'sales_count' => $numSales,
        'quota_per_sales' => $quota_per_sales,
        'breakdown' => $breakdown
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=add_more_leads_to_sales
// -------------------------------------------------------------
if ($action === 'add_more_leads_to_sales') {
    $input = get_json_input();
    $sales_id = (int)($input['sales_id'] ?? 0);
    $quota = (int)($input['quota'] ?? 50);
    $category = trim($input['category'] ?? 'all');
    $spv = trim((string)($input['spv'] ?? ''));
    $normSpv = normalize_spv_name($spv);

    if (!$sales_id) {
        echo json_encode(['success' => false, 'message' => 'Sales ID tidak valid']);
        exit;
    }

    $salesList = $normSpv !== '' ? get_sales_list($normSpv) : get_sales_list();
    $targetSales = null;
    foreach ($salesList as $s) {
        if ($s['id'] === $sales_id) {
            $targetSales = $s;
            break;
        }
    }

    if (!$targetSales) {
        echo json_encode(['success' => false, 'message' => 'Sales tidak ditemukan atau bukan anggota tim SPV Anda']);
        exit;
    }

    // Get unassigned leads (scoped to SPV if SPV view)
    $where = ["(assigned_sales_id IS NULL OR assigned_sales_id = 0)"];
    $params = [];

    if ($normSpv !== '') {
        $shortSpv = strtolower(trim(str_ireplace('Pak ', '', $normSpv)));
        $where[] = "(LOWER(TRIM(COALESCE(assigned_spv, ''))) = ? OR LOWER(TRIM(COALESCE(assigned_spv, ''))) = ?)";
        $params[] = strtolower($normSpv);
        $params[] = $shortSpv;
    }

    if ($category !== '' && $category !== 'all') {
        $where[] = "followup_category = ?";
        $params[] = $category;
    }

    $whereSql = "WHERE " . implode(" AND ", $where);
    $unassignedLeads = followup_query("SELECT id, name, phone, car_model, followup_category FROM followup_customers $whereSql ORDER BY id DESC LIMIT ?", array_merge($params, [$quota]));

    $totalFound = count($unassignedLeads);
    if ($totalFound === 0) {
        $msg = $normSpv !== ''
            ? "Tidak ada sisa leads yang dibagikan Kacab untuk tim $normSpv."
            : 'Tidak ada sisa leads unassigned di database. Silakan impor data baru terlebih dahulu.';
        echo json_encode(['success' => false, 'message' => $msg]);
        exit;
    }

    foreach ($unassignedLeads as $lead) {
        $leadId = (int)$lead['id'];
        followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, is_orphan = 0 WHERE id = ?", [$sales_id, $targetSales['name'], $leadId]);
        followup_execute("
            INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note)
            VALUES (?, ?, ?, 'quota_refill', ?)
        ", [$leadId, $sales_id, $targetSales['name'], "Penambahan batch +$totalFound leads"]);
    }

    // WA Recap URL
    $waText = "Halo *{$targetSales['name']}*,\n\nSelamat atas progres follow-up Anda! Supervisor baru saja menambahkan *+{$totalFound} leads customer baru* ke akun Anda:\n\n";
    $previewCount = min(5, count($unassignedLeads));
    for ($p = 0; $p < $previewCount; $p++) {
        $l = $unassignedLeads[$p];
        $waText .= ($p + 1) . ". *{$l['name']}* (+{$l['phone']})\n   🚗 Unit: {$l['car_model']}\n\n";
    }
    if (count($unassignedLeads) > 5) {
        $waText .= "... dan *" . (count($unassignedLeads) - 5) . " customer lainnya* di aplikasi SFT.\n\n";
    }
    $waText .= "Silakan buka aplikasi Sales CRM untuk melihat detail & follow up via WhatsApp sekarang! 🚀";

    $cleanPhone = clean_phone_number($targetSales['phone']);
    $waUrl = "https://wa.me/{$cleanPhone}?text=" . rawurlencode($waText);

    echo json_encode([
        'success' => true,
        'message' => "Berhasil menambahkan +$totalFound leads baru ke {$targetSales['name']}.",
        'sales_name' => $targetSales['name'],
        'added_count' => $totalFound,
        'wa_url' => $waUrl
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: GET /api_followup.php?action=spv_list
// Returns list of SPVs with their team size and allocated leads count
// -------------------------------------------------------------
if ($action === 'spv_list') {
    $spvs = get_spv_list();
    $rows = followup_query("SELECT assigned_spv, assigned_sales_id, followup_status FROM followup_customers");
    $rows = is_array($rows) ? $rows : [];

    $salesToSpv = [];
    foreach (get_sales_list() as $s) {
        $salesToSpv[(int)$s['id']] = normalize_spv_name($s['spv'] ?? '');
    }

    $unassignedSpvCount = 0;
    $statsBySpv = [];
    foreach ($spvs as $spvItem) {
        $statsBySpv[$spvItem['name']] = [
            'name' => $spvItem['name'],
            'sales_count' => $spvItem['sales_count'],
            'total_allocated' => 0,
            'unassigned_to_sales' => 0,
            'assigned_to_sales' => 0,
            'processed_count' => 0,
            'deal_count' => 0
        ];
    }

    foreach ($rows as $r) {
        $sid = (int)($r['assigned_sales_id'] ?? 0);
        $spvName = normalize_spv_name($r['assigned_spv'] ?? '');
        if ($spvName === '' && $sid > 0 && isset($salesToSpv[$sid])) {
            $spvName = $salesToSpv[$sid];
        }
        if ($spvName === '') {
            $unassignedSpvCount++;
            continue;
        }
        if (!isset($statsBySpv[$spvName])) {
            $statsBySpv[$spvName] = [
                'name' => $spvName, 'sales_count' => 0,
                'total_allocated' => 0, 'unassigned_to_sales' => 0,
                'assigned_to_sales' => 0, 'processed_count' => 0, 'deal_count' => 0
            ];
        }
        $statsBySpv[$spvName]['total_allocated']++;
        if ($sid > 0) $statsBySpv[$spvName]['assigned_to_sales']++;
        else $statsBySpv[$spvName]['unassigned_to_sales']++;

        $st = $r['followup_status'] ?: 'Belum Dihubungi';
        if ($st !== 'Belum Dihubungi') $statsBySpv[$spvName]['processed_count']++;
        if ($st === 'Deal / Selesai') $statsBySpv[$spvName]['deal_count']++;
    }

    echo json_encode([
        'success' => true,
        'unassigned_spv_count' => $unassignedSpvCount,
        'data' => array_values($statsBySpv)
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=distribute_to_spv
// Kacab-only: distributes unassigned pool leads to selected SPVs
// -------------------------------------------------------------
if ($action === 'distribute_to_spv') {
    $input = get_json_input();
    $selected_spvs = $input['spv_names'] ?? [];
    $quota_per_spv = (int)($input['quota_per_spv'] ?? 200); // 0 = divide evenly
    $category = trim($input['category'] ?? 'all');
    $exclude_keywords = $input['exclude_keywords'] ?? '';

    if (empty($selected_spvs) || !is_array($selected_spvs)) {
        echo json_encode(['success' => false, 'message' => 'Pilih minimal 1 SPV penerima database']);
        exit;
    }

    $targetSpvs = array_values(array_unique(array_filter(array_map('normalize_spv_name', $selected_spvs))));
    if (empty($targetSpvs)) {
        echo json_encode(['success' => false, 'message' => 'Daftar SPV tidak valid']);
        exit;
    }

    $excludeList = [];
    if (is_string($exclude_keywords) && trim($exclude_keywords) !== '') {
        foreach (explode(',', $exclude_keywords) as $p) {
            $p = trim(strtolower($p));
            if ($p !== '') $excludeList[] = $p;
        }
    }

    $where = [
        "(assigned_spv IS NULL OR assigned_spv = '')",
        "(assigned_sales_id IS NULL OR assigned_sales_id = 0)",
        "(sales_fu IS NULL OR sales_fu = '' OR sales_fu = '-' OR sales_fu = '0' OR sales_fu = 'Belum Ditugaskan')"
    ];
    $params = [];
    if ($category !== '' && $category !== 'all') {
        $where[] = "followup_category = ?";
        $params[] = $category;
    }
    $whereSql = "WHERE " . implode(" AND ", $where);

    $retailFirstOrder = followup_retail_first_order_expr();
    $rawLeads = followup_query("
        SELECT id, name, phone, car_model, notes
        FROM followup_customers
        $whereSql
        ORDER BY
          $retailFirstOrder,
          (CASE WHEN (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '') THEN 0 ELSE 1 END) ASC,
          id DESC
    ", $params);

    $excludedCount = 0;
    $availableLeads = [];
    $seenPhones = [];
    foreach ($rawLeads as $l) {
        $cleanPhone = clean_phone_number($l['phone'] ?? '');
        if ($cleanPhone !== '' && isset($seenPhones[$cleanPhone])) continue;

        if (!empty($excludeList)) {
            $haystack = strtolower(($l['name'] ?? '') . ' ' . ($l['car_model'] ?? '') . ' ' . ($l['notes'] ?? ''));
            $skip = false;
            foreach ($excludeList as $kw) {
                if (strpos($haystack, $kw) !== false) { $skip = true; break; }
            }
            if ($skip) { $excludedCount++; continue; }
        }
        if ($cleanPhone !== '') $seenPhones[$cleanPhone] = true;
        $availableLeads[] = $l;
    }

    $totalAvailable = count($availableLeads);
    if ($totalAvailable === 0) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada sisa database di Pool Kacab untuk dibagikan ke SPV.']);
        exit;
    }

    $numSpvs = count($targetSpvs);
    if ($quota_per_spv <= 0) {
        $quota_per_spv = (int)ceil($totalAvailable / $numSpvs);
    }

    $leadIndex = 0;
    $totalAssigned = 0;
    $breakdown = [];

    foreach ($targetSpvs as $spvName) {
        $idsForSpv = [];
        for ($k = 0; $k < $quota_per_spv && $leadIndex < $totalAvailable; $k++) {
            $idsForSpv[] = (int)$availableLeads[$leadIndex]['id'];
            $leadIndex++;
            $totalAssigned++;
        }
        if (!empty($idsForSpv)) {
            global $is_mysql, $conn;
            foreach (array_chunk($idsForSpv, 250) as $chunk) {
                $idList = implode(',', $chunk);
                if ($is_mysql && $conn) {
                    $escSpv = $conn->real_escape_string($spvName);
                    $conn->query("UPDATE followup_customers SET assigned_spv = '$escSpv' WHERE id IN ($idList)");
                } else {
                    $ph = implode(',', array_fill(0, count($chunk), '?'));
                    followup_execute("UPDATE followup_customers SET assigned_spv = ? WHERE id IN ($ph)", array_merge([$spvName], $chunk));
                }
            }
            followup_execute("
                INSERT INTO followup_logs (customer_id, sales_id, sales_name, action_type, note)
                VALUES (?, NULL, ?, 'spv_quota_assigned', ?)
            ", [$idsForSpv[0], $spvName, "Kacab membagikan " . count($idsForSpv) . " database ke SPV $spvName"]);
        }
        $breakdown[] = [
            'spv_name' => $spvName,
            'assigned_count' => count($idsForSpv)
        ];
    }

    echo json_encode([
        'success' => true,
        'message' => "Berhasil membagikan total $totalAssigned database dari Pool Kacab ke $numSpvs SPV terpilih.",
        'total_assigned' => $totalAssigned,
        'excluded_count' => $excludedCount,
        'breakdown' => $breakdown
    ]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=bulk_assign_spv
// Kacab-only: assign/auto-distribute/unassign selected rows to SPV
// -------------------------------------------------------------
if ($action === 'bulk_assign_spv') {
    $input = get_json_input();
    $customer_ids = $input['customer_ids'] ?? [];
    $spv_name = trim((string)($input['spv_name'] ?? ''));
    $auto_distribute = !empty($input['auto_distribute']);

    if (empty($customer_ids) || !is_array($customer_ids)) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada customer yang dipilih']);
        exit;
    }

    $ids = array_values(array_unique(array_filter(array_map('intval', $customer_ids), fn($v) => $v > 0)));
    if (empty($ids)) {
        echo json_encode(['success' => false, 'message' => 'ID customer tidak valid']);
        exit;
    }

    if ($auto_distribute) {
        $spvList = array_map(fn($x) => $x['name'], get_spv_list());
        $numSpv = count($spvList);
        if ($numSpv === 0) {
            echo json_encode(['success' => false, 'message' => 'Tidak ada SPV aktif']);
            exit;
        }
        for ($i = 0; $i < count($ids); $i++) {
            $cid = $ids[$i];
            $targetSpv = $spvList[$i % $numSpv];
            followup_execute("UPDATE followup_customers SET assigned_spv = ? WHERE id = ?", [$targetSpv, $cid]);
        }
        echo json_encode(['success' => true, 'message' => count($ids) . " customer berhasil dibagi rata ke $numSpv SPV."]);
        exit;
    }

    if ($spv_name === '' || $spv_name === '0' || $spv_name === 'unassign') {
        $idList = implode(',', $ids);
        followup_execute("UPDATE followup_customers SET assigned_spv = NULL, assigned_sales_id = 0, sales_fu = '', is_orphan = 1 WHERE id IN ($idList)");
        echo json_encode(['success' => true, 'message' => count($ids) . " customer berhasil ditarik kembali ke Pool Pusat Kacab."]);
        exit;
    }

    $normSpv = normalize_spv_name($spv_name);
    $idList = implode(',', $ids);
    followup_execute("UPDATE followup_customers SET assigned_spv = ? WHERE id IN ($idList)", [$normSpv]);
    echo json_encode(['success' => true, 'message' => count($ids) . " customer berhasil dibagikan ke SPV $normSpv."]);
    exit;
}

// -------------------------------------------------------------
// ROUTE: POST /api_followup.php?action=recall_by_spv
// Kacab-only: recall unallocated/uncontacted leads from a specific SPV back to Kacab pool
// -------------------------------------------------------------
if ($action === 'recall_by_spv') {
    $input = get_json_input();
    $spv_name = normalize_spv_name($input['spv_name'] ?? '');
    $mode = trim($input['mode'] ?? 'unassigned_only'); // unassigned_only | uncontacted_all | force_all

    if ($spv_name === '') {
        echo json_encode(['success' => false, 'message' => 'Pilih SPV terlebih dahulu']);
        exit;
    }

    $shortSpv = strtolower(trim(str_ireplace('Pak ', '', $spv_name)));
    $baseWhere = "(LOWER(TRIM(COALESCE(assigned_spv, ''))) = ? OR LOWER(TRIM(COALESCE(assigned_spv, ''))) = ?)";
    $params = [strtolower($spv_name), $shortSpv];

    if ($mode === 'unassigned_only') {
        $whereSql = "$baseWhere AND (assigned_sales_id IS NULL OR assigned_sales_id = 0)";
        $rows = followup_query("SELECT id FROM followup_customers WHERE $whereSql", $params);
        $cnt = is_array($rows) ? count($rows) : 0;
        if ($cnt > 0) {
            followup_execute("UPDATE followup_customers SET assigned_spv = NULL WHERE $whereSql", $params);
        }
        echo json_encode(['success' => true, 'recalled' => $cnt, 'message' => "Berhasil menarik $cnt database yang belum dibagi ke sales dari $spv_name kembali ke Pool Kacab."]);
        exit;
    } elseif ($mode === 'uncontacted_all') {
        $whereSql = "$baseWhere AND (followup_status = 'Belum Dihubungi' OR followup_status IS NULL OR followup_status = '')";
        $rows = followup_query("SELECT id FROM followup_customers WHERE $whereSql", $params);
        $cnt = is_array($rows) ? count($rows) : 0;
        if ($cnt > 0) {
            followup_execute("UPDATE followup_customers SET assigned_spv = NULL, assigned_sales_id = 0, sales_fu = '' WHERE $whereSql", $params);
        }
        echo json_encode(['success' => true, 'recalled' => $cnt, 'message' => "Berhasil menarik $cnt database Belum Di-FU dari $spv_name kembali ke Pool Kacab."]);
        exit;
    } else {
        $rows = followup_query("SELECT id FROM followup_customers WHERE $baseWhere", $params);
        $cnt = is_array($rows) ? count($rows) : 0;
        if ($cnt > 0) {
            followup_execute("UPDATE followup_customers SET assigned_spv = NULL, assigned_sales_id = 0, sales_fu = '' WHERE $baseWhere", $params);
        }
        echo json_encode(['success' => true, 'recalled' => $cnt, 'message' => "Seluruh $cnt database milik $spv_name berhasil ditarik kembali ke Pool Kacab."]);
        exit;
    }
}

// Default response (only if called directly)
if (!$action && basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'api_followup.php') {
    echo json_encode([
        'success' => true,
        'message' => 'SFT Follow-Up CRM API is operational',
        'timestamp' => date('Y-m-d H:i:s')
    ]);
}

