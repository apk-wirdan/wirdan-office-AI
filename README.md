# Wirdan Office AI

Kantor virtual 3D dengan empat belas karyawan AI. Pemilik memilih jenis pekerjaan dan memberi target, tim mengerjakannya, lalu hasilnya menunggu keputusan di Approval Inbox.

| Pekerjaan | Karyawan | Hasil unduhan |
|---|---|---|
| Aplikasi | Arka, Sekar, Laras, Bima, Teguh, Kirana | HTML dan materi promosi |
| Surat | Ratna | Word, cetak atau PDF |
| Analisa dokumen | Nadia | Word, cetak atau PDF |
| Excel & rumus | Hendra | Excel dengan rumus aktif |
| Desain grafis, spanduk, kartu ucapan | Putri | PNG, PDF, SVG |
| Video Reels, TikTok, YouTube | Kirana, Mei | Naskah, caption, MP4 |
| Motion & animasi | Galih | MP4 |
| Voice note | Melati | Naskah, WAV, MP3 bila suara AI aktif |
| Iklan produk | Fajar, Putri, Mei | Naskah iklan, gambar, MP4 |

Teguh memeriksa semua hasil kecuali voice note, paling banyak tiga putaran.

| Bagian | Layanan |
|---|---|
| Halaman 3D dan API | Cloudflare Workers + static assets |
| Pengguna, Company Brain, proyek, pemakaian token | Cloudflare D1 |
| Isi berkas hasil kerja | Cloudflare R2 |
| Masuk dengan Google | Firebase Authentication |
| Otak karyawan | Claude API, dipanggil dari Worker |
| Uji dan deploy otomatis | GitHub Actions |

## Panduan instalasi

Semua langkah dilakukan lewat browser dan Notepad. **Tidak perlu PowerShell, terminal, Node.js, atau Git.** GitHub Actions yang menjalankan pemasangan di servernya.

Ikuti urutannya, karena langkah berikutnya memakai nilai dari langkah sebelumnya. Nama menu di situs bisa sedikit berubah sewaktu-waktu.

### Yang perlu disiapkan

