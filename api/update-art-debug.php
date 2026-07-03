<?php
// Start output buffering to catch any unexpected output
ob_start();

// Log to file for debugging
$debug_log = "c:\\xamp\\htdocs\\ART\\api\\debug.log";

// Write to log
file_put_contents($debug_log, "=== UPDATE-ART DEBUG ===\n", FILE_APPEND);
file_put_contents($debug_log, "Time: " . date('Y-m-d H:i:s') . "\n", FILE_APPEND);
file_put_contents($debug_log, "POST data: " . json_encode($_POST) . "\n", FILE_APPEND);

// Set headers first
header('Content-Type: application/json; charset=utf-8');

try {
    file_put_contents($debug_log, "Step 1: Loading config\n", FILE_APPEND);
    require_once 'config.php';
    require_once 'upload-helper.php';
    global $conn;
    
    file_put_contents($debug_log, "Step 2: Checking connection\n", FILE_APPEND);
    if (!$conn) {
        http_response_code(500);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "Database connection failed"]);
        exit;
    }
    
    file_put_contents($debug_log, "Step 3: Checking admin access\n", FILE_APPEND);
    if (!isAdmin()) {
        http_response_code(403);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "Akses ditolak"]);
        exit;
    }
    
    file_put_contents($debug_log, "Step 4: Getting POST data\n", FILE_APPEND);
    $id = isset($_POST['id']) ? intval($_POST['id']) : 0;
    $nama = isset($_POST['nama']) ? trim($_POST['nama']) : '';
    $keahlian = isset($_POST['keahlian']) ? trim($_POST['keahlian']) : '';
    $lokasi = isset($_POST['lokasi']) ? trim($_POST['lokasi']) : '';
    $deskripsi = isset($_POST['deskripsi']) ? trim($_POST['deskripsi']) : '';
    $telepon = isset($_POST['telepon']) ? trim($_POST['telepon']) : '';
    $pengalaman = isset($_POST['pengalaman']) ? intval($_POST['pengalaman']) : 0;
    $old_photo = isset($_POST['old_photo']) ? trim($_POST['old_photo']) : '';
    
    file_put_contents($debug_log, "Data: id=$id, nama=$nama, keahlian=$keahlian, lokasi=$lokasi\n", FILE_APPEND);
    
    // Validasi
    if (empty($id) || $id <= 0) {
        http_response_code(400);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "ID tidak valid"]);
        exit;
    }
    
    if (empty($nama)) {
        http_response_code(400);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "Nama harus diisi"]);
        exit;
    }
    
    if (empty($lokasi)) {
        http_response_code(400);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "Lokasi harus dipilih"]);
        exit;
    }
    
    if (!is_numeric($pengalaman) || $pengalaman < 0) {
        $pengalaman = 0;
    }
    
    file_put_contents($debug_log, "Step 5: Handling photo upload\n", FILE_APPEND);
    $photo_url = !empty($old_photo) ? $old_photo : '';
    
    if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
        try {
            $photo_url = handlePhotoUpload("photo", $old_photo);
            file_put_contents($debug_log, "Photo uploaded: $photo_url\n", FILE_APPEND);
        } catch (Exception $e) {
            file_put_contents($debug_log, "Photo upload error: " . $e->getMessage() . "\n", FILE_APPEND);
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

    file_put_contents($debug_log, "Step 6: Preparing UPDATE statement\n", FILE_APPEND);
    $sql = "UPDATE art SET nama=?, keahlian=?, lokasi=?, deskripsi=?, telepon=?, pengalaman=?, photo_url=? WHERE id=?";
    file_put_contents($debug_log, "SQL: $sql\n", FILE_APPEND);
    
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        http_response_code(500);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "Prepare error: " . $conn->error]);
        exit;
    }
    
    file_put_contents($debug_log, "Step 7: Binding parameters\n", FILE_APPEND);
    file_put_contents($debug_log, "Types: sssssisi\n", FILE_APPEND);
    file_put_contents($debug_log, "Values: $nama | $keahlian | $lokasi | $deskripsi | $telepon | $pengalaman | $photo_url | $id\n", FILE_APPEND);
    
    $bind_result = $stmt->bind_param("sssssisi", $nama, $keahlian, $lokasi, $deskripsi, $telepon, $pengalaman, $photo_url, $id);
    
    if (!$bind_result) {
        http_response_code(500);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "Bind param error: " . $stmt->error]);
        $stmt->close();
        exit;
    }
    
    file_put_contents($debug_log, "Step 8: Executing UPDATE\n", FILE_APPEND);
    $exec_result = $stmt->execute();
    
    if (!$exec_result) {
        http_response_code(500);
        ob_end_clean();
        echo json_encode(["status" => "error", "message" => "Execute error: " . $stmt->error]);
        $stmt->close();
        exit;
    }
    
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

    $keterangan = !empty($changes) ? implode(", ", $changes) : "Tidak ada perubahan data";

    file_put_contents($debug_log, "Step 9: Logging history\n", FILE_APPEND);
    $admin_nama = $_POST['admin_name'] ?? 'Budi Santoso';
    $history_result = logHistory($conn, $id, $nama, $keahlian, $lokasi, $deskripsi, $telepon, $pengalaman, $photo_url, 'update', $keterangan, $admin_nama);
    file_put_contents($debug_log, "History result: " . ($history_result ? "OK" : "FAILED") . "\n", FILE_APPEND);
    
    $stmt->close();
    
    file_put_contents($debug_log, "Step 10: Sending success response\n", FILE_APPEND);
    http_response_code(200);
    ob_end_clean();
    echo json_encode(["status" => "success", "message" => "Data berhasil diperbarui"]);
    
} catch (Exception $e) {
    file_put_contents($debug_log, "Exception: " . $e->getMessage() . "\n", FILE_APPEND);
    http_response_code(500);
    ob_end_clean();
    echo json_encode(["status" => "error", "message" => "Exception: " . $e->getMessage()]);
} finally {
    file_put_contents($debug_log, "Finally: Closing connection\n", FILE_APPEND);
    if ($conn) {
        $conn->close();
    }
    file_put_contents($debug_log, "Done\n\n", FILE_APPEND);
}
?>
