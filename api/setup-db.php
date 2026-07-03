<?php
/**
 * SETUP DATABASE SCRIPT
 * Jalankan file ini di browser: http://localhost/ART/api/setup-db.php
 * Gunakan untuk membuat/recreate database art_db
 */

$servername = "localhost";
$username = "root";
$password = "";
$dbname = "art_db";

// Koneksi tanpa select database dulu
$conn = new mysqli($servername, $username, $password);

if ($conn->connect_error) {
    die(json_encode([
        "status" => "error",
        "message" => "Koneksi gagal: " . $conn->connect_error
    ]));
}

$conn->set_charset("utf8mb4");

echo "<h2>🔧 Setup Database PT. Mozena Bintang Indonesia</h2>";
echo "<pre>";

try {
    // 1. DROP DATABASE jika sudah ada
    echo "1. Menghapus database lama (jika ada)...\n";
    $conn->query("DROP DATABASE IF EXISTS $dbname");
    echo "   ✓ OK\n\n";

    // 2. CREATE DATABASE
    echo "2. Membuat database baru...\n";
    if (!$conn->query("CREATE DATABASE $dbname")) {
        throw new Exception("Gagal membuat database: " . $conn->error);
    }
    echo "   ✓ Database '$dbname' berhasil dibuat\n\n";

    // 3. SELECT DATABASE
    if (!$conn->select_db($dbname)) {
        throw new Exception("Gagal select database: " . $conn->error);
    }

    // 4. CREATE TABLES
    echo "3. Membuat tabel-tabel...\n";

    $tables = [
        "art" => "
            CREATE TABLE art (
                id INT PRIMARY KEY AUTO_INCREMENT,
                nama VARCHAR(100) NOT NULL,
                keahlian VARCHAR(100),
                lokasi VARCHAR(100),
                deskripsi TEXT,
                telepon VARCHAR(20),
                tanggal_lahir DATE,
                pengalaman INT DEFAULT 0,
                photo_url VARCHAR(500),
                status ENUM('aktif', 'tidak_aktif') DEFAULT 'aktif',
                verify_ktp TINYINT DEFAULT 1,
                verify_skck TINYINT DEFAULT 1,
                skck_expired VARCHAR(100) DEFAULT '2027',
                verify_sertifikat TINYINT DEFAULT 1,
                sertifikat_nama VARCHAR(255) DEFAULT 'Sertifikat Pelatihan',
                verify_kesehatan TINYINT DEFAULT 1,
                job1_years VARCHAR(50) DEFAULT '',
                job1_title VARCHAR(150) DEFAULT '',
                job1_desc TEXT,
                job2_years VARCHAR(50) DEFAULT '',
                job2_title VARCHAR(150) DEFAULT '',
                job2_desc TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ",
        "art_history" => "
            CREATE TABLE art_history (
                id INT PRIMARY KEY AUTO_INCREMENT,
                art_id INT,
                nama VARCHAR(100),
                keahlian VARCHAR(100),
                lokasi VARCHAR(100),
                deskripsi TEXT,
                telepon VARCHAR(20),
                pengalaman INT,
                photo_url VARCHAR(500),
                cv_url VARCHAR(500) DEFAULT '',
                aksi VARCHAR(50),
                keterangan TEXT,
                admin_nama VARCHAR(100) DEFAULT 'Budi Santoso',
                verify_ktp TINYINT DEFAULT 1,
                verify_skck TINYINT DEFAULT 1,
                skck_expired VARCHAR(100) DEFAULT '2027',
                verify_sertifikat TINYINT DEFAULT 1,
                sertifikat_nama VARCHAR(255) DEFAULT 'Sertifikat Pelatihan',
                verify_kesehatan TINYINT DEFAULT 1,
                job1_years VARCHAR(50) DEFAULT '',
                job1_title VARCHAR(150) DEFAULT '',
                job1_desc TEXT,
                job2_years VARCHAR(50) DEFAULT '',
                job2_title VARCHAR(150) DEFAULT '',
                job2_desc TEXT,
                changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ",
        "art_registrasi" => "
            CREATE TABLE art_registrasi (
                id INT PRIMARY KEY AUTO_INCREMENT,
                nama VARCHAR(100) NOT NULL,
                telepon VARCHAR(20) NOT NULL,
                tanggal_lahir DATE,
                keahlian VARCHAR(100),
                pengalaman INT DEFAULT 0,
                deskripsi_pengalaman TEXT,
                foto_badan VARCHAR(500),
                penempatan VARCHAR(100),
                cv_url VARCHAR(500),
                status ENUM('pending', 'disetujui', 'ditolak') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                keterangan TEXT
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        "
    ];

    foreach ($tables as $table_name => $sql) {
        if (!$conn->query($sql)) {
            throw new Exception("Gagal membuat tabel '$table_name': " . $conn->error);
        }
        echo "   ✓ Tabel '$table_name' berhasil dibuat\n";
    }
    echo "\n";

    // 5. INSERT DATA AWAL
    echo "4. Memasukkan data awal...\n";

    $insert_data = "
        INSERT INTO art (nama, keahlian, lokasi, deskripsi, telepon, pengalaman, photo_url, status) VALUES
        ('Siti Nurhalimah', 'PRT Bersih-bersih', 'Jabodetabek', 'Berpengalaman dalam membersihkan rumah, jaga kebersihan dapur, kamar mandi, dan area rumah lainnya. Teliti dan rapi dalam bekerja. Bisa menggunakan peralatan pembersih modern.', '081234567890', 6, 'img/art_female_1.png', 'aktif'),
        ('Budi Santoso', 'PRT Momong', 'Jawa Timur', 'Spesialis dalam perawatan anak, sabar, dan perhatian. Berpengalaman merawat anak usia 1-10 tahun. Dapat membantu mengawasi pekerjaan rumah dan mengajari anak-anak.', '081234567891', 5, 'img/art_male_1.png', 'aktif'),
        ('Rini Wijaya', 'PRT Serabutan', 'Jabodetabek', 'Tenaga kerja serbaguna yang dapat menangani berbagai pekerjaan rumah tangga. Fleksibel dan dapat beradaptasi dengan kebutuhan keluarga.', '081234567892', 4, 'img/art_female_2.png', 'aktif'),
        ('Ahmad Gunawan', 'PRT Masak', 'Jabodetabek', 'Ahli dalam memasak berbagai masakan tradisional dan modern. Hygenis, kreatif dalam menu, dan pengalaman memasak untuk keluarga besar.', '081234567893', 7, 'img/art_male_1.png', 'aktif'),
        ('Dewi Kusuma', 'Suster Bayi', 'Jabodetabek', 'Perawat bayi profesional dengan sertifikat, berpengalaman dalam perawatan bayi 0-2 tahun. Dapat menangani mandi bayi, ganti popok, memberi makan, dan pendampingan.', '081234567894', 8, 'img/art_female_1.png', 'aktif'),
        ('Eka Suryanto', 'Suster Lansia', 'Jabodetabek', 'Perawat lansia bersertifikat dengan pengalaman menangani lansia dengan kondisi kesehatan khusus. Sabar, perhatian, dan terlatih dalam first aid.', '081234567895', 9, 'img/art_male_1.png', 'aktif'),
        ('Yeni Lestari', 'PRT Bersih-bersih', 'Luar Pulau', 'Tenaga kerja bersih-bersih dengan standar internasional. Berpengalaman bekerja di rumah dengan fasilitas lengkap.', '081234567896', 3, 'img/art_female_2.png', 'aktif'),
        ('Hendra Wijaya', 'PRT Momong', 'Jawa Timur', 'Pengalaman lebih dari 5 tahun dalam mendampingi anak-anak. Dapat mengajar membaca, menulis, dan membantu aktivitas sekolah anak.', '081234567897', 5, 'img/art_male_1.png', 'aktif')
    ";

    if (!$conn->query($insert_data)) {
        throw new Exception("Gagal insert data awal: " . $conn->error);
    }
    echo "   ✓ 8 data ART berhasil ditambahkan\n\n";

    // SUCCESS
    echo "✅ DATABASE SETUP BERHASIL!\n";
    echo "Database '$dbname' siap digunakan.\n";
    echo "</pre>";

    echo "<hr>";
    echo "<p>📋 Ringkasan:</p>";
    echo "<ul>";
    echo "<li>Database: <strong>art_db</strong></li>";
    echo "<li>Tabel: art, art_history, art_registrasi</li>";
    echo "<li>Data awal: 8 ART profesional sudah ditambahkan</li>";
    echo "<li>Status: Siap untuk digunakan</li>";
    echo "</ul>";

} catch (Exception $e) {
    echo "❌ ERROR: " . $e->getMessage() . "\n";
    echo "</pre>";
    die();
}

$conn->close();
?>
