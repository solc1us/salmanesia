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

Vite meneruskan `/api` ke backend lokal. Atur `API_PROXY_TARGET` jika port berbeda. Untuk build hosting, `VITE_API_BASE_URL` menunjuk ke URL backend termasuk `/api`; arahkan rute frontend ke `index.html` agar refresh URL langsung berfungsi. Jangan menaruh rahasia dalam variabel `VITE_*`.

## Sesi dan data

`main.jsx` memasang `BrowserRouter`, `StrictMode`, dan `AuthProvider`. Masuk di `/login` dengan akun backend, atau buat akun USER di `/register`. `RequireRole` menunggu pemulihan sesi sebelum memutuskan akses `/tickets` (USER) dan `/creator` (ADMIN). Token disimpan di `sessionStorage` untuk tab aktif. Logout dan respons `401` dari sesi aktif membersihkan sesi; `403` hanya menolak tindakan tersebut.

Pakai `apiRequest` untuk operasi publik dan `useAuth().request` untuk operasi privat. Jangan tambahkan awalan `/api` pada path pemanggil. `public/mock/data.json` dipertahankan untuk Prisma seed backend dan tidak di-fetch saat aplikasi berjalan. Aset branding, poster acara dan fallback `EventCover` tetap digunakan.

## Tiket dan scanner

`QRCodeSVG` hanya memuat `ticketId`. Admin dapat check-in melalui kamera, gambar, atau input UUID manual. Kamera memerlukan localhost atau HTTPS dan scanner native bergantung pada dukungan `BarcodeDetector`. Bila kamera ditolak atau scanner tidak tersedia, gunakan input manual. Status dan jumlah peserta berasal dari API, bukan penyimpanan browser.

Komponen shadcn berada di `src/components/ui/`; alias `@/` menunjuk ke `src/`. Pengujian lintas akun dan kamera fisik mengikuti [checklist Phase 8.5](../docs/PHASE-8.md#checklist-manual-phase-85).
