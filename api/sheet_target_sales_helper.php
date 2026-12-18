<?php
// api/sheet_target_sales_helper.php
// Sinkronisasi daftar wiraniaga, SPV, kategori, DO & bulan mulai bekerja
// dari Google Sheet "Target  Sales" (gid=1262824378) ke MySQL sales_accounts & API SFT.

if (!function_exists('normSalesKey')) {
    function normSalesKey($str) {
        return preg_replace('/[^a-z0-9]/', '', strtolower(trim((string)$str)));
    }
}

if (!function_exists('mapSheetSpvToSft')) {
    function mapSheetSpvToSft($raw) {
        $s = strtolower(trim((string)$raw));
        if (strpos($s, 'alvin') !== false) return 'Pak Alvin';
        if (strpos($s, 'feryanto') !== false || strpos($s, 'ryan') !== false) return 'Pak Ryan';
        if (strpos($s, 'riva') !== false) return 'Pak Riva';
        return !empty($raw) ? trim($raw) : 'Pak Ryan';
    }
}

if (!function_exists('parseTargetSalesCsvPhp')) {
    function parseTargetSalesCsvPhp($csvText) {
        $rows = [];
        $len = strlen($csvText);
        $curRow = [];
        $cur = '';
        $inQ = false;
        for ($i = 0; $i < $len; $i++) {
            $c = $csvText[$i];
            if ($c === '"') {
                if ($inQ && $i + 1 < $len && $csvText[$i + 1] === '"') {
                    $cur .= '"';
                    $i++;
                } else {
                    $inQ = !$inQ;
                }
            } elseif ($c === ',' && !$inQ) {
                $curRow[] = trim($cur);
                $cur = '';
            } elseif (($c === "\n" || $c === "\r") && !$inQ) {
                if ($c === "\r" && $i + 1 < $len && $csvText[$i + 1] === "\n") $i++;
                $curRow[] = trim($cur);
                $hasNonEmpty = false;
                foreach ($curRow as $cell) {
                    if ($cell !== '') { $hasNonEmpty = true; break; }
                }
                if ($hasNonEmpty) $rows[] = $curRow;
                $curRow = [];
                $cur = '';
            } else {
                $cur .= $c;
            }
        }
        $curRow[] = trim($cur);
        foreach ($curRow as $cell) {
            if ($cell !== '') { $rows[] = $curRow; break; }
        }
        return $rows;
    }
}

