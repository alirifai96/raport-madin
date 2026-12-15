# Panduan Instalasi — Raport Madin An-Nur v1.2.0

Aplikasi raport Madrasah Diniyah An-Nur Tebing Suluh, terdiri dari dua bagian:

| Bagian | Isi | Tempat |
|---|---|---|
| **Backend** | 10 berkas (`appsscript.json` + 9 berkas `.gs`) | Google Apps Script di akun Google madrasah |
| **Frontend** | `raport-madin-frontend.zip` (index.html, css, js, fonts, icons, manifest, sw.js) | GitHub Pages |

Waktu pemasangan ±40–50 menit. Kerjakan di laptop/komputer.

---

## A. Backend (Google Apps Script)

1. Masuk ke Google dengan **akun milik madrasah** (akun ini akan memiliki spreadsheet dan folder data).
2. Buka https://script.google.com → **Proyek baru**. Ganti judul menjadi `Raport Madin Backend`.
3. **⚙ Setelan proyek** → centang **Tampilkan file manifes "appsscript.json" di editor**.
4. Tempel berkas sesuai urutan ini:

   | No | Berkas | Isi |
   |---|---|---|
   | 1 | `appsscript.json` | sudah ada, ganti seluruh isinya |
   | 2 | `Config.gs` | ganti nama `Kode.gs` menjadi `Config`, lalu tempel isinya |
   | 3–10 | `Core`, `Auth`, `Master`, `Santri`, `Nilai`, `Siklus`, `Migrasi`, `Sistem` | **+** → **Skrip** → ketik nama → tempel isi |

   Simpan setiap berkas dengan **Ctrl+S**.
5. Buka `Sistem.gs`, pilih fungsi **`setupAppEnvironment`**, klik **▷ Jalankan**, lalu izinkan akses (**Lanjutan → Buka … (tidak aman) → Izinkan**; ini wajar untuk aplikasi buatan sendiri).
6. Tunggu sampai **Log eksekusi** menulis `✅ Setup selesai`. Di log yang sama ada:

   ```
   🔐 AKUN ADMIN (catat sekarang — PIN hanya tampil sekali)
      Nama pengguna : Admin
      PIN           : ••••••
   ```

   **Catat PIN ini sekarang.** Jika hilang, jalankan fungsi `resetPinAdmin` untuk membuat PIN baru.

   `setupAppEnvironment` aman dijalankan ulang: data dan PIN yang sudah ada tidak ditimpa.
7. **Deploy → Deployment baru → Aplikasi web**:
   - **Jalankan sebagai:** Saya
   - **Yang memiliki akses:** Siapa saja

   Klik **Deploy**, lalu salin URL yang berakhiran `/exec`.
8. Uji dengan membuka `URL/exec?ping` di browser. Hasil yang benar diawali `{"success":true`.

### Apa yang dibuat otomatis

- Folder Drive **📁 Raport Madin An-Nur**, berisi spreadsheet database **🗃️ Database — Raport Madin An-Nur**.
- Semua sheet dibuat otomatis. Sheet `AppConfig` hanya catatan baca-saja.
- **Script Properties** (⚙ Setelan proyek → Properti skrip) berisi `SESSION_SECRET`, `SPREADSHEET_ID`, dan `ROOT_FOLDER_ID`. Nilai-nilai ini rahasia, jadi jangan dibagikan dan jangan disalin ke kode.
- PIN hanya disimpan sebagai hash + salt, sehingga tidak bisa dibaca ulang oleh siapa pun.

> ⚠️ Jangan membagikan spreadsheet database dan jangan menambah editor proyek Apps Script sembarangan. Siapa pun yang punya akses edit ke proyek dapat melihat Script Properties.

---

## B. Frontend (GitHub Pages)

1. **Ekstrak** `raport-madin-frontend.zip`. Folder hasil ekstrak **langsung** berisi `index.html`, `css/`, `js/`, dan seterusnya.

   👉 **Folder inilah tempat menjalankan `git init`**, bukan folder di atasnya. Periksa dengan `dir` (Windows) atau `ls` (Mac): `index.html` harus terlihat.
2. Buka `js/config.js` dengan Notepad. Ganti isinya menjadi:

   ```js
   window.APP_CONFIG = { GAS_URL: 'https://script.google.com/macros/s/ID_ANDA/exec' };
   ```

   URL `/exec` ini bukan rahasia; keamanan dijaga PIN dan token di server.
3. Siapkan Git (sekali saja per komputer):

   ```
   git config --global user.name "Nama Anda"
   git config --global user.email "email-github@contoh.com"
   ```
