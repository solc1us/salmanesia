# PRODUCT REQUIREMENTS DOCUMENT

## Salmanesia V2 — Backend Development

| Attribute    | Details                       |
| ------------ | ----------------------------- |
| Product      | Salmanesia                    |
| Version      | 2.0                           |
| Status       | UAS · Phase 4 |
| Platform     | Full-Stack Web Application    |
| Repository   | solc1us/salmanesia            |
| Team Size    | 5 Members                     |
| Architecture | Three-Tier Modular Monolith   |

# 1. Product Overview

Salmanesia merupakan platform pengelolaan event yang memungkinkan pengguna menemukan kegiatan, melakukan registrasi, memperoleh tiket digital berbasis QR code, dan mengikuti event.

Versi sebelumnya menggunakan React, Mock JSON, dan localStorage. Salmanesia V2 mengembangkan sistem tersebut menjadi aplikasi full-stack dengan backend NestJS, database PostgreSQL melalui Supabase, Prisma ORM, autentikasi JWT, serta integrasi LLM chatbot menggunakan Groq.

Frontend existing dipertahankan dan diintegrasikan dengan REST API.

# 2. Product Objectives

- Menggantikan penyimpanan localStorage dengan database terpusat.
- Mendukung penggunaan aplikasi melalui beberapa perangkat.
- Mengimplementasikan autentikasi dan otorisasi pengguna.
- Memindahkan business logic dan validasi utama ke backend.
- Mendukung registrasi event dan penerbitan tiket digital.
- Mendukung validasi QR ticket melalui database.
- Menyediakan chatbot berbasis LLM yang memahami informasi event.
- Mempertahankan implementasi yang sederhana dan mudah dipelihara.

# 3. Technology Stack

- Frontend: React, Vite, JavaScript.
- Backend: NestJS, TypeScript.
- Database: PostgreSQL hosted on Supabase.
- ORM: Prisma ORM 7.
- Authentication: JWT dan bcrypt.
- Authorization: NestJS Guards.
- Communication: REST API dan JSON.
- HTTP Client: Native Fetch API.
- LLM Provider: Groq.
- State Management: React Context.
- QR: Existing QR generator and scanner.
- Package Manager: npm.
- Version Control: Git dan GitHub.

# 4. User Roles

## 4.1 Guest

- Melihat landing page.
- Menjelajahi daftar event.
- Melihat detail event.
- Melakukan registrasi akun.
- Melakukan login.

## 4.2 User / Attendee

- Mengakses seluruh fitur guest.
- Mendaftar event.
- Melihat tiket digital milik sendiri.
- Menampilkan QR ticket.
- Melihat status check-in.
- Menggunakan Salma AI.

## 4.3 Admin / Creator

- Login sebagai admin.
- Membuat event.
- Mengubah event.
- Menghapus event.
- Melihat daftar peserta.
- Melakukan validasi QR dan check-in.
- Melihat statistik dashboard.
- Menggunakan Salma AI.

Role admin hanya dapat ditetapkan melalui database atau seeder.

# 5. Functional Requirements

## 5.1 Authentication and Authorization

| ID         | Requirement                                                      |
| ---------- | ---------------------------------------------------------------- |
| FR-AUTH-01 | Sistem menyediakan registrasi akun pengguna.                     |
| FR-AUTH-02 | Sistem memvalidasi keunikan username dan email.                  |
| FR-AUTH-03 | Sistem menyimpan password menggunakan bcrypt hash.               |
| FR-AUTH-04 | Sistem memverifikasi kredensial login melalui database.          |
| FR-AUTH-05 | Sistem menghasilkan JWT setelah login berhasil.                  |
| FR-AUTH-06 | Sistem menyediakan informasi pengguna yang sedang login.         |
| FR-AUTH-07 | Sistem membatasi protected endpoint menggunakan JWT Guard.       |
| FR-AUTH-08 | Sistem membatasi endpoint admin menggunakan Admin Guard.         |
| FR-AUTH-09 | Sistem mendukung logout melalui penghapusan token pada frontend. |

Authentication menggunakan access token dengan masa berlaku dua jam. Refresh token dan server-side session tidak digunakan.

## 5.2 Event Management

| ID        | Requirement                                                           |
| --------- | --------------------------------------------------------------------- |
| FR-EVT-01 | Sistem menampilkan seluruh event.                                     |
| FR-EVT-02 | Sistem menampilkan detail event berdasarkan ID.                       |
| FR-EVT-03 | Admin dapat membuat event.                                            |
| FR-EVT-04 | Admin dapat mengubah event.                                           |
| FR-EVT-05 | Admin dapat menghapus event.                                          |
| FR-EVT-06 | Sistem memvalidasi field event.                                       |
| FR-EVT-07 | Sistem menghitung jumlah peserta terdaftar.                           |
| FR-EVT-08 | Sistem menghitung sisa kapasitas event.                               |
| FR-EVT-09 | Sistem mempertahankan kompatibilitas dengan poster event existing.    |
| FR-EVT-10 | Sistem menolak perubahan kapasitas di bawah jumlah peserta terdaftar. |

