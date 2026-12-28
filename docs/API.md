# API Salmanesia V2

Base path: `/api`. Tersedia **17 operasi REST**, 12 di antaranya memerlukan JWT. Buka Swagger UI di `/api/docs` atau skema OpenAPI di `/api/docs-json`.

Kirim `Authorization: Bearer <accessToken>` untuk operasi terproteksi. Token hilang, tidak valid, atau kedaluwarsa menghasilkan `401`; role yang tidak diizinkan menghasilkan `403`. Kolom **Error tambahan** di bawah tidak mengulang aturan tersebut. Respons `204` tidak memiliki body. Error NestJS memuat `statusCode` dan `message` (string atau array pesan validasi).

## Akun dan health check

| Method dan path | Akses | Body | Respons | Error tambahan |
| --- | --- | --- | --- | --- |
| GET `/health` | Publik | — | `200 { status: "ok" }` | `503` database tidak tersedia |
| POST `/auth/register` | Publik | `{ name, username, email, password }` | `201 User` | `400` input tidak valid; `409` username/email sudah dipakai |
| POST `/auth/login` | Publik | `{ username, password }` | `200 Session` | `400` input tidak valid; `401` kredensial salah; `503` database tidak tersedia |
| GET `/auth/me` | USER, ADMIN | — | `200 User` | `401` akun tidak tersedia |

- `User`: `{ id, name, username, email, role }`. Registrasi publik selalu membuat `USER`. `passwordHash` tidak menjadi bagian respons.
- `Session`: `{ accessToken, user: User }`. JWT bertanda tangan HS256, berlaku dua jam secara default, dengan `sub` berisi UUID akun. Logout menghapus token di client, bukan membatalkan token di server.
- Username dan email di-trim dan dinormalisasi ke huruf kecil. Password diproses apa adanya dan dibatasi 72 byte UTF-8.

## Event

| Method dan path | Akses | Body | Respons | Error tambahan |
| --- | --- | --- | --- | --- |
| GET `/events` | Publik | — | `200 Event[]` atau `200 EventPage` | `400` filter atau pagination tidak valid |
| GET `/events/:id` | Publik | — | `200 Event` | `404` event tidak ditemukan |
| POST `/events` | ADMIN | `EventInput` | `201 Event` | `400` input tidak valid |
| PATCH `/events/:id` | ADMIN | Field `EventInput` yang dikirim | `200 Event` | `400` input tidak valid; `404` event tidak ditemukan; `409` kapasitas di bawah jumlah pendaftar atau konflik transaksi |
| DELETE `/events/:id` | ADMIN | — | `204` | `404` event tidak ditemukan |

- `EventInput`: `{ title, category, description, location, city, date, startTime, image?, capacity }`. `date` memakai `YYYY-MM-DD`, `startTime` memakai `HH:mm` dalam **Asia/Jakarta** (WIB). `image` boleh kosong atau berupa URL HTTP(S), default `""`. `capacity` adalah bilangan bulat 1–2.147.483.647.
- `Event`: seluruh field `EventInput` termasuk `image`, ditambah `{ id, registeredCount, remainingCapacity }`. ID event berupa string, misalnya `evt-001`. Kedua jumlah dihitung dari registrasi; respons publik tidak memuat data peserta. Penghapusan event menghapus registrasi terkait.
- `EventPage`: `{ items: Event[], page, limit, total }`. Jika `page` dan `limit` tidak dikirim, respons tetap array. Jika salah satu dikirim, default `page=1` dan `limit=8`. `limit` maksimal 50 dan `total` dihitung setelah filter, sebelum pagination. Urutan: tanggal, jam mulai, lalu ID, semuanya menaik.

Filter opsional `GET /events`: `search` mencocokkan bagian dari judul; `category` dan `city` mencocokkan nilai lengkap. Ketiganya tidak membedakan huruf besar dan kecil. `status=upcoming` mencakup hari ini dan tanggal sesudahnya; `status=past` mencakup sebelum hari ini, berdasarkan tanggal Asia/Jakarta, bukan jam mulai. Filter dapat digabung.

