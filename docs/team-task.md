# Salmanesia V2 · Pembagian tugas UAS

**Fase 5–7 · Implementasi paralel**  
Acuan teknis [main pada 487c3c5](https://github.com/solc1us/salmanesia/commit/487c3c5146c1ae563d79b2613bbd4486fb374dac) · Koordinator dan reviewer utama **Jeremy Marcelino**

Mulai dari [panduan Phase 4](PHASE-4.md) dan [kontrak API](API.md). Pilih nama di tabel untuk langsung membuka checklist modul. Salin checklist pribadi ke deskripsi pull request (PR) agar kelima branch tidak mengubah dokumen ini bersamaan.

| PIC | Branch | Tanggung jawab | Hasil pertama yang dibutuhkan tim |
|---|---|---|---|
| [Jeremy](#jeremy) | `feat/ticketing` | Registrasi, tiket, integrasi rute | Alur akun → tiket → QR untuk diuji bersama Petra |
| [Ariz](#ariz) | `feat/auth` | Akun dan sesi | Login dua role dan pemulihan sesi untuk halaman privat |
| [Dhaifullah](#dhaifullah) | `feat/events` | CRUD dan pencarian event | Contoh respons daftar, detail dan pagination |
| [Petra](#petra) | `feat/attendance` | Dashboard dan kehadiran | Statistik per event dan hasil check-in |
| [Salman](#salman) | `feat/salma-ai` | Landing page dan seluruh integrasi LLM | Antarmuka tombol generator untuk Dhaifullah |

## Cara mulai

1. Pastikan perubahan lokal sudah aman. Dari root repo, jalankan `git switch main`, lalu `git pull --ff-only origin main`. Buat branch sesuai tabel dengan `git switch -c nama-branch`. Jika branch sudah ada, gunakan `git switch nama-branch`.
2. Ikuti [setup lokal](PHASE-4.md#setup-lokal). Minta konfigurasi development lewat kanal privat. Jangan mengunggah file .env, token, kredensial atau tangkapan layar yang memuat rahasia.
3. Baca bagian modul di [PRD backend](../backend/PRD.md) dan [perubahan frontend untuk UAS](../frontend/docs/PRD.md#perubahan-untuk-uas). Periksa implementasi yang sudah ada sebelum menulis kode.
4. Buka [Swagger lokal](http://localhost:3000/api/docs) setelah server berjalan. Ada **15 endpoint awal**. Pembatalan registrasi dan generator deskripsi adalah dua endpoint baru yang harus dikerjakan. Edit profil bersifat opsional.

## Aturan integrasi

- **Fase 5** mencakup perubahan backend, DTO, Swagger dan Vitest. **Fase 6** menghubungkan halaman UTS ke API. **Fase 7** dikerjakan Salman bersamaan dengan dua fase tersebut. Selama menunggu modul lain, gunakan contoh respons untuk pengujian terpisah.
- Gunakan [apiRequest](../frontend/src/lib/api.js) untuk rute publik dan `request` dari [useAuth()](../frontend/src/context/auth.js) untuk rute privat. Panggil `request('/me/tickets')` tanpa menambahkan awalan `/api`. Respons `204` menjadi `null`. Tangani `401` sebagai sesi tidak valid dan `403` sebagai penolakan akses.
- Ikuti contoh [CheckInDto](../backend/src/attendance/check-in.dto.ts), [controller](../backend/src/attendance/attendance.controller.ts) dan [tes Vitest](../backend/test/foundation.spec.ts). Pakai DTO untuk input yang perlu divalidasi. ID event seperti `evt-001` tetap valid. Gunakan waktu Asia/Jakarta untuk aturan jadwal.
- Jeremy mengoordinasikan perubahan pada `App.jsx`, `main.jsx`, `AppDataContext.jsx`, `api.js`, `main.ts`, `http.ts`, `app.module.ts`, Prisma, manifest, lockfile dan `docs/API.md`. Ajukan perubahan file bersama ke Jeremy sebelum mengedit. Jangan menjalankan migrasi, reset, seed atau perubahan hak akses pada database bersama tanpa persetujuannya.
- Gunakan akun Git masing-masing. Kirim PR ketika satu bagian sudah bisa ditinjau. Cantumkan dependensi yang masih menunggu anggota lain. Jeremy menggabungkan perubahan setelah review.

## Jeremy

**Jeremy Marcelino · Registrasi, tiket dan koordinasi**  
[Backend registrations](../backend/src/registrations/) · PRD §5.3 · `EventDetailPage.jsx`, `MyTicketsPage.jsx`, `TicketCard.jsx` · Tes `backend/test/registrations.spec.ts`

- [ ] Hubungkan detail event ke `GET /events/:id`. Arahkan guest ke login dan kembalikan ke event yang dipilih. Tampilkan konfirmasi dengan identitas akun aktif.
- [ ] Gunakan `POST /events/:id/register` tanpa body. Ambil identitas dari JWT. Pertahankan transaksi kapasitas dan penolakan registrasi ganda, penuh atau tanggal lewat.
- [ ] Hubungkan `GET /me/tickets`. Gunakan objek `event` dalam respons dan tampilkan QR yang hanya berisi `ticketId`. Pastikan tiket pengguna lain tidak muncul.
- [ ] Implementasikan `DELETE /me/registrations/:id` dengan `registration.id`. Pastikan role database runtime diberi izin yang diperlukan sebelum uji tulis. Periksa pemilik, waktu mulai dan status check-in secara atomik.
- [ ] Tambahkan konfirmasi batal, perbarui kapasitas dan daftar tiket. Pastikan sukses mengembalikan `204`, data asing atau hilang `404`, sudah hadir atau event sudah dimulai `409`.
- [ ] Setelah PR Ariz siap, hubungkan halaman register dan login ke router. Pasang [RequireRole](../frontend/src/components/RequireRole.jsx) untuk `/tickets` (USER) dan `/creator` (ADMIN). Lepas sumber data mock setelah seluruh halaman terkait beralih ke API.
- [ ] Ukur jumlah request saat memuat beberapa tiket. Pastikan halaman tidak meminta detail event satu per satu. Susun ERD, arsitektur, konfigurasi database dan laporan akhir.

**Lulus jika** peserta A dapat membatalkan tiketnya, peserta B tidak dapat melihat atau membatalkannya, satu kursi kembali tersedia dan QR lama ditolak. Petra memeriksa alur tiket dengan Jeremy.

## Ariz

**Ariz Taufani Aqilah · Authentication dan sesi**  
[Backend auth](../backend/src/auth/) · PRD §5.1 · `AuthContext.jsx`, `auth.js`, `Navbar.jsx`, `LoginPage.jsx`, `RegisterPage.jsx` baru · Tes `backend/test/auth.spec.ts`

- [ ] Lengkapi DTO dan Swagger untuk `POST /auth/register` dan `POST /auth/login`. Normalisasi username dan email. Pertahankan isi password. Registrasi publik selalu menghasilkan USER.
- [ ] Hubungkan register, login, logout dan Navbar. Pertahankan antarmuka `useAuth()` dengan `user`, `loading`, `login`, `logout` dan `request`. Kirim cara pemakaian ke tim lebih awal.
- [ ] Pulihkan sesi dengan `GET /auth/me`. Tunggu pemulihan selesai sebelum redirect. Saat logout atau sesi kedaluwarsa, bersihkan data akun sebelumnya. Koordinasikan penghapusan login demo di `App.jsx` dengan Jeremy.
- [ ] Uji akun duplikat `409`, kredensial salah `401`, token kedaluwarsa `401` dan USER mengakses API admin `403`. Pastikan respons tidak berisi hash password.
- [ ] Ukur jumlah panggilan `/auth/me` saat berpindah halaman. Siapkan panduan setup backend, CORS dan Render untuk fase deployment.

**Lulus jika** USER dan ADMIN dapat login, me-refresh halaman dan logout. Akses langsung ke halaman serta API privat mengikuti role. Setelah pergantian akun, data pengguna sebelumnya tidak terlihat.

**Opsional setelah tugas inti lulus** — `PATCH /auth/me` hanya untuk nama, username dan email. Koordinasikan izin UPDATE dengan Jeremy.

## Dhaifullah

**Muhammad Dhaifullah Safarullah · Event management dan discovery**  
[Backend events](../backend/src/events/) · PRD §5.2 · `ExploreEventsPage.jsx`, `EventEditorPage.jsx`, `EventCard.jsx` · Tes `backend/test/events.spec.ts`

- [ ] Lengkapi DTO dan Swagger untuk create, update dan query. Validasi tanggal, jam, kapasitas, URL gambar opsional dan parameter halaman. Jaga agar kapasitas tidak turun di bawah jumlah pendaftar.
- [ ] Kembangkan `GET /events` dengan `search`, `category`, `city` dan `status` (upcoming atau past). Tanpa page dan limit, pertahankan bentuk array untuk konsumen lama.
- [ ] Jika page atau limit diisi, kembalikan `{ items, page, limit, total }`. Halaman mulai dari 1, limit default 8 dan maksimal 50. Gunakan urutan stabil dan hitung total setelah filter sebelum pagination.
- [ ] Hubungkan pencarian, debounce, filter dan pagination ke API. Kembalikan ke halaman pertama ketika filter berubah. Pastikan kategori tetap tersedia saat berpindah halaman. Gunakan `remainingCapacity` dari server.
- [ ] Hubungkan editor ke GET detail, POST dan PATCH event. Pertahankan DELETE untuk dipanggil dari dashboard Petra. Pasang tombol milik Salman dengan `onGenerated(description)`. Draf dapat diedit dan disimpan manual.
- [ ] Uji CRUD admin, akses USER ditolak, query tidak valid, hasil kosong, kapasitas berlebih dan penghapusan event uji. Bandingkan jumlah request pencarian dan ukuran respons pada dataset yang sama.

**Lulus jika** hasil pencarian dan total konsisten saat pindah halaman, perubahan admin muncul di detail setelah refresh, dan editor tetap berfungsi ketika Groq gagal.

## Petra

**Petra Panondang Simangunsong · Dashboard dan kehadiran**  
[Backend attendance](../backend/src/attendance/) · PRD §5.4 · `CreatorDashboardPage.jsx`, `ParticipantsPage.jsx`, `QrScanner.jsx` · Tes `backend/test/attendance.spec.ts`

- [ ] Perluas `GET /admin/stats`. Pertahankan `totalEvents`, `totalRegistrations`, `totalCheckedIn` dan tambahkan `perEvent` berisi `eventId`, `registeredCount`, `checkedInCount`. Gunakan agregasi database.
- [ ] Hubungkan dashboard ke API dan cocokkan statistik dengan ID event. Tampilkan persentase hadir terhadap pendaftar atau tanda — jika belum ada pendaftar. Pasang konfirmasi hapus event memakai API Dhaifullah.
- [ ] Hubungkan `GET /events/:id/participants` dan `POST /events/:id/check-in`. Gunakan `{ ticketId }` untuk kamera, gambar dan input manual. Cegah pengiriman berulang selama request berlangsung.
- [ ] Pertahankan update atomik. Uji tiket valid `200`, format salah `400`, akses USER `403`, tiket event lain atau sudah dibatalkan `404` dan scan kedua `409`.
- [ ] Perbarui daftar peserta dan statistik setelah check-in. Uji input manual saat kamera ditolak. Ukur jumlah request dashboard tanpa mengunduh peserta tiap event.
- [ ] Review PR tiket Jeremy, kumpulkan hasil pengujian lintas akun dan susun slide demo dari bahan seluruh anggota.

**Lulus jika** scan pertama menambah jumlah hadir tepat satu kali, scan kedua tidak mengubah hitungan dan peserta melihat status hadir setelah refresh.

## Salman

**Muhammad Meizar Salman · Salma AI dan landing page**  
[Backend chat](../backend/src/chat/) · PRD §5.5 · `LandingPage.jsx`, panel chat dan `GenerateDescriptionButton.jsx` baru · Tes `backend/test/chat.spec.ts`

- [ ] Hubungkan landing page ke daftar event publik. Buat panel chat untuk USER dan ADMIN dengan contoh pertanyaan, indikator proses, pesan gagal dan hapus percakapan.
- [ ] Lengkapi DTO dan Swagger `POST /chat`. Pertahankan batas 1.000 karakter per pesan, maksimal 10 entri riwayat dan jeda tiga detik per akun. Gunakan data event publik dan hindari pengiriman identitas peserta atau isi QR ke Groq.
- [ ] Tambahkan `POST /events/generate-description` khusus ADMIN melalui modul Chat. Terima `{ title, category, location, points }` dan kembalikan `200 { description }`. Jangan mengubah database atau menyimpan draf otomatis.
- [ ] Serahkan komponen dan contoh props ke Dhaifullah. Panggil `onGenerated(description)` saat berhasil. Pertahankan tulisan admin jika layanan gagal. Dhaifullah yang mengubah Event Editor.
- [ ] Uji dengan mock fetch untuk respons berhasil, input kosong `400`, USER memakai generator `403`, pembatasan `429` dan kegagalan Groq `503`. Uji langsung dengan konfigurasi privat saat tersedia.
- [ ] Bandingkan ukuran JavaScript awal sebelum dan sesudah panel dimuat saat dibuka. Siapkan bagian laporan AI, setup frontend dan konfigurasi Vercel untuk fase deployment.

**Lulus jika** jawaban tentang jadwal dan kursi sesuai dengan event uji, draf tidak mengarang fasilitas atau pembicara, dan admin bisa tetap membuat event saat AI gagal. Catat pengujian Groq langsung secara terpisah dari mock.

## Sebelum meminta review

- [ ] Semua perubahan berada di branch sendiri. Periksa `git status --short` dan `git diff --check`. Pastikan tidak ada rahasia, file sementara atau perubahan modul lain yang tidak disepakati.
- [ ] Jalankan `npm run lint`, `npm run build` dan `npm test` di backend. Jalankan `npm run lint` dan `npm run build` di frontend. Catat hasil aktual dan warning.
- [ ] Periksa Swagger untuk endpoint yang dikerjakan. Sertakan contoh request, respons sukses, kasus gagal dan role yang diizinkan. Gunakan mock Prisma dan Groq untuk unit test.
- [ ] Cek tampilan mobile dan desktop, loading, data kosong, error serta hasil setelah refresh. Ukur optimasi dengan skenario dan dataset yang sama sebelum dan sesudah perubahan.
- [ ] Lampirkan bukti di PR. Gunakan status PASS, FAIL, BLOCKED atau NOT TESTED. Tuliskan kendala yang perlu diselesaikan koordinator.

### Format singkat PR

```md
## Modul dan PIC
- Branch dan ringkasan perubahan
- Endpoint, halaman dan file bersama yang terpengaruh

## Verifikasi
- Hasil lint, build dan test
- Skenario berhasil dan gagal beserta hasil aktual
- Pengujian dengan mock dan pengujian langsung
- Metrik optimasi sebelum dan sesudah
- Screenshot atau langkah demo tanpa kredensial

## Tindak lanjut
- Dependensi anggota lain, kendala dan pekerjaan tersisa
```

## Review dan demo kelompok

Jeremy meninjau sesi dan kontrak event lebih dulu, dilanjutkan tiket, kehadiran dan AI. Untuk uji tulis, gunakan database development berisi data dummy yang telah disetujui. Jangan menghapus data anggota lain.

- [ ] Admin membuat event mendatang berkapasitas satu. Pastikan draf AI bisa disunting dan pembuatan manual tetap tersedia.
- [ ] Peserta A menemukan event, mendaftar dan menerima QR. Peserta B tidak melihat tiket A dan gagal mendaftar ketika kursi habis.
- [ ] A membatalkan registrasi. Kursi kembali tersedia dan QR lama ditolak. A mendaftar ulang dan mendapat QR baru.
- [ ] Admin melakukan check-in sekali. Scan ulang dan pembatalan setelah hadir ditolak. Cocokkan dashboard dan tiket dari dua sesi berbeda.
- [ ] Sebelum pengumpulan, ulangi alur pada deployment yang disetujui, termasuk refresh rute dan kamera HTTPS. Setiap PIC menyerahkan tautan kontribusi, screenshot, hasil tes dan bukti optimasi. Jeremy memeriksa akses GitHub, laporan PDF/Word dan file presentasi untuk LMS.
