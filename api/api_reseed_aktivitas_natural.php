<?php
/**
 * api/api_reseed_aktivitas_natural.php
 * Menghapus seluruh data aktivitas lama dan mengisi ulang seluruh foto dari folder aktivitas/
 * dengan data yang natural (nama sales asli, jenis aktivitas bervariasi, waktu & durasi realistis).
 */
error_reporting(E_ALL);
ini_set('display_errors', 0);
header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/koneksi.php';

if (!$conn) {
    echo json_encode(['status' => 'error', 'message' => 'Koneksi database gagal']);
    exit();
}

$projectRoot = dirname(__DIR__);
if (file_exists(dirname(dirname(__DIR__)) . '/artisan')) {
    $projectRoot = dirname(dirname(__DIR__));
}

$dir1 = $projectRoot . '/aktivitas';
$dir2 = $projectRoot . '/public/aktivitas';
if (!is_dir($dir1)) @mkdir($dir1, 0777, true);
$hasPublic = is_dir($dir2);

// 1. Kumpulkan semua foto unik berdasarkan hash konten (md5_file) agar tidak ada foto double
$byHash = [];
$duplicateFilesToDelete = [];
$allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'jfif'];

$scoreFile = function($filename, $ext) {
    $score = 0;
    if ($ext !== 'jfif') $score += 10;
    // Prefer shorter clean filenames (e.g. without timestamp prefix like 1796896113_...)
    if (!preg_match('/^\d{10}_/', $filename)) $score += 5;
    $score -= strlen($filename) * 0.01;
    return $score;
};

$scanDir = function($dir) use (&$byHash, &$duplicateFilesToDelete, $allowedExt, $scoreFile) {
    if (!is_dir($dir)) return;
    foreach (scandir($dir) as $f) {
        if ($f === '.' || $f === '..' || $f === '.gitkeep') continue;
        $full = $dir . '/' . $f;
        if (!is_file($full)) continue;
        $ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
        if (!in_array($ext, $allowedExt)) continue;
        $hash = @md5_file($full);
        if (!$hash) continue;
        $sc = $scoreFile($f, $ext);
        if (!isset($byHash[$hash])) {
            $byHash[$hash] = ['filename' => $f, 'ext' => $ext, 'path' => $full, 'score' => $sc];
        } else {
            // If exact same filename in both dirs, keep it; if different filename with same image content, delete duplicate
            if ($byHash[$hash]['filename'] !== $f) {
                if ($sc > $byHash[$hash]['score']) {
                    $duplicateFilesToDelete[] = $byHash[$hash]['filename'];
                    $byHash[$hash] = ['filename' => $f, 'ext' => $ext, 'path' => $full, 'score' => $sc];
                } else {
                    $duplicateFilesToDelete[] = $f;
                }
            }
        }
    }
};

$scanDir($dir1);
if ($hasPublic) $scanDir($dir2);

// Hapus file duplikat fisik yang memiliki konten gambar sama
$deletedDuplicates = 0;
foreach (array_unique($duplicateFilesToDelete) as $dupName) {
    if (file_exists($dir1 . '/' . $dupName)) { @unlink($dir1 . '/' . $dupName); $deletedDuplicates++; }
    if ($hasPublic && file_exists($dir2 . '/' . $dupName)) { @unlink($dir2 . '/' . $dupName); $deletedDuplicates++; }
}

$photoList = array_values($byHash);
if (count($photoList) === 0) {
    echo json_encode(['status' => 'error', 'message' => 'Tidak ada file foto ditemukan di folder aktivitas']);
    exit();
}

// Pastikan setiap foto tersedia di kedua folder agar URL selalu valid
foreach ($photoList as $p) {
    $fname = $p['filename'];
    if (!file_exists($dir1 . '/' . $fname) && file_exists($p['path'])) {
        @copy($p['path'], $dir1 . '/' . $fname);
    }
    if ($hasPublic && !file_exists($dir2 . '/' . $fname) && file_exists($p['path'])) {
        @copy($p['path'], $dir2 . '/' . $fname);
    }
}

