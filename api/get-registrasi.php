<?php
// CORS dan JSON header
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once 'config.php';

try {
  $conn = getConnection();
  
  // Get semua registrasi dengan filter status
  $status = $_GET['status'] ?? 'pending';
  $sql = "SELECT * FROM art_registrasi WHERE status = ? ORDER BY created_at DESC";
  
  $stmt = $conn->prepare($sql);
  $stmt->bind_param('s', $status);
  $stmt->execute();
  $result = $stmt->get_result();
  
  $data = [];
  while ($row = $result->fetch_assoc()) {
    $data[] = $row;
  }
  
  http_response_code(200);
  echo json_encode([
    'status' => 'success',
    'data' => $data,
    'count' => count($data)
  ]);

} catch (Exception $e) {
  http_response_code(500);
  echo json_encode([
    'status' => 'error',
    'message' => $e->getMessage()
  ]);
}
?>
