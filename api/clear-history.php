<?php
require_once 'config.php';

if (!isAdmin()) {
    http_response_code(403);
    echo json_encode(["status" => "error", "message" => "Akses ditolak"]);
    exit;
}

try {
    $sql = "TRUNCATE TABLE art_history";

    if ($conn->query($sql) === TRUE) {
        http_response_code(200);
        echo json_encode(["status" => "success", "message" => "Riwayat berhasil dihapus"]);
    } else {
        throw new Exception($conn->error);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Error: " . $e->getMessage()]);
} finally {
    $conn->close();
}
?>
