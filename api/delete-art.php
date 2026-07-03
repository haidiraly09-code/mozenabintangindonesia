<?php
require_once 'config.php';

global $conn;

if (!isAdmin()) {
    http_response_code(403);
    echo json_encode(["status" => "error", "message" => "Akses ditolak"]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);
$id = isset($data['id']) ? intval($data['id']) : 0;

if (empty($id) || $id <= 0) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "ID tidak valid"]);
    exit;
}

try {
    // Ambil data sebelum dihapus untuk history
    $sql_get = "SELECT * FROM art WHERE id=?";
    $stmt_get = $conn->prepare($sql_get);
    
    if (!$stmt_get) {
        throw new Exception("Prepare error: " . $conn->error);
    }
    
    $stmt_get->bind_param("i", $id);
    $stmt_get->execute();
    $result = $stmt_get->get_result();
    $row = $result->fetch_assoc();
    
    if (!$row) {
        http_response_code(404);
        echo json_encode(["status" => "error", "message" => "Data tidak ditemukan"]);
        $stmt_get->close();
        exit;
    }
    
    // Soft delete - ubah status jadi tidak aktif
    $sql = "UPDATE art SET status='tidak_aktif' WHERE id=?";
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        throw new Exception("Prepare error: " . $conn->error);
    }
    
    $stmt->bind_param("i", $id);
    
    if (!$stmt->execute()) {
        throw new Exception("Execute error: " . $stmt->error);
    }
    
    // Log ke history
    $admin_nama = $data['admin_name'] ?? 'Budi Santoso';
    logHistory($conn, $id, $row['nama'], $row['keahlian'], $row['lokasi'], $row['deskripsi'], $row['telepon'], $row['pengalaman'], $row['photo_url'], 'delete', 'Menghapus data (status diubah menjadi tidak aktif)', $admin_nama);
    
    http_response_code(200);
    echo json_encode(["status" => "success", "message" => "Data berhasil dihapus"]);
    
    $stmt_get->close();
    $stmt->close();
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Error: " . $e->getMessage()]);
} finally {
    $conn->close();
}
?>