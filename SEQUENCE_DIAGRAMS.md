# 📊 Sequence Diagrams - Project PT. Mozena Bintang Indonesia (ART Agency)

Dokumen ini berisi kumpulan **Sequence Diagram** versi simpel yang dirancang khusus untuk keperluan laporan skripsi Anda. Strukturnya disederhanakan agar mudah dipahami, bersih, dan mengikuti format contoh gambar acuan yang Anda berikan.

Anda dapat menyalin kode Mermaid di bawah ini langsung ke **[Mermaid Live Editor](https://mermaid.live)** untuk mengunduhnya sebagai file gambar (PNG/SVG) berkualitas tinggi.

---

## 📌 Daftar Diagram
1. [Diagram 1: Sequence Diagram Login Admin](#1-sequence-diagram-login-admin)
2. [Diagram 2: Sequence Diagram Pendaftaran Calon ART](#2-sequence-diagram-pendaftaran-calon-art)
3. [Diagram 3: Sequence Diagram Approval Pendaftar (Oleh Admin)](#3-sequence-diagram-approval-pendaftar-oleh-admin)
4. [Diagram 4: Sequence Diagram Pencarian & Kontak ART (Oleh Customer)](#4-sequence-diagram-pencarian--kontak-art-oleh-customer)

---

### 1. Sequence Diagram Login Admin
Menggambarkan alur autentikasi administrator untuk masuk ke panel kontrol dashboard admin.

```mermaid
sequenceDiagram
    actor Admin as Admin
    participant Login as User Login
    participant Sistem as Sistem
    participant DB as Database
    participant Dashboard as Dashboard

    Admin->>Login: Email, Password
    activate Login
    Login->>Sistem: Email, Password
    activate Sistem
    Sistem->>DB: Cek Kredensial
    activate DB
    DB->>DB: Validasi data
    
    alt Password Salah
        DB-->>Sistem: Email, Password salah
        Sistem-->>Login: Email, Password salah
        Login-->>Admin: Pesan Email, Password salah
    else Password Benar
        DB-->>Dashboard: Menampilkan dashboard
        activate Dashboard
        Dashboard-->>DB: Menampilkan dashboard
        deactivate Dashboard
        DB-->>Sistem: Menampilkan dashboard
        Sistem-->>Login: Menampilkan dashboard
        Login-->>Admin: Dashboard tampil
    end
    deactivate DB
    deactivate Sistem
    deactivate Login
```

---

### 2. Sequence Diagram Pendaftaran Calon ART
Menggambarkan bagaimana calon asisten rumah tangga (mitra) mengirimkan lamaran pekerjaan secara mandiri di website.

```mermaid
sequenceDiagram
    actor Calon as Calon ART
    participant Form as Halaman Registrasi
    participant Sistem as Sistem
    participant DB as Database

    Calon->>Form: Isi Data Diri & Unggah Foto
    activate Form
    Form->>Sistem: Kirim Data Pendaftaran
    activate Sistem
    Sistem->>DB: Simpan Data Pendaftaran (status='pending')
    activate DB
    DB->>DB: Validasi & Simpan Berkas
    DB-->>Sistem: Data berhasil disimpan
    deactivate DB
    Sistem-->>Form: Pendaftaran Sukses
    deactivate Sistem
    Form-->>Calon: Pesan Berhasil Tampil
    deactivate Form
```

---

### 3. Sequence Diagram Approval Pendaftar (Oleh Admin)
Menggambarkan alur verifikasi berkas dan persetujuan (approval) calon pekerja oleh administrator agar tampil di katalog aktif.

```mermaid
sequenceDiagram
    actor Admin as Admin
    participant Dash as Dashboard Admin
    participant Sistem as Sistem
    participant DB as Database

    Admin->>Dash: Akses Menu Pendaftaran Pending
    activate Dash
    Dash->>Sistem: Request Data Pending
    activate Sistem
    Sistem->>DB: Query Data Pending
    activate DB
    DB-->>Sistem: Return Data Pending
    deactivate DB
    Sistem-->>Dash: Tampilkan List Pending
    deactivate Sistem
    deactivate Dash

    Admin->>Dash: Klik "Setujui" & Isi Data Verifikasi
    activate Dash
    Dash->>Sistem: Kirim ID Pendaftar & Data Verifikasi
    activate Sistem
    Sistem->>DB: Update Status Pendaftar & Pindahkan ke Tabel ART Aktif
    activate DB
    DB->>DB: Validasi & Proses Query
    DB-->>Sistem: Data berhasil diperbarui
    deactivate DB
    Sistem-->>Dash: Update Tampilan List & Riwayat
    deactivate Sistem
    Dash-->>Admin: Notifikasi Berhasil Tampil
    deactivate Dash
```

---

### 4. Sequence Diagram Pencarian & Kontak ART (Oleh Customer)
Menggambarkan alur customer dalam melihat katalog pekerja, menyaring data, dan melakukan kontak langsung ke admin/mitra melalui WhatsApp.

```mermaid
sequenceDiagram
    actor Cust as Customer
    participant Katalog as Halaman Katalog
    participant Sistem as Sistem
    participant DB as Database
    participant WA as WhatsApp

    Cust->>Katalog: Akses Halaman Katalog Pekerja
    activate Katalog
    Katalog->>Sistem: Request Daftar ART Aktif
    activate Sistem
    Sistem->>DB: Query Data ART (status='aktif')
    activate DB
    DB-->>Sistem: Return Daftar ART
    deactivate DB
    Sistem-->>Katalog: Tampilkan Profil ART
    deactivate Sistem
    
    Cust->>Katalog: Filter Keahlian / Lokasi & Klik "Lihat Profil"
    Katalog->>Sistem: Request Detail ART
    activate Sistem
    Sistem->>DB: Query Detail ART by ID
    activate DB
    DB-->>Sistem: Return Detail ART
    deactivate DB
    Sistem-->>Katalog: Tampilkan Halaman Detail
    deactivate Sistem

    Cust->>Katalog: Klik "Hubungi WhatsApp"
    Katalog->>WA: Redirect ke Chat WA (Pesan Otomatis)
    activate WA
    WA-->>Cust: Chat Terbuka
    deactivate WA
    deactivate Katalog
```

---

## 🛠️ Panduan Export ke Microsoft Word
1. Buka **[Mermaid Live Editor](https://mermaid.live)** di browser Anda.
2. Salin kode diagram pilihan Anda dari dokumen ini (mulai dari baris `sequenceDiagram` sampai akhir block).
3. Tempel di kolom **Code** di sebelah kiri layar editor.
4. Di bagian bawah visualisasi (kanan), pilih tab **Actions** lalu klik tombol **PNG** atau **SVG** untuk mengunduh gambar.
5. Sisipkan gambar tersebut ke dalam laporan skripsi Anda.
