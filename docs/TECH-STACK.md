# TECH STACK — FASHION E-COMMERCE

> **Version:** 1.0
> **Status:** Implemented & Deployed (December 2026)
> **Project:** Fashion E-Commerce Web Application
> **Primary Goal:** Build a modern, maintainable, and cost-efficient e-commerce web application.

---

## 1. Project Overview

Fashion E-Commerce merupakan aplikasi web yang memungkinkan Customer menjelajahi produk fashion, menambahkan produk ke Wishlist dan Cart, melakukan checkout, melakukan simulasi pembayaran, serta mengelola pesanan.

Admin memiliki akses untuk mengelola produk, varian, stok, pesanan, ulasan, dan refund.

Aplikasi menggunakan arsitektur frontend dan backend yang terpisah:

1. **Frontend:** Menangani tampilan, interaksi pengguna, dan komunikasi dengan backend.
2. **Backend:** Menangani REST API, autentikasi, otorisasi, business logic, dan validasi data.
3. **Database:** Menyimpan data pengguna, produk, pesanan, pembayaran, dan informasi lainnya.

AI Agent digunakan sebagai alat bantu selama proses development. Di sisi aplikasi, panel **Admin** juga menyertakan fitur opsional **AI Cutout client-side** (`@imgly/background-removal` + WebAssembly/ONNX di browser) untuk menghapus latar belakang foto produk/outfit secara lokal sebelum diunggah sebagai `.webp`.

## 2. Technology Selection Principles

Pemilihan teknologi didasarkan pada prinsip berikut:

1. **Cost Efficiency:** Mengutamakan teknologi gratis dan open source.
2. **Maintainability:** Memilih teknologi yang mudah dipelajari, dikembangkan, dan dipelihara.
3. **Type Safety:** Menggunakan TypeScript untuk mengurangi kesalahan tipe data.
4. **Scalability:** Menggunakan struktur aplikasi modular agar mudah dikembangkan.
5. **Security:** Memastikan autentikasi, otorisasi, validasi, dan pengelolaan data dilakukan dengan aman.
6. **Developer Experience:** Memilih teknologi dengan dokumentasi dan ekosistem yang baik.

## 3. Technology Stack Summary

| Layer              | Technology                   | Purpose                         |
| ------------------ | ---------------------------- | ------------------------------- |
| Frontend Framework | React                        | Building user interfaces        |
| Frontend Language  | TypeScript                   | Type safety                     |
| Build Tool         | Vite                         | Frontend development and build  |
| Styling            | Tailwind CSS                 | UI styling                      |
| Routing            | React Router                 | Client-side navigation          |
| Server State       | TanStack Query               | API fetching and caching        |
| Client State       | Zustand                      | Managing client-side UI state   |
| Animation          | Motion for React             | UI animations and transitions   |
| Visual Effects     | CSS Mask + SVG Filters       | Liquid Blob Masking & 3D Flip   |
| Charts             | Recharts                     | Admin sales & revenue charts    |
| Backend Framework  | NestJS                       | REST API and business logic     |
| Backend Language   | TypeScript                   | Backend development             |
| ORM                | Prisma ORM                   | Database access and management  |
| Database           | PostgreSQL                   | Relational data storage         |
| Authentication     | JWT                          | User authentication             |
| Password Hashing   | Argon2 or bcrypt             | Secure password storage         |
| Validation         | class-validator              | Request validation              |
| File Upload        | Multer                       | File upload handling            |
| Email              | Nodemailer                   | Sending application emails      |
| Email & SMTP       | Nodemailer + Gmail SMTP      | Transactional & admin emails    |
| Payment Gateway    | Midtrans Snap Sandbox        | QRIS, E-Wallet & VA simulation  |
| Background Removal | `@imgly/background-removal`  | Client-side Admin AI Cutout     |
| Deployment         | Vercel + Azure + Supabase    | Frontend CDN, API Linux, PG DB  |
| Testing            | Jest + Supertest             | Unit and E2E testing            |
| Package Manager    | pnpm                         | Dependency management           |
| Version Control    | Git + GitHub                 | Source code management          |

## 4. Frontend Technology

### 4.1 React + TypeScript + Vite

React digunakan sebagai frontend framework untuk membangun antarmuka aplikasi.

TypeScript digunakan untuk memberikan type safety pada komponen, data, dan komunikasi dengan backend.

Vite digunakan sebagai build tool dan development server karena memiliki proses development yang cepat dan konfigurasi yang relatif sederhana.

