-- Create Database
CREATE DATABASE IF NOT EXISTS art_db;
USE art_db;

-- Tabel utama (data ART aktif)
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel history (riwayat perubahan data ART)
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel registrasi calon pekerja (pending approval)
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Data awal: ART profesional
INSERT INTO art (nama, keahlian, lokasi, deskripsi, telepon, pengalaman, photo_url, status) VALUES
('Siti Nurhalimah', 'PRT Bersih-bersih', 'Jabodetabek', 'Berpengalaman dalam membersihkan rumah, jaga kebersihan dapur, kamar mandi, dan area rumah lainnya. Teliti dan rapi dalam bekerja. Bisa menggunakan peralatan pembersih modern.', '081234567890', 6, 'img/art_female_1.png', 'aktif'),
('Budi Santoso', 'PRT Momong', 'Jawa Timur', 'Spesialis dalam perawatan anak, sabar, dan perhatian. Berpengalaman merawat anak usia 1-10 tahun. Dapat membantu mengawasi pekerjaan rumah dan mengajari anak-anak.', '081234567891', 5, 'img/art_male_1.png', 'aktif'),
('Rini Wijaya', 'PRT Serabutan', 'Jabodetabek', 'Tenaga kerja serbaguna yang dapat menangani berbagai pekerjaan rumah tangga. Fleksibel dan dapat beradaptasi dengan kebutuhan keluarga.', '081234567892', 4, 'img/art_female_2.png', 'aktif'),
('Ahmad Gunawan', 'PRT Masak', 'Jabodetabek', 'Ahli dalam memasak berbagai masakan tradisional dan modern. Hygenis, kreatif dalam menu, dan pengalaman memasak untuk keluarga besar.', '081234567893', 7, 'img/art_male_1.png', 'aktif'),
('Dewi Kusuma', 'Suster Bayi', 'Jabodetabek', 'Perawat bayi profesional dengan sertifikat, berpengalaman dalam perawatan bayi 0-2 tahun. Dapat menangani mandi bayi, ganti popok, memberi makan, dan pendampingan.', '081234567894', 8, 'img/art_female_1.png', 'aktif'),
('Eka Suryanto', 'Suster Lansia', 'Jabodetabek', 'Perawat lansia bersertifikat dengan pengalaman menangani lansia dengan kondisi kesehatan khusus. Sabar, perhatian, dan terlatih dalam first aid.', '081234567895', 9, 'img/art_male_1.png', 'aktif'),
('Yeni Lestari', 'PRT Bersih-bersih', 'Luar Pulau', 'Tenaga kerja bersih-bersih dengan standar internasional. Berpengalaman bekerja di rumah dengan fasilitas lengkap.', '081234567896', 3, 'img/art_female_2.png', 'aktif'),
('Hendra Wijaya', 'PRT Momong', 'Jawa Timur', 'Pengalaman lebih dari 5 tahun dalam mendampingi anak-anak. Dapat mengajar membaca, menulis, dan membantu aktivitas sekolah anak.', '081234567897', 5, 'img/art_male_1.png', 'aktif');