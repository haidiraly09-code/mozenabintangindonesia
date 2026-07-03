<?php
require_once 'config.php';
require_once 'upload-helper.php';

global $conn;

// Cek akses admin
if (!isAdmin()) {
    http_response_code(403);
    echo json_encode(["status" => "error", "message" => "Akses ditolak"]);
    exit;
}

try {
    $nama = isset($_POST['nama']) ? trim($_POST['nama']) : '';
    $keahlian = isset($_POST['keahlian']) ? trim($_POST['keahlian']) : '';
    $lokasi = isset($_POST['lokasi']) ? trim($_POST['lokasi']) : '';
    $deskripsi = isset($_POST['deskripsi']) ? trim($_POST['deskripsi']) : '';
    $telepon = isset($_POST['telepon']) ? trim($_POST['telepon']) : '';
    $pengalaman = isset($_POST['pengalaman']) ? intval($_POST['pengalaman']) : 0;
    $tanggal_lahir = isset($_POST['tanggal_lahir']) ? trim($_POST['tanggal_lahir']) : '';

    // Pastikan pengalaman valid
    if ($pengalaman < 0) {
        $pengalaman = 0;
    }

    // Validasi: nama wajib
    if (empty($nama)) {
        http_response_code(400);
        echo json_encode([
            "status" => "error", 
            "message" => "Nama harus diisi"
        ]);
        exit;
    }

    // Validasi: lokasi wajib
    if (empty($lokasi)) {
        http_response_code(400);
        echo json_encode([
            "status" => "error", 
            "message" => "Lokasi harus dipilih"
        ]);
        exit;
    }

    // Handle photo upload
    $photo_url = '';
    try {
        $photo_url = handlePhotoUpload("photo", "");
    } catch (Exception $e) {
        // Jika ada error upload, lanjutkan tanpa foto
        error_log("Photo upload warning: " . $e->getMessage());
    }

    // Read verification and work history parameters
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

    $sql = "INSERT INTO art (nama, keahlian, lokasi, deskripsi, telepon, tanggal_lahir, pengalaman, photo_url, verify_ktp, verify_skck, skck_expired, verify_sertifikat, sertifikat_nama, verify_kesehatan, job1_years, job1_title, job1_desc, job2_years, job2_title, job2_desc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        throw new Exception("Prepare error: " . $conn->error);
    }

    // Type: s=string, i=integer
    // Order: nama, keahlian, lokasi, deskripsi, telepon, tanggal_lahir, pengalaman, photo_url, verify_ktp, verify_skck, skck_expired, verify_sertifikat, sertifikat_nama, verify_kesehatan, job1_years, job1_title, job1_desc, job2_years, job2_title, job2_desc
    $stmt->bind_param("ssssssisiisisissssss", 
        $nama, $keahlian, $lokasi, $deskripsi, $telepon, $tanggal_lahir, $pengalaman, $photo_url,
        $verify_ktp, $verify_skck, $skck_expired, $verify_sertifikat, $sertifikat_nama, $verify_kesehatan,
        $job1_years, $job1_title, $job1_desc, $job2_years, $job2_title, $job2_desc
    );

    if (!$stmt->execute()) {
        throw new Exception("Execute error: " . $stmt->error);
    }

    $id = $stmt->insert_id;
    $admin_nama = $_POST['admin_name'] ?? 'Budi Santoso';
    $resultHistory = logHistory(
        $conn,
        $id,
        $nama,
        $keahlian,
        $lokasi,
        $deskripsi,
        $telepon,
        $pengalaman,
        $photo_url,
        'insert',
        'Menambahkan data baru',
        $admin_nama,
        '',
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
    
    http_response_code(201);
    echo json_encode(["status" => "success", "message" => "Data berhasil ditambah", "id" => $id]);
    
    $stmt->close();

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Error: " . $e->getMessage()]);
} finally {
    $conn->close();
}
?>