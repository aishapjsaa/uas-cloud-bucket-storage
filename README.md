# Bucket Storage — Proyek UAS Cloud Computing

Aplikasi simulasi **Cloud Bucket Storage** berbasis web untuk institusi pendidikan, dibangun menggunakan **Next.js (App Router)**, **Prisma ORM**, dan **Neon Serverless PostgreSQL**, siap di-push ke **GitHub** dan di-deploy ke **Vercel**.

---

## Fitur Utama Sesuai Ketentuan UAS
1. **Manajemen Bucket Storage (Bobot 15%)**
   - Pembuatan dan penghapusan *bucket* dengan validasi penamaan cloud standar.
   - Mendukung 5 *bucket* wajib institusi:
     - `bucket-akademik` (Penyimpanan data mahasiswa)
     - `bucket-dosen` (Penyimpanan data dosen)
     - `bucket-materi` (Penyimpanan materi perkuliahan)
     - `bucket-administrasi` (Dokumen administrasi)
     - `bucket-arsip` (Penyimpanan arsip akademik)
2. **Struktur Folder Bertingkat (Bobot 20%)**
   - Pembuatan folder di dalam setiap *bucket* (contoh: `Data_Mahasiswa`, `Data Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`, `Data Dosen`, `RPS`, `Materi_Pengajaran`, dll.).
3. **Upload File Multi-Metode & Multi-Format (Bobot 15%)**
   - Mendukung **Drag and Drop** maupun tombol **Unggah file**.
   - Validasi format dokumen **PDF, DOCX, XLSX, dan JPG**.
   - Penghitungan kapasitas terpakai (*Total terpakai: X B di Y bucket*) secara *real-time*.
4. **Fitur Pencarian Dokumen (Bobot 20%)**
   - Pencarian cepat berdasarkan nama file pada *bucket* aktif maupun seluruh *bucket* secara global.
5. **Cloud Deployment Ready (Bobot 30%)**
   - Arsitektur *serverless* siap *deploy* publik ke **Vercel** + **Neon PostgreSQL** (dengan dukungan otomatis **Vercel Blob** jika token ditambahkan).

---

## Langkah Instalasi Lokal & Deploy ke Vercel

### 1. Siapkan Database PostgreSQL di Neon
1. Buka [https://neon.tech](https://neon.tech) dan buat proyek baru (misalnya `bucket-storage-uas`).
2. Salin **Connection String** (`DATABASE_URL`) dari dashboard Neon.

### 2. Jalankan di Lokal (VS Code)
```bash
# 1. Install dependencies
npm install

# 2. Salin .env.example menjadi .env lalu tempel DATABASE_URL dari Neon
cp .env.example .env

# 3. Sinkronisasi skema database ke Neon PostgreSQL
npx prisma db push

# 4. Jalankan server lokal
npm run dev
```
Buka `http://localhost:3000` di browser.

### 3. Push ke GitHub & Deploy ke Vercel
1. Buat repositori baru di **GitHub** (misalnya `uas-cloud-bucket-storage`).
2. Inisialisasi Git dan *push* proyek ini:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Aplikasi Bucket Storage UAS Cloud Computing"
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/uas-cloud-bucket-storage.git
   git push -u origin main
   ```
3. Buka [https://vercel.com](https://vercel.com) -> **Add New Project** -> pilih repositori GitHub tadi.
4. Pada bagian **Environment Variables**, tambahkan:
   - `DATABASE_URL` = *(paste connection string Neon PostgreSQL Anda)*
   - *(Opsional)* Anda juga dapat menghubungkan **Vercel Blob** di tab **Storage** pada proyek Vercel agar `BLOB_READ_WRITE_TOKEN` terpasang otomatis. Jika tidak diisi pun, aplikasi tetap menyimpan dan mengunduh file melalui Neon PostgreSQL.
5. Klik **Deploy** dan tunggu hingga aplikasi live dengan URL publik (`https://...vercel.app`).

---

## Folder `contoh-file-upload/`
Di dalam arsip ini telah disertakan folder **`contoh-file-upload/`** berisi **15 file siap unggah** (format **PDF, DOCX, XLSX, dan JPG**) yang sudah dikelompokkan untuk 5 *bucket* agar memudahkan proses pengujian dan pengambilan tangkapan layar (*screenshot*) laporan praktikum UAS.