if (!function_exists('fetchTargetSalesSheetDataPhp')) {
    function fetchTargetSalesSheetDataPhp($forceSync = false) {
        $cacheFile = __DIR__ . '/../storage/target_sales_sheet_cache.json';
        if (!$forceSync && file_exists($cacheFile)) {
            $age = time() - filemtime($cacheFile);
            if ($age < 120) {
                $cached = @json_decode(@file_get_contents($cacheFile), true);
                if (is_array($cached) && !empty($cached['roster'])) {
                    return $cached;
                }
            }
        }

        $url = 'https://docs.google.com/spreadsheets/d/1fvam5FfR1AIKKmv68RGf0dKy2lNpUv-dWc7sbqAe4k4/export?format=csv&gid=1262824378';
        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => false,
            CURLOPT_USERAGENT => 'Mozilla/5.0',
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 8
        ]);
        $csv = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode !== 200 || empty($csv) || stripos($csv, '<!doctype') !== false || stripos($csv, '<html') !== false) {
            if (file_exists($cacheFile)) {
                $cached = @json_decode(@file_get_contents($cacheFile), true);
                if (is_array($cached) && !empty($cached['roster'])) return $cached;
            }
            return null;
        }

        $rows = parseTargetSalesCsvPhp($csv);
        $startIdx = -1;
        foreach ($rows as $idx => $r) {
            $c1 = strtoupper($r[1] ?? '');
            $c0 = strtoupper($r[0] ?? '');
            if (strpos($c1, 'RAHMAWATI') !== false || strpos($c0, 'RAHMAWATI') !== false) {
                $startIdx = $idx;
                break;
            }
        }
        if ($startIdx < 0) return null;

        $isShifted = strpos(strtoupper($rows[$startIdx][1] ?? ''), 'RAHMAWATI') !== false;
        $nameIdx = $isShifted ? 1 : 0;
        $spvIdx = $isShifted ? 0 : -1;
        $catIdx = $isShifted ? 2 : -1;
        $janTgtIdx = $isShifted ? 3 : 1;

        $isEvalLayout = false;
        for ($hi = 0; $hi < $startIdx; $hi++) {
            $pctCount = 0;
            foreach ($rows[$hi] as $hc) {
                $hcs = trim((string)$hc);
                if (preg_match('/^QTR\s*1$/i', $hcs)) {
                    $isEvalLayout = true;
                    break 2;
                }
                if ($hcs === '%') $pctCount++;
            }
            if ($pctCount >= 4) {
                $isEvalLayout = true;
                break;
            }
        }

        $monthLabelsId = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        $roster = [];
        $byNorm = [];

        for ($i = $startIdx; $i < count($rows); $i++) {
            $r = $rows[$i];
            $nama = trim((string)($r[$nameIdx] ?? ''));
            if ($nama === '' || strtoupper($nama) === 'TTL') continue;

            $spv = $spvIdx >= 0 ? mapSheetSpvToSft($r[$spvIdx] ?? '') : 'Pak Ryan';
            $category = $catIdx >= 0 ? trim((string)($r[$catIdx] ?? '')) : '';

            $ttlTgt = 0;
            $ttlAct = 0;
            $ytdTgtJanNov = 0;
            $firstTgtIdx = -1;
            $firstActIdx = -1;
            $months = [];

            for ($mi = 0; $mi < 12; $mi++) {
                $offset = $isEvalLayout
                    ? ($mi * 4 + ($mi >= 8 ? 4 : ($mi >= 4 ? 2 : 0)))
                    : ($mi * 2);
                $rawT = trim((string)($r[$janTgtIdx + $offset] ?? ''));
                $rawA = trim((string)($r[$janTgtIdx + $offset + 1] ?? ''));
                $tVal = ($rawT === '') ? null : intval(preg_replace('/[^\d-]/', '', $rawT));
                $aVal = ($rawA === '') ? 0 : intval(preg_replace('/[^\d-]/', '', $rawA));
                if ($tVal !== null) {
                    $ttlTgt += $tVal;
                    if ($mi < 11) $ytdTgtJanNov += $tVal;
                    if ($firstTgtIdx === -1) $firstTgtIdx = $mi;
                }
                if ($aVal > 0 && $firstActIdx === -1) $firstActIdx = $mi;
                $ttlAct += $aVal;
                $months[$mi + 1] = ['target' => $tVal, 'actual' => $aVal];
            }

            $joinMonthIdx = ($firstTgtIdx !== -1) ? $firstTgtIdx : (($firstActIdx !== -1) ? $firstActIdx : 0);
            $colTtlTgt = preg_replace('/[^\d-]/', '', (string)($r[$janTgtIdx + ($isEvalLayout ? 54 : 24)] ?? ''));
            $colTtlAct = preg_replace('/[^\d-]/', '', (string)($r[$janTgtIdx + ($isEvalLayout ? 55 : 25)] ?? ''));
            $colTgtJanNov = preg_replace('/[^\d-]/', '', (string)($r[$janTgtIdx + ($isEvalLayout ? 56 : 26)] ?? ''));
            $colActJanNov = preg_replace('/[^\d-]/', '', (string)($r[$janTgtIdx + ($isEvalLayout ? 57 : 27)] ?? ''));

            $item = [
                'nama' => strtoupper($nama),
                'norm' => normSalesKey($nama),
                'spv' => $spv,
                'category' => $category,
                'is_resigned' => (bool)preg_match('/resign|keluar|nonaktif|alumni/i', $category),
                'join_month_idx' => $joinMonthIdx,
                'join_month_label' => $joinMonthIdx > 0 ? $monthLabelsId[$joinMonthIdx] : '',
                'target_do_year' => ($colTtlTgt !== '') ? intval($colTtlTgt) : $ttlTgt,
                'real_do_year' => ($colTtlAct !== '') ? intval($colTtlAct) : $ttlAct,
                'target_do' => ($colTgtJanNov !== '') ? intval($colTgtJanNov) : ($ytdTgtJanNov > 0 ? $ytdTgtJanNov : $ttlTgt),
                'real_do' => ($colActJanNov !== '') ? intval($colActJanNov) : (($colTtlAct !== '') ? intval($colTtlAct) : $ttlAct),
                'months' => $months
            ];
            $roster[] = $item;
            $byNorm[$item['norm']] = $item;
        }

        $payload = [
            'synced_at' => time(),
            'roster' => $roster,
            'by_norm' => $byNorm
        ];
        if (!is_dir(dirname($cacheFile))) @mkdir(dirname($cacheFile), 0777, true);
        @file_put_contents($cacheFile, json_encode($payload));
        return $payload;
    }
}

