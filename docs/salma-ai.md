# Salma AI

## Integrasi Event Editor untuk Dhaifullah

Impor komponen di `frontend/src/pages/EventEditorPage.jsx`. Contoh berikut memakai isi kolom deskripsi sebagai poin awal sehingga admin tidak perlu mengisi kolom baru.

```jsx
import GenerateDescriptionButton from '../components/GenerateDescriptionButton.jsx'
```

Pasang di bawah kolom deskripsi dan beri petunjuk agar admin menulis poin utama di kolom itu sebelum membuat draf.

```jsx
<GenerateDescriptionButton
  title={form.title}
  category={form.category}
  location={form.location}
  points={form.description}
  onGenerated={(description) => setForm((current) => ({ ...current, description }))}
/>
```

Tombol hanya tampil untuk ADMIN. Jika berhasil, hasil menggantikan poin awal di kolom deskripsi dan masih bisa diedit. Bila permintaan gagal, isian tetap utuh. Tombol tidak mengirim form. Admin menyimpan event melalui tombol Simpan seperti biasa.

## Alur data dan pengujian

Landing page memakai `GET /api/events` tanpa pagination. Kartu memakai `registeredCount` dari server. Bundel panel chat dimuat ketika pengguna yang sudah masuk membuka chat. Percakapan hanya ada di memori komponen dan dihapus saat ditutup atau berganti akun. Gunakan login JWT dari modul Auth untuk pengujian.

Backend mengirim pertanyaan, maksimal 10 entri riwayat dan konteks event publik ke Groq. Jumlah pendaftar digunakan untuk menghitung sisa kursi. Generator hanya mengirim empat masukan admin dan tidak menulis ke database. Kedua fitur memakai jeda yang sama, tiga detik per akun.

1. Dari `backend`, jalankan `npm run lint`, `npm run build`, lalu `npm test`. Tes otomatis memakai mock. Dari `frontend`, jalankan `npm ci`, `npm run lint` dan `npm run build`.
2. Untuk pengujian langsung, gunakan konfigurasi development privat di backend. Jalankan `npm run start:dev` dan `npm run dev` pada terminal masing-masing. Buka Swagger di `http://localhost:3000/api/docs`. Masuk melalui API login dan gunakan accessToken di Authorize. Jangan simpan token dalam bukti tes.
3. Dengan akun USER, kirim `POST /api/chat` dengan `{"message":"Kapan Workshop React dan berapa sisa kursinya?"}`. Ganti judul sesuai event uji. Cocokkan jawaban dengan data server. Uji pesan kosong (400), permintaan berulang dalam tiga detik (429), dan tanpa token (401).
4. Kirim `POST /api/events/generate-description` dengan `{"title":"Workshop React","category":"Workshop","location":"Aula","points":"Komponen dan state"}`. USER harus menerima 403. ADMIN menerima 200 dan properti description saat Groq tersedia. Tinjau apakah ada pembicara atau fasilitas yang tidak disebut di input. Pastikan daftar event tidak berubah.
5. Uji kegagalan Groq (503) pada server lokal dengan konfigurasi Groq dikosongkan sementara. Pastikan admin masih bisa mengedit secara manual. Periksa chat di ponsel dan desktop, termasuk aksi hapus saat permintaan berlangsung.

## Pengukuran pemuatan panel

Bandingkan dua build dengan kode dan data yang sama. Untuk baseline lokal, ganti deklarasi `const ChatPanel = lazy(...)` dengan `import ChatPanel from '../components/ChatPanel.jsx'` pada bagian import dan hapus `lazy` dari import React. Jalankan `npm run build` dan `npm run preview`. Di Network, aktifkan Disable cache, filter JS, muat ulang landing page dan catat total ukuran transfer JS sebelum chat dibuka. Ulangi dengan versi lazy dan pastikan potongan JS panel baru diminta saat chat dibuka. Pertahankan versi lazy di branch.

Catat hasil build, ukuran awal kedua versi, dan hasil uji langsung terpisah dari mock dalam PR. Gunakan status NOT TESTED jika belum dijalankan.

## Konfigurasi frontend di Vercel

Gunakan root directory `frontend`, preset Vite, build `npm run build` dan output `dist`. Atur `VITE_API_BASE_URL` ke URL HTTPS backend yang diakhiri `/api` sebelum build. Isi `CORS_ORIGINS` backend dengan origin frontend tanpa garis miring terakhir. Kunci Groq dan konfigurasi database hanya disimpan di backend. Koordinasikan deployment dan uji refresh rute dengan Jeremy.
