# Salmanesia V2

Salmanesia mengelola event, registrasi, tiket QR, dan check-in. Frontend memakai REST API dan sesi JWT, bukan login demo atau data mock. Backend menyediakan 17 operasi untuk autentikasi, pengelolaan event, registrasi dan tiket, kehadiran dan statistik, Salma AI, serta health check. Lihat [integrasi dan checklist Phase 8](docs/PHASE-8.md).

- Aplikasi: [Salmanesia](https://salmanesia.vercel.app) · [API](https://salmanesia-api.vercel.app/api/health) · [Swagger UI](https://salmanesia-api.vercel.app/api/docs) · [OpenAPI JSON](https://salmanesia-api.vercel.app/api/docs-json). Tautan menunjuk ke deployment, bukan bukti bahwa perubahan lokal sudah dirilis.
- **Publik:** lihat event mendatang, cari berdasarkan judul, kota, kategori dan status, atau buka detail. **USER:** daftar event, lihat tiket, dan batalkan sebelum acara dimulai jika belum check-in. **ADMIN:** kelola event, peserta, check-in dan statistik. Salma AI memerlukan sesi serta konfigurasi Groq di server.
- [Pembagian tugas](docs/team-task.md): Jeremy — registrasi, tiket dan integrasi rute; Ariz — akun dan sesi; Dhaifullah — CRUD dan pencarian event; Petra — dashboard dan kehadiran; Salman — landing page dan integrasi LLM.

Gunakan **Node.js 24 LTS** atau **Node.js 22.12+ pada lini 22**, serta npm. Jalankan perintah di folder masing-masing dan pertahankan kedua lockfile. Di PowerShell yang memblokir `npm.ps1`, gunakan `npm.cmd` dan `npx.cmd`.

## Frontend

React, Vite, JavaScript, Tailwind CSS 4, shadcn/ui, dan React Router. Aset, QR, serta cara menggunakan fitur frontend dijelaskan di [README frontend](frontend/README.md).

```sh
cd frontend
npm ci
npm run dev
```

Vite meneruskan `/api` ke `http://127.0.0.1:3000`. Bila port backend diubah, set `API_PROXY_TARGET=http://127.0.0.1:<port>` di `frontend/.env.local` lalu mulai ulang Vite.

## Backend

NestJS 11 (Express), TypeScript, Prisma 7 dengan `@prisma/adapter-pg`, PostgreSQL Supabase, JWT, bcrypt, dan Groq. Buat `backend/.env` dari `backend/.env.example`. Isi `DATABASE_URL` dengan URL role runtime dan `JWT_SECRET` dengan secret acak yang kuat. `PORT` default 3000 dan `JWT_EXPIRES_IN` default `2h`. Isi `GROQ_API_KEY` dan `GROQ_MODEL` untuk mengaktifkan `POST /api/chat`.

```sh
cd backend
npm ci
npm run build
npm run start:dev
```

Gunakan dua terminal untuk menjalankan frontend dan backend. Server memakai schema `salmanesia` pada PostgreSQL yang sudah disiapkan. TLS memverifikasi sertifikat dan nama host secara bawaan. Jika diperlukan, isi `DATABASE_CA_CERT` hanya di backend dengan CA resmi penyedia. Jangan membagikan URL database, token, atau kunci Groq.

## Pemeriksaan dan deployment

Di `backend/`, jalankan `npm run lint`, `npm run build`, `npm test`, lalu `npx tsc --noEmit`. Lint, build, dan test menjalankan Prisma generate. Di `frontend/`, jalankan `npm run lint` dan `npm run build`. Uji PostgreSQL terisolasi dijelaskan di README backend.

Vercel menggunakan dua proyek dengan direktori akar `frontend/` dan `backend/`. Atur `VITE_API_BASE_URL=https://salmanesia-api.vercel.app/api` saat build frontend. Di backend, gunakan `NODE_ENV=production`, `CORS_ORIGINS=https://salmanesia.vercel.app` dan konfigurasi privat server. Sesudah rilis, periksa health, tampilan Swagger, dan refresh URL frontend secara langsung. Jangan menjalankan migrasi atau seed sebagai bagian dari build.

Lihat [setup Supabase, TLS, dan verifikasi runtime](backend/README.md), [Salma AI](docs/salma-ai.md) serta [kontrak lengkap 17 operasi API](docs/API.md). Spesifikasi produk ada di [PRD backend](backend/PRD.md) dan [PRD frontend](frontend/docs/PRD.md).
