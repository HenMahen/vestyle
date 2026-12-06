# VESTYLE — Fashion E-Commerce Platform

Aplikasi web fashion e-commerce bergaya *Korean Minimalist & Streetwear* (*single-vendor*, unisex, mata uang **IDR / Rp**) dengan Customer Storefront dan Admin Console operasional lengkap. Proyek ini dikembangkan untuk memenuhi Final Project mata kuliah **Pemrograman Framework**.

---

## 1. Fitur Utama yang Sudah Diimplementasikan

### Customer Storefront (`apps/frontend`)
- **Catalog & Discovery:** Halaman utama & kategori (`Tops`, `Bottoms`, `Shoes`, `Accessories`), pencarian real-time, filter gender/harga/stok, pengurutan, pagination/infinite load (12 produk/halaman), *Garment Details Drawer*, dan halaman detail produk lengkap dengan galeri multi-foto.
- **Try the Look (`/outfits`):** Koleksi outfit terkurasi (maks. 4 produk per look) dengan filter `Men`/`Women`, pemilihan varian per item, deteksi `OUT OF STOCK`, dan tombol tambah seluruh item terpilih ke keranjang.
- **Authentication & Account:** Registrasi (auto-login + Welcome Email), login, silent refresh via HttpOnly Cookie, logout, forgot/reset password (token 5 menit sekali pakai), kelola profil, ganti password, serta buku alamat pengiriman (CRUD + set default).
- **Wishlist & Shopping Cart:** Tersimpan di Local Storage terpisah per identitas Customer (`vestyle:customer:<userId>:*`), dengan validasi stok & harga live dari backend, pemilihan checkbox per item, deteksi perubahan harga, dan skip otomatis item habis stok.
- **Checkout, Simulasi Pembayaran & Orders:** Pemilihan alamat tersimpan atau tambah alamat baru, tarif ongkir flat dari `StoreSetting`, simulasi pembayaran (`Bank Transfer` / `E-Wallet`), reservasi stok **1 jam** dengan countdown real-time, pembatalan sebelum `PROCESSING`, pengajuan refund sebelum `DELIVERED`, serta penulisan/edit/hapus ulasan untuk pesanan `DELIVERED`.

### Admin Console (`/admin`)
- **Executive Dashboard (`/admin/dashboard`):** 4 kartu KPI live, grafik penjualan bulanan, produk terlaris (berdasarkan unit terjual), peringatan stok rendah (`< 5` unit), dan tabel pesanan terbaru.
- **Product Management (`/admin/products`):** CRUD produk (`DRAFT`/`ACTIVE`/`ARCHIVED`), arsip otomatis untuk produk yang pernah dipesan, kelola varian (`size`/`color`/`sku`/`price`), serta upload multi-gambar (validasi magic bytes JPG/PNG/WebP maks. 5 MB, pilih gambar utama, urutkan, hapus).
- **Inventory Management (`/admin/inventory`):** Pemantauan `stockOnHand`, `stockReserved`, dan `availableStock`, penyesuaian stok manual dengan audit trail `InventoryMovement`, serta alert stok rendah otomatis.
- **Order & Refund Management (`/admin/orders`):** Filter status pesanan, inspeksi snapshot alamat & item, transisi status pengiriman valid (`PAID -> PROCESSING -> SHIPPED -> DELIVERED`), serta persetujuan/penolakan refund (pengembalian stok tepat 1 kali secara idempotent saat disetujui).
- **Customer Directory (`/admin/customers`):** Daftar pelanggan read-only beserta detail kontak, alamat utama, total belanja valid, dan riwayat pesanan.
- **Categories (Read-Only) & Outfits (`/admin/outfits`):** Referensi kategori hasil seed dan CRUD koleksi Outfit (maks. 4 produk + upload cover image).
- **Review Moderation (`/admin/reviews`):** Moderasi ulasan pelanggan dan kelola maksimal 1 balasan resmi Admin per ulasan.
- **Sales Reports (`/admin/reports`):** Analitik `Daily` / `Weekly` / `Monthly`, proporsi pendapatan per subkategori, dan ranking produk terlaris.
- **Admin & Store Settings (`/admin/settings`):** Profil Admin, ganti password, dan konfigurasi toko (termasuk tarif flat ongkir IDR).