**Responsibilities:**

- Menampilkan halaman aplikasi.
- Mengelola navigasi.
- Menampilkan katalog dan detail produk.
- Mengelola interaksi Cart dan Wishlist.
- Menangani proses checkout.
- Menampilkan halaman Customer dan Admin.
- Berkomunikasi dengan backend melalui REST API.

### 4.2 Tailwind CSS

Tailwind CSS digunakan untuk styling antarmuka aplikasi.

Alasan penggunaan:

- Utility-first CSS.
- Memudahkan pembuatan responsive layout.
- Konsistensi styling.
- Mengurangi kebutuhan menulis CSS berulang.

### 4.3 React Router

React Router digunakan untuk mengelola navigasi halaman.

Contoh halaman:

- Homepage
- Category Page
- Product Detail
- Login
- Register
- Wishlist
- Cart
- Checkout
- Order History
- Order Detail
- Admin Dashboard
- Admin Product Management
- Admin Order Management

### 4.4 TanStack Query

TanStack Query digunakan untuk mengelola server state.

Fungsinya:

- Fetching data dari REST API.
- Caching data.
- Loading dan error state.
- Refetching data setelah perubahan.
- Sinkronisasi data dengan backend.

### 4.5 Zustand

Zustand dapat digunakan untuk mengelola client-side state yang sederhana.

Contoh:

- UI state.
- State drawer.
- State modal.
- State filter sementara.

Cart dan Wishlist tetap mengikuti ketentuan penyimpanan Local Storage berdasarkan identitas Customer. Backend tetap menjadi sumber kebenaran untuk harga dan stok.

### 4.6 Motion for React

Motion for React digunakan untuk membuat animasi dan transisi antarmuka.

Contoh:

- Side Drawer animation.
- Product card animation.
- Page transitions.
- Interactive product showcase.

Penggunaan animasi harus tetap memperhatikan performa dan aksesibilitas.

### 4.7 Visual Effects & Charts (CSS Mask, SVG Filters & Recharts)

Sesuai `PRD.md`, `design-user.md`, dan `design-admin.md`, efek visual interaktif tidak membutuhkan Blender atau Three.js:

- **Liquid Blob Masking (Hero):** Menggunakan SVG `<clipPath>` dan animasi CSS.
- **Hanging Garment 3D Flip:** Menggunakan CSS 3D `perspective` & `backface-visibility`.
- **Category Visual Showcases & Side Drawer:** Dibangun dengan React + Tailwind CSS + Motion for React.
- **Admin Analytics Charts:** Menggunakan **Recharts** untuk grafik performa penjualan pada Dashboard dan Sales & Reports.

## 5. Backend Technology

### 5.1 NestJS

NestJS digunakan sebagai backend framework untuk membangun REST API.

NestJS dipilih karena mendukung:

- Modular architecture.
- Dependency injection.
- Controllers and services.
- Guards and middleware.
- DTO validation.
- Testing utilities.

Backend bertanggung jawab atas seluruh business logic dan validasi penting aplikasi.

### 5.2 Prisma ORM

Prisma digunakan sebagai Object Relational Mapper untuk menghubungkan NestJS dengan PostgreSQL.

Fungsi Prisma:

- Mendefinisikan database schema.
- Mengelola relasi antar tabel.
- Menghasilkan Prisma Client.
- Menjalankan database query.
- Mengelola perubahan database melalui migration.

Perintah utama:

```bash
pnpm prisma generate
pnpm prisma migrate dev
pnpm prisma migrate deploy
```

### 5.3 PostgreSQL

PostgreSQL digunakan sebagai relational database.

Alasan penggunaan:

- Mendukung transaksi database.
- Mendukung foreign key dan relational constraints.
- Mendukung indexing.
- Mendukung berbagai tipe data.
- Cocok untuk data transaksi e-commerce.

### 5.4 Authentication and Authorization

Teknologi:

- JWT untuk authentication.
- Refresh token untuk memperpanjang sesi.
- Argon2 atau bcrypt untuk password hashing.
- NestJS Guards untuk authorization.
- Role-based access control untuk Customer dan Admin.

Backend harus memastikan setiap endpoint yang membutuhkan autentikasi terlindungi dengan benar.

## 6. File Upload

Multer digunakan untuk menangani upload gambar produk.

Ketentuan:

