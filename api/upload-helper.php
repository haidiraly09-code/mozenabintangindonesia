<?php
/**
 * Helper untuk Upload File Foto
 * Menangani validasi dan penyimpanan file
 */

function handlePhotoUpload($photoParam = "photo", $oldPhotoPath = "") {
  // Cek apakah file di-upload
  if (!isset($_FILES[$photoParam]) || $_FILES[$photoParam]["error"] === UPLOAD_ERR_NO_FILE) {
    // Jika tidak ada file baru, gunakan foto lama
    return $oldPhotoPath;
  }

  $file = $_FILES[$photoParam];

  // Validasi error upload
  if ($file["error"] !== UPLOAD_ERR_OK) {
    error_log("Upload error: " . getUploadErrorMessage($file["error"]));
    return $oldPhotoPath; // Return old photo jika error, jangan throw
  }

  // Validasi tipe file
  $allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!in_array($file["type"], $allowedTypes)) {
    error_log("Invalid file type: " . $file["type"]);
    return $oldPhotoPath; // Return old photo jika type invalid
  }

  // Validasi ukuran (max 5MB)
  $maxSize = 5 * 1024 * 1024; // 5MB
  if ($file["size"] > $maxSize) {
    error_log("File too large: " . $file["size"] . " bytes");
    return $oldPhotoPath; // Return old photo jika terlalu besar
  }

  // Generate nama file unik
  $uploadDir = __DIR__ . "/../uploads/";
  
  try {
    if (!is_dir($uploadDir)) {
      if (!mkdir($uploadDir, 0755, true)) {
        error_log("Failed to create uploads directory");
        return $oldPhotoPath;
      }
    }
    
    // Dapatkan extension
    $ext = pathinfo($file["name"], PATHINFO_EXTENSION);
    $ext = strtolower($ext);
    
    if (empty($ext)) {
      $ext = "jpg"; // default
    }

    // Nama file: timestamp + sha1 hash
    $fileName = "photo_" . time() . "_" . sha1($file["name"] . mt_rand()) . "." . $ext;
    $filePath = $uploadDir . $fileName;

    // Upload file
    if (!move_uploaded_file($file["tmp_name"], $filePath)) {
      error_log("Failed to move uploaded file to: " . $filePath);
      return $oldPhotoPath;
    }
    
    error_log("Photo uploaded successfully: " . $fileName);

    // Hapus foto lama jika ada
    if (!empty($oldPhotoPath)) {
      $oldPath = __DIR__ . "/../" . $oldPhotoPath;
      if (file_exists($oldPath) && strpos($oldPhotoPath, "uploads/") !== false) {
        if (unlink($oldPath)) {
          error_log("Old photo deleted: " . $oldPhotoPath);
        }
      }
    }

    // Return path relatif dari web root
    return "uploads/" . $fileName;
    
  } catch (Exception $e) {
    error_log("Photo upload exception: " . $e->getMessage());
    return $oldPhotoPath; // Return old photo jika exception
  }
}

function getUploadErrorMessage($errorCode) {
  $errors = [
    UPLOAD_ERR_INI_SIZE => "File terlalu besar (melebihi upload_max_filesize)",
    UPLOAD_ERR_FORM_SIZE => "File terlalu besar (melebihi MAX_FILE_SIZE di form)",
    UPLOAD_ERR_PARTIAL => "File hanya ter-upload sebagian",
    UPLOAD_ERR_NO_FILE => "Tidak ada file yang di-upload",
    UPLOAD_ERR_NO_TMP_DIR => "Folder tmp tidak tersedia",
    UPLOAD_ERR_CANT_WRITE => "Gagal menulis file ke disk",
    UPLOAD_ERR_EXTENSION => "Upload dihentikan oleh extension",
  ];

  return $errors[$errorCode] ?? "Unknown upload error";
}
?>
