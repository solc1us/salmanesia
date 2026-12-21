# Salmanesia V2 API

Base path `/api`. Kelima modul fitur dan health check menyediakan 15 endpoint di source backend. Respons JSON memakai field camelCase dan timestamp ISO 8601. Lihat [verifikasi runtime manual](../backend/README.md#verifikasi-runtime-manual) untuk menguji API standalone.

## Bentuk data

- `User` = `{ id, name, username, email, role }`. Role bernilai `USER` atau `ADMIN`. Respons tidak pernah memuat `passwordHash`.
- `Session` = `{ accessToken, user: User }`. Client mengirim `Authorization: Bearer <accessToken>`. Identitas hasil verifikasi di `request.user` berbentuk `{ sub, role }`, dengan `sub` berisi UUID user.
- `EventInput` = `{ title, category, description, location, city, date, startTime, image?, capacity }`. `date` adalah `YYYY-MM-DD`, `startTime` adalah `HH:mm`, `image` default string kosong, dan `capacity` bilangan bulat positif.
- `Event` = seluruh field `EventInput` (termasuk `image`) ditambah `{ id, registeredCount, remainingCapacity }`. ID adalah string yang juga mendukung `evt-001`. Hitung kedua field kapasitas dari registrasi. Event publik tidak berisi nama peserta, email, atau ticket ID.
- `Registration` = `{ id, eventId, ticketId, participantName, participantEmail, registeredAt, checkedInAt }`. Nama dan email berasal dari relasi user. `checkedInAt` bernilai `null` sebelum check-in. QR memuat `ticketId` saja.
- `Ticket` = `Registration` ditambah `{ event: Event }`.

Untuk endpoint protected, token yang hilang atau tidak valid menghasilkan `401`. Role yang tidak diizinkan menghasilkan `403`. Kolom error berikut mencantumkan kondisi tambahan per endpoint.

## Authentication

| Method dan path | Akses | Body | Respons | Error |
| --- | --- | --- | --- | --- |
| POST `/auth/register` | Publik | `{ name, username, email, password }` | `201 User`, role selalu `USER` | `400` input tidak valid, `409` username/email sudah dipakai |
| POST `/auth/login` | Publik | `{ username, password }` | `200 Session` | `400` input tidak valid, `401` kredensial salah, `503` database tidak tersedia |
| GET `/auth/me` | Authenticated | — | `200 User` | `401` akun tidak tersedia |

Normalisasi username dan email dengan trim dan lowercase. Password dipakai apa adanya dan maksimal 72 byte UTF-8 untuk bcrypt. Logout dilakukan client dengan menghapus token. JWT ditandatangani dengan HS256 dan berumur 2 jam secara default.

## Events

| Method dan path | Akses | Body | Respons | Error |
| --- | --- | --- | --- | --- |
| GET `/events` | Publik | — | `200 Event[]` | — |
| GET `/events/:id` | Publik | — | `200 Event` | `404` event tidak ada |
| POST `/events` | ADMIN | `EventInput` | `201 Event` | `400` input tidak valid |
| PATCH `/events/:id` | ADMIN | Field `EventInput` yang berubah | `200 Event` | `400` input tidak valid, `404` event tidak ada, `409` kapasitas di bawah jumlah peserta atau retry habis |
| DELETE `/events/:id` | ADMIN | — | `204` tanpa body | `404` event tidak ada |

## Registration dan Attendance

| Method dan path | Akses | Body | Respons | Error |
| --- | --- | --- | --- | --- |
| POST `/events/:id/register` | USER | — | `201 Registration` | `401` akun tidak tersedia, `404` event tidak ada, `409` sudah terdaftar, penuh, tanggal lewat, atau retry habis |
| GET `/me/tickets` | USER | — | `200 Ticket[]` | — |
| GET `/events/:id/participants` | ADMIN | — | `200 Registration[]` | `404` event tidak ada |
| POST `/events/:id/check-in` | ADMIN | `{ ticketId }` | `200 Registration` | `400` ticketId tidak valid, `404` event/tiket tidak ada atau tiket milik event lain, `409` sudah check-in |
| GET `/admin/stats` | ADMIN | — | `200 { totalEvents, totalRegistrations, totalCheckedIn }` | — |

- Gunakan `request.user.sub` untuk registrasi dan kepemilikan tiket. Registrasi masih boleh pada tanggal event berdasarkan **Asia/Jakarta**.
- Registrasi dan perubahan kapasitas memakai transaksi Prisma **Serializable**. Ulangi konflik transaksi `P2034` secara terbatas (misalnya maksimal tiga percobaan total). Setelah retry habis, kembalikan `409`.
- Check-in memakai update kondisional atomik dengan `ticketId`, `eventId`, dan `checkedInAt: null`. Hapus event menggunakan cascade dari schema.
- Controller Registrations dan Attendance memakai `@Controller()` agar dekorator method dapat mendefinisikan semua kelompok rutenya.

## Chatbot dan Health

| Method dan path | Akses | Body | Respons | Error |
| --- | --- | --- | --- | --- |
| POST `/chat` | USER atau ADMIN | `{ message, history?: [{ role, content }] }` | `200 { reply }` | `400` input tidak valid, `429` rate limit, `503` Groq belum terkonfigurasi, gagal, atau timeout, atau data event tidak tersedia |
| GET `/health` | Publik | — | `200 { status: "ok" }` | `503` database tidak tersedia |

Pesan dan isi setiap entri riwayat maksimal 1.000 karakter. Riwayat opsional berisi maksimal 10 entri dengan role `user` atau `assistant`. Batas normalnya satu request tiap tiga detik per akun. Backend menentukan system prompt dan mengambil konteks event dari data publik serta FAQ. Salma AI memerlukan `GROQ_API_KEY` dan `GROQ_MODEL`.

## Kepemilikan file backend

| Member | File dalam `backend/src/` |
| --- | --- |
| 1 · Authentication | `auth/auth.controller.ts`, `auth/auth.service.ts` |
| 2 · Events | `events/events.controller.ts`, `events/events.service.ts` |
| 3 · Ticketing | `registrations/registrations.controller.ts`, `registrations/registrations.service.ts` |
| 4 · Attendance | `attendance/attendance.controller.ts`, `attendance/attendance.service.ts` |
| 5 · Chatbot | `chat/chat.controller.ts`, `chat/chat.service.ts` |

File backend lainnya milik foundation bersama. Untuk fase UAS, ikuti [pembagian terbaru](PHASE-4.md). Tabel nomor anggota di atas merupakan pembagian awal backend. Setiap anggota melakukan [setup backend](../README.md#backend) dengan kredensial runtime, lalu mengerjakan file yang dimiliki. Contoh injeksi Prisma dan penggunaan guard tersedia di [handoff backend](../backend/README.md#handoff-fitur).

## Kontrak pengembangan UAS · belum aktif pada Phase 4

Pertahankan 15 endpoint di atas sampai implementasi masing-masing selesai. Semua operasi baru memakai awalan /api, tanggal dan jam Asia/Jakarta, serta aturan 401 dan 403 yang sama. Gunakan message berupa string atau array pesan untuk error validasi. Rincian sesi dan pemilik file ada di [panduan tim](PHASE-4.md).

| PIC | Perubahan | Perilaku target |
|---|---|---|
| Dhaifullah | GET /events | Tanpa page dan limit tetap Event[]. Jika salah satu ada, gunakan page mulai 1, limit default 8 dan batas 50. Hasil { items, page, limit, total }. Filter opsional search, category, city, status (upcoming atau past). Total menghitung hasil filter sebelum pagination. Tolak parameter tidak valid dengan 400. |
| Jeremy | DELETE /me/registrations/:id | USER memakai ID registrasi milik sendiri. 204 tanpa body. 404 untuk data asing atau tidak ditemukan. 409 bila sudah check-in atau event sudah dimulai. Hapus secara atomik, pulihkan kursi dan batalkan QR lama. Koordinasikan hak DELETE dengan pemilik database. |
| Petra | GET /admin/stats | Pertahankan tiga total. Tambahkan perEvent berupa array { eventId, registeredCount, checkedInCount }. Hitung persentase di UI dan tampilkan tanda — saat pendaftar nol. |
| Salman | POST /events/generate-description | Khusus ADMIN, daftarkan melalui modul Chat. Kirim { title, category, location, points } berupa string. Respons 200 { description }. Tangani 400, 429 dan 503. Komponen memanggil onGenerated(description). Admin masih harus menekan Simpan. |
| Ariz | PATCH /auth/me (opsional) | Hanya name, username, email. Respons 200 User. Input terlarang 400, duplikat 409. Periksa hak UPDATE dahulu. |

Contoh target untuk GET /api/events?search=React&page=1&limit=8 ketika tidak ada hasil.

```json
{ "items": [], "page": 1, "limit": 8, "total": 0 }
```

Contoh target untuk POST /api/events/generate-description.

```json
{ "title": "Workshop React", "category": "Workshop", "location": "Aula", "points": "Komponen dan state" }
```

```json
{ "description": "Pelajari komponen dan state React melalui workshop di Aula." }
```
