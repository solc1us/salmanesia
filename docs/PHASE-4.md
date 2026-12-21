# Salmanesia V2 · Fondasi UAS

Acuan awal [a3b4eb2](https://github.com/solc1us/salmanesia/tree/a3b4eb2b57ca5d2fce4beb603bcd0be25366e99f). Gunakan commit hasil review Jeremy sebagai titik awal branch tim. Lima modul sudah ada. Patch ini menyediakan sarana integrasi, tanpa menambah endpoint bisnis.

## Setup lokal

Gunakan Node 24 LTS atau Node 22.12+ pada seri 22. Jalankan perintah di dua terminal dari root repo. Di PowerShell, gunakan npm.cmd jika skrip npm.ps1 diblokir. Pertahankan .env lokal yang sudah tersedia.

1. Backend — masuk ke backend, jalankan `npm ci`, `npm run lint`, `npm run build` dan `npm test`. Lint, build dan test menjalankan Prisma generate. Vitest memakai mock untuk database dan Groq. Test berada di test/*.spec.ts, terpisah dari build aplikasi.
2. Untuk menjalankan server, buat .env dari .env.example hanya jika belum ada. Isi DATABASE_URL dan JWT_SECRET secara privat. Jalankan `npm run start:dev`. Periksa [health](http://localhost:3000/api/health), [Swagger UI](http://localhost:3000/api/docs) dan [OpenAPI JSON](http://localhost:3000/api/docs-json). Masukkan hanya accessToken di Authorize. Jangan bagikan token lewat laporan.
3. Frontend — masuk ke frontend, jalankan `npm ci`, `npm run lint`, `npm run build`, lalu `npm run dev`. Vite meneruskan /api ke 127.0.0.1:3000. Uji [health melalui proxy](http://localhost:5173/api/health). Gunakan API_PROXY_TARGET untuk mengganti alamat tujuan lokal. Jangan menyimpan rahasia dalam VITE_*.
4. Bila Windows mengunci bcrypt, hentikan proses Nest milik proyek ini sebelum npm ci. Jika kendala izin berlanjut, jalankan instalasi di salinan bersih. Jangan menghapus .env, mengubah hak akses sistem, atau memasang paket global untuk mengatasi masalah lokal.

## Pola implementasi

- Backend menggunakan ValidationPipe global. Pakai class DTO yang diimpor sebagai nilai pada parameter @Body() atau @Query(). Field tanpa decorator validasi ditolak untuk DTO tersebut. TypeScript inline dan unknown tetap mengandalkan pemeriksaan service. Lihat CheckInDto. Event ID seperti evt-001 tetap valid. DTO ticketId berlaku untuk QR.
- Swagger mencantumkan seluruh rute dan akses Bearer. Contoh request awal pada controller diganti dengan DTO beranotasi ApiProperty ketika setiap PIC mengerjakan modulnya. Lengkapi skema respons, error dan contoh sesuai [kontrak API](API.md).
- Tes mengikuti contoh test/foundation.spec.ts. Jalankan tes kasus berhasil, invalid input dan aturan bisnis yang paling relevan. Hindari HTTP ke layanan eksternal dari unit test.
- Frontend memakai apiRequest dari src/lib/api.js untuk rute publik. Untuk rute privat ambil request dari useAuth di src/context/auth.js. Gunakan path dengan satu awalan / tanpa /api. Request menerima method, body berupa objek dan signal opsional. Error HTTP memiliki status. Respons 204 menjadi null.
- AuthProvider terpasang dengan sesi dalam memori. login(username, password) mengembalikan user. logout() menghapus sesi. HTTP 401 dengan token aktif membersihkan sesi tersebut. HTTP 403 mempertahankannya. Ariz menambahkan pemulihan sesi /auth/me, loading, login, register dan logout dari UI.
- UI lama masih memakai AppDataContext dan login simulasi. Flag admin demo tidak pernah menjadi JWT. Setelah login baru siap, Jeremy memasang RequireRole dengan role ADMIN untuk /creator dan USER untuk /tickets. Hapus simulasi dan data lokal setelah seluruh konsumennya dipindahkan. Hindari mencampur data mock dan data server di satu alur.

Contoh pemanggilan dari callback komponen peserta dengan request dari useAuth().

```js
const tickets = await request('/me/tickets')
await request('/events/' + encodeURIComponent(eventId) + '/register', { method: 'POST' })
```

## Pembagian paralel

| PIC dan branch usulan | Kepemilikan | Hasil yang dipakai tim lain |
|---|---|---|
| Jeremy · feat/ticketing | Registrations, EventDetailPage, MyTicketsPage, TicketCard | Tiket pribadi dan QR, batal sebelum jadwal, integrasi rute |
| Ariz · feat/auth | Auth, AuthContext, auth.js, Navbar, LoginPage, RegisterPage | Sesi, logout, restore, uji akses dua role |
| Dhaifullah · feat/events | Events, ExploreEventsPage, EventEditorPage, EventCard | Kontrak daftar event, filter, pagination dan CRUD |
| Petra · feat/attendance | Attendance, CreatorDashboardPage, ParticipantsPage, QrScanner | Statistik, daftar peserta dan check-in |
| Salman · feat/salma-ai | Chat, LandingPage, panel chat, GenerateDescriptionButton | Seluruh integrasi Groq dan komponen draf untuk Dhaifullah |

Jeremy mengoordinasikan App.jsx, main.jsx, AppDataContext, api.js, main.ts, http.ts, AppModule, Prisma, dependensi, lockfile dan docs/API.md. Pemilik modul mengerjakan controller, DTO, service, test, UI dan bukti optimasi masing-masing. Koordinasikan perubahan kontrak sebelum mengubah file bersama. Gunakan branch masing-masing tanpa GitHub Issues.

## Sebelum integrasi akhir

- [ ] Jeremy membagikan commit acuan setelah review. Semua anggota menguji instalasi, menjalankan test dan melaporkan kendala.
- [ ] Uji tulis Phase 3 hanya pada database dummy yang disetujui. Verifikasi CRUD, registrasi, isolasi tiket, check-in kedua, hitungan dashboard dan pembersihan data uji.
- [ ] Isi GROQ_MODEL dan GROQ_API_KEY secara privat. Cocokkan jawaban chatbot dengan data aktual. Mock yang lulus belum membuktikan akses Groq.
- [ ] Siapkan Vercel dan Render dengan PostgreSQL Neon untuk production. Set NODE_ENV=production pada backend dan proses Prisma, set CORS_ORIGINS ke origin frontend tanpa trailing slash, set VITE_API_BASE_URL pada build frontend ke URL backend termasuk /api. Pastikan verifikasi TLS aktif. Uji health dan refresh route langsung sebelum demo. Deployment dan perubahan database dilakukan terpisah dengan persetujuan koordinator.
- [ ] Setiap PR menyertakan perubahan, perintah dan hasil pengujian, langkah demo, bukti optimasi serta kendala. Review sesi dan event lebih dulu, lalu tiket, presensi dan AI. Petra memeriksa tiket Jeremy.
