<?php
// CORS dan JSON header
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once 'config.php';

define('ADMIN_WA', '0895406663336');

try {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    throw new Exception('Method hanya POST', 405);
  }

  $id = $_POST['id'] ?? 0;

if (!$id) {
  throw new Exception('ID wajib', 400);
}
  $conn = getConnection();

  // Get data registrasi
  $stmt = $conn->prepare("SELECT * FROM art_registrasi WHERE id = ? AND status = 'pending'");
  $stmt->bind_param('i', $id);
  $stmt->execute();
  $result = $stmt->get_result();
  
  if ($result->num_rows === 0) {
    throw new Exception('Data registrasi tidak ditemukan atau sudah diproses', 404);
  }

  $registrasi = $result->fetch_assoc();

  // Read verification and work history parameters from POST request
  $verify_ktp = isset($_POST['verify_ktp']) ? intval($_POST['verify_ktp']) : 1;
  $verify_skck = isset($_POST['verify_skck']) ? intval($_POST['verify_skck']) : 1;
  $skck_expired = isset($_POST['skck_expired']) ? trim($_POST['skck_expired']) : '2027';
  $verify_sertifikat = isset($_POST['verify_sertifikat']) ? intval($_POST['verify_sertifikat']) : 1;
  $sertifikat_nama = isset($_POST['sertifikat_nama']) ? trim($_POST['sertifikat_nama']) : 'Sertifikat Pelatihan';
  $verify_kesehatan = isset($_POST['verify_kesehatan']) ? intval($_POST['verify_kesehatan']) : 1;
  
  $job1_years = isset($_POST['job1_years']) ? trim($_POST['job1_years']) : '';
  $job1_title = isset($_POST['job1_title']) ? trim($_POST['job1_title']) : '';
  $job1_desc = isset($_POST['job1_desc']) ? trim($_POST['job1_desc']) : '';
  
  $job2_years = isset($_POST['job2_years']) ? trim($_POST['job2_years']) : '';
  $job2_title = isset($_POST['job2_title']) ? trim($_POST['job2_title']) : '';
  $job2_desc = isset($_POST['job2_desc']) ? trim($_POST['job2_desc']) : '';

  $insert_stmt = $conn->prepare("
    INSERT INTO art (nama, keahlian, lokasi, deskripsi, telepon, tanggal_lahir, pengalaman, photo_url, status, verify_ktp, verify_skck, skck_expired, verify_sertifikat, sertifikat_nama, verify_kesehatan, job1_years, job1_title, job1_desc, job2_years, job2_title, job2_desc)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'aktif', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ");
  
  $insert_stmt->bind_param(
    'ssssssisiisisissssss',
    $registrasi['nama'],
    $registrasi['keahlian'],
    $registrasi['penempatan'],
    $registrasi['deskripsi_pengalaman'],
    $registrasi['telepon'],
    $registrasi['tanggal_lahir'],
    $registrasi['pengalaman'],
    $registrasi['foto_badan'],
    $verify_ktp,
    $verify_skck,
    $skck_expired,
    $verify_sertifikat,
    $sertifikat_nama,
    $verify_kesehatan,
    $job1_years,
    $job1_title,
    $job1_desc,
    $job2_years,
    $job2_title,
    $job2_desc
  );

  if (!$insert_stmt->execute()) {
    throw new Exception('Gagal insert ke tabel art: ' . $insert_stmt->error, 500);
  }

  $art_id = $conn->insert_id;

  // Update status registrasi jadi disetujui
  $update_stmt = $conn->prepare("UPDATE art_registrasi SET status = 'disetujui' WHERE id = ?");
  $update_stmt->bind_param('i', $id);
  
  if (!$update_stmt->execute()) {
    throw new Exception('Gagal update status registrasi', 500);
  }

  // Log ke history
  $admin_nama = $_POST['admin_name'] ?? 'Budi Santoso';
  logHistory($conn, $art_id, $registrasi['nama'], $registrasi['keahlian'], $registrasi['penempatan'], $registrasi['deskripsi_pengalaman'], $registrasi['telepon'], $registrasi['pengalaman'], $registrasi['foto_badan'], 'approve_registrasi', 'Menyetujui pendaftaran calon ART', $admin_nama, $registrasi['cv_url'], $verify_ktp, $verify_skck, $skck_expired, $verify_sertifikat, $sertifikat_nama, $verify_kesehatan, $job1_years, $job1_title, $job1_desc, $job2_years, $job2_title, $job2_desc);

  http_response_code(200);
  echo json_encode([
    'status' => 'success',
    'message' => 'Pendaftar disetujui dan masuk ke pekerja aktif',
    'art_id' => $art_id
  ]);

} catch (Exception $e) {
  http_response_code($e->getCode() ?: 500);
  echo json_encode([
    'status' => 'error',
    'message' => $e->getMessage()
  ]);
}
?>
