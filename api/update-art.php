<?php
require_once 'config.php';
require_once 'upload-helper.php';
global $conn;

header('Content-Type: application/json; charset=utf-8');

if (!$conn) {
    http_response_code(500);
    die(json_encode(["status" => "error", "message" => "Database connection failed"]));
}

if (!isAdmin()) {
    http_response_code(403);
    die(json_encode(["status" => "error", "message" => "Akses ditolak"]));
}

$id = isset($_POST['id']) ? intval($_POST['id']) : 0;
$nama = isset($_POST['nama']) ? trim($_POST['nama']) : '';
$keahlian = isset($_POST['keahlian']) ? trim($_POST['keahlian']) : '';
$lokasi = isset($_POST['lokasi']) ? trim($_POST['lokasi']) : '';
$deskripsi = isset($_POST['deskripsi']) ? trim($_POST['deskripsi']) : '';
$telepon = isset($_POST['telepon']) ? trim($_POST['telepon']) : '';
$pengalaman = isset($_POST['pengalaman']) ? intval($_POST['pengalaman']) : 0;
$tanggal_lahir = isset($_POST['tanggal_lahir']) ? trim($_POST['tanggal_lahir']) : '';
$old_photo = isset($_POST['old_photo']) ? trim($_POST['old_photo']) : '';

// Verification and work history parameters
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

// Validasi
if (empty($id) || $id <= 0) {
    http_response_code(400);
    die(json_encode(["status" => "error", "message" => "ID tidak valid"]));
}

if (empty($nama)) {
    http_response_code(400);
    die(json_encode(["status" => "error", "message" => "Nama harus diisi"]));
}

if (empty($lokasi)) {
    http_response_code(400);
    die(json_encode(["status" => "error", "message" => "Lokasi harus dipilih"]));
}

if (!is_numeric($pengalaman) || $pengalaman < 0) {
    $pengalaman = 0;
}

// Initialize photo_url
$photo_url = !empty($old_photo) ? $old_photo : '';

// Handle photo upload
if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
    try {
        $photo_url = handlePhotoUpload("photo", $old_photo);
    } catch (Exception $e) {
        $photo_url = !empty($old_photo) ? $old_photo : '';
    }
}

// Fetch original data before update for delta comparison
$old_nama = '';
$old_keahlian = '';
$old_lokasi = '';
$old_deskripsi = '';
$old_telepon = '';
$old_pengalaman = 0;
$old_photo_url = '';

$sql_get = "SELECT * FROM art WHERE id = ?";
$stmt_get = $conn->prepare($sql_get);
if ($stmt_get) {
    $stmt_get->bind_param("i", $id);
    $stmt_get->execute();
    $result_get = $stmt_get->get_result();
    if ($old = $result_get->fetch_assoc()) {
        $old_nama = $old['nama'] ?? '';
        $old_keahlian = $old['keahlian'] ?? '';
        $old_lokasi = $old['lokasi'] ?? '';
        $old_deskripsi = $old['deskripsi'] ?? '';
        $old_telepon = $old['telepon'] ?? '';
        $old_pengalaman = isset($old['pengalaman']) ? intval($old['pengalaman']) : 0;
        $old_photo_url = $old['photo_url'] ?? '';
    }
    $stmt_get->close();
}

// Prepare and execute update
$sql = "UPDATE art SET nama=?, keahlian=?, lokasi=?, deskripsi=?, telepon=?, tanggal_lahir=?, pengalaman=?, photo_url=?, verify_ktp=?, verify_skck=?, skck_expired=?, verify_sertifikat=?, sertifikat_nama=?, verify_kesehatan=?, job1_years=?, job1_title=?, job1_desc=?, job2_years=?, job2_title=?, job2_desc=? WHERE id=?";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    die(json_encode(["status" => "error", "message" => "Prepare error: " . $conn->error]));
}

if (!$stmt->bind_param("ssssssisiisisissssssi", $nama, $keahlian, $lokasi, $deskripsi, $telepon, $tanggal_lahir, $pengalaman, $photo_url, $verify_ktp, $verify_skck, $skck_expired, $verify_sertifikat, $sertifikat_nama, $verify_kesehatan, $job1_years, $job1_title, $job1_desc, $job2_years, $job2_title, $job2_desc, $id)) {
    http_response_code(500);
    $stmt->close();
    die(json_encode(["status" => "error", "message" => "Bind param error: " . $stmt->error]));
}

if (!$stmt->execute()) {
    http_response_code(500);
    $stmt->close();
    die(json_encode(["status" => "error", "message" => "Execute error: " . $stmt->error]));
}

$stmt->close();

// Compare differences for details
$changes = [];
if ($old_nama !== $nama) {
    $changes[] = "Nama: '{$old_nama}' ➔ '{$nama}'";
}
if ($old_keahlian !== $keahlian) {
    $changes[] = "Keahlian: '{$old_keahlian}' ➔ '{$keahlian}'";
}
if ($old_lokasi !== $lokasi) {
    $changes[] = "Lokasi: '{$old_lokasi}' ➔ '{$lokasi}'";
}
if ($old_deskripsi !== $deskripsi) {
    $changes[] = "Deskripsi diperbarui";
}
if ($old_telepon !== $telepon) {
    $changes[] = "Telepon: '{$old_telepon}' ➔ '{$telepon}'";
}
if ($old_pengalaman !== $pengalaman) {
    $changes[] = "Pengalaman: {$old_pengalaman} Thn ➔ {$pengalaman} Thn";
}
if ($old_photo_url !== $photo_url) {
    $changes[] = "Foto profil diperbarui";
}

$keterangan = !empty($changes) ? implode(", ", $changes) : "Memperbarui data verifikasi / riwayat pekerjaan";

// Log history and return success
$admin_nama = $_POST['admin_name'] ?? 'Budi Santoso';
logHistory($conn, $id, $nama, $keahlian, $lokasi, $deskripsi, $telepon, $pengalaman, $photo_url, 'update', $keterangan, $admin_nama, '', $verify_ktp, $verify_skck, $skck_expired, $verify_sertifikat, $sertifikat_nama, $verify_kesehatan, $job1_years, $job1_title, $job1_desc, $job2_years, $job2_title, $job2_desc);
$conn->close();

http_response_code(200);
echo json_encode(["status" => "success", "message" => "Data berhasil diperbarui"]);
?>