Pencarian dan filter event tetap dilakukan menggunakan frontend existing.

## 5.3 Registration and Ticketing

| ID        | Requirement                                                               |
| --------- | ------------------------------------------------------------------------- |
| FR-REG-01 | Pengguna dapat mendaftar event setelah login.                             |
| FR-REG-02 | Sistem mengambil identitas peserta dari authenticated user.               |
| FR-REG-03 | Sistem menolak registrasi ganda.                                          |
| FR-REG-04 | Sistem menolak registrasi apabila kapasitas penuh.                        |
| FR-REG-05 | Sistem menolak registrasi event yang sudah lewat.                         |
| FR-REG-06 | Sistem menghasilkan ticket ID unik.                                       |
| FR-REG-07 | Pengguna dapat melihat seluruh tiket miliknya.                            |
| FR-REG-08 | Sistem mendukung QR code dengan payload ticket ID.                        |
| FR-REG-09 | Sistem membatasi akses tiket berdasarkan kepemilikan.                     |
| FR-REG-10 | Sistem mencegah registrasi melebihi kapasitas akibat concurrent requests. |

## 5.4 Attendance and Dashboard

| ID        | Requirement                                               |
| --------- | --------------------------------------------------------- |
| FR-ATT-01 | Admin dapat melihat daftar peserta berdasarkan event.     |
| FR-ATT-02 | Admin dapat melakukan check-in menggunakan ticket ID.     |
| FR-ATT-03 | Sistem memvalidasi keberadaan tiket.                      |
| FR-ATT-04 | Sistem memvalidasi kesesuaian tiket dengan event.         |
| FR-ATT-05 | Sistem menolak check-in ganda.                            |
| FR-ATT-06 | Sistem menyimpan timestamp check-in.                      |
| FR-ATT-07 | Sistem mendukung QR scanner dan input manual existing.    |
| FR-ATT-08 | Sistem menghitung total event, registrasi, dan kehadiran. |

## 5.5 LLM Chatbot — Salma AI

| ID       | Requirement                                                             |
| -------- | ----------------------------------------------------------------------- |
| FR-AI-01 | Sistem menyediakan chatbot melalui Groq API.                            |
| FR-AI-02 | Chatbot dapat menjawab pertanyaan terkait Salmanesia.                   |
| FR-AI-03 | Chatbot dapat memberikan rekomendasi event.                             |
| FR-AI-04 | Chatbot menggunakan informasi event terbaru dari database.              |
| FR-AI-05 | Chatbot dapat memberikan panduan registrasi dan penggunaan tiket.       |
| FR-AI-06 | Sistem mendukung riwayat percakapan sementara.                          |
| FR-AI-07 | Sistem menangani kegagalan dan timeout Groq API.                        |
| FR-AI-08 | Sistem membatasi panjang pesan, riwayat, konteks dan frekuensi request. |
| FR-AI-09 | Sistem tidak mengirimkan data pribadi peserta kepada LLM.               |

Chatbot bersifat read-only dan tidak dapat melakukan registrasi, check-in, atau perubahan database.

# 6. Database Requirements

Database menggunakan PostgreSQL pada satu project Supabase bersama. Prisma menjadi satu-satunya ORM yang digunakan backend.

## 6.1 User Model

| Field        | Type     | Constraint   |
| ------------ | -------- | ------------ |
| id           | UUID     | Primary key  |
| name         | String   | Required     |
| username     | String   | Unique       |
| email        | String   | Unique       |
| passwordHash | String   | Required     |
| role         | Enum     | USER / ADMIN |
| createdAt    | DateTime | Default now  |

Username dan email dinormalisasi sebelum penyimpanan.

## 6.2 Event Model

| Field       | Type     | Constraint        |
| ----------- | -------- | ----------------- |
| id          | String   | Primary key       |
| title       | String   | Required          |
| category    | String   | Required          |
| description | String   | Required          |
| location    | String   | Required          |
| city        | String   | Required          |
| date        | Date     | Required          |
| startTime   | Time     | Required          |
| image       | String   | Default empty     |
| capacity    | Integer  | Greater than zero |
| createdAt   | DateTime | Default now       |

ID event demo dipertahankan agar mapping poster frontend tetap berfungsi.

## 6.3 Registration Model

| Field        | Type     | Constraint  |
| ------------ | -------- | ----------- |
| id           | UUID     | Primary key |
| userId       | UUID     | Foreign key |
| eventId      | String   | Foreign key |
| ticketId     | UUID     | Unique      |
| registeredAt | DateTime | Default now |
| checkedInAt  | DateTime | Nullable    |