### Email Notifications (Nodemailer)
- Welcome Email, Password Reset Email, Order Confirmation Email, Order Status Update Email, Refund Status Update Email, Admin New Order Notification, Admin Low-Stock Alert, dan Weekly Sales Summary (fault-tolerant: kegagalan SMTP tidak merusak transaksi database).

---

## 2. Tech Stack

| Layer | Teknologi |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS v4, React Router, TanStack Query, Zustand, Motion |
| Backend | NestJS 11, TypeScript, Prisma ORM 6, `class-validator`, `@nestjs/throttler` |
| Database | PostgreSQL (Supabase online atau Docker Compose PG 16 lokal) |
| Auth & Security | JWT Access Token (in-memory) + HttpOnly Refresh Cookie (rotasi + reuse detection), Argon2, CORS, Origin CSRF check |
| File Upload | Multer `memoryStorage` + validasi magic bytes & ukuran maks. 5 MB (disimpan di `apps/backend/uploads/`) |
| Email | Nodemailer (mendukung Mailtrap sandbox / SMTP) |
| Testing | Jest, Supertest, `@nestjs/testing` (**80%+ backend code coverage**) |
| Package Manager | `pnpm` workspace |

---

## 3. Struktur Proyek

```text
Vestyle/
├── apps/
│   ├── frontend/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   ├── layouts/
│   │   │   ├── pages/           # Storefront + pages/admin/ + pages/auth/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── stores/
│   │   │   ├── types/
│   │   │   └── utils/
│   │   ├── .env.example
│   │   └── vite.config.ts
│   └── backend/
│       ├── prisma/
│       │   ├── migrations/
│       │   ├── schema.prisma    # 19 tabel + relasi & constraints
│       │   └── seed.ts          # Seed Admin, Kategori, 8 Produk, 2 Outfit, StoreSetting
│       ├── src/
│       │   ├── common/          # Guards, decorators, global filter & response interceptor
│       │   ├── config/          # Environment validation
│       │   ├── database/        # PrismaService
│       │   └── modules/
│       │       ├── addresses/
│       │       ├── auth/
│       │       ├── dashboard/   # Analytics + Store Settings
│       │       ├── email/
│       │       ├── health/
│       │       ├── inventory/
│       │       ├── orders/
│       │       ├── outfits/
│       │       ├── payments/
│       │       ├── products/
│       │       ├── refunds/
│       │       ├── reviews/
│       │       ├── uploads/
│       │       └── users/
│       ├── test/                # Real HTTP E2E suites (Supertest)
│       ├── uploads/             # Local product & outfit image storage (gitignored)
│       └── .env.example
├── docker/
├── docs/                        # PRD, User Stories, Architecture, Database, API Spec, Testing, UI Specs
├── docker-compose.yml
├── package.json
└── pnpm-workspace.yaml
```

---

## 4. Prasyarat

- **Node.js** `>= 20`
- **pnpm** `>= 10`
- **PostgreSQL** (pilih salah satu):
  - **Supabase PostgreSQL** (sudah siap pakai tanpa Docker — cukup isi `DATABASE_URL` & `DIRECT_URL` di `apps/backend/.env`), **atau**
  - **Docker Desktop** untuk menjalankan PostgreSQL lokal melalui `pnpm db:up`.

---

## 5. Cara Instalasi & Menjalankan Aplikasi

### Langkah 1 — Install Dependencies
```bash
pnpm install
```

### Langkah 2 — Konfigurasi Environment
Salin file template environment jika belum ada:
```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
```
Pastikan `apps/backend/.env` berisi koneksi PostgreSQL (`DATABASE_URL` dan `DIRECT_URL`) serta secret JWT. (Opsional: isi `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` dengan kredensial Mailtrap untuk melihat email masuk di inbox sandbox).

