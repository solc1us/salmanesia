# Salmanesia V2 · Phase 8

Phase 8.1–8.4 mengintegrasikan Auth, Events, Ticketing, Attendance, dan Salma AI di `main`. React memakai sesi dari `AuthProvider` dan membaca data melalui REST API. Login simulasi dan context data UTS tidak lagi digunakan. `frontend/public/mock/data.json` dan aset poster tetap tersedia untuk seed backend dan sampul event; browser tidak mengambil JSON seed saat runtime. Lihat [kontrak API](API.md) dan [setup backend](../backend/README.md).

## Rute frontend

| Rute | Halaman | Akses |
| --- | --- | --- |
| `/` | Beranda dan Salma AI | Publik; chat hanya untuk USER dan ADMIN |
| `/events` | Pencarian event | Publik |
| `/events/:eventId` | Detail event | Publik; tombol registrasi peserta untuk USER |
| `/login` | Login | Publik; akun aktif dialihkan |
| `/register` | Daftar akun | Publik; akun baru selalu USER |
| `/tickets` | Tiket Saya | USER |
| `/creator` | Dashboard | ADMIN |
| `/creator/events/new` | Buat event | ADMIN |
| `/creator/events/:eventId/edit` | Edit event dan draf AI | ADMIN |
| `/creator/events/:eventId/participants` | Peserta dan check-in | ADMIN |
| URL lain | Halaman 404 | Rute tak dikenal di `/creator` tetap melalui guard ADMIN |

`RequireRole` menunggu pemulihan sesi. Tamu yang membuka rute privat diarahkan ke login; setelah masuk, hanya tujuan internal yang sesuai role yang dibuka. Role yang salah pada rute privat dialihkan ke beranda. Guard backend tetap memvalidasi JWT dan role secara independen.

## Verifikasi Phase 8.1–8.4

Jalankan dari folder masing-masing dengan dependensi dari lockfile:

| Lokasi | Perintah | Status |
| --- | --- | --- |
| `backend/` | `npm run lint`, `npm run build`, `npm test` | PASS, 111 tes (96 lama + 15 Attendance) |
| `frontend/` | `npm run lint`, `npm run build` | PASS, tanpa peringatan lint |
| Root repo | `git diff --check`, `git status --short`, `git diff --stat` | Pemeriksaan whitespace dan lingkup perubahan |

- **PASS — HTTP lokal dengan mock:** Swagger UI dan OpenAPI tersedia; 17 operasi REST, 12 dengan Bearer. Verifikasi mencakup `401`, `403`, `400`, respons login, pagination, registrasi `201`, pembatalan `204` tanpa body, check-in duplikat `409`, statistik, dan AI berhasil/`429`/`503`. Prisma dan Groq tidak dihubungi.
- **PASS — Chromium lokal dengan mock:** halaman publik/privat, kembali ke detail event setelah daftar akun dan login, pemulihan sesi/refresh, logout, pergantian akun, `401`/`403`, pembatalan tiket, draf AI dan edit manual, dan alur scanner dengan API kamera/gambar simulasi. Tidak ada request ke JSON seed. Playwright yang sudah terpasang dipakai secara sementara; tidak ada dependensi browser baru.
- **NOT TESTED — layanan dan perangkat nyata:** PostgreSQL/Supabase, izin runtime, kondisi konkurensi di database, Groq langsung, kamera fisik, dan deployment. Lolos mock bukan bukti kesiapan produksi.

## Checklist manual Phase 8.5

Gunakan akun dan data uji yang disetujui koordinator. Konfirmasi dulu role database runtime yang digunakan dan izin `DELETE` pada `salmanesia.registrations`. Jangan menaruh token, konfigurasi, atau kredensial dalam bukti tes.

1. Masuk sebagai peserta dan ADMIN di sesi terpisah. Refresh rute privat, uji sesi kedaluwarsa, logout, pergantian akun, rute yang ditolak, dan kembali ke event asal setelah login.
2. Admin membuat event mendatang berkuota satu. Cek pencarian, filter, pagination, edit, dan penghapusan event uji. Cocokkan tanggal dan jam dengan WIB. Dashboard harus menampilkan tanda `—` untuk persentase event tanpa peserta.
3. Peserta A mendaftar dan mendapat QR. Peserta B tidak dapat melihat atau membatalkan tiket A dan tidak bisa mendaftar ketika kuota penuh. Batalkan tiket A sebelum jam mulai: kuota kembali, QR lama ditolak, dan registrasi ulang mendapat ID tiket baru.
4. Check-in lewat kamera, unggahan gambar, dan input manual di browser target. Uji izin kamera ditolak, scan kedua ditolak, pembatalan ditolak setelah check-in atau saat event mulai, serta kecocokan ringkasan dashboard dan tiket. Uji konkurensi pada database uji, bukan data bersama tanpa persetujuan.
5. Uji chat dengan USER dan ADMIN serta pembuatan draf dengan ADMIN. Pastikan draf dapat diedit tanpa otomatis menyimpan event, dan penulisan manual tetap bisa saat layanan AI gagal. Cocokkan fakta jawaban dengan data event yang aktual.
6. Uji refresh URL langsung, CORS, dan kamera melalui HTTPS pada deployment yang telah disetujui. `BarcodeDetector` tidak tersedia di semua browser; gunakan input manual jika kamera atau pemindai gambar tidak didukung.