Contoh hasil kosong `GET /api/events?search=React&page=1&limit=8`:

```json
{ "items": [], "page": 1, "limit": 8, "total": 0 }
```

## Registrasi, tiket, dan kehadiran

| Method dan path | Akses | Body | Respons | Error tambahan |
| --- | --- | --- | --- | --- |
| POST `/events/:id/register` | USER | — | `201 Registration` | `400` ID tidak valid; `401` akun tidak tersedia; `404` event tidak ditemukan; `409` duplikat, penuh, tanggal lewat, atau konflik transaksi |
| GET `/me/tickets` | USER | — | `200 Ticket[]` | — |
| DELETE `/me/registrations/:id` | USER | — | `204` | `400` ID registrasi bukan UUID; `404` registrasi tidak ada atau bukan milik akun aktif; `409` sudah check-in, sudah mulai, atau konflik transaksi |
| GET `/events/:id/participants` | ADMIN | — | `200 Registration[]` | `404` event tidak ditemukan |
| POST `/events/:id/check-in` | ADMIN | `{ ticketId }` | `200 Registration` | `400` body/UUID tiket tidak valid; `404` tiket tidak ada, dibatalkan, atau bukan milik event; `409` sudah check-in |
| GET `/admin/stats` | ADMIN | — | `200 AttendanceStats` | — |

- `Registration`: `{ id, eventId, ticketId, participantName, participantEmail, registeredAt, checkedInAt }`. Identitas berasal dari akun di JWT. `registeredAt` dan `checkedInAt` adalah timestamp ISO 8601; `checkedInAt` bernilai `null` sebelum hadir. Payload QR hanya `ticketId` (UUID).
- `Ticket`: `Registration` ditambah `{ event: Event }`. Daftar tiket menggunakan akun aktif, diurutkan dari registrasi terbaru (ID menurun saat timestamp sama). Tanpa tiket, hasilnya `[]`.
- Registrasi masih boleh pada tanggal event selama kuota tersedia. Pembatalan memakai `Registration.id` (bukan `ticketId` atau `eventId`), hanya sebelum `date` + `startTime` Asia/Jakarta dan sebelum check-in. Pembatalan menghapus tiket serta membuka kuota; registrasi ulang yang memenuhi syarat memperoleh `ticketId` baru.
- Perubahan kapasitas, registrasi, dan pembatalan memakai transaksi Serializable dengan maksimal tiga percobaan saat terjadi konflik serialisasi. Check-in melakukan update atomik berdasarkan `ticketId`, `eventId`, dan `checkedInAt: null`.
- `AttendanceStats`: `{ totalEvents, totalRegistrations, totalCheckedIn, perEvent: [{ eventId, registeredCount, checkedInCount }] }`. `perEvent` juga mencakup event tanpa peserta, dengan kedua jumlah bernilai `0`.

## Salma AI

| Method dan path | Akses | Body | Respons | Error tambahan |
| --- | --- | --- | --- | --- |
| POST `/chat` | USER, ADMIN | `{ message, history?: [{ role, content }] }` | `200 { reply }` | `400` input tidak valid; `429` rate limit; `503` Groq atau data event tidak tersedia |
| POST `/events/generate-description` | ADMIN | `{ title, category, location, points }` | `200 { description }` | `400` input tidak valid; `429` rate limit; `503` Groq tidak tersedia |

Pesan dan isi entri riwayat tidak boleh kosong dan maksimal 1.000 karakter. Riwayat maksimal 10 entri dengan role `user` atau `assistant`. Kedua operasi berbagi jeda tiga detik per akun dalam proses backend. Chat memakai data publik event dan FAQ; generator menerima empat string yang tidak kosong dan mengembalikan draf yang bisa diedit, tanpa menyimpan event. Kunci dan model Groq hanya dikonfigurasi di backend.

Lihat [panduan verifikasi Phase 8](PHASE-8.md), [setup backend](../backend/README.md), dan [pembagian modul](team-task.md).
