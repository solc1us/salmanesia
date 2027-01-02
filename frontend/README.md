# Frontend Salmanesia V2

React, Vite, Tailwind CSS 4, shadcn/ui, dan React Router. Frontend memakai API untuk event, tiket, kehadiran, dan Salma AI. Lihat [kontrak API](../docs/API.md) dan [matriks rute Phase 8](../docs/PHASE-8.md#rute-frontend). Desain awal dan perilaku lama dicatat di [PRD UTS](docs/PRD.md).

## Setup

Gunakan Node.js 24 LTS atau 22.12+ pada seri 22. Pertahankan `package-lock.json`. Pada PowerShell yang memblokir `npm.ps1`, gunakan `npm.cmd`.

```sh
npm ci
npm run dev
npm run lint
npm run build
```

Jalankan [backend](../backend/README.md) di terminal terpisah. Vite meneruskan `/api` ke `http://127.0.0.1:3000`. Atur `API_PROXY_TARGET` jika port berbeda. Di Vercel pilih direktori `frontend/`, build `npm run build`, keluaran `dist/` dan `VITE_API_BASE_URL=https://salmanesia-api.vercel.app/api`. `vercel.json` mengarahkan rute SPA ke `index.html`. Pastikan `CORS_ORIGINS` backend mencantumkan origin frontend. Jangan taruh kredensial database, CA, JWT secret atau kunci Groq dalam `VITE_*`.

## Navigasi dan pemeriksaan manual

- `/` menampilkan maksimal tiga event mendatang menurut tanggal, jam mulai dan ID. Event hari ini mengikuti tanggal Jakarta, termasuk jika jam mulai sudah lewat. Poster memakai `EventCover` bila gambar tidak tersedia.
- `/events` menyimpan `q`, `category`, `city`, `status` dan `page` di URL. Di build produksi, buka Network, tunggu daftar awal, lalu ketik `React` dengan jeda antartombol kurang dari 350 ms. Harapkan satu permintaan setelah berhenti mengetik. Periksa juga hapus cepat, halaman berikutnya, kembali/maju, dan **Coba lagi** saat permintaan gagal.
- `/events/:eventId` menampilkan detail. USER dapat mendaftar dan membuka `/tickets`; pembatalan hanya sebelum waktu mulai di Jakarta dan sebelum check-in.
- ADMIN membuka statistik di `/creator`, membuat event di `/creator/events/new`, mengedit di `/creator/events/:eventId/edit` dan mengelola kehadiran di `/creator/events/:eventId/participants`.
- [Salma AI](../docs/salma-ai.md) memakai API backend untuk chat dan pembuatan deskripsi. Lihat [tanggung jawab tim](../docs/team-task.md) untuk pemilik tiap fitur.

## Sesi dan data

`main.jsx` memasang `BrowserRouter`, `StrictMode`, dan `AuthProvider`. Masuk di `/login` dengan akun backend, atau buat akun USER di `/register`. `RequireRole` menunggu pemulihan sesi sebelum memutuskan akses `/tickets` (USER) dan `/creator` (ADMIN). Token disimpan di `sessionStorage` untuk tab aktif. Logout dan respons `401` dari sesi aktif membersihkan sesi; `403` hanya menolak tindakan tersebut.

Pakai `apiRequest` untuk operasi publik dan `useAuth().request` untuk operasi privat. Jangan tambahkan awalan `/api` pada path pemanggil. `public/mock/data.json` dipertahankan untuk Prisma seed backend dan tidak di-fetch saat aplikasi berjalan. Aset branding, poster acara dan fallback `EventCover` tetap digunakan.

## Tiket dan scanner

`QRCodeSVG` hanya memuat `ticketId`. Admin dapat check-in melalui kamera, gambar, atau input UUID manual. Kamera memerlukan localhost atau HTTPS dan scanner native bergantung pada dukungan `BarcodeDetector`. Bila kamera ditolak atau scanner tidak tersedia, gunakan input manual. Status dan jumlah peserta berasal dari API, bukan penyimpanan browser.

Komponen shadcn berada di `src/components/ui/`; alias `@/` menunjuk ke `src/`. Pengujian lintas akun dan kamera fisik mengikuti [checklist Phase 8.5](../docs/PHASE-8.md#checklist-manual-phase-85).
