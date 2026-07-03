<?php
// Configuração de erro - sempre retorna JSON
error_reporting(E_ALL);
ini_set('display_errors', 0); // Não mostrar HTML errors
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    header('Content-Type: application/json');
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Server Error: $errstr"]);
    exit;
});

// Koneksi Database
$servername = "localhost";
$username = "root";
$password = "";
$dbname = "art_db";

$conn = new mysqli($servername, $username, $password, $dbname);

// Check koneksi
if ($conn->connect_error) {
    header('Content-Type: application/json');
    http_response_code(500);
    die(json_encode(["status" => "error", "message" => "Koneksi database gagal. Pastikan database 'art_db' sudah dibuat. Error: " . $conn->connect_error]));
}

$conn->set_charset("utf8mb4");

// Fungsi untuk get koneksi
function getConnection() {
    global $conn;
    return $conn;
}

// Fungsi untuk log history
function logHistory($conn, $art_id, $nama, $keahlian, $lokasi, $deskripsi, $telepon, $pengalaman, $photo_url, $aksi, $keterangan = '', $admin_nama = 'Budi Santoso', $cv_url = '', $verify_ktp = 1, $verify_skck = 1, $skck_expired = '2027', $verify_sertifikat = 1, $sertifikat_nama = 'Sertifikat Pelatihan', $verify_kesehatan = 1, $job1_years = '', $job1_title = '', $job1_desc = '', $job2_years = '', $job2_title = '', $job2_desc = '') {
    try {
        $sql = "INSERT INTO art_history (art_id, nama, keahlian, lokasi, deskripsi, telepon, pengalaman, photo_url, cv_url, aksi, keterangan, admin_nama, verify_ktp, verify_skck, skck_expired, verify_sertifikat, sertifikat_nama, verify_kesehatan, job1_years, job1_title, job1_desc, job2_years, job2_title, job2_desc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt = $conn->prepare($sql);
        
        if (!$stmt) {
            error_log("Prepare error: " . $conn->error);
            return false;
        }
        
        $stmt->bind_param("isssssisssssiisisissssss", 
            $art_id, $nama, $keahlian, $lokasi, $deskripsi, $telepon, $pengalaman, $photo_url, $cv_url, $aksi, $keterangan, $admin_nama,
            $verify_ktp, $verify_skck, $skck_expired, $verify_sertifikat, $sertifikat_nama, $verify_kesehatan,
            $job1_years, $job1_title, $job1_desc, $job2_years, $job2_title, $job2_desc
        );
        $result = $stmt->execute();
        $stmt->close();
        return $result;
    } catch (Exception $e) {
        error_log("logHistory error: " . $e->getMessage());
        return false;
    }
}

// Validasi akses admin (simple check)
function isAdmin() {
    return isset($_GET['admin']) && $_GET['admin'] === 'true';
}

header('Content-Type: application/json; charset=utf-8');
?>