- File disimpan pada local server storage sesuai persyaratan tugas.
- Database menyimpan metadata dan lokasi file.
- Backend melakukan validasi tipe file.
- Backend melakukan validasi ukuran file.
- Nama file harus dibuat aman dan tidak mempercayai nama file dari pengguna.
- File yang tidak valid harus ditolak.

Catatan: Penyimpanan file lokal pada hosting tertentu dapat bersifat sementara. Deployment harus menggunakan lingkungan dengan persistent storage jika file harus tetap tersedia setelah server restart atau redeployment.

## 7. Email Integration

Nodemailer digunakan untuk mengirim email aplikasi.

Email yang direncanakan:

- Welcome email setelah registrasi.
- Order confirmation email.
- Password reset email.

Mailtrap dapat digunakan selama development untuk menguji pengiriman email tanpa mengirim email sungguhan kepada pengguna.

## 8. Testing Technology

Testing menggunakan:

- Jest
- Supertest
- @nestjs/testing

Jenis pengujian:

**Unit Testing**

- Menguji service.
- Menguji business logic.
- Menguji fungsi validasi.

**End-to-End Testing**

- Menguji endpoint REST API.
- Menguji authentication dan authorization.
- Menguji CRUD.
- Menguji file upload.
- Menguji search, filtering, dan pagination.
- Menguji alur checkout dan order.

Target backend test coverage minimal 70%, sesuai persyaratan tugas.

Minimal satu file E2E test harus disediakan.

## 9. AI-Assisted Development

AI coding agents digunakan sebagai alat bantu selama proses development.

Pembagian peran yang dapat digunakan:

| Agent              | Responsibility                            |
| ------------------ | ----------------------------------------- |
| Orchestrator Agent | Membaca dokumentasi dan membagi pekerjaan |
| Frontend Agent     | Mengembangkan UI dan integrasi API        |
| Backend Agent      | Mengembangkan REST API dan business logic |
| Database Agent     | Membantu schema, migration, dan query     |
| QA Agent           | Membantu testing dan debugging            |

AI agent tidak menggantikan tanggung jawab developer.

Seluruh kode yang dihasilkan harus diperiksa, diuji, dan dipahami sebelum digunakan.

## 10. Deployment Strategy

Pilihan layanan deployment:

| Component   | Recommended Service        |
| ----------- | -------------------------- |
| Frontend    | Vercel / Netlify           |
| Backend     | Node.js-compatible hosting |
| Database    | Neon / Supabase PostgreSQL |
| Source Code | GitHub                     |

Pemilihan layanan final dilakukan setelah kebutuhan deployment diketahui.

Free tier dapat digunakan untuk development dan demonstrasi selama masih memenuhi batas resource dan ketentuan provider.

## 11. Cost Considerations

Sebagian besar teknologi yang digunakan merupakan open source atau menyediakan penggunaan gratis.

Namun, biaya operasional dapat muncul dari:

- Hosting backend.
- Database hosting.
- Domain khusus.
- Email production.
- Penyimpanan file.
- Penggunaan AI API.

Dengan menggunakan layanan free tier dan menjalankan aplikasi secara lokal, development dapat dilakukan tanpa biaya lisensi software.

Tidak ada jaminan bahwa seluruh layanan hosting akan selalu gratis tanpa batas.

## 12. Final Technology Decisions

| Component        | Selected Technology                     |
| ---------------- | --------------------------------------- |
| Frontend         | React + TypeScript + Vite               |
| Styling          | Tailwind CSS                            |
| Routing          | React Router                            |
| Server State     | TanStack Query                          |
| Client State     | Zustand                                 |
| Animation        | Motion for React                        |
| Visual Effects   | CSS Mask + SVG Filters                  |
| Charts           | Recharts                                |
| Backend          | NestJS                                  |
| ORM              | Prisma ORM                              |
| Database         | PostgreSQL                              |
| Authentication   | JWT                                     |
| Password Hashing | Argon2 or bcrypt                        |
| Validation       | class-validator                         |
| File Upload      | Multer                                  |
| Email            | Nodemailer                              |
| Testing          | Jest + Supertest                        |
| Package Manager  | pnpm                                    |
| Version Control  | Git + GitHub                            |

---

**Document Status:** Implemented & Deployed (Frontend: Vercel `https://vestyle.vercel.app`, Backend: Azure App Service Linux Node 22 LTS `vestyle-api-mahen`, Database: Supabase PostgreSQL)
**Related Documents:** `DATABASE.md`, `ARCHITECTURE.md`, `API_SPESIFICATION.md`, `design-user.md`, `design-admin.md`