if (!function_exists('syncSalesAccountsFromTargetSheet')) {
    function syncSalesAccountsFromTargetSheet($conn, $forceSync = false) {
        $data = fetchTargetSalesSheetDataPhp($forceSync);
        if (!$data || empty($data['roster']) || !$conn) return $data;

        $dbSyncMarker = __DIR__ . '/../storage/target_sales_db_synced.txt';
        if (!$forceSync && file_exists($dbSyncMarker) && (time() - filemtime($dbSyncMarker) < 120)) {
            return $data;
        }

        // Pastikan kolom is_active tersedia
        @$conn->query("ALTER TABLE sales_accounts ADD COLUMN is_active INT DEFAULT 1");

        // Alias username lama -> nama lengkap di spreadsheet
        $usernameAliases = [
            'rahma' => 'rahmawati',
            'egy' => 'regyawankurnia',
            'regy' => 'regyawankurnia',
            'fia' => 'nofianurifah',
            'neo' => 'frederickneokaiaman',
            'eri' => 'erisiswanto',
            'denia' => 'denialfian',
            'deni_a' => 'denialfian',
            'erik' => 'erickjanuarlisapaly',
            'erick' => 'erickjanuarlisapaly',
            'fadil' => 'muhammadfadilfahmirustandi',
            'fadhil' => 'muhammadfadilfahmirustandi',
            'galih' => 'galihharistianto',
            'galih_ryan' => 'galihharistianto',
            'galih_putra' => 'kharismagalihputra',
            'kharisma' => 'kharismagalihputra',
            'fanny' => 'fanipermani',
            'fani' => 'fanipermani',
            'wendy' => 'wendikandayan',
            'wendi' => 'wendikandayan',
            'taufik' => 'topikhidayat',
            'topik' => 'topikhidayat',
            'rizky' => 'rizkirismawan',
            'rizki' => 'rizkirismawan',
            'aldo' => 'revaldopanjaitan',
            'shovie' => 'shoviasyafany',
            'shovia' => 'shoviasyafany',
            'yenni' => 'yeni',
            'yeni' => 'yeni',
            'dery' => 'derinursandi',
            'deri' => 'derinursandi'
        ];

        $existing = [];
        $res = $conn->query("SELECT id, username, nama_lengkap, nama_spv, tingkatan, is_active FROM sales_accounts ORDER BY id ASC");
        if ($res) {
            while ($row = $res->fetch_assoc()) {
                $existing[] = $row;
            }
        }

        $matchedDbIds = [];
        foreach ($data['roster'] as $sr) {
            $normTarget = $sr['norm'];
            $found = null;

            // 1. Exact normalized nama_lengkap match
            foreach ($existing as $acc) {
                if (isset($matchedDbIds[$acc['id']])) continue;
                if (normSalesKey($acc['nama_lengkap']) === $normTarget) {
                    $found = $acc;
                    break;
                }
            }
            // 2. Username alias match
            if (!$found) {
                foreach ($existing as $acc) {
                    if (isset($matchedDbIds[$acc['id']])) continue;
                    $uname = strtolower(trim($acc['username'] ?? ''));
                    $uclean = preg_replace('/^(pakryan_|pakalvin_|pakriva_|burahma_)/', '', $uname);
                    if (isset($usernameAliases[$uclean]) && $usernameAliases[$uclean] === $normTarget) {
                        $found = $acc;
                        break;
                    }
                }
            }
            // 3. Substring match (min 4 chars)
            if (!$found) {
                foreach ($existing as $acc) {
                    if (isset($matchedDbIds[$acc['id']])) continue;
                    $accNorm = normSalesKey($acc['nama_lengkap']);
                    if (strlen($accNorm) >= 4 && (strpos($normTarget, $accNorm) !== false || strpos($accNorm, $normTarget) !== false)) {
                        $found = $acc;
                        break;
                    }
                }
            }

            $spvEsc = $conn->real_escape_string($sr['spv']);
            $namaEsc = $conn->real_escape_string($sr['nama']);
            $catVal = !empty($sr['category']) ? $sr['category'] : ($found['tingkatan'] ?? 'Sales');
            $catEsc = $conn->real_escape_string($catVal);
            $isActiveInt = !empty($sr['is_resigned']) ? 0 : 1;

            if ($found) {
                $id = intval($found['id']);
                if ($isActiveInt === 1) $matchedDbIds[$id] = true;
                $conn->query("UPDATE sales_accounts SET nama_lengkap = '$namaEsc', nama_spv = '$spvEsc', tingkatan = '$catEsc', is_active = $isActiveInt WHERE id = $id");
            } elseif ($isActiveInt === 1) {
                $baseUser = preg_replace('/[^a-z0-9]/', '', strtolower(explode(' ', $sr['nama'])[0] ?? 'sales'));
                if (strlen($baseUser) < 3) $baseUser = 'sales' . substr($normTarget, 0, 4);
                $unameTry = $baseUser;
                $suffix = 1;
                while (true) {
                    $uEsc = $conn->real_escape_string($unameTry);
                    $chk = $conn->query("SELECT id FROM sales_accounts WHERE username = '$uEsc' LIMIT 1");
                    if (!$chk || $chk->num_rows === 0) break;
                    $unameTry = $baseUser . (++$suffix);
                }
                $uEsc = $conn->real_escape_string($unameTry);
                $conn->query("INSERT INTO sales_accounts (username, password, nama_lengkap, tingkatan, foto, nama_spv, is_active) VALUES ('$uEsc', '123456', '$namaEsc', '$catEsc', '', '$spvEsc', 1)");
                $newId = intval($conn->insert_id);
                if ($newId > 0) $matchedDbIds[$newId] = true;
            }
        }

        // Nonaktifkan seluruh akun sales yang tidak ada di list spreadsheet
        if (count($matchedDbIds) > 0) {
            $activeIdsCsv = implode(',', array_map('intval', array_keys($matchedDbIds)));
            $conn->query("UPDATE sales_accounts SET is_active = 0 WHERE id NOT IN ($activeIdsCsv)");
        }

        @file_put_contents($dbSyncMarker, (string)time());
        return $data;
    }
}

