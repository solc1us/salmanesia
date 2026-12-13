# Salmanesia V2

Salmanesia mengelola event, registrasi, tiket QR, dan check-in. Frontend saat ini berjalan mandiri dengan mock JSON, localStorage, dan login demo. Backend Phase 0–1 menyediakan login berbasis database dan health check. Fitur API lainnya sudah memiliki modul dan kontrak untuk pengerjaan paralel.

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

NestJS 11 (Express), TypeScript, Prisma 7 dengan `@prisma/adapter-pg`, PostgreSQL Supabase, JWT, dan bcrypt. Buat `backend/.env` dari `backend/.env.example`. Isi `DATABASE_URL` dengan URL role runtime dan `JWT_SECRET` dengan secret acak yang kuat. `PORT` default 3000 dan `JWT_EXPIRES_IN` default `2h`. `DIRECT_URL` hanya untuk koordinator. Password seed diperlukan saat seeding, sedangkan konfigurasi Groq opsional.

```sh
cd backend
npm ci
npx prisma validate
npx prisma generate
npm run start:dev
```

Validasi, generate, lint, dan build bisa dilakukan sebelum database siap. Build otomatis menjalankan Prisma generate. Jalankan `npm run lint` dan `npm run build` dari kedua folder untuk verifikasi.

| Tersedia di Phase 0–1 | Hasil |
| --- | --- |
| `GET /api/health` | `200 {"status":"ok"}` setelah query berhasil, atau `503` saat database tidak tersedia |
| `POST /api/auth/login` | `200` dengan token dan user, `400` untuk input tidak valid, `401` untuk kredensial salah, atau `503` saat database tidak tersedia |

Koordinator menyiapkan Supabase, menerapkan migrasi, memberi izin runtime, dan menjalankan seed sebelum membagikan konfigurasi runtime. Lihat [setup Supabase dan contoh pemakaian guard](backend/README.md). [Kontrak API dan pembagian file](docs/API.md) menjadi acuan pengerjaan. Spesifikasi produk ada di [PRD backend](backend/PRD.md) dan [PRD frontend](frontend/docs/PRD.md).
