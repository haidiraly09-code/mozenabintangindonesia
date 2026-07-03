# 📊 Class Diagram - Project PT. Mozena Bintang Indonesia (ART Agency)

Dokumen ini berisi **Class Diagram** utama (tingkat tinggi) yang memadukan kelas aktor (`Admin`, `Customer`, `CalonART`) dengan kelas entitas database (`Art`, `ArtRegistrasi`, `ArtHistory`). Ini adalah diagram awal komprehensif yang sangat cocok untuk menggambarkan arsitektur sistem di bab perancangan skripsi Anda.

Anda dapat menyalin kode Mermaid di bawah ini langsung ke **[Mermaid Live Editor](https://mermaid.live)** untuk mengunduhnya sebagai file gambar (PNG/SVG) berkualitas tinggi.

---

## 📌 Kode Mermaid Class Diagram

```mermaid
classDiagram
    class Admin {
        +string username
        +string password
        +login() bool
        +approveRegistrasi(id) bool
        +rejectRegistrasi(id) bool
        +tambahART(data) bool
        +editART(id, data) bool
        +hapusART(id) bool
        +lihatHistory() list
    }

    class Customer {
        +cariKandidat(keyword) list
        +filterKandidat(kategori, lokasi, pengalaman) list
        +lihatProfil(art_id) detail
        +hubungiWhatsApp(art_id) void
    }

    class CalonART {
        +string nama
        +string telepon
        +date tanggal_lahir
        +isiFormRegistrasi() bool
        +uploadFoto() string
    }

    class Art {
        +int id
        +string nama
        +string keahlian
        +string lokasi
        +string deskripsi
        +string telepon
        +date tanggal_lahir
        +int pengalaman
        +string photo_url
        +string status
        +int verify_ktp
        +int verify_skck
        +string skck_expired
        +int verify_sertifikat
        +string sertifikat_nama
        +int verify_kesehatan
        +string job1_years
        +string job1_title
        +string job1_desc
        +string job2_years
        +string job2_title
        +string job2_desc
        +timestamp created_at
        +timestamp updated_at
        +tampilkanDetail()
    }

    class ArtRegistrasi {
        +int id
        +string nama
        +string telepon
        +date tanggal_lahir
        +string keahlian
        +int pengalaman
        +string deskripsi_pengalaman
        +string foto_badan
        +string penempatan
        +string cv_url
        +string status
        +timestamp created_at
        +string keterangan
    }

    class ArtHistory {
        +int id
        +int art_id
        +string nama
        +string keahlian
        +string lokasi
        +string deskripsi
        +string telepon
        +int pengalaman
        +string photo_url
        +string cv_url
        +string aksi
        +string keterangan
        +string admin_nama
        +int verify_ktp
        +int verify_skck
        +string skck_expired
        +int verify_sertifikat
        +string sertifikat_nama
        +int verify_kesehatan
        +string job1_years
        +string job1_title
        +string job1_desc
        +string job2_years
        +string job2_title
        +string job2_desc
        +timestamp changed_at
    }

    Admin --> Art : Mengelola Data
    Admin --> ArtRegistrasi : Memverifikasi
    Customer --> Art : Melihat & Memesan
    CalonART ..> ArtRegistrasi : Mengisi Form Pendaftaran
    ArtRegistrasi ..> Art : Menjadi (Setelah disetujui)
    Art "1" *-- "0..*" ArtHistory : Riwayat Perubahan
```

---

## 📝 Penjelasan Relasi Kelas
Berikut penjelasan singkat relasi antar kelas untuk membantu narasi di dokumen skripsi Anda:

1. **Admin ke Art (`Admin --> Art`)**: Admin melakukan kontrol aksi (tambah/edit/hapus) langsung terhadap data pekerja aktif.
2. **Admin ke ArtRegistrasi (`Admin --> ArtRegistrasi`)**: Admin melakukan peninjauan dan verifikasi data pendaftar baru.
3. **Customer ke Art (`Customer --> Art`)**: Customer berinteraksi dengan melihat detail profil pekerja aktif dan memesan melalui WhatsApp.
4. **CalonART ke ArtRegistrasi (`CalonART ..> ArtRegistrasi`)**: Calon pekerja mengisi data diri mereka ke form registrasi untuk masuk ke antrean pendaftaran.
5. **ArtRegistrasi ke Art (`ArtRegistrasi ..> Art`)**: Saat status pendaftaran diubah menjadi disetujui (approved), data calon pekerja berubah/dipindahkan menjadi pekerja aktif.
6. **Art ke ArtHistory (`Art "1" *-- "0..*" ArtHistory`)**: Setiap aktivitas penambahan/pembaruan pada data pekerja dicatat sebagai jejak audit log riwayat perubahan.
