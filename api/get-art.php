<?php
require_once 'config.php';

try {
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $skill = isset($_GET['skill']) ? trim($_GET['skill']) : '';
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    $status = isset($_GET['status']) ? trim($_GET['status']) : 'aktif';

    $sql = "SELECT * FROM art WHERE status = ?";
    $params = [$status];
    $types = "s";

    // Jika ada parameter id, fetch single record
    if (!empty($id) && $id > 0) {
        $sql = "SELECT * FROM art WHERE id = ? AND status = ?";
        $params = [$id, $status];
        $types = "is";
    } else if (!empty($search)) {
        $sql .= " AND (nama LIKE ? OR deskripsi LIKE ?)";
        $search_param = "%{$search}%";
        $params[] = $search_param;
        $params[] = $search_param;
        $types .= "ss";
    }

    if (!empty($skill) && (empty($id) || $id <= 0)) {
        $sql .= " AND keahlian = ?";
        $params[] = $skill;
        $types .= "s";
    }

    if (empty($id) || $id <= 0) {
        $sql .= " ORDER BY created_at DESC";
    }

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception("Prepare error: " . $conn->error);
    }

    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }

    if (!$stmt->execute()) {
        throw new Exception("Execute error: " . $stmt->error);
    }

    $result = $stmt->get_result();
    $art = [];

    while ($row = $result->fetch_assoc()) {
        $art[] = $row;
    }

    http_response_code(200);
    echo json_encode(["status" => "success", "data" => $art]);
    
    $stmt->close();

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Error: " . $e->getMessage(), "data" => []]);
} finally {
    $conn->close();
}
?>