4. Buat repository **Public** di https://github.com/new (mis. `raport-madin`). **Jangan** centang README.
5. Dari folder frontend, jalankan perintah ini satu per satu:

   ```
   git init
   git add .
   git commit -m "Raport Madin v1.2.0"
   git branch -M main
   git remote add origin https://github.com/USERNAME/raport-madin.git
   git push -u origin main
   ```

   Bila diminta *Password*, gunakan **Personal Access Token** (https://github.com/settings/tokens → *classic* → centang **repo**). Saat token ditempel, layar memang tidak menampilkan apa pun.
6. Di repository, buka **Settings → Pages**:
   - **Source:** Deploy from a branch
   - **Branch:** `main` / `(root)`

   Klik **Save** dan centang **Enforce HTTPS**. Setelah 1–2 menit situs aktif di `https://USERNAME.github.io/raport-madin/`.
7. **Pembaruan berikutnya:** jalankan `git add .` → `git commit -m "…"` → `git push`. Bila tampilan masih lama, tekan **Ctrl+Shift+R**.

---

## C. Masuk pertama & setelan awal (admin)

1. Buka alamat situs, pilih **Admin**, lalu ketik PIN dari log setup. Setelah masuk, segera **Ganti PIN** (tombol di kanan atas).
2. **Pengaturan**: isi kop raport (yayasan, madrasah, status, alamat), logo (bawaan: logo Yayasan Pondok Pesantren An-Nur; **Ganti Logo** bila perlu, otomatis dipakai juga sebagai logo aplikasi), kepala madrasah, dan tempat raport. Periksa tahun pelajaran & semester aktif, ukuran kertas (A4/F4), dan teks keterangan kenaikan. Klik **Simpan Pengaturan**.
3. **Kelas & Tingkat**: periksa daftar tingkat dan tandai **tingkat akhir** (santri tingkat ini lulus, tidak naik).
4. **Mapel & Kurikulum**: tambahkan mapel (nama Latin + Arab) di kategori Kitab, Hafalan, atau Baca Kitab. Setelah itu pilih tingkat, centang mapelnya, dan klik **Simpan Kurikulum**. Setiap tingkat boleh berbeda.
5. **Akun & PIN** → **Tambah Akun** untuk setiap wali kelas. PIN 6 angka hanya tampil sekali, jadi kirimkan ke guru secara pribadi. Fitur terkait:
   - **Reset PIN** bila guru lupa.
   - **Serahkan ke guru lain** bila wali kelas berganti. Kelas pindah ke guru baru dan sesi guru lama dicabut.
6. **Kelas & Tingkat** → **Tambah Kelas**: pilih tingkat, isi nama kelas, dan pilih wali kelas.
7. Isi data santri dengan salah satu cara:
   - wali kelas mengisi sendiri (**Data Santri → Tambah Santri**);
   - **Impor dari Excel** (tempel tabel);
   - impor dari spreadsheet lama (bagian D).

### Alur per semester

| Langkah | Siapa |
|---|---|
| Isi **Input Nilai**, **Absensi & Kepribadian**, dan catatan | Wali kelas |
| Periksa di **Beranda** admin, lalu **Kunci** per kelas (nilai beku + kode QR verifikasi terbit) | Admin |
| **Cetak** raport (satu santri atau sekelas), biodata, dan leger, lalu tanda tangan manual | Admin |
| **Semester genap:** Beranda/Pengaturan → **Pindah ke Semester Genap**. Wali kelas mengisi keputusan Naik/Tinggal di Absensi; keterangan "Naik ke Kelas …" tampil di raport | Admin, wali kelas |
| **Akhir tahun:** **Kenaikan Kelas** (4 langkah). Tahun pelajaran baru dibuat, kelas & kurikulum disalin, santri dipindah sesuai keputusan. Biodata tidak perlu diisi ulang | Admin |

### Menambah tahun pelajaran

**Pengaturan → Periode Aktif → Tambah Tahun Pelajaran**. Admin juga bisa membukanya dari pilihan periode di kanan atas.

1. Isi tahun pelajaran (mis. `2026/2027`). Usulan otomatis adalah tahun setelah yang terakhir.
2. Bila perlu, **salin susunan** dari tahun lain, yaitu kelas + wali kelas dan kurikulum per tingkat. Biodata santri tidak disalin dan tidak perlu diisi ulang.
3. Centang **Jadikan tahun pelajaran aktif sekarang** hanya bila santri akan dimasukkan manual. Biasanya tahun baru disiapkan dulu (status *Disiapkan*), lalu diaktifkan lewat **Kenaikan Kelas** agar santri ikut naik.

Di tabel **Daftar Tahun Pelajaran**, tahun yang belum aktif punya tombol **Jadikan Aktif**. Tahun yang masih kosong (belum punya kelas atau santri) bisa dihapus. Tahun aktif dan tahun yang sudah berisi data tidak bisa dihapus.

Santri yang pindah atau keluar cukup **dinonaktifkan** (Data Santri → ikon nonaktif). Santri nonaktif tidak masuk penilaian, ranking, maupun leger, dan datanya tidak dihapus.

---

## D. Import Data dari App Lama & Cutover

Dipakai bila biodata santri sudah ada di spreadsheet lama (Excel yang diunggah ke Google Sheets, atau aplikasi lama).

1. Pastikan spreadsheet lama ada di **akun Google yang sama**, atau sudah dibagikan ke akun tersebut. Spreadsheet lama **hanya dibaca** dan tidak pernah diubah.
2. **Pengaturan** → **Impor Data Lama**:
   1. Tempel URL atau ID spreadsheet lama. Sheet yang berisi kolom NIS dan Nama dicari otomatis.
   2. Klik **Pindai (tanpa menyimpan)** untuk melihat jumlah data yang akan ditambah, diperbarui, dan dilewati. Kolom dikenali dari judulnya (NIS, Nama, Tempat Lahir, Nama Ayah, dll.) dan urutan kolom boleh berbeda.
   3. Bila sudah sesuai, klik **Jalankan Impor**. Centang **Timpa biodata santri yang NIS-nya sudah ada** hanya jika data aplikasi memang ingin diganti dengan data lama.
3. Impor **aman diulang**: santri dengan NIS yang sama tidak dobel.
4. **Cutover:**
   1. Jalankan impor sekali lagi tepat sebelum mulai memakai aplikasi (menangkap tambahan data terbaru).
   2. Umumkan alamat situs ke para wali kelas.
   3. Simpan berkas Excel/Word lama sebagai arsip.

Yang diimpor hanya **biodata santri**. Nilai semester lama tidak dipindah; raport lama tetap memakai berkas lama.

---

## E. Pemeliharaan

| Keadaan | Tindakan |
|---|---|
| Mengubah data langsung di Google Sheets | Di Apps Script jalankan **`bersihkanCache`**, lalu di aplikasi pilih **Pengaturan → Muat ulang semua data dari server**. Tanpa itu, perubahan baru terlihat setelah ±1 jam |
| Mengubah kode backend | **Deploy → Kelola deployment → ✎ → Versi baru → Deploy** (URL /exec tetap sama) |
| Admin lupa PIN | Jalankan `resetPinAdmin` di Apps Script; PIN baru muncul di log |
| Wali kelas salah PIN 5 kali | Akun terkunci 15 menit, atau admin melakukan **Reset PIN** |
| Ikon aplikasi di HP | Ikon layar utama memakai logo An-Nur bawaan. Bila logo diganti dari Pengaturan, logo di dalam aplikasi & kop ikut berganti; ikon yang sudah terpasang di HP tetap logo bawaan |
| Pasang di HP | Android Chrome: ⋮ → **Instal aplikasi**. iPhone Safari: **Bagikan → Tambahkan ke Layar Utama** |

---

## F. Batasan yang perlu diketahui

- Tanda tangan dan stempel dilakukan manual setelah dicetak. Aplikasi tidak membuat PDF di server; gunakan **Simpan sebagai PDF** di jendela cetak browser.
- Foto santri tidak dipakai (kotak foto 3×4 di biodata diisi tempel manual).
- **Kategori** mapel (Kitab/Hafalan/Baca Kitab) diubah langsung di sheet `Kategori`, lalu jalankan `bersihkanCache`.
- Kenaikan kelas tidak punya tombol "batal". Bila ada yang salah, ubah keputusan lalu **proses ulang** kelas itu; prosesnya aman diulang.
- Bila kelas sudah dikunci, nilai tidak bisa diubah sampai admin **Buka Kunci**. Kode QR akan berganti saat kelas dikunci ulang.
- Aplikasi butuh internet. Halaman yang sudah dibuka tetap tampil cepat dari cache, tetapi penyimpanan memerlukan koneksi.
- Kuota Google Apps Script akun gratis cukup untuk ±9 wali kelas dengan pemakaian per semester.
