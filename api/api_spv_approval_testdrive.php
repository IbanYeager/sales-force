<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, PUT, DELETE");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once 'koneksi.php';

// Pastikan kolom kacab_approval tersedia untuk alur approval 2 tahap (Sales -> SPV -> Kacab)
$colCheck = $conn ? $conn->query("SHOW COLUMNS FROM tabel_test_drive_request LIKE 'kacab_approval'") : false;
if ($colCheck && $colCheck->num_rows === 0) {
    $conn->query("ALTER TABLE tabel_test_drive_request ADD COLUMN kacab_approval VARCHAR(50) NULL DEFAULT 'Pending'");
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $spv = isset($_GET['spv']) ? $_GET['spv'] : '';
        if (!empty($spv)) {
            $sql = "SELECT r.*, u.model, u.type, u.warna, u.tahun 
                    FROM tabel_test_drive_request r 
                    LEFT JOIN tabel_test_drive_unit u ON r.id_unit = u.id
                    LEFT JOIN sales_accounts sa ON r.nama_sales = sa.nama_lengkap
                    WHERE sa.nama_spv = '" . $conn->real_escape_string($spv) . "'
                    ORDER BY r.created_at DESC";
        } else {
            $sql = "SELECT r.*, u.model, u.type, u.warna, u.tahun 
                    FROM tabel_test_drive_request r 
                    LEFT JOIN tabel_test_drive_unit u ON r.id_unit = u.id
                    ORDER BY r.created_at DESC";
        }
        $result = $conn ? $conn->query($sql) : false;
        $data = [];
        if ($result && $result->num_rows > 0) {
            while ($row = $result->fetch_assoc()) {
                $data[] = $row;
            }
        }

        if (empty($data)) {
            $data = [];
        }

        echo json_encode(["status" => "success", "data" => $data]);
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        if (!$data || !isset($data['id']) || !isset($data['status'])) {
            echo json_encode(["status" => "error", "message" => "Data tidak lengkap"]);
            exit;
        }

        $id = (int)$data['id'];
        $approval_status = $data['status']; // 'Approved' or 'Rejected'
        $role = strtolower(trim($data['role'] ?? 'spv'));
        $spv_nama = $data['spv_nama'] ?? 'SPV System';

        if ($role === 'kacab') {
            $kacab_status = ($approval_status === 'Approved') ? 'Approved' : 'Rejected';
            $db_status = ($approval_status === 'Approved') ? 'Disetujui' : 'Ditolak Kacab';
            $stmt = $conn->prepare("UPDATE tabel_test_drive_request SET status=?, kacab_approval=? WHERE id=?");
            $stmt->bind_param("ssi", $db_status, $kacab_status, $id);
        } else {
            $spv_status = ($approval_status === 'Approved') ? 'Approved' : 'Rejected';
            $db_status = ($approval_status === 'Approved') ? 'Menunggu Kacab' : 'Ditolak SPV';
            $stmt = $conn->prepare("UPDATE tabel_test_drive_request SET status=?, spv_approval=? WHERE id=?");
            $stmt->bind_param("ssi", $db_status, $spv_status, $id);
        }
        
        if ($stmt->execute()) {
            if ($role === 'kacab' && $approval_status === 'Approved') {
                // Get Sales phone to send WA when Kacab approves
                $q_data = $conn->query("SELECT r.nama_sales, r.nama_customer, u.model, sa.no_hp as hp_sales 
                                        FROM tabel_test_drive_request r 
                                        LEFT JOIN sales_accounts sa ON r.nama_sales = sa.nama_lengkap 
                                        LEFT JOIN tabel_test_drive_unit u ON r.id_unit = u.id 
                                        WHERE r.id = $id");
                if ($q_data && $q_data->num_rows > 0) {
                    $row = $q_data->fetch_assoc();
                    $hp_sales = $row['hp_sales'];
                    $cust = $row['nama_customer'];
                    $model = $row['model'];

                    if (!empty($hp_sales)) {
                        $wa_msg = "Halo! Pengajuan Test Drive untuk customer *" . $cust . "* (Unit: " . $model . ") telah *DISETUJUI KACAB*. Silakan cek menu Test Drive!";
                        $wa_url = "http://" . $_SERVER['HTTP_HOST'] . dirname($_SERVER['PHP_SELF']) . "/api_wa_gateway.php";
                        $ch = curl_init($wa_url);
                        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
                        curl_setopt($ch, CURLOPT_POST, true);
                        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode(['phone' => $hp_sales, 'message' => $wa_msg]));
                        curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/json'));
                        curl_exec($ch);
                        curl_close($ch);
                    }
                }
            }
            echo json_encode(["status" => "success", "message" => "Status berhasil diupdate", "new_status" => $db_status]);
        } else {
            echo json_encode(["status" => "error", "message" => "Gagal update data: " . $stmt->error]);
        }
        $stmt->close();
        break;

    case 'DELETE':
        $data = json_decode(file_get_contents("php://input"), true);
        if (!$data || !isset($data['id'])) {
            echo json_encode(["status" => "error", "message" => "Data tidak lengkap"]);
            exit;
        }

        $id = (int)$data['id'];
        
        $stmt = $conn->prepare("DELETE FROM tabel_test_drive_request WHERE id=?");
        $stmt->bind_param("i", $id);
        
        if ($stmt->execute()) {
            echo json_encode(["status" => "success", "message" => "Test Drive berhasil dihapus"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Gagal hapus data: " . $stmt->error]);
        }
        $stmt->close();
        break;

    default:
        echo json_encode(["status" => "error", "message" => "Method not allowed"]);
        break;
}
$conn->close();
?>
