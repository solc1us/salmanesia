# Salmanesia Backend

Gunakan panduan [setup backend](../README.md#backend) untuk instalasi, generate, dan menjalankan server. `AppModule` sudah mendaftarkan kelima modul fitur. `PrismaModule` dan `AuthModule` mengekspor satu `PrismaService` dan guard untuk dipakai semua modul. Tiap instance aplikasi memakai satu pool PostgreSQL dengan maksimal dua koneksi.

## Setup Supabase khusus koordinator

1. Buat project development khusus. Undang anggota dari pengaturan organisasi atau project jika paket mendukungnya. Bagikan hanya URL role runtime melalui kanal privat.
2. Di Dashboard, matikan **Enable Data API** dan pastikan `salmanesia` tidak berada dalam daftar exposed schemas. Aktifkan SSL enforcement. Ambil hostname dan format URL dari **Connect**, serta sertifikat CA yang sesuai dari pengaturan SSL. Gunakan **Session pooler** port `5432` untuk IPv4. Koneksi langsung juga bisa dipakai bila jaringan mendukung IPv6 atau IPv4 Add-On. [Panduan koneksi Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Data API](https://supabase.com/docs/guides/api/securing-your-api#disable-the-data-api) · [TLS](https://supabase.com/docs/guides/platform/ssl-enforcement)
3. Jalankan SQL berikut pada database development baru sebagai `postgres` (pemilik schema), misalnya lewat SQL Editor. Tetapkan password acak role runtime melalui sesi `psql` koordinator dengan `\password salmanesia_app` agar password tidak ditulis di berkas atau perintah SQL Editor.

```sql
CREATE SCHEMA IF NOT EXISTS salmanesia AUTHORIZATION postgres;
CREATE ROLE salmanesia_app LOGIN
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT CONNECT ON DATABASE postgres TO salmanesia_app;
REVOKE ALL ON SCHEMA salmanesia FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA salmanesia TO salmanesia_app;
```

Siapkan `backend/.env` lokal. Untuk Session pooler, username memakai suffix `.<project-ref>`, misalnya `salmanesia_app.<project-ref>` untuk runtime dan `postgres.<project-ref>` untuk koordinator. Encode karakter khusus pada username, password, dan path sertifikat di URL.

| Variabel | Isi |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL role `salmanesia_app`. Adapter memilih schema `salmanesia` dan memaksa `sslmode=verify-full`. Bila CA endpoint belum dipercaya Node, tambahkan `sslrootcert=<path-CA>` dengan CA yang sesuai untuk hostname tersebut. |
| `DIRECT_URL` | URL pemilik schema untuk Prisma CLI. CLI memilih schema `salmanesia` dan memakai `sslmode=require&sslaccept=strict`. Bila schema engine membutuhkan CA tambahan, tambahkan `sslcert=<path-CA>` untuk endpoint yang dipilih. |
| `JWT_SECRET` | Secret backend. Buat dengan `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | Password akun demo backend, masing-masing maksimal 72 byte UTF-8. Dibutuhkan saat seeding. |

Dari `backend/`, terapkan migrasi awal ke schema development yang baru:

```sh
npm ci
npx prisma validate
npx prisma generate
npx prisma migrate deploy
```

Migrasi menyediakan tabel, foreign key, indeks, dan `CHECK (capacity > 0)`. Setelah migrasi selesai, jalankan sebagai pemilik schema:

```sql
GRANT SELECT, INSERT ON salmanesia.users TO salmanesia_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON salmanesia.events TO salmanesia_app;
GRANT SELECT, INSERT, UPDATE ON salmanesia.registrations TO salmanesia_app;
```

Izin hanya berlaku untuk tiga tabel aplikasi. Role runtime tidak memiliki schema, hak CREATE pada schema, atau akses ke tabel riwayat migrasi. Untuk perubahan schema berikutnya, tinjau izin tabel baru secara eksplisit. Anggota tim menjalankan `validate` dan `generate` secara lokal. Koordinator saja yang menerapkan migrasi.

```sh
npx prisma db seed
npm run start:dev
```

Seed memakai `DATABASE_URL` dan menambah akun `admin`, `budi`, `siti`, 8 event, dan 2 registrasi dari [mock frontend](../frontend/public/mock/data.json). Rerun mempertahankan password, perubahan event, dan hasil check-in yang sudah tersimpan. ID, judul, dan kategori event dipertahankan untuk poster. Jadwal seed asli berkisar November 2026 hingga Januari 2027. Untuk demo registrasi, pilih event yang belum lewat atau minta koordinator mengubah tanggal event terkait di database development. Rerun seed tidak mengganti tanggal yang sudah tersimpan.

Setelah server berjalan, cek `GET http://localhost:3000/api/health`. Kirim JSON `{"username":"admin","password":"<SEED_ADMIN_PASSWORD>"}` ke `POST http://localhost:3000/api/auth/login` melalui klien API lokal. Harapkan `200` dan role `ADMIN`. Ulangi dengan password salah dan harapkan `401`. Pilih `budi` atau `siti` dan `SEED_USER_PASSWORD` untuk akun attendee.

## Handoff fitur

Lihat [kontrak dan kepemilikan file](../docs/API.md). Gunakan import relatif berakhiran `.js` pada source TypeScript backend agar cocok dengan ESM NodeNext. Berikut contoh pola injeksi di service dan guard di controller.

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