- Akun [GitHub](https://github.com)
- Akun [Cloudflare](https://dash.cloudflare.com). R2 perlu diaktifkan dan biasanya meminta metode pembayaran.
- Akun Google untuk [Firebase](https://console.firebase.google.com)
- Kunci API Claude dari https://platform.claude.com (berbayar sesuai pemakaian). Model bawaan `claude-opus-5-6` mensyaratkan penyimpanan data 30 hari di Anthropic.

Ekstrak zip dengan klik kanan > **Extract All**. Buka juga satu catatan kosong untuk menyimpan nilai-nilai berikut:

| Nilai | Didapat di | Dipakai di |
|---|---|---|
| `apiKey`, `authDomain`, `projectId` | Langkah 1 | `wrangler.jsonc` |
| Database ID | Langkah 2 | `wrangler.jsonc` |
| Account ID dan API token Cloudflare | Langkah 2 | Secret GitHub |
| Kunci API Claude | platform.claude.com | Secret Cloudflare |

### Langkah 1. Firebase (login Google)

1. Buka https://console.firebase.google.com dan buat proyek baru.
2. Buka **Authentication > Sign-in method**, lalu aktifkan **Google**.
3. Buka **Project settings > Your apps**, lalu tambahkan aplikasi web (ikon `</>`). Firebase Hosting tidak perlu dicentang.
4. Catat `apiKey`, `authDomain`, dan `projectId` yang muncul. Ketiganya memang publik.

### Langkah 2. Cloudflare (database, penyimpanan, token)

1. Buka https://dash.cloudflare.com, lalu buka **Workers & Pages**. Bila diminta memilih subdomain `workers.dev`, pilih sekarang. Catat **Account ID** di halaman yang sama.
2. Buka **Storage & databases > D1**, lalu buat database bernama `wirdan-office-ai`. Catat **Database ID**-nya. Tabelnya tidak perlu dibuat, nanti terisi otomatis.
3. Buka **Storage & databases > R2 > Overview**, aktifkan R2 bila diminta, lalu buat bucket bernama persis `wirdan-office-ai-files`.
4. Buka halaman **Account API tokens** (cari "API tokens" di kotak pencarian), lalu pilih **Create Token**.
   - Pakai templat **Edit Cloudflare Workers**.
   - Tambahkan izin **D1** dengan akses **Edit** (atau **Write**).
   - Bila diminta memilih akun, pilih akun Anda.
   - Simpan, lalu catat tokennya. Token hanya ditampilkan sekali.

### Langkah 3. Isi `wrangler.jsonc` dengan Notepad

Di folder hasil ekstrak, klik kanan `wrangler.jsonc` > **Open with** > **Notepad**. Ganti hanya teks di dalam tanda kutip:

| Cari | Ganti dengan |
|---|---|
| `GANTI_DENGAN_DATABASE_ID` | Database ID dari Cloudflare |
| `GANTI_PROJECT_ID` | `projectId` |
| `GANTI_API_KEY` | `apiKey` |
| `GANTI_PROJECT_ID.firebaseapp.com` | `authDomain` |

Simpan dengan **Ctrl+S**. Jangan menulis kunci API Claude atau token Cloudflare di berkas ini.

### Langkah 4. GitHub (unggah dan deploy)

1. Di https://github.com/new, buat repository baru. Pilih **Private** dan jangan centang README, .gitignore, atau lisensi.
2. Sebelum mengunggah, buka **Settings > Secrets and variables > Actions**. Dengan **New repository secret**, tambahkan dua secret:
   - `CLOUDFLARE_API_TOKEN`: API token dari langkah 2
   - `CLOUDFLARE_ACCOUNT_ID`: Account ID dari langkah 2
3. Kembali ke tab **Code**, lalu klik tautan **uploading an existing file**.
4. Buka folder `wirdan-office-ai` yang berisi `package.json`, tekan **Ctrl+A**, lalu seret semua isinya ke halaman GitHub. Seret isinya, bukan foldernya.
5. Tunggu semua berkas selesai diunggah. Pastikan `.github/workflows/deploy.yml` ada di daftar, lalu klik **Commit changes** ke branch `main`.
6. Buka tab **Actions** dan tunggu **Periksa dan deploy** bertanda centang hijau.

> Di Mac, tekan **Cmd+Shift+.** di Finder agar folder `.github` terlihat. Bila folder itu tetap tidak ikut terunggah, pilih **Add file > Create new file**, ketik `.github/workflows/deploy.yml` sebagai nama, lalu tempel isi berkas aslinya.

> Unggahan lewat browser tidak mengikuti `.gitignore`. Jangan ikut mengunggah `.dev.vars` atau `node_modules` bila Anda pernah membuatnya.

### Langkah 5. Kunci Claude dan daftar email

1. Di Cloudflare, buka **Workers & Pages > wirdan-office-ai > Settings > Variables and Secrets**, lalu pilih **Add**.
2. Tambahkan dua nilai berikut. **Keduanya harus bertipe Secret**, karena nilai bertipe Text akan terhapus pada deploy berikutnya.
   - `ANTHROPIC_API_KEY`: kunci API Claude
   - `ALLOWED_EMAILS`: email yang boleh masuk, dipisah koma. Satu domain penuh ditulis `@perusahaan.com`.
3. Klik **Deploy**.

**Selama `ALLOWED_EMAILS` kosong, tidak ada yang bisa masuk.** Daftar ini penting karena setiap pengguna memakai saldo API Anda.

### Langkah 6. Izinkan alamat aplikasi di Firebase

1. Di halaman Worker `wirdan-office-ai` di Cloudflare, salin alamatnya, misalnya `wirdan-office-ai.nama-anda.workers.dev`.
2. Di Firebase, buka **Authentication > Settings > Authorized domains**, lalu tambahkan alamat itu tanpa `https://` dan tanpa garis miring di akhir.
3. Buka alamat itu di browser dan klik **Masuk dengan Google**. Selesai.

## Bila ada masalah

| Yang terlihat | Penyebab dan solusi |
|---|---|
| Tab Actions kosong | `.github/workflows/deploy.yml` belum terunggah. Lihat catatan di langkah 4. |
| Actions merah di **Periksa pengaturan** | Secret GitHub belum diisi atau `wrangler.jsonc` masih berisi `GANTI_`. Pesannya menyebut mana yang kurang. |
| Actions merah di **npm run deploy** | Periksa izin token (termasuk D1), Database ID, nama bucket R2, dan subdomain `workers.dev`. |
| "Firebase belum diatur" | Nilai `FIREBASE_*` di `wrangler.jsonc` belum diisi. |
| "Domain ini belum diizinkan" | Ulangi langkah 6. |
| "Akun ini belum terdaftar" | Email belum ada di `ALLOWED_EMAILS`. |
| "ANTHROPIC_API_KEY belum dipasang" | Ulangi langkah 5 dan pastikan tipenya Secret. |

Setelah memperbaiki, buka **Actions > Periksa dan deploy > Run workflow** untuk mengulang deploy. Perbaikan langkah 5 dan 6 tidak perlu deploy ulang dari GitHub.

## Memakai pekerjaan kantor

1. Di tab **Proyek**, pilih jenis pekerjaan, tulis kebutuhan Anda, dan lampirkan berkas bila ada (paling banyak 6).
2. Lampiran yang didukung: PDF (maks. 4,5 MB), Word `.docx`, Excel `.xlsx`, CSV, PowerPoint `.pptx`, teks, dan gambar. Simpan ulang format lama `.doc` dan `.xls` ke format baru lebih dulu.
3. Isi alamat, kontak, kota, dan penanda tangan di tab **Brain** agar kop surat lengkap. Data yang tidak diketahui ditulis `........`.
4. Buka hasilnya, lalu unduh, setujui, atau minta revisi.

Yang perlu diketahui:

- Video dibuat sebagai motion graphic dari gambar, teks, dan foto lampiran. Kantor ini tidak menyunting rekaman kamera.
- Pakai Chrome atau Edge terbaru untuk mengunduh MP4.
- Isi dan rumus Excel terlampir ikut tersalin, tetapi warna, grafik, dan makronya tidak. Simpan berkas aslinya.
- Lampiran PDF, gambar, dan video memakai lebih banyak token daripada surat biasa.

## Opsional: suara AI

Tanpa pengaturan ini, naskah suara tetap bisa didengar lewat suara perangkat, dan Anda bisa merekam suara sendiri. Agar kantor membuat berkas suara AI:

1. Di https://console.cloud.google.com, aktifkan **Cloud Text-to-Speech API**. Google meminta akun penagihan.
2. Buka **APIs & Services > Credentials**, buat **API key**, lalu batasi hanya untuk Cloud Text-to-Speech API.
3. Di Cloudflare, tambahkan `GOOGLE_TTS_API_KEY` dengan cara yang sama seperti langkah 5. Tipenya harus **Secret**.
4. Muat ulang aplikasi. Tombol **Buat audio AI** dan **Buat suara AI** akan muncul.

## Mengubah berkas setelah terpasang

Buka berkasnya di GitHub, klik ikon pensil, ubah, lalu **Commit changes** ke `main`. Setiap perubahan di `main` menjalankan pemeriksaan, uji, migrasi D1, lalu deploy otomatis. Pull request hanya diperiksa.

## Mengubah kantor

- **Perilaku karyawan:** ubah `skills/*/SKILL.md`, lalu commit. `skills.json` disusun otomatis saat deploy.
- **Nama, bio, dan rupa karakter:** `public/js/people.js`
- **Gedung dan perabot:** `public/js/world.js`
- **Urutan kerja dan perintah tiap tahap:** `public/js/office.js` (aplikasi) dan `public/js/tugas.js` (pekerjaan kantor)
- **Company Brain:** diisi dari tab Brain di aplikasi. `company-brain/COMPANY_BRAIN.md` adalah templat aslinya.
- **Model dan batas token harian:** `CLAUDE_MODEL` dan `DAILY_TOKEN_LIMIT` di `wrangler.jsonc`

Batas harian diperiksa sebelum setiap panggilan, jadi panggilan terakhir bisa sedikit melewatinya. Pasang juga batas belanja di Claude Console.

## Opsional: uji di komputer sendiri

Bagian ini untuk pengembang dan tidak diperlukan untuk instalasi. Pasang Node.js 22, tambahkan `localhost` ke Authorized domains di Firebase, salin `.dev.vars.example` menjadi `.dev.vars`, lalu isi nilainya. Di Windows, buka folder proyek di File Explorer, ketik `cmd` di bilah alamat, dan tekan Enter untuk membuka Command Prompt. Jalankan:

```bat
npm ci
```
```bat
npm run dev
```
D1 dan R2 lokal terpisah dari data asli. Panggilan Claude tetap nyata dan memakai saldo.

## Keamanan

- Worker memeriksa tanda tangan ID token Firebase, proyek, masa berlaku, email terverifikasi, dan login Google pada setiap permintaan.
- Data setiap pengguna terpisah di D1 dan R2.
- Kunci API hanya ada di Worker, tidak pernah dikirim ke browser.
- Produk buatan AI dibuka di iframe terisolasi. Tidak ada yang diterbitkan otomatis.

Three.js (MIT), Firebase JS SDK (Apache-2.0), mp4-muxer (MIT), dan huruf berlisensi SIL OFL disertakan di `public/vendor`.
