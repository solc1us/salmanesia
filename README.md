# Salmanesia V2

Salmanesia mengelola event, registrasi, tiket QR, dan check-in. Frontend memakai REST API dan sesi JWT, bukan login demo atau data mock. Backend menyediakan 17 operasi untuk autentikasi, pengelolaan event, registrasi dan tiket, kehadiran dan statistik, Salma AI, serta health check. Lihat [integrasi dan checklist Phase 8](docs/PHASE-8.md).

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

Jalankan `npm run lint` dan `npm run build` dari `backend/` untuk pemeriksaan lokal. Build otomatis menjalankan Prisma generate. Server menggunakan schema `salmanesia` pada database development yang sudah disiapkan.

Lihat [setup Supabase, batasan TLS development, dan verifikasi runtime](backend/README.md) serta [kontrak lengkap 17 operasi API](docs/API.md). Spesifikasi produk ada di [PRD backend](backend/PRD.md) dan [PRD frontend](frontend/docs/PRD.md).
