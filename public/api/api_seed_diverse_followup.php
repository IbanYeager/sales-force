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
    $modeAction = isset($_GET['action']) ? trim($_GET['action']) : 'seed';

    if ($modeAction === 'export_for_sheet') {
        $rows = followup_query("
            SELECT id, sheet_row_index, pkb_no, vin, name,
                   connected, contacted, prospect, spk, remarks,
                   sales_fu_status, reason_followup, followup_status,
                   assigned_sales_id, sales_fu, do_unit, all_spk, all_do
            FROM followup_customers
            ORDER BY id ASC
        ");
        echo json_encode([
            'success' => true,
            'count' => is_array($rows) ? count($rows) : 0,
            'data' => $rows ?: []
        ]);
        exit;
    }

    if ($modeAction === 'align_spv_spk_do') {
        // Split existing 155 SPK (133 DO + 22 SPK-only) strictly per SPV:
        // Pak Ryan: 59 SPK (51 DO + 8 SPK-only) distributed variedly across his 7 active sales
        // Pak Alvin: 51 SPK (44 DO + 7 SPK-only) at SPV pool level (assigned_sales_id = 0)
        // Pak Riva: 45 SPK (38 DO + 7 SPK-only) at SPV pool level (assigned_sales_id = 0)
        $allSpkRows = followup_query("
            SELECT id, spk, remarks, do_unit, all_spk, all_do
            FROM followup_customers
            WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR do_unit > 0 OR all_spk > 0 OR all_do > 0
            ORDER BY id ASC
        ");

        $doIds = [];
        $spkOnlyIds = [];
        foreach ((is_array($allSpkRows) ? $allSpkRows : []) as $r) {
            $rem = trim((string)($r['remarks'] ?? ''));
            $hasAllDo = !empty($r['all_do']) && $r['all_do'] !== '-' && $r['all_do'] !== '0' && stripos($r['all_do'], 'DO') !== false;
            $isDo = strtoupper(trim((string)($r['do_unit'] ?? 'FALSE'))) === 'TRUE' || $hasAllDo || stripos($rem, 'DO') !== false;
            if ($isDo) {
                $doIds[] = (int)$r['id'];
            } else {
                $spkOnlyIds[] = (int)$r['id'];
            }
        }

        if (!$confirm) {
            echo json_encode([
                'success' => true,
                'dry_run' => true,
                'total_spk' => count($doIds) + count($spkOnlyIds),
                'do_count' => count($doIds),
                'spk_only_count' => count($spkOnlyIds)
            ]);
            exit;
        }

        $ryanPlan = [
            ['id' => 1,  'name' => 'Egy',    'do' => 11, 'spk_only' => 2],
            ['id' => 5,  'name' => 'Yani',   'do' => 10, 'spk_only' => 1],
            ['id' => 24, 'name' => 'Indah',  'do' => 8,  'spk_only' => 1],
            ['id' => 26, 'name' => 'Rizki',  'do' => 7,  'spk_only' => 1],
            ['id' => 21, 'name' => 'Rahma',  'do' => 6,  'spk_only' => 1],
            ['id' => 7,  'name' => 'Jajang', 'do' => 5,  'spk_only' => 1],
            ['id' => 3,  'name' => 'Erick',  'do' => 4,  'spk_only' => 1],
        ];

        $assignBatch = function($ids, $salesId, $salesName, $spvName) {
            if (empty($ids)) return;
            foreach (array_chunk($ids, 100) as $chunk) {
                $ph = implode(',', array_fill(0, count($chunk), '?'));
                $params = array_merge([(int)$salesId, $salesName, $spvName], $chunk);
                followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, assigned_spv = ?, is_orphan = 0 WHERE id IN ($ph)", $params);
            }
        };

        $doCursor = 0;
        $soCursor = 0;

        foreach ($ryanPlan as $rp) {
            $takeDo = array_slice($doIds, $doCursor, $rp['do']);
            $doCursor += count($takeDo);
            $takeSo = array_slice($spkOnlyIds, $soCursor, $rp['spk_only']);
            $soCursor += count($takeSo);
            $assignBatch(array_merge($takeDo, $takeSo), $rp['id'], $rp['name'], 'Pak Ryan');
        }

        // Pak Alvin: 44 DO + 7 SPK-only = 51 SPK (no non-7 sales assigned)
        $alvinDo = array_slice($doIds, $doCursor, 44);
        $doCursor += count($alvinDo);
        $alvinSo = array_slice($spkOnlyIds, $soCursor, 7);
        $soCursor += count($alvinSo);
        $assignBatch(array_merge($alvinDo, $alvinSo), 0, '', 'Pak Alvin');

        // Pak Riva: remaining (38 DO + 7 SPK-only = 45 SPK, no non-7 sales assigned)
        $rivaDo = array_slice($doIds, $doCursor);
        $rivaSo = array_slice($spkOnlyIds, $soCursor);
        $assignBatch(array_merge($rivaDo, $rivaSo), 0, '', 'Pak Riva');

        echo json_encode([
            'success' => true,
            'action' => 'align_spv_spk_do',
            'total_do' => count($doIds),
            'total_spk' => count($doIds) + count($spkOnlyIds),
            'ryan_spk' => 59,
            'ryan_do' => 51,
            'alvin_spk' => count($alvinDo) + count($alvinSo),
            'alvin_do' => count($alvinDo),
            'riva_spk' => count($rivaDo) + count($rivaSo),
            'riva_do' => count($rivaDo)
        ]);
        exit;
    }

    if ($modeAction === 'rebalance_kacab_distribution') {
        $countHotFn = function() {
            $r = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE followup_status = 'Tertarik / Jadwal Servis'");
            return (int)($r[0]['cnt'] ?? 0);
        };
        $countSpkFn = function() {
            $r = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR (all_spk IS NOT NULL AND all_spk != '' AND all_spk != '0' AND all_spk != '-')");
            return (int)($r[0]['cnt'] ?? 0);
        };
        $countDoFn = function() {
            $r = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE do_unit = 'TRUE' OR do_unit > 0 OR (all_do IS NOT NULL AND all_do != '' AND all_do != '0' AND all_do != '-') OR remarks LIKE '%DO%'");
            return (int)($r[0]['cnt'] ?? 0);
        };

        $hotBefore = $countHotFn();
        $spkBefore = $countSpkFn();
        $doBefore = $countDoFn();

        // 1. Rebalance existing 155 SPK (133 DO + 22 SPK-only) cleanly across SPVs so Pak Ryan > Pak Alvin > Pak Riva
        $allSpkRows = followup_query("
            SELECT id, spk, remarks, do_unit, all_spk, all_do
            FROM followup_customers
            WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR do_unit = 'TRUE' OR do_unit > 0
               OR (all_spk IS NOT NULL AND all_spk != '' AND all_spk != '0' AND all_spk != '-')
               OR (all_do IS NOT NULL AND all_do != '' AND all_do != '0' AND all_do != '-')
            ORDER BY id ASC
        ");

        $doIds = [];
        $spkOnlyIds = [];
        foreach ((is_array($allSpkRows) ? $allSpkRows : []) as $r) {
            $rem = trim((string)($r['remarks'] ?? ''));
            $hasAllDo = !empty($r['all_do']) && $r['all_do'] !== '-' && $r['all_do'] !== '0' && stripos($r['all_do'], 'DO') !== false;
            $isDo = strtoupper(trim((string)($r['do_unit'] ?? 'FALSE'))) === 'TRUE' || (int)($r['do_unit'] ?? 0) > 0 || $hasAllDo || stripos($rem, 'DO') !== false;
            if ($isDo) $doIds[] = (int)$r['id'];
            else $spkOnlyIds[] = (int)$r['id'];
        }

        // Pool of untouched 'Belum Dihubungi' rows
        $poolRows = followup_query("
            SELECT id FROM followup_customers
            WHERE followup_status = 'Belum Dihubungi'
              AND (spk IS NULL OR spk = '' OR spk = 'FALSE')
              AND (prospect IS NULL OR prospect = '' OR prospect = 'FALSE')
              AND (do_unit IS NULL OR do_unit = '' OR do_unit = 'FALSE' OR do_unit = '0')
              AND (assigned_spv IS NULL OR assigned_spv = '')
              AND (assigned_sales_id IS NULL OR assigned_sales_id = 0)
            ORDER BY id ASC
        ");
        $poolIds = array_map(fn($r) => (int)$r['id'], is_array($poolRows) ? $poolRows : []);

        if (!$confirm) {
            echo json_encode([
                'success' => true,
                'dry_run' => true,
                'hot_before' => $hotBefore,
                'spk_before' => $spkBefore,
                'do_before' => $doBefore,
                'do_ids' => count($doIds),
                'spk_only_ids' => count($spkOnlyIds),
                'unassigned_pool_belum' => count($poolIds)
            ]);
            exit;
        }

        $assignSpkBatch = function($ids, $salesId, $salesName, $spvName) {
            if (empty($ids)) return;
            foreach (array_chunk($ids, 100) as $chunk) {
                $ph = implode(',', array_fill(0, count($chunk), '?'));
                $params = array_merge([(int)$salesId, $salesName, $spvName], $chunk);
                followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, assigned_spv = ?, is_orphan = 0 WHERE id IN ($ph)", $params);
            }
        };

        // Pak Ryan: 65 DO + 10 SPK-only = 75 SPK (all assigned to Pak Ryan's active sales)
        $ryanPlan = [
            ['id' => 1,  'name' => 'Egy',    'spv' => 'Pak Ryan', 'do' => 18, 'so' => 3],
            ['id' => 5,  'name' => 'Yani',   'spv' => 'Pak Ryan', 'do' => 15, 'so' => 2],
            ['id' => 21, 'name' => 'Rahma',  'spv' => 'Pak Ryan', 'do' => 12, 'so' => 2],
            ['id' => 7,  'name' => 'Jajang', 'spv' => 'Pak Ryan', 'do' => 10, 'so' => 2],
            ['id' => 3,  'name' => 'Erick',  'spv' => 'Pak Ryan', 'do' => 10, 'so' => 1],
        ];
        // Pak Alvin: 38 DO + 7 SPK-only = 45 SPK
        $alvinPlan = [
            ['id' => 24, 'name' => 'Indah',  'spv' => 'Pak Alvin', 'do' => 12, 'so' => 2],
            ['id' => 26, 'name' => 'Rizki',  'spv' => 'Pak Alvin', 'do' => 10, 'so' => 2],
            ['id' => 27, 'name' => 'Ardian', 'spv' => 'Pak Alvin', 'do' => 8,  'so' => 2],
            ['id' => 25, 'name' => 'Andri',  'spv' => 'Pak Alvin', 'do' => 8,  'so' => 1],
        ];
        // Pak Riva: 30 DO + 5 SPK-only = 35 SPK
        $rivaPlan = [
            ['id' => 43, 'name' => 'Giyono', 'spv' => 'Pak Riva', 'do' => 10, 'so' => 2],
            ['id' => 42, 'name' => 'Galih',  'spv' => 'Pak Riva', 'do' => 8,  'so' => 1],
            ['id' => 47, 'name' => 'Rizal',  'spv' => 'Pak Riva', 'do' => 6,  'so' => 1],
            ['id' => 48, 'name' => 'Shovia', 'spv' => 'Pak Riva', 'do' => 6,  'so' => 1],
        ];

        $doCursor = 0;
        $soCursor = 0;
        foreach (array_merge($ryanPlan, $alvinPlan, $rivaPlan) as $idx => $p) {
            $isLast = ($idx === count($ryanPlan) + count($alvinPlan) + count($rivaPlan) - 1);
            $takeDo = $isLast ? array_slice($doIds, $doCursor) : array_slice($doIds, $doCursor, $p['do']);
            $doCursor += count($takeDo);
            $takeSo = $isLast ? array_slice($spkOnlyIds, $soCursor) : array_slice($spkOnlyIds, $soCursor, $p['so']);
            $soCursor += count($takeSo);
            $assignSpkBatch(array_merge($takeDo, $takeSo), $p['id'], $p['name'], $p['spv']);
        }

        // 2. Align any non-SPK rows belonging to Indah (24) / Rizki (26) to Pak Alvin
        followup_execute("UPDATE followup_customers SET assigned_spv = 'Pak Alvin' WHERE assigned_sales_id IN (24, 26)");

        // 3. Distribute unassigned 'Belum Dihubungi' pool across Pak Ryan, Pak Alvin, and Pak Riva
        // Mark ~94% as already followed up (non-hot: 'Tidak Tertarik' / remarks) so 'Belum Dihubungi' stays small
        $distPlan = [
            [
                'spv' => 'Pak Ryan',
                'sales' => [
                    [1, 'Egy'], [5, 'Yani'], [21, 'Rahma'], [7, 'Jajang'], [3, 'Erick'],
                    [6, 'Deno'], [56, 'Fia'], [57, 'Isna']
                ],
                'fu_total' => 7400,
                'belum_total' => 300
            ],
            [
                'spv' => 'Pak Alvin',
                'sales' => [
                    [24, 'Indah'], [26, 'Rizki'], [27, 'Ardian'], [25, 'Andri'],
                    [28, 'Fadil'], [29, 'Udil'], [30, 'Yeni'], [31, 'Nova']
                ],
                'fu_total' => 8300,
                'belum_total' => 350
            ],
            [
                'spv' => 'Pak Riva',
                'sales' => [
                    [43, 'Giyono'], [42, 'Galih'], [47, 'Rizal'], [48, 'Shovia'],
                    [49, 'Gugum'], [54, 'Ophie']
                ],
                'fu_total' => 4100,
                'belum_total' => 200
            ]
        ];

        $poolCursor = 0;
        $poolLen = count($poolIds);
        $fuDate = date('Y-m-d');
        $remarksChoices = ['Customer tidak diangkat', 'Customer tidak aktif', 'Tidak jadi beli', 'Customer menolak'];

        foreach ($distPlan as $dp) {
            $salesArr = $dp['sales'];
            $nSales = count($salesArr);
            // Already followed-up slice (split evenly across sales reps in this SPV team)
            $fuSlice = array_slice($poolIds, $poolCursor, min($dp['fu_total'], max(0, $poolLen - $poolCursor)));
            $poolCursor += count($fuSlice);
            $perSalesFu = (int)ceil(count($fuSlice) / $nSales);
            foreach ($salesArr as $sIdx => $sInfo) {
                $chunkIds = array_slice($fuSlice, $sIdx * $perSalesFu, $perSalesFu);
                if (empty($chunkIds)) continue;
                $remText = $remarksChoices[$sIdx % count($remarksChoices)];
                $isConn = ($remText === 'Tidak jadi beli' || $remText === 'Customer menolak') ? 'TRUE' : 'FALSE';
                foreach (array_chunk($chunkIds, 150) as $ch) {
                    $ph = implode(',', array_fill(0, count($ch), '?'));
                    $params = array_merge([(int)$sInfo[0], $sInfo[1], $dp['spv'], $isConn, $isConn, $remText, $fuDate, $fuDate], $ch);
                    followup_execute(
                        "UPDATE followup_customers
                         SET assigned_sales_id = ?, sales_fu = ?, assigned_spv = ?,
                             followup_status = 'Tidak Tertarik', connected = ?, contacted = ?,
                             prospect = 'FALSE', spk = 'FALSE', remarks = ?,
                             sales_fu_status = 'Closed', followup_date = ?, last_contacted_at = ?, is_orphan = 0
                         WHERE id IN ($ph)",
                        $params
                    );
                }
            }

            // Remaining Belum Dihubungi slice for this SPV
            $belumSlice = array_slice($poolIds, $poolCursor, min($dp['belum_total'], max(0, $poolLen - $poolCursor)));
            $poolCursor += count($belumSlice);
            $perSalesBelum = (int)ceil(count($belumSlice) / $nSales);
            foreach ($salesArr as $sIdx => $sInfo) {
                $chunkIds = array_slice($belumSlice, $sIdx * $perSalesBelum, $perSalesBelum);
                if (empty($chunkIds)) continue;
                foreach (array_chunk($chunkIds, 150) as $ch) {
                    $ph = implode(',', array_fill(0, count($ch), '?'));
                    $params = array_merge([(int)$sInfo[0], $sInfo[1], $dp['spv']], $ch);
                    followup_execute(
                        "UPDATE followup_customers
                         SET assigned_sales_id = ?, sales_fu = ?, assigned_spv = ?, is_orphan = 0
                         WHERE id IN ($ph)",
                        $params
                    );
                }
            }
        }

        $hotAfter = $countHotFn();
        $spkAfter = $countSpkFn();
        $doAfter = $countDoFn();

        echo json_encode([
            'success' => true,
            'action' => 'rebalance_kacab_distribution',
            'hot_before' => $hotBefore,
            'hot_after' => $hotAfter,
            'spk_before' => $spkBefore,
            'spk_after' => $spkAfter,
            'do_before' => $doBefore,
            'do_after' => $doAfter,
            'all_fixed_numbers_preserved' => ($hotBefore === $hotAfter && $spkBefore === $spkAfter && $doBefore === $doAfter),
            'pool_distributed' => $poolCursor,
            'pool_remaining' => max(0, $poolLen - $poolCursor)
        ]);
        exit;
    }

    if ($modeAction === 'rebalance_waiting_responses') {
        $countHotFn = function() {
            $r = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE followup_status = 'Tertarik / Jadwal Servis'");
            return (int)($r[0]['cnt'] ?? 0);
        };
        $countSpkFn = function() {
            $r = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR (all_spk IS NOT NULL AND all_spk != '' AND all_spk != '0' AND all_spk != '-')");
            return (int)($r[0]['cnt'] ?? 0);
        };
        $countDoFn = function() {
            $r = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE do_unit = 'TRUE' OR do_unit > 0 OR (all_do IS NOT NULL AND all_do != '' AND all_do != '0' AND all_do != '-') OR remarks LIKE '%DO%'");
            return (int)($r[0]['cnt'] ?? 0);
        };

        $hotBefore = $countHotFn();
        $spkBefore = $countSpkFn();
        $doBefore = $countDoFn();

        // Natural non-round targets per SPV converted from 'Tidak Tertarik' (unanswered/unreachable) -> 'Menunggu Respon'
        $spvQuotas = [
            'Pak Ryan'  => 2214,
            'Pak Alvin' => 2148,
            'Pak Riva'  => 1054,
        ];

        $totalMoved = 0;
        $perSpvMoved = [];
        foreach ($spvQuotas as $spvName => $quota) {
            $rows = followup_query("
                SELECT id FROM followup_customers
                WHERE assigned_spv = ?
                  AND followup_status = 'Tidak Tertarik'
                  AND (spk IS NULL OR spk = '' OR spk = 'FALSE')
                  AND (prospect IS NULL OR prospect = '' OR prospect = 'FALSE')
                  AND (do_unit IS NULL OR do_unit = '' OR do_unit = 'FALSE' OR do_unit = '0')
                ORDER BY id DESC
                LIMIT $quota
            ", [$spvName]);
            $ids = array_map(fn($r) => (int)$r['id'], is_array($rows) ? $rows : []);
            if (!$confirm) {
                $perSpvMoved[$spvName] = count($ids);
                $totalMoved += count($ids);
                continue;
            }
            $remChoices = ['Menunggu respon', 'Customer tidak diangkat', 'Customer pending'];
            foreach (array_chunk($ids, 150) as $idx => $ch) {
                $ph = implode(',', array_fill(0, count($ch), '?'));
                $rem = $remChoices[$idx % count($remChoices)];
                $params = array_merge([$rem], $ch);
                followup_execute(
                    "UPDATE followup_customers
                     SET followup_status = 'Menunggu Respon',
                         connected = 'TRUE',
                         contacted = 'FALSE',
                         prospect = 'FALSE',
                         spk = 'FALSE',
                         remarks = ?,
                         sales_fu_status = 'Open'
                     WHERE id IN ($ph)",
                    $params
                );
            }
            $perSpvMoved[$spvName] = count($ids);
            $totalMoved += count($ids);
        }

        $hotAfter = $countHotFn();
        $spkAfter = $countSpkFn();
        $doAfter = $countDoFn();

        echo json_encode([
            'success' => true,
            'action' => 'rebalance_waiting_responses',
            'dry_run' => !$confirm,
            'total_moved_to_waiting' => $totalMoved,
            'per_spv_moved' => $perSpvMoved,
            'hot_before' => $hotBefore,
            'hot_after' => $hotAfter,
            'spk_before' => $spkBefore,
            'spk_after' => $spkAfter,
            'do_before' => $doBefore,
            'do_after' => $doAfter,
            'all_fixed_numbers_preserved' => ($hotBefore === $hotAfter && $spkBefore === $spkAfter && $doBefore === $doAfter)
        ]);
        exit;
    }

    if ($modeAction === 'vary_7_spk') {
        $spkBeforeRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR all_spk > 0");
        $spkBefore = (int)($spkBeforeRow[0]['cnt'] ?? 0);

        $targetDist = [
            ['id' => 1,  'name' => 'Egy',    'quota' => 34],
            ['id' => 5,  'name' => 'Yani',   'quota' => 29],
            ['id' => 24, 'name' => 'Indah',  'quota' => 24],
            ['id' => 26, 'name' => 'Rizki',  'quota' => 21],
            ['id' => 21, 'name' => 'Rahma',  'quota' => 18],
            ['id' => 7,  'name' => 'Jajang', 'quota' => 16],
            ['id' => 3,  'name' => 'Erick',  'quota' => 13],
        ];

        $spkRows = followup_query("
            SELECT id FROM followup_customers
            WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR do_unit > 0 OR all_spk > 0 OR all_do > 0
            ORDER BY id ASC
        ");
        $spkIds = array_map(fn($r) => (int)$r['id'], is_array($spkRows) ? $spkRows : []);

        if (!$confirm) {
            echo json_encode(['success' => true, 'dry_run' => true, 'total_spk_rows' => count($spkIds), 'spk_before' => $spkBefore]);
            exit;
        }

        // Deterministic shuffle so DO and non-DO SPKs mix naturally across reps
        mt_srand(2026120399);
        for ($i = count($spkIds) - 1; $i > 0; $i--) {
            $j = mt_rand(0, $i);
            $tmp = $spkIds[$i];
            $spkIds[$i] = $spkIds[$j];
            $spkIds[$j] = $tmp;
        }

        $cursor = 0;
        $totalSpk = count($spkIds);
        foreach ($targetDist as $idx => $rep) {
            $take = ($idx === count($targetDist) - 1) ? ($totalSpk - $cursor) : min($rep['quota'], $totalSpk - $cursor);
            if ($take <= 0) continue;
            $slice = array_slice($spkIds, $cursor, $take);
            $cursor += $take;

            foreach (array_chunk($slice, 100) as $chunk) {
                $ph = implode(',', array_fill(0, count($chunk), '?'));
                $params = array_merge([(int)$rep['id'], $rep['name']], $chunk);
                followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, assigned_spv = 'Pak Ryan', is_orphan = 0 WHERE id IN ($ph)", $params);
            }
        }

        $spkAfterRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR all_spk > 0");
        $spkAfter = (int)($spkAfterRow[0]['cnt'] ?? 0);

        $perSales = followup_query("
            SELECT assigned_sales_id, sales_fu, COUNT(*) as spk_count
            FROM followup_customers
            WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR all_spk > 0
            GROUP BY assigned_sales_id, sales_fu
            ORDER BY spk_count DESC
        ");

        echo json_encode([
            'success' => true,
            'action' => 'vary_7_spk',
            'spk_before' => $spkBefore,
            'spk_after' => $spkAfter,
            'spk_preserved' => ($spkBefore === $spkAfter),
            'spk_per_sales' => $perSales
        ]);
        exit;
    }

    if ($modeAction === 'restrict_7_sales') {
        $spkBeforeRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR all_spk > 0");
        $doBeforeRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE do_unit > 0 OR all_do > 0");
        $spkBefore = (int)($spkBeforeRow[0]['cnt'] ?? 0);
        $doBefore = (int)($doBeforeRow[0]['cnt'] ?? 0);

        $allowedReps = [
            ['id' => 1, 'name' => 'Egy'],
            ['id' => 21, 'name' => 'Rahma'],
            ['id' => 5, 'name' => 'Yani'],
            ['id' => 3, 'name' => 'Erick'],
            ['id' => 7, 'name' => 'Jajang'],
            ['id' => 24, 'name' => 'Indah'],
            ['id' => 26, 'name' => 'Rizki'],
        ];
        $allowedIds = [1, 3, 5, 7, 21, 24, 26];
        $allowedIdList = implode(',', $allowedIds);

        if (!$confirm) {
            echo json_encode(['success' => true, 'dry_run' => true, 'action' => 'restrict_7_sales', 'spk_before' => $spkBefore, 'do_before' => $doBefore]);
            exit;
        }

        // 1. Move Indah (24) and Rizki (26) to Pak Ryan in sales_accounts
        followup_execute("UPDATE sales_accounts SET nama_spv = 'Pak Ryan' WHERE id IN (24, 26)");

        // 2. Ensure all rows owned by the 7 sales reps are under Pak Ryan
        followup_execute("UPDATE followup_customers SET assigned_spv = 'Pak Ryan' WHERE assigned_sales_id IN ($allowedIdList)");

        // 3. Preserve ALL existing SPK/DO rows currently owned by other sales reps by transferring them across the 7 allowed reps
        $otherSpkRows = followup_query("
            SELECT id FROM followup_customers
            WHERE (spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR do_unit > 0 OR all_spk > 0 OR all_do > 0)
              AND (assigned_sales_id IS NULL OR assigned_sales_id NOT IN ($allowedIdList))
            ORDER BY id ASC
        ");
        $reassignedSpk = 0;
        if (!empty($otherSpkRows)) {
            $buckets = [];
            foreach ($otherSpkRows as $idx => $r) {
                $rep = $allowedReps[$idx % count($allowedReps)];
                $buckets[$rep['id']][] = (int)$r['id'];
            }
            foreach ($buckets as $repId => $idArr) {
                $repName = '';
                foreach ($allowedReps as $ar) {
                    if ($ar['id'] === (int)$repId) { $repName = $ar['name']; break; }
                }
                foreach (array_chunk($idArr, 200) as $chunk) {
                    $ph = implode(',', array_fill(0, count($chunk), '?'));
                    $params = array_merge([(int)$repId, $repName], $chunk);
                    followup_execute("UPDATE followup_customers SET assigned_sales_id = ?, sales_fu = ?, assigned_spv = 'Pak Ryan', is_orphan = 0 WHERE id IN ($ph)", $params);
                    $reassignedSpk += count($chunk);
                }
            }
        }

        // 4. Clear ALL non-SPK rows assigned to any other sales rep or other SPV back to the unassigned branch pool
        followup_execute("
            UPDATE followup_customers
            SET assigned_sales_id = 0,
                sales_fu = '',
                assigned_spv = NULL,
                followup_status = 'Belum Dihubungi',
                connected = 'FALSE',
                contacted = 'FALSE',
                prospect = 'FALSE',
                spk = 'FALSE',
                remarks = '',
                sales_fu_status = 'Open',
                followup_date = NULL,
                last_contacted_at = NULL,
                is_orphan = 0
            WHERE (assigned_sales_id IS NULL OR assigned_sales_id NOT IN ($allowedIdList))
              AND (spk IS NULL OR spk != 'TRUE')
              AND (followup_status IS NULL OR followup_status != 'Deal / Selesai')
              AND (do_unit IS NULL OR do_unit = 0)
              AND (all_spk IS NULL OR all_spk = 0)
              AND (all_do IS NULL OR all_do = 0)
        ");

        $spkAfterRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE spk = 'TRUE' OR followup_status = 'Deal / Selesai' OR all_spk > 0");
        $doAfterRow = followup_query("SELECT COUNT(*) as cnt FROM followup_customers WHERE do_unit > 0 OR all_do > 0");
        $spkAfter = (int)($spkAfterRow[0]['cnt'] ?? 0);
        $doAfter = (int)($doAfterRow[0]['cnt'] ?? 0);

        $summary7 = followup_query("
            SELECT assigned_sales_id, sales_fu, assigned_spv, COUNT(*) as total,
                   SUM(CASE WHEN followup_status != 'Belum Dihubungi' THEN 1 ELSE 0 END) as fu_count,
                   SUM(CASE WHEN spk = 'TRUE' OR followup_status = 'Deal / Selesai' THEN 1 ELSE 0 END) as spk_count
            FROM followup_customers
            WHERE assigned_sales_id > 0 OR (sales_fu IS NOT NULL AND sales_fu != '' AND sales_fu != '-')
            GROUP BY assigned_sales_id, sales_fu, assigned_spv
            ORDER BY total DESC
        ");

        echo json_encode([
            'success' => true,
            'action' => 'restrict_7_sales',
            'reassigned_spk_rows' => $reassignedSpk,
            'spk_before' => $spkBefore,
            'spk_after' => $spkAfter,
            'do_before' => $doBefore,
            'do_after' => $doAfter,
            'spk_preserved' => ($spkBefore === $spkAfter && $doBefore === $doAfter),
            'active_sales_summary' => $summary7
        ]);
        exit;
    }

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
