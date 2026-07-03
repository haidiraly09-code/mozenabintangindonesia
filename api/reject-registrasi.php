<?php
// CORS dan JSON header
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once 'config.php';

try {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    throw new Exception('Method hanya POST', 405);
  }

  $id = $_POST['id'] ?? 0;
  $keterangan = $_POST['keterangan'] ?? '';

  if (!$id) {
    throw new Exception('ID registrasi wajib', 400);
  }

  $conn = getConnection();

  // Get data registrasi untuk hapus foto nanti
  $stmt = $conn->prepare("SELECT foto_badan FROM art_registrasi WHERE id = ? AND status = 'pending'");
  $stmt->bind_param('i', $id);
  $stmt->execute();
  $result = $stmt->get_result();
  
  if ($result->num_rows === 0) {
    throw new Exception('Data registrasi tidak ditemukan atau sudah diproses', 404);
  }

  $registrasi = $result->fetch_assoc();

  // Update status registrasi jadi ditolak
  $update_stmt = $conn->prepare("UPDATE art_registrasi SET status = 'ditolak', keterangan = ? WHERE id = ?");
  $update_stmt->bind_param('si', $keterangan, $id);
  
  if (!$update_stmt->execute()) {
    throw new Exception('Gagal update status', 500);
  }

  // Hapus foto dari server (optional, tapi cleanup)
  if (!empty($registrasi['foto_badan'])) {
    $foto_path = __DIR__ . '/../' . $registrasi['foto_badan'];
    if (file_exists($foto_path)) {
      @unlink($foto_path);
    }
  }

  http_response_code(200);
  echo json_encode([
    'status' => 'success',
    'message' => 'Pendaftar ditolak'
  ]);

} catch (Exception $e) {
  http_response_code($e->getCode() ?: 500);
  echo json_encode([
    'status' => 'error',
    'message' => $e->getMessage()
  ]);
}
?>
