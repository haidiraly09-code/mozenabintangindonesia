<?php
// CORS dan JSON header
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once 'config.php';

try {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    throw new Exception('Method hanya POST', 405);
  }

  $id = isset($_POST['id']) ? intval($_POST['id']) : 0;

  if (!$id) {
    throw new Exception('ID registrasi wajib', 400);
  }

  $conn = getConnection();

  // Ambil path foto sebelum dihapus
  $stmt = $conn->prepare("SELECT foto_badan FROM art_registrasi WHERE id = ?");
  $stmt->bind_param('i', $id);
  $stmt->execute();
  $result = $stmt->get_result();

  if ($result->num_rows === 0) {
    throw new Exception('Data registrasi tidak ditemukan', 404);
  }

  $registrasi = $result->fetch_assoc();

  // Hapus record dari database (tanpa cek status)
  $del = $conn->prepare("DELETE FROM art_registrasi WHERE id = ?");
  $del->bind_param('i', $id);

  if (!$del->execute()) {
    throw new Exception('Gagal menghapus data', 500);
  }

  // Hapus foto dari server jika ada
  if (!empty($registrasi['foto_badan'])) {
    $foto_path = __DIR__ . '/../' . $registrasi['foto_badan'];
    if (file_exists($foto_path)) {
      @unlink($foto_path);
    }
  }

  http_response_code(200);
  echo json_encode([
    'status'  => 'success',
    'message' => 'Data registrasi berhasil dihapus'
  ]);

} catch (Exception $e) {
  http_response_code($e->getCode() ?: 500);
  echo json_encode([
    'status'  => 'error',
    'message' => $e->getMessage()
  ]);
}
?>