## 6.4 Database Relationships

- User memiliki banyak Registration.
- Event memiliki banyak Registration.
- Registration menghubungkan User dan Event.
- Satu user hanya dapat memiliki satu registrasi per event.
- Penghapusan event menghapus registrasi terkait melalui cascade delete.
- Ticket dan attendance disimpan dalam Registration.

Database tidak membutuhkan tabel ticket, attendance, chat history, atau dashboard statistics terpisah.

# 7. API Requirements

Global API prefix: `/api`.

## 7.1 Authentication

| Method | Endpoint           | Access        |
| ------ | ------------------ | ------------- |
| POST   | /api/auth/register | Public        |
| POST   | /api/auth/login    | Public        |
| GET    | /api/auth/me       | Authenticated |

## 7.2 Events

| Method | Endpoint        | Access |
| ------ | --------------- | ------ |
| GET    | /api/events     | Public |
| GET    | /api/events/:id | Public |
| POST   | /api/events     | Admin  |
| PATCH  | /api/events/:id | Admin  |
| DELETE | /api/events/:id | Admin  |

## 7.3 Registration

| Method | Endpoint                 | Access |
| ------ | ------------------------ | ------ |
| POST   | /api/events/:id/register | User   |
| GET    | /api/me/tickets          | User   |

## 7.4 Attendance

| Method | Endpoint                     | Access |
| ------ | ---------------------------- | ------ |
| GET    | /api/events/:id/participants | Admin  |
| POST   | /api/events/:id/check-in     | Admin  |
| GET    | /api/admin/stats             | Admin  |

## 7.5 Chatbot

| Method | Endpoint  | Access        |
| ------ | --------- | ------------- |
| POST   | /api/chat | Authenticated |

## 7.6 Health

| Method | Endpoint    | Access |
| ------ | ----------- | ------ |
| GET    | /api/health | Public |

Total: 14 business endpoints dan satu health endpoint.

# 8. API Data Contract

## 8.1 Authentication

Register request:

- name
- username
- email
- password

Login request:

- username
- password

Login response:

- accessToken
- user: id, name, username, email, role

Password hash tidak boleh dikembalikan melalui API.

JWT payload menggunakan sub sebagai user ID dan role sebagai authorization claim.

## 8.2 Events

Event response mempertahankan field frontend existing dengan tambahan:

- registeredCount
- remainingCapacity

Tanggal menggunakan format YYYY-MM-DD.

Waktu menggunakan format HH:mm.

Event publik tidak mengandung data pribadi peserta.

## 8.3 Registration and Tickets

Registration request tidak membutuhkan userId, nama, atau email dari client.

Registration response:

- id
- eventId
- ticketId
- participantName
- participantEmail
- registeredAt
- checkedInAt

My Tickets mengembalikan array registration beserta informasi event terkait.

## 8.4 Attendance

Check-in request:

- ticketId

Participants response:

- Array registrasi peserta sesuai event.

Dashboard response:

- totalEvents
- totalRegistrations
- totalCheckedIn

## 8.5 Chatbot

Chat request:

- message
- history (optional)

Chat response:

- reply

Chat history hanya berisi role user dan assistant serta content. System prompt ditentukan backend.

## 8.6 Error Handling

Gunakan HTTP status dan exception bawaan NestJS:

- 400 Bad Request.
- 401 Unauthorized.
- 403 Forbidden.
- 404 Not Found.
- 409 Conflict.
- 429 Too Many Requests.
- 500 Internal Server Error.
- 503 Service Unavailable.

# 9. Business Rules

## BR-01 — Authentication

Password diverifikasi menggunakan bcrypt. JWT memiliki masa berlaku dan harus diverifikasi signature-nya sebelum digunakan.

## BR-02 — Authorization

Seluruh operasi admin wajib menggunakan backend authorization. Route protection frontend bukan pengganti backend security.

## BR-03 — Event Registration

Pengguna hanya dapat mendaftar apabila event belum melewati tanggal pelaksanaan, kapasitas tersedia, dan pengguna belum terdaftar.

Aturan tanggal menggunakan Asia/Jakarta.

## BR-04 — Capacity

Registrasi dan perubahan kapasitas menggunakan Prisma transaction dengan isolation level Serializable dan bounded retry apabila terjadi konflik transaksi.

## BR-05 — Ticket Ownership

Pengguna hanya dapat melihat tiket yang terkait dengan ID akun dari JWT.

## BR-06 — Check-in

Check-in menggunakan conditional update terhadap tiket yang valid, terkait dengan event, dan belum pernah digunakan.

## BR-07 — Event Deletion

