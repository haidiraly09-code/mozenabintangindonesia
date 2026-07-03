<?php
require_once 'config.php';

global $conn;

if (!isAdmin()) {
    http_response_code(403);
    echo json_encode(["status" => "error", "message" => "Akses ditolak"]);
    exit;
}

try {
    $sql = "SELECT * FROM art_history ORDER BY changed_at DESC LIMIT 100";
    $result = $conn->query($sql);

    if (!$result) {
        throw new Exception("Query error: " . $conn->error);
    }

    $history = [];
    while ($row = $result->fetch_assoc()) {
        $history[] = $row;
    }

    http_response_code(200);
    echo json_encode(["status" => "success", "data" => $history]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Error: " . $e->getMessage(), "data" => []]);
} finally {
    $conn->close();
}
?>