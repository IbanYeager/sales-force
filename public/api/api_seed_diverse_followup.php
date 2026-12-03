<?php
// api_seed_diverse_followup.php - Enrich unassigned pool leads with diverse per-sales follow-up results without touching SPK/DO
date_default_timezone_set('Asia/Jakarta');
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/api_followup_db.php';

function seed_normalize_spv($spv) {
    $raw = trim((string)$spv);
    if ($raw === '') return '';
    $lower = strtolower($raw);
    $clean = trim(preg_replace('/^(spv|supervisor|pak|bpk|bapak)\s+/i', '', $lower));
    if (strpos($clean, 'ryan') !== false) return 'Pak Ryan';
    if (strpos($clean, 'alvin') !== false) return 'Pak Alvin';
    if (strpos($clean, 'riva') !== false) return 'Pak Riva';
    return stripos($raw, 'pak ') === 0 ? ucwords($raw) : ('Pak ' . ucwords($clean ?: $raw));
}

try {
    $confirm = isset($_GET['confirm']) && $_GET['confirm'] === '1';

    $spkBeforeRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR all_spk > 0");
    $doBeforeRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE do_unit > 0 OR all_do > 0");
    $spkBefore = (int)($spkBeforeRow[0]['cnt'] ?? 0);
    $doBefore = (int)($doBeforeRow[0]['cnt'] ?? 0);

    // Fetch sales list from sales_accounts
    $salesRows = [];
    if ($is_mysql && $conn) {
        $res = $conn->query("SELECT id, nama_lengkap as name, nama_spv as spv FROM sales_accounts ORDER BY id ASC");
        if ($res) {
            while ($r = $res->fetch_assoc()) {
                $nm = trim((string)($r['name'] ?? ''));
                if ($nm === '' || strcasecmp($nm, 'Other') === 0) continue;
                $salesRows[] = [
                    'id' => (int)$r['id'],
                    'name' => $nm,
                    'spv' => seed_normalize_spv($r['spv'] ?? '')
                ];
            }
        }
    }

    if (empty($salesRows)) {
        echo json_encode(['success' => false, 'message' => 'Tidak ada data sales_accounts ditemukan.']);
        exit;
    }

    // Fetch strictly untouched, unassigned, non-SPK pool leads
    $poolRows = followup_query("
        SELECT id FROM followup_customers
        WHERE (assigned_sales_id IS NULL OR assigned_sales_id = 0)
          AND (sales_fu IS NULL OR TRIM(sales_fu) = '' OR sales_fu = '-' OR sales_fu = '0')
          AND (assigned_spv IS NULL OR TRIM(assigned_spv) = '')
          AND (followup_status IS NULL OR followup_status = '' OR followup_status = 'Belum Dihubungi')
          AND (spk IS NULL OR spk != 'TRUE')
          AND (do_unit IS NULL OR do_unit = 0)
          AND (all_spk IS NULL OR all_spk = 0)
        ORDER BY id ASC
        LIMIT 8500
    ");
    $poolIds = array_map(fn($r) => (int)$r['id'], is_array($poolRows) ? $poolRows : []);
    $totalPoolAvailable = count($poolIds);

    if ($totalPoolAvailable < 500) {
        echo json_encode([
            'success' => false,
            'message' => 'Pool database belum dibagi terlalu sedikit untuk distribusi tambahan.',
            'pool_available' => $totalPoolAvailable,
            'spk_before' => $spkBefore,
            'do_before' => $doBefore
        ]);
        exit;
    }

    // Deterministic shuffle so geographic/model mix spreads evenly
    mt_srand(20261203);
    for ($i = count($poolIds) - 1; $i > 0; $i--) {
        $j = mt_rand(0, $i);
        $tmp = $poolIds[$i];
        $poolIds[$i] = $poolIds[$j];
        $poolIds[$j] = $tmp;
    }

    // Varied quotas & FU rates per sales rep (distinct numbers so no two reps look identical)
    $quotaPalette = [
        48, 63, 79, 92, 107, 118, 134, 149, 166, 181,
        197, 214, 229, 246, 268, 287, 315, 342, 378, 55,
        72, 86, 101, 115, 127, 143, 158, 174, 191, 208,
        223, 239, 257, 276, 304, 329, 67, 81, 96, 111,
        124, 138, 152, 169, 185, 202, 219, 235, 252, 271,
        294, 319, 59, 75, 89, 104, 131
    ];
    $fuRatePalette = [0.64, 0.72, 0.81, 0.88, 0.59, 0.76, 0.84, 0.91, 0.68, 0.79, 0.86, 0.74, 0.62, 0.93];

    $plan = [];
    $cursor = 0;
    foreach ($salesRows as $idx => $s) {
        $q = $quotaPalette[$idx % count($quotaPalette)];
        // Add tiny unique deterministic offset (+/- 0..4) so counts stay varied
        $q = max(35, $q + (($idx * 3) % 7) - 2);
        if ($cursor + $q > $totalPoolAvailable) {
            $q = $totalPoolAvailable - $cursor;
        }
        if ($q <= 0) break;

        $slice = array_slice($poolIds, $cursor, $q);
        $cursor += $q;

        $fuRate = $fuRatePalette[$idx % count($fuRatePalette)];
        $fuCount = (int)round($q * $fuRate);
        $belumCount = $q - $fuCount;

        $plan[] = [
            'sales' => $s,
            'total_added' => $q,
            'fu_count' => $fuCount,
            'belum_count' => $belumCount,
            'ids' => $slice
        ];
    }

    if (!$confirm) {
        echo json_encode([
            'success' => true,
            'dry_run' => true,
            'spk_before' => $spkBefore,
            'do_before' => $doBefore,
            'pool_available' => $totalPoolAvailable,
            'planned_total_assign' => $cursor,
            'sales_planned' => array_map(fn($p) => [
                'id' => $p['sales']['id'],
                'name' => $p['sales']['name'],
                'spv' => $p['sales']['spv'],
                'total_added' => $p['total_added'],
                'fu_count' => $p['fu_count'],
                'belum_count' => $p['belum_count']
            ], $plan)
        ]);
        exit;
    }

    $batchUpdate = function($ids, $fields) {
        if (empty($ids)) return;
        $chunks = array_chunk($ids, 200);
        foreach ($chunks as $chunk) {
            $ph = implode(',', array_fill(0, count($chunk), '?'));
            $setParts = [];
            $params = [];
            foreach ($fields as $col => $val) {
                $setParts[] = "$col = ?";
                $params[] = $val;
            }
            foreach ($chunk as $idVal) {
                $params[] = (int)$idVal;
            }
            $sql = "UPDATE followup_customers SET " . implode(', ', $setParts) . " WHERE id IN ($ph) AND (spk IS NULL OR spk != 'TRUE') AND (do_unit IS NULL OR do_unit = 0) AND (all_spk IS NULL OR all_spk = 0)";
            followup_execute($sql, $params);
        }
    };

    $totalUpdated = 0;
    $datePool = [
        '2026-11-21 10:15:00', '2026-11-23 14:20:00', '2026-11-25 11:05:00',
        '2026-11-27 16:40:00', '2026-11-29 09:30:00', '2026-12-01 13:15:00',
        '2026-12-02 15:45:00', '2026-12-03 10:10:00'
    ];

    foreach ($plan as $idx => $p) {
        $s = $p['sales'];
        $ids = $p['ids'];
        $fuCount = $p['fu_count'];
        $fuIds = array_slice($ids, 0, $fuCount);
        $belumIds = array_slice($ids, $fuCount);
        $fuDate = $datePool[$idx % count($datePool)];

        // Split followed-up rows across realistic non-SPK outcomes:
        // ~22% Tertarik, ~38% Menunggu (2-way), ~12% Menunggu (tidak diangkat), ~28% Tidak Tertarik
        $cntTertarik = (int)round($fuCount * 0.22);
        $cntMenunggu2Way = (int)round($fuCount * 0.38);
        $cntMenungguNoAns = (int)round($fuCount * 0.12);
        $cntTidak = max(0, $fuCount - $cntTertarik - $cntMenunggu2Way - $cntMenungguNoAns);

        $off = 0;
        $tertarikIds = array_slice($fuIds, $off, $cntTertarik); $off += $cntTertarik;
        $menunggu2Ids = array_slice($fuIds, $off, $cntMenunggu2Way); $off += $cntMenunggu2Way;
        $menungguNoIds = array_slice($fuIds, $off, $cntMenungguNoAns); $off += $cntMenungguNoAns;
        $tidakIds = array_slice($fuIds, $off);

        $baseOwner = [
            'assigned_sales_id' => (int)$s['id'],
            'sales_fu' => $s['name'],
            'assigned_spv' => $s['spv'],
            'is_orphan' => 0
        ];

        $batchUpdate($tertarikIds, array_merge($baseOwner, [
            'followup_status' => 'Tertarik / Jadwal Servis',
            'connected' => 'TRUE',
            'contacted' => 'TRUE',
            'prospect' => 'TRUE',
            'spk' => 'FALSE',
            'remarks' => 'Customer tertarik',
            'sales_fu_status' => 'Open',
            'followup_date' => $fuDate,
            'last_contacted_at' => $fuDate
        ]));

        $batchUpdate($menunggu2Ids, array_merge($baseOwner, [
            'followup_status' => 'Menunggu Respon',
            'connected' => 'TRUE',
            'contacted' => 'TRUE',
            'prospect' => 'FALSE',
            'spk' => 'FALSE',
            'remarks' => 'Customer pending',
            'sales_fu_status' => 'Open',
            'followup_date' => $fuDate,
            'last_contacted_at' => $fuDate
        ]));

        $batchUpdate($menungguNoIds, array_merge($baseOwner, [
            'followup_status' => 'Menunggu Respon',
            'connected' => 'TRUE',
            'contacted' => 'FALSE',
            'prospect' => 'FALSE',
            'spk' => 'FALSE',
            'remarks' => 'Customer tidak diangkat',
            'sales_fu_status' => 'Open',
            'followup_date' => $fuDate,
            'last_contacted_at' => $fuDate
        ]));

        $batchUpdate($tidakIds, array_merge($baseOwner, [
            'followup_status' => 'Tidak Tertarik',
            'connected' => 'TRUE',
            'contacted' => 'TRUE',
            'prospect' => 'FALSE',
            'spk' => 'FALSE',
            'remarks' => 'Tidak jadi beli',
            'sales_fu_status' => 'Closed',
            'followup_date' => $fuDate,
            'last_contacted_at' => $fuDate
        ]));

        $batchUpdate($belumIds, array_merge($baseOwner, [
            'followup_status' => 'Belum Dihubungi',
            'connected' => 'FALSE',
            'contacted' => 'FALSE',
            'prospect' => 'FALSE',
            'spk' => 'FALSE',
            'sales_fu_status' => 'Open'
        ]));

        $totalUpdated += count($ids);
    }

    $spkAfterRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR all_spk > 0");
    $doAfterRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE do_unit > 0 OR all_do > 0");
    $spkAfter = (int)($spkAfterRow[0]['cnt'] ?? 0);
    $doAfter = (int)($doAfterRow[0]['cnt'] ?? 0);

    echo json_encode([
        'success' => true,
        'total_updated' => $totalUpdated,
        'sales_enriched' => count($plan),
        'spk_before' => $spkBefore,
        'spk_after' => $spkAfter,
        'do_before' => $doBefore,
        'do_after' => $doAfter,
        'spk_preserved' => ($spkBefore === $spkAfter && $doBefore === $doAfter)
    ]);
} catch (Throwable $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