// 2. Ambil daftar sales aktif dari tabel sales_accounts
$salesPool = [];
$resSales = $conn->query("SELECT id, nama_lengkap, username FROM sales_accounts ORDER BY id ASC");
if ($resSales) {
    while ($row = $resSales->fetch_assoc()) {
        $nm = trim($row['nama_lengkap'] ?? '');
        $un = strtolower(trim($row['username'] ?? ''));
        if ($nm === '' || strpos($un, 'kacab') !== false || strpos($un, 'spv') !== false) continue;
        $salesPool[] = ['id' => intval($row['id']), 'nama' => $nm];
    }
}
if (count($salesPool) === 0) {
    $salesPool = [
        ['id' => 1, 'nama' => 'Regyawan Kurnia'],
        ['id' => 2, 'nama' => 'Rahmawati'],
        ['id' => 3, 'nama' => 'Erick Januar Lisapaly'],
        ['id' => 4, 'nama' => 'Yani Andriyani'],
        ['id' => 5, 'nama' => 'Jajang Nurjaman'],
        ['id' => 6, 'nama' => 'Rizki Rismawan'],
        ['id' => 7, 'nama' => 'Indah Pitaloka']
    ];
}

// 3. Hapus semua aktivitas lama (DB saja, foto tetap aman di disk)
$conn->query("DELETE FROM aktivitas");
$conn->query("DELETE FROM sales_checkins");

// 4. Template aktivitas natural
$templates = [
    [
        'tipe' => 'Pameran (Exhibition / Booth)',
        'lokasi' => ['Trans Studio Mall (TSM) Bandung', '23 Paskal Shopping Center', 'Festival Citylink Mall', 'Metro Indah Mall (MIM)', 'Paris Van Java (PVJ)', 'Miko Mall Kopo', 'Showroom Tunas Toyota Kiaracondong'],
        'ket' => [
            'Penjagaan booth pameran unit display Toyota dan penyebaran brosur promo akhir tahun.',
            'Melayani pengunjung booth pameran, penjelasan simulasi kredit DP ringan, dan pendataan prospek.',
            'Standby pameran mall, edukasi fitur Veloz & Innova Zenix Hybrid kepada pengunjung.',
            'Aktivitas pameran akhir pekan bersama tim, follow-up pengunjung yang tertarik test drive.'
        ]
    ],
    [
        'tipe' => 'Canvassing / Kunjungan Lapangan',
        'lokasi' => ['Kawasan Perkantoran Asia Afrika', 'Komplek Ruko Buah Batu', 'Sentra Bisnis Soekarno Hatta', 'Kawasan Industri Rancaekek', 'Pasar Induk Gedebage', 'Area Bisnis Antapani'],
        'ket' => [
            'Canvassing ke pelaku usaha dan perkantoran untuk penawaran unit niaga Hilux Rangga & Avanza.',
            'Kunjungan lapangan door-to-door area ruko dan toko, distribusi pricelist terbaru Desember.',
            'Silaturahmi ke customer fleet perusahaan dan penawaran program trade-in akhir tahun.',
            'Kunjungan prospek lapangan di area bisnis, mendata kebutuhan kendaraan operasional.'
        ]
    ],
    [
        'tipe' => 'Sapa Pelanggan & Door-to-Door',
        'lokasi' => ['Perumahan Batununggal Indah', 'Komplek Margahayu Raya', 'Perumahan Arcamanik Endah', 'Cluster Cidadap Setiabudi', 'Perumahan Ujungberung Regency', 'Komplek Andir Bandung'],
        'ket' => [
            'Sapa pelanggan langsung di area perumahan sambil menginformasikan promo servis & unit baru.',
            'Kunjungan ke rumah customer existing untuk menjaga hubungan baik dan mencari referensi.',
            'Kegiatan door-to-door residensial, membagikan kartu nama serta katalog promo Desember.',
            'Follow-up tatap muka dengan calon pembeli potensial di wilayah fokus 8 kecamatan.'
        ]
    ],
    [
        'tipe' => 'Test Drive & Follow Up',
        'lokasi' => ['Showroom Tunas Toyota Kiaracondong', 'Rumah Customer Kec. Antapani', 'Rumah Customer Kec. Buahbatu', 'Rumah Customer Kec. Andir', 'Rumah Customer Kec. Kiaracondong'],
        'ket' => [
            'Mendampingi customer melakukan test drive unit dan membahas paket kredit TAFS/ACC.',
            'Pertemuan langsung dengan prospek hot untuk finalisasi hitungan DP, cicilan, dan pilihan warna.',
            'Follow-up lanjutan hasil pameran bersama calon pembeli di showroom Kiaracondong.',
            'Presentasi spesifikasi unit dan simulasi angsuran kepada customer dan keluarga.'
        ]
    ],
    [
        'tipe' => 'Serah Terima Unit (Delivery)',
        'lokasi' => ['Area Delivery Tunas Toyota Kiaracondong', 'Showroom Tunas Toyota Kiaracondong'],
        'ket' => [
            'Proses serah terima unit baru kepada customer sekaligus aktivasi aplikasi M-Toyota & T-Care.',
            'Delivery unit Toyota kepada pelanggan, penjelasan fitur keselamatan dan jadwal servis berkala.',
            'Foto serah terima unit bersama customer dan kelengkapan dokumen BPKB/STNK sementara.'
        ]
    ],
    [
        'tipe' => 'Live TikTok & Digital Marketing',
        'lokasi' => ['Showroom Display Kiaracondong', 'Studio Digital Tunas Toyota Kiaracondong'],
        'ket' => [
            'Live streaming TikTok review unit display Calya, Agya, dan Avanza beserta promo DP ringan.',
            'Pembuatan konten video singkat promo Desember dan respon DM/komentar calon pembeli online.',
            'Sesi live showroom walkaround menjawab pertanyaan netizen seputar stok ready akhir tahun.'
        ]
    ]
];