Penghapusan event menghapus registrasi dan tiket terkait.

## BR-08 — Chatbot Grounding

Chatbot menggunakan informasi event publik terbaru dari database dan FAQ platform.

Chatbot harus menyatakan keterbatasan apabila informasi tidak tersedia.

## BR-09 — Shared Database

Hanya koordinator foundation yang berwenang mengubah Prisma schema dan struktur database bersama.

# 10. Non-Functional Requirements

| ID     | Requirement                                                                             |
| ------ | --------------------------------------------------------------------------------------- |
| NFR-01 | Backend menggunakan struktur standar NestJS.                                            |
| NFR-02 | Setiap feature module menggunakan Controller dan Service.                               |
| NFR-03 | Seluruh module menggunakan PrismaService yang sama.                                     |
| NFR-04 | Business logic utama dijalankan backend.                                                |
| NFR-05 | Database credentials, JWT secret, dan Groq API key disimpan pada environment variables. |
| NFR-06 | Data pribadi pengguna tidak dapat diakses melalui endpoint publik.                      |
| NFR-07 | Frontend mempertahankan desain dan responsivitas existing.                              |
| NFR-08 | Backend menangani validation error dan database conflict secara jelas.                  |
| NFR-09 | Source code sederhana, readable, dan konsisten.                                         |
| NFR-10 | Frontend dan backend dapat dijalankan secara lokal menggunakan npm.                     |
| NFR-11 | Koneksi database menggunakan TLS dan connection pool terbatas.                          |

# 11. Development Architecture

Backend menggunakan pendekatan modular monolith.

Feature modules:

- AuthModule.
- EventsModule.
- RegistrationsModule.
- AttendanceModule.
- ChatModule.

Shared infrastructure:

- PrismaModule.
- PrismaService.
- JWT configuration.
- JwtGuard.
- AdminGuard.
- Environment configuration.
- Health endpoint.

Shared Backend Foundation menyediakan seluruh module registration dan shared dependencies sebelum feature development dimulai.

Setiap PIC menangani DTO, controller, service, Swagger, test, integrasi UI dan pengukuran optimasi modulnya. Ikuti [panduan tim](../docs/PHASE-4.md).

# 12. Development Constraints

- Tidak melakukan redesign frontend.
- Tidak menggunakan Supabase Auth.
- Tidak menggunakan Supabase SDK pada frontend.
- Tidak menggunakan repository layer.
- Tidak menggunakan microservices.
- Tidak menggunakan Passport.js.
- Tidak menggunakan LangChain.
- Tidak menggunakan vector database.
- Tidak menggunakan refresh token.
- Tidak mengimplementasikan fitur di luar scope.
- Tidak melakukan perubahan shared files tanpa koordinasi.
- Tidak melakukan destructive database reset.
- Tidak melakukan commit atau push otomatis melalui coding agent.

# 13. Out of Scope

- Payment gateway.
- Password reset.
- Email verification.
- Multi-organizer ownership.
- File upload service.
- Chat history persistence.
- AI agent dengan write access.
- Streaming LLM response.
- Infrastruktur testing kompleks dan CI/CD khusus.

# 14. Development Verification

Verification dilakukan pada akhir masing-masing feature development dan system integration.

Verification mencakup:

- Prisma schema validation.
- Prisma Client generation.
- Backend build.
- Backend lint menggunakan script tersedia.
- Frontend build dan lint.
- Request API melalui Postman atau curl.
- Pemeriksaan authentication dan authorization.
- Pemeriksaan integritas registrasi dan kapasitas.
- Pemeriksaan ticket ownership dan check-in.
- Pemeriksaan chatbot dengan data database aktual.

UAS mencakup Vitest, dokumentasi Swagger, pengukuran optimasi, verifikasi lintas peran dan deployment. Target production menggunakan Render, Vercel dan Neon. Supabase tetap digunakan untuk development.

# 15. Definition of Done

- NestJS terhubung ke Supabase melalui Prisma.
- Seluruh 15 endpoint awal dan dua endpoint baru untuk pembatalan serta pembuatan deskripsi tersedia. Pencarian, pagination, statistik per event dan fitur opsional mengikuti [kontrak UAS](../docs/API.md).
- Authentication dan authorization berfungsi.
- Event CRUD tersimpan dalam database.
- Registrasi dan tiket digital berfungsi.
- Check-in terverifikasi melalui database.
- Dashboard menampilkan statistik aktual.
- Chatbot terintegrasi dengan Groq.
- Frontend menggunakan REST API.
- Mock JSON hanya digunakan sebagai seed.
- localStorage bukan lagi penyimpanan business data.
- Seluruh anggota menyelesaikan verification modul masing-masing.
- README berisi instruksi setup dan environment configuration.
- Seluruh perubahan telah terintegrasi pada repository.
