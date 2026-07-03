<?php
// CORS dan JSON header
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once 'config.php';

global $conn;

try {

    // Validasi method POST
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Method hanya POST', 405);
    }

    // Ambil data dari POST
    $nama          = $_POST['nama'] ?? '';
    $telepon       = $_POST['telepon'] ?? '';
    $tanggal_lahir = $_POST['tanggal_lahir'] ?? '';
    $keahlian      = $_POST['keahlian'] ?? '';
    $pengalaman    = intval($_POST['pengalaman'] ?? 0);
    $deskripsi     = $_POST['deskripsi'] ?? '';
    $penempatan    = $_POST['penempatan'] ?? '';
    $cv_url        = $_POST['cv_url'] ?? '';

    // Bersihkan data
    $nama          = trim($nama);
    $telepon       = trim($telepon);
    $tanggal_lahir = trim($tanggal_lahir);
    $keahlian      = trim($keahlian);
    $deskripsi     = trim($deskripsi);
    $penempatan    = trim($penempatan);
    $cv_url        = trim($cv_url);

    // Validasi field wajib
    if (
        empty($nama) ||
        empty($telepon) ||
        empty($tanggal_lahir) ||
        empty($keahlian) ||
        empty($penempatan)
    ) {
        throw new Exception('Data tidak lengkap', 400);
    }

    // Handle upload foto
    $foto_badan = '';

    if (
        isset($_FILES['foto_badan']) &&
        $_FILES['foto_badan']['error'] === UPLOAD_ERR_OK
    ) {

        $file = $_FILES['foto_badan'];

        // Validasi tipe file
        $allowed_types = [
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp'
        ];

        if (!in_array($file['type'], $allowed_types)) {
            throw new Exception('Tipe file tidak didukung', 400);
        }

        // Validasi ukuran file max 5MB
        if ($file['size'] > 5 * 1024 * 1024) {
            throw new Exception('Ukuran file terlalu besar (max 5MB)', 400);
        }

        // Folder upload
        $upload_dir = __DIR__ . '/../uploads/registrasi';

        // Buat folder jika belum ada
        if (!is_dir($upload_dir)) {
            mkdir($upload_dir, 0755, true);
        }

        // Generate nama file unik
        $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

        $filename = 'registrasi_' . time() . '_' . uniqid() . '.' . $ext;

        $upload_path = $upload_dir . '/' . $filename;

        // Upload file
        if (!move_uploaded_file($file['tmp_name'], $upload_path)) {
            throw new Exception('Gagal upload file', 500);
        }

        // Simpan path ke database
        $foto_badan = 'uploads/registrasi/' . $filename;

    } else {

        throw new Exception('Foto wajib diunggah', 400);

    }

    // Koneksi database
    $conn = getConnection();

    // Query insert
    $stmt = $conn->prepare("
        INSERT INTO art_registrasi 
        (
            nama,
            telepon,
            tanggal_lahir,
            keahlian,
            pengalaman,
            deskripsi_pengalaman,
            foto_badan,
            penempatan,
            cv_url,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    ");

    // CEK prepare berhasil
    if (!$stmt) {
        throw new Exception('Prepare statement gagal: ' . $conn->error, 500);
    }

    /*
        s = string
        i = integer

        Urutan:
        nama          = s
        telepon       = s
        tanggal_lahir = s
        keahlian      = s
        pengalaman    = i
        deskripsi     = s
        foto_badan    = s
        penempatan    = s
        cv_url        = s
    */

    $stmt->bind_param(
        'ssssissss',
        $nama,
        $telepon,
        $tanggal_lahir,
        $keahlian,
        $pengalaman,
        $deskripsi,
        $foto_badan,
        $penempatan,
        $cv_url
    );

    // Execute query
    if (!$stmt->execute()) {
        throw new Exception(
            'Gagal menyimpan data: ' . $stmt->error,
            500
        );
    }

    // Response sukses
    http_response_code(201);

    echo json_encode([
        'status'  => 'success',
        'message' => 'Registrasi berhasil! Tunggu informasi selanjutnya.',
        'id'      => $conn->insert_id
    ]);

} catch (Exception $e) {

    http_response_code(
        $e->getCode() ?: 500
    );

    echo json_encode([
        'status'  => 'error',
        'message' => $e->getMessage()
    ]);

}
?>