### Langkah 3 — Siapkan Database (Generate, Migrate & Seed)
*(Lewati `pnpm db:up` jika memakai database cloud Supabase)*:
```bash
# Opsional (hanya untuk PostgreSQL Docker lokal):
pnpm db:up

# Generate Prisma Client, terapkan migrasi, dan isi data awal:
pnpm db:generate
pnpm --filter @vestyle/backend exec prisma migrate deploy
pnpm db:seed
```

### Langkah 4 — Jalankan Backend & Frontend (2 Terminal)

**Terminal 1 — Backend API (`http://localhost:3000/api/v1`):**
```bash
pnpm dev:backend
```

**Terminal 2 — Frontend Web App (`http://localhost:5173`):**
```bash
pnpm dev:frontend
```

Buka browser dan kunjungi **`http://localhost:5173`**.
Cek status backend & database kapan saja di **`http://localhost:3000/api/v1/health`**.

---

## 6. Akun & Skenario Demo

### Akun Seed Default (Development)
- **Admin:** `admin@vestyle.local` / `ChangeMeAdmin123!` *(sesuai `ADMIN_SEED_*` di `apps/backend/.env`)*
- **Customer:** Daftarkan akun baru melalui halaman **`/register`** (langsung masuk otomatis).

### Alur Demo Singkat
1. **Storefront & Outfits:** Jelajahi produk di `/`, filter kategori/harga, buka *Garment Details Drawer*, lalu lihat koleksi *Try the Look* di `/outfits`.
2. **Belanja & Checkout:** Daftar/login sebagai Customer, tambahkan varian ke Wishlist (`/wishlist`) dan Cart (`/cart`), simpan alamat di `/account` atau langsung di `/checkout`, lalu klik **Place Order** (stok langsung tereservasi 60 menit).
3. **Simulasi Pembayaran:** Pada drawer `/orders`, klik **Simulate Successful Payment** (status berubah `UNPAID -> PAID` dan stok fisik terpotong sekali).
4. **Operasional Admin:** Login sebagai Admin di `/login`, buka `/admin/dashboard`, kelola status pesanan di `/admin/orders` (`PAID -> PROCESSING -> SHIPPED -> DELIVERED`), coba skenario **Refund Approval** (stok kembali otomatis tepat 1x), cek perubahan stok di `/admin/inventory`, serta lihat grafik penjualan di `/admin/reports`.
5. **Ulasan Terverifikasi:** Kembali ke akun Customer, buka pesanan `DELIVERED` di `/orders`, tulis ulasan produk, lalu balas ulasan tersebut dari `/admin/reviews`.

---

## 7. Perintah Pengujian & Validasi

| Perintah | Fungsi |
| --- | --- |
| `pnpm typecheck` | Pengecekan TypeScript seluruh workspace |
| `pnpm lint` | Pengecekan ESLint frontend & backend |
| `pnpm build` | Build production frontend (`vite build`) & backend (`nest build`) |
| `pnpm test:backend` | Menjalankan unit test backend |
| `pnpm test:backend:e2e` | Menjalankan E2E HTTP test backend (Supertest) |
| `pnpm test:backend:cov` | Menjalankan seluruh unit + E2E test beserta laporan code coverage |

---

## 8. Dokumentasi Teknis Lengkap

Seluruh dokumen spesifikasi proyek tersedia di folder [`docs/`](./docs/):
- [`PRD.md`](./docs/PRD.md), [`USER_STORIES.md`](./docs/USER_STORIES.md)
- [`ARCHITECTURE.md`](./docs/ARCHITECTURE.md), [`TECH-STACK.md`](./docs/TECH-STACK.md)
- [`DATABASE.md`](./docs/DATABASE.md), [`API_SPESIFICATION.md`](./docs/API_SPESIFICATION.md)
- [`IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md), [`TESTING.md`](./docs/TESTING.md)
- [`design-user.md`](./docs/design-user.md), [`design-admin.md`](./docs/design-admin.md)
