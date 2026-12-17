<?php
// api_testdrive.php
error_reporting(0);
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET");

require 'koneksi.php';

// Pastikan unit test drive cabang hanya Veloz dan Rangga yang aktif/tersedia
$checkVeloz = $conn->query("SELECT id FROM tabel_test_drive_unit WHERE LOWER(model) LIKE '%veloz%' LIMIT 1");
if ($checkVeloz && $checkVeloz->num_rows === 0) {
    $conn->query("INSERT INTO tabel_test_drive_unit (model, type, warna, tahun, ketersediaan) VALUES ('Toyota Veloz', 'Q TSS CVT', 'Platinum White Pearl', '2026', 'tersedia')");
}
$checkRangga = $conn->query("SELECT id FROM tabel_test_drive_unit WHERE LOWER(model) LIKE '%rangga%' LIMIT 1");
if ($checkRangga && $checkRangga->num_rows === 0) {
    $conn->query("INSERT INTO tabel_test_drive_unit (model, type, warna, tahun, ketersediaan) VALUES ('Toyota Hilux Rangga', '2.4 DSL Standard M/T', 'White', '2026', 'tersedia')");
}
$conn->query("UPDATE tabel_test_drive_unit SET ketersediaan = 'tersedia' WHERE (LOWER(model) LIKE '%veloz%' OR LOWER(model) LIKE '%rangga%') AND LOWER(COALESCE(ketersediaan, '')) != 'tersedia'");

$query = "SELECT id, model, type, warna, tahun, ketersediaan FROM tabel_test_drive_unit WHERE (LOWER(model) LIKE '%veloz%' OR LOWER(model) LIKE '%rangga%') ORDER BY model ASC";
$result = $conn->query($query);

if ($result) {
    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }
    echo json_encode(["status" => "success", "data" => $data]);
} else {
    echo json_encode(["status" => "error", "message" => "Gagal mengambil data: " . $conn->error]);
}

$conn->close();
?>