if (!function_exists('fetchDecemberDailySpkDoPhp')) {
    function fetchDecemberDailySpkDoPhp($forceSync = false) {
        $cacheFile = __DIR__ . '/../storage/dec_daily_spk_do_cache.json';
        if (!$forceSync && file_exists($cacheFile) && (time() - filemtime($cacheFile) < 120)) {
            $cached = @json_decode(@file_get_contents($cacheFile), true);
            if (is_array($cached) && !empty($cached['by_norm'])) return $cached;
        }

        $sheetId = '1mYMEPVXSJidgDAf7no-k5Nm-yMwhDtLwiWCgKIk88UA';
        $gids = ['827320635', '1924433398']; // spv feryanto, SPV ALVIN
        $byNorm = [];

        foreach ($gids as $gid) {
            $url = "https://docs.google.com/spreadsheets/d/{$sheetId}/export?format=csv&gid={$gid}";
            $ch = curl_init();
            curl_setopt_array($ch, [
                CURLOPT_URL => $url,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_SSL_VERIFYPEER => false,
                CURLOPT_SSL_VERIFYHOST => false,
                CURLOPT_USERAGENT => 'Mozilla/5.0',
                CURLOPT_CONNECTTIMEOUT => 5,
                CURLOPT_TIMEOUT => 8
            ]);
            $csv = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($httpCode !== 200 || empty($csv) || stripos($csv, '<!doctype') !== false) continue;

            $rows = parseTargetSalesCsvPhp($csv);
            foreach ($rows as $r) {
                $no = trim((string)($r[0] ?? ''));
                $nama = trim((string)($r[1] ?? ''));
                if ($no === '' || !ctype_digit($no) || $nama === '') continue;
                $norm = normSalesKey($nama);
                if ($norm === 'shovia') $norm = 'shoviasyafany';
                $tgtSpk = intval(preg_replace('/[^\d-]/', '', (string)($r[3] ?? '0')));
                $aktSpk = intval(preg_replace('/[^\d-]/', '', (string)($r[4] ?? '0')));
                $gapSpkRaw = trim((string)($r[5] ?? ''));
                $gapSpk = $gapSpkRaw !== '' ? intval(preg_replace('/[^\d-]/', '', $gapSpkRaw)) : ($aktSpk - $tgtSpk);
                $tgtDo = intval(preg_replace('/[^\d-]/', '', (string)($r[6] ?? '0')));
                $aktDo = intval(preg_replace('/[^\d-]/', '', (string)($r[7] ?? '0')));
                $gapDoRaw = trim((string)($r[8] ?? ''));
                $gapDo = $gapDoRaw !== '' ? intval(preg_replace('/[^\d-]/', '', $gapDoRaw)) : ($aktDo - $tgtDo);
                $rating = strtoupper(trim((string)($r[9] ?? '')));
                $review = trim((string)($r[10] ?? ''));
                $spvTeam = ($gid === '827320635') ? 'Pak Ryan' : 'Pak Alvin';
                $katagory = trim((string)($r[2] ?? ''));

                $byNorm[$norm] = [
                    'nama' => strtoupper(trim($nama)),
                    'spv' => $spvTeam,
                    'katagory' => $katagory,
                    'tgt_spk' => $tgtSpk,
                    'akt_spk' => $aktSpk,
                    'gap_spk' => $gapSpk,
                    'tgt_do' => $tgtDo,
                    'akt_do' => $aktDo,
                    'gap_do' => $gapDo,
                    'rating' => $rating,
                    'review' => $review
                ];
            }
        }

        if (empty($byNorm) && file_exists($cacheFile)) {
            $cached = @json_decode(@file_get_contents($cacheFile), true);
            if (is_array($cached) && !empty($cached['by_norm'])) return $cached;
        }

        $payload = ['synced_at' => time(), 'by_norm' => $byNorm];
        if (!is_dir(dirname($cacheFile))) @mkdir(dirname($cacheFile), 0777, true);
        @file_put_contents($cacheFile, json_encode($payload));
        return $payload;
    }
}