$durations = [
    ['label' => '30 Menit', 'mins' => 30],
    ['label' => '45 Menit', 'mins' => 45],
    ['label' => '1 Jam', 'mins' => 60],
    ['label' => '1 Jam 30 Menit', 'mins' => 90],
    ['label' => '2 Jam', 'mins' => 120]
];

// Sebar tanggal natural 12 hari terakhir (termasuk hari ini 2026-12-10)
$baseDate = strtotime('2026-12-10');
$totalPhotos = count($photoList);
$inserted = 0;

$stmt = $conn->prepare("INSERT INTO aktivitas (sales_account_id, nama_sales, tipe_aktivitas, keterangan, lokasi, foto, status, sesi_waktu, waktu_pelaksanaan, durasi, laporan_hasil, jumlah_prospek, foto_laporan, waktu_selesai, created_at) VALUES (?, ?, ?, ?, ?, ?, 'Selesai', ?, ?, ?, ?, ?, ?, ?, ?)");

foreach ($photoList as $idx => $p) {
    // Seed deterministik namun natural per index
    mt_srand(1000 + $idx * 37);

    $sales = $salesPool[$idx % count($salesPool)];
    $tpl = $templates[mt_rand(0, count($templates) - 1)];
    $lokasi = $tpl['lokasi'][mt_rand(0, count($tpl['lokasi']) - 1)];
    $ket = $tpl['ket'][mt_rand(0, count($tpl['ket']) - 1)];
    $dur = $durations[mt_rand(0, count($durations) - 1)];

    // Sebar hari: ~15% hari ini (0), sisanya 1-11 hari lalu
    $daysAgo = ($idx < 18) ? 0 : mt_rand(1, 11);
    $dateStr = date('Y-m-d', strtotime("-{$daysAgo} days", $baseDate));

    // Jam mulai natural antara 08:15 - 16:45 (khusus hari ini max 16:50)
    $startHour = mt_rand(8, 16);
    $startMin = mt_rand(0, 55);
    if ($startHour === 8 && $startMin < 15) $startMin = 15;
    $waktuPelaksanaan = sprintf('%02d:%02d', $startHour, $startMin);

    $startTs = strtotime("{$dateStr} {$waktuPelaksanaan}:00");
    $endTs = $startTs + ($dur['mins'] * 60);
    $createdAt = date('Y-m-d H:i:s', $startTs);
    $waktuSelesai = date('Y-m-d H:i:s', $endTs);

    if ($startHour < 12) $sesiWaktu = 'Pagi';
    elseif ($startHour < 15) $sesiWaktu = 'Siang';
    else $sesiWaktu = 'Sore';

    $prospek = mt_rand(0, 4);
    $fname = $p['filename'];

    $stmt->bind_param(
        'isssssssssisss',
        $sales['id'],
        $sales['nama'],
        $tpl['tipe'],
        $ket,
        $lokasi,
        $fname,
        $sesiWaktu,
        $waktuPelaksanaan,
        $dur['label'],
        $ket,
        $prospek,
        $fname,
        $waktuSelesai,
        $createdAt
    );

    if ($stmt->execute()) {
        $inserted++;
    }
}

$stmt->close();
$conn->close();

echo json_encode([
    'status' => 'success',
    'total_photos_found' => $totalPhotos,
    'deleted_duplicate_files' => $deletedDuplicates,
    'inserted_activities' => $inserted,
    'sales_pool_count' => count($salesPool)
]);

