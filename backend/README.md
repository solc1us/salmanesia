# Salmanesia Backend

Gunakan [setup backend](../README.md#backend) untuk instalasi, build, dan menjalankan server. `AppModule` mendaftarkan kelima modul fitur (Auth, Events, Registrations, Attendance, dan Chat) serta health check. Semua modul memakai `PrismaService` yang sama dengan pool maksimal dua koneksi per instance. Guard JWT dan admin disediakan oleh `AuthModule`. Lihat [kontrak 17 operasi API](../docs/API.md).

## Fondasi UAS

Jalankan `npm test` untuk Vitest dengan mock Prisma dan Groq. Swagger tersedia di /api/docs dan OpenAPI di /api/docs-json. Ikuti [panduan tim](../docs/PHASE-4.md) untuk konfigurasi CORS, pembagian tugas dan deployment. Konfigurasi TLS development di bawah tidak digunakan bila NODE_ENV=production. Pada production, set CORS_ORIGINS dan gunakan sertifikat yang dapat diverifikasi untuk runtime serta Prisma CLI.

## Setup Supabase khusus koordinator

1. Buat project development khusus. Undang anggota dari pengaturan organisasi atau project jika paket mendukungnya. Bagikan hanya URL role runtime melalui kanal privat.
2. Di Dashboard, matikan **Enable Data API** dan pastikan `salmanesia` tidak berada dalam daftar exposed schemas. Aktifkan SSL enforcement. Ambil URL dari **Connect → Session pooler** dan gunakan port `5432` untuk jaringan IPv4. Koneksi langsung juga bisa dipakai bila jaringan mendukung IPv6 atau IPv4 Add-On. [Panduan koneksi Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Data API](https://supabase.com/docs/guides/api/securing-your-api#disable-the-data-api) · [TLS](https://supabase.com/docs/guides/platform/ssl-enforcement)
3. Jalankan SQL berikut pada database development baru sebagai `postgres` (pemilik schema), misalnya lewat SQL Editor. Tetapkan password acak role runtime melalui sesi `psql` koordinator dengan `\password salmanesia_app` agar password tidak ditulis di berkas atau perintah SQL Editor.

```sql
CREATE SCHEMA IF NOT EXISTS salmanesia AUTHORIZATION postgres;
CREATE ROLE salmanesia_app LOGIN
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT CONNECT ON DATABASE postgres TO salmanesia_app;
REVOKE ALL ON SCHEMA salmanesia FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA salmanesia TO salmanesia_app;
```

Siapkan `backend/.env` lokal dari `.env.example`. Untuk Session Pooler, gunakan host dari dashboard dan username dengan suffix `.<project-ref>`, misalnya `salmanesia_app.<project-ref>` untuk runtime dan `postgres.<project-ref>` untuk koordinator. Lakukan percent-encoding pada karakter khusus di kredensial URL.

| Variabel | Isi |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL role `salmanesia_app` untuk server dan seed. Adapter memilih schema `salmanesia`. |
| `DIRECT_URL` | URL pemilik schema untuk koordinator. Prisma CLI memprioritaskan URL ini dan memakai `DATABASE_URL` jika kosong. CLI juga memilih schema `salmanesia`. |
| `JWT_SECRET` | Secret backend. Buat dengan `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `PORT`, `JWT_EXPIRES_IN` | Default `3000` dan `2h`. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Wajib untuk Salma AI. Isi key Groq dan ID model yang mendukung Chat Completions. Jika kosong, `POST /api/chat` mengembalikan `503`. [Groq API](https://console.groq.com/docs/api-reference#chat) |
| `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | Password akun demo backend, masing-masing maksimal 72 byte UTF-8. Dibutuhkan saat seeding. |

**Batasan TLS development.** Runtime memakai `sslmode=no-verify`. Prisma CLI memakai `sslmode=require` dan `sslaccept=accept_invalid_certs`. Koneksi tetap memakai TLS dengan verifikasi identitas server dilewati. Pihak yang menyadap koneksi secara aktif bisa menyamar sebagai server. Gunakan konfigurasi ini hanya untuk komputer lab dan data dummy. [Prisma tentang opsi TLS](https://www.prisma.io/postgres/ssl-connection-error)

Untuk database development baru, koordinator menerapkan migrasi awal dari `backend/`.

```sh
npm ci
npx prisma migrate deploy
```

Migrasi menyediakan tabel, foreign key, indeks, dan `CHECK (capacity > 0)`. Setelah migrasi selesai, jalankan sebagai pemilik schema:

```sql
GRANT SELECT, INSERT ON salmanesia.users TO salmanesia_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON salmanesia.events TO salmanesia_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON salmanesia.registrations TO salmanesia_app;
```

Pembatalan tiket memerlukan `DELETE` pada `salmanesia.registrations`. Sebelum uji tulis Phase 8.5, koordinator perlu memeriksa apakah role runtime khusus sudah dibuat dan apakah role yang benar memiliki izin ini; jangan menganggap grant sudah diterapkan. Izin hanya berlaku untuk tiga tabel aplikasi. Role runtime tidak memiliki schema, hak CREATE pada schema, atau akses ke tabel riwayat migrasi. Untuk perubahan schema berikutnya, tinjau izin tabel baru secara eksplisit. Koordinator saja yang menerapkan migrasi.

```sh
npm run build
npx prisma db seed
```

Seed memakai `DATABASE_URL` dan menambah akun `admin`, `budi`, `siti`, 8 event, dan 2 registrasi dari [mock frontend](../frontend/public/mock/data.json). Rerun mempertahankan password, perubahan event, dan hasil check-in yang sudah tersimpan. ID, judul, dan kategori event dipertahankan untuk poster. Jadwal seed asli berkisar November 2026 hingga Januari 2027. Untuk demo registrasi, pilih event yang belum lewat atau minta koordinator mengubah tanggal event terkait di database development. Rerun seed tidak mengganti tanggal yang sudah tersimpan.

## Verifikasi runtime manual

Pemeriksaan Phase 3 mencakup pembacaan source, lint, dan build. Langkah berikut dijalankan koordinator pada database development berisi data dummy yang sudah siap. Mulai server dengan `npm run start:dev` dari `backend/`. Gunakan `http://localhost:3000/api` atau sesuaikan port. Kirim `Content-Type: application/json` untuk body JSON dan `Authorization: Bearer <token>` untuk rute terproteksi.

1. **Health dan autentikasi.** Panggil `GET /health` untuk `200 {"status":"ok"}`. Buat akun uji lewat `POST /auth/register` dengan `name`, `username`, `email`, dan `password` unik sesuai field-nya. Login lewat `POST /auth/login` sebagai akun uji dan admin yang sudah tersedia untuk mendapatkan dua token. Cek `GET /auth/me` untuk kedua role. Ulangi login dengan password salah untuk `401`.
2. **Event.** Dengan token admin, buat event uji bertanggal setelah hari ini di Asia/Jakarta lewat `POST /events`, lalu ubah kapasitasnya lewat `PATCH /events/:id`. Cek respons publik `GET /events` dan `GET /events/:id` untuk event dan kapasitas terbaru.
3. **Registrasi dan tiket.** Dengan token attendee, panggil `POST /events/:id/register` tanpa body. Simpan `ticketId`, cek `GET /me/tickets`, lalu cek event publik untuk kenaikan `registeredCount` dan penurunan `remainingCapacity`. Registrasi ulang harus menghasilkan `409`.
4. **Kehadiran dan statistik.** Dengan token admin, cek `GET /events/:id/participants` dan catat hitungan awal dari `GET /admin/stats`. Kirim `{ "ticketId": "<ticketId>" }` ke `POST /events/:id/check-in`. Cek `checkedInAt` pada tiket attendee dan kenaikan `totalCheckedIn` di dashboard. Check-in ulang harus menghasilkan `409`.
5. **Salma AI dan pembersihan.** Dengan Groq terkonfigurasi, kirim `{ "message": "Kapan dan di mana event uji berlangsung?" }` ke `POST /chat` memakai salah satu token. Harapkan `200` dan `reply` sesuai data event. Terakhir, hapus hanya event uji memakai `DELETE /events/:id` sebagai admin. Harapkan `204`, detail event `404`, dan tiket event uji hilang dari daftar attendee.

## Handoff fitur

Lihat [kontrak API](../docs/API.md) dan [kepemilikan modul](../docs/team-task.md). Gunakan import relatif berakhiran `.js` pada source TypeScript backend agar cocok dengan ESM NodeNext. Berikut contoh pola injeksi di service dan guard di controller.

```ts
import { Controller, Get, Injectable, Req, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard.js';
import { JwtGuard, type AuthenticatedRequest } from '../auth/jwt.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ExampleService {
  constructor(private readonly prisma: PrismaService) {}
}

@Controller('example')
export class ExampleController {
  @UseGuards(JwtGuard)
  @Get('identity')
  identity(@Req() request: AuthenticatedRequest) {
    const { sub, role } = request.user;
    return { sub, role };
  }

  @UseGuards(JwtGuard, AdminGuard)
  @Get('admin')
  admin(@Req() request: AuthenticatedRequest) {
    return { adminId: request.user.sub };
  }
}
```
