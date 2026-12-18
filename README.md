# VESTYLE - Fashion E-Commerce Platform

Aplikasi web fashion e-commerce bergaya *Seoul Contemporary Minimalist & Streetwear* (*single-vendor*, unisex, mata uang **IDR / Rp**) dengan Customer Storefront editorial dan Admin Console operasional lengkap. Proyek ini dikembangkan untuk memenuhi Final Project mata kuliah **Pemrograman Framework (Departemen Informatika ITS)**.

---

## 1. Fitur Utama yang Diimplementasikan

### Customer Storefront (`apps/frontend`)
- **Brand Identity & Motion:** Logo khusus *Blazer-Hanger V* (navbar, favicon, loading wave), animasi pembuka pure-SVG 60fps tanpa video MP4 (`OpeningCurtain`), transisi pindah halaman halus, serta animasi *fly-to-bag* dan feedback wishlist.
- **Catalog & Interactive Showcases:**
  - Halaman utama dengan Hero interaktif Light/Dark Studio, strip *Popular Outfits*, banner *New Collection* infinite-loop, dan grid *All Products* dengan infinite pagination (12 item/halaman), pencarian real-time, filter gender/harga/stok, serta pengurutan.
  - Showcase khusus tiap kategori: **3D Chrome Hanging Rail** untuk `Tops` dan `Bottoms` (drag/swipe/klik detail), **VESTYLE Footwear Wall** untuk `Shoes`, serta **VESTYLE Atelier Alcoves** (manekin kepala untuk *Eyewear/Headwear* dan display langsung untuk *Bags/Watches/Leather Goods*) untuk `Accessories`.
  - **89 produk katalog aktif** (format `.webp` HD, harga di bawah Rp 1.000.000 agar kompatibel dengan QRIS).
- **Try the Look (`/outfits`):** **16 koleksi outfit terkurasi** (7 Men + 9 Women, format cutout 2K HD `1440x2160` transparan, hingga **8 produk per look**) dengan filter `All`/`Men`/`Women`, mode *Full Screen Spotlight* in-page, pemilihan varian per item, deteksi stok habis, dan tombol tambah seluruh look ke keranjang.
- **Authentication & Account:** Registrasi (auto-login + Welcome Email Gmail), login, silent refresh via `HttpOnly` Cookie, logout (termasuk pop-up profil cepat di navbar), forgot/reset password via Gmail (token 5 menit sekali pakai), kelola profil, ganti password, serta buku alamat pengiriman (CRUD + set default).
- **Wishlist & Shopping Cart:** Tersimpan di Local Storage terpisah per identitas Customer (`vestyle:customer:<userId>:*`), dengan validasi ulang harga & stok live dari backend sebelum checkout, pemilihan checkbox per item, deteksi perubahan harga, dan skip otomatis item habis stok.
- **Checkout, Midtrans Sandbox & Orders:** Pemilihan alamat tersimpan atau alamat baru, tarif ongkir flat dari `StoreSetting`, pembayaran via **Midtrans Snap Sandbox** (QRIS, GoPay, ShopeePay, Bank Transfer Virtual Account) dengan webhook notification handler + sync status otomatis, reservasi stok **60 menit** dengan countdown real-time, pembatalan sebelum `PROCESSING`, pengajuan refund sebelum `DELIVERED`, serta penulisan/edit/hapus ulasan terverifikasi untuk pesanan `DELIVERED`.

### Admin Console (`/admin`)
- **Executive Dashboard (`/admin/dashboard`):** 4 kartu KPI live, grafik penjualan bulanan, produk terlaris berdasarkan unit terjual, peringatan stok rendah (**`< 10` unit**), dan tabel pesanan terbaru.
- **Product Management (`/admin/products`):** Studio tambah/edit produk dengan preview langsung, CRUD produk (`DRAFT`/`ACTIVE`/`ARCHIVED`), arsip otomatis untuk produk yang pernah dipesan, kelola varian (`size`/`color`/`sku`/`price`), serta upload multi-gambar (validasi magic bytes JPG/PNG/WebP maks. 5 MB + pemotong latar otomatis).
- **Inventory Management (`/admin/inventory`):** Pemantauan `stockOnHand`, `stockReserved`, dan `availableStock`, penyesuaian stok manual dengan audit trail `InventoryMovement`, serta alert stok rendah otomatis (`< 10` unit).
- **Order & Refund Management (`/admin/orders`):** Filter status pesanan, inspeksi snapshot alamat & item, transisi status pengiriman valid (`PAID -> PROCESSING -> SHIPPED -> DELIVERED`), serta persetujuan/penolakan refund (pengembalian stok tepat 1 kali secara idempotent saat disetujui).
- **Customer Directory (`/admin/customers`):** Daftar pelanggan read-only beserta kontak, alamat utama, total belanja valid, dan riwayat pesanan.
- **Outfits Studio (`/admin/outfits`):** CRUD koleksi *Try the Look* (hingga 8 produk per outfit + upload cover image).
- **Review Moderation (`/admin/reviews`):** Moderasi ulasan pelanggan dan kelola maksimal 1 balasan resmi Admin per ulasan.
- **Sales Reports (`/admin/reports`):** Analitik `Daily` / `Weekly` / `Monthly`, proporsi pendapatan per subkategori, ranking produk terlaris, serta tombol **Email Weekly Summary** untuk mengirim ringkasan penjualan mingguan ke email Admin.
- **Admin & Store Settings (`/admin/settings`):** Profil Admin, ganti password, dan konfigurasi toko (termasuk tarif flat ongkir IDR).

### Email Notifications (Nodemailer + Gmail SMTP)
Seluruh 8 jenis email berjalan *fault-tolerant* (kegagalan SMTP tidak menggagalkan transaksi database):
1. Welcome Email (Customer baru)
2. Password Reset Email (tautan token 5 menit)
3. Order Confirmation Email (Customer)
4. Order Status Update Email (Customer: `PAID`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `EXPIRED`)
5. Refund Status Update Email (Customer: `APPROVED` / `REJECTED`)
6. New Order Notification (Admin)
7. Low-Stock Alert Email (Admin saat stok tersedia turun `< 10` unit)
8. Weekly Sales Summary Email (Admin via `/admin/reports` -> `POST /api/v1/admin/dashboard/weekly-summary-email`)

---

## 2. Tech Stack & Keputusan Arsitektur

| Layer | Teknologi | Alasan Pemilihan |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS v4, React Router, TanStack Query, Zustand, Motion | SPA cepat dengan code-splitting rute (`React.lazy`), server-state caching otomatis (TanStack Query), dan state lokal ringan (Zustand). |
| Backend | NestJS 11 (*Modular Monolith*), TypeScript, Prisma ORM 6, `class-validator`, `@nestjs/throttler` | Struktur domain modular yang rapi (14 modul bisnis) dalam satu backend tanpa kompleksitas operasional microservices untuk proyek individu. |
| Database | PostgreSQL (Supabase Cloud atau Docker PG 16 lokal) | Database relasional ACID untuk integritas transaksi stok, reservasi, pembayaran, dan 19 tabel berelasi dengan skema terkelola Prisma Migrate. |
| Auth & Security | JWT Access Token (in-memory) + HttpOnly Refresh Cookie (`SameSite=None; Secure` di prod), Argon2, CORS, Origin check | Access token di memory terlindung dari pencurian XSS `localStorage`; refresh token di cookie `HttpOnly` mendukung silent refresh, rotasi token, dan deteksi reuse. |
| Cart & Wishlist | Local Storage per-user (`vestyle:customer:<userId>:*`) + revalidasi backend sebelum checkout | Interaksi tambah/ubah keranjang terasa instan tanpa beban query DB berlebih, namun harga & stok selalu diverifikasi ulang di server saat checkout (anti manipulasi client). |
| Payment | Midtrans Snap Sandbox (QRIS, E-Wallet, Virtual Account) + Webhook Signature Verification | Simulasi pembayaran realistis menggunakan payment gateway standar Indonesia dengan verifikasi SHA-512 signature tanpa memotong dana nyata. |
| File Upload | Multer `memoryStorage` + validasi magic bytes & ukuran maks. 5 MB (`apps/backend/uploads/`) | Penyimpanan berkas lokal dengan fallback otomatis ke katalog statis saat deploy monorepo. |
| Email | Nodemailer + Gmail SMTP (Google App Password) | Pengiriman email nyata langsung masuk ke inbox Gmail saat demo registrasi, forgot password, dan transaksi. |
| Testing | Jest, Supertest, `@nestjs/testing` (**82%+ backend code coverage**) | 10 unit test suite + 6 E2E HTTP test suite melampaui standar minimal 70%. |

---

## 3. Ringkasan Skema Basis Data (19 Tabel Relasional)

Skema lengkap didefinisikan di [`apps/backend/prisma/schema.prisma`](./apps/backend/prisma/schema.prisma) dan dijelaskan detail di [`docs/DATABASE.md`](./docs/DATABASE.md):
- **Autentikasi & Akun:** `users`, `refresh_tokens`, `password_reset_tokens`, `customer_addresses`
- **Katalog & Media:** `categories`, `subcategories`, `products`, `product_variants`, `product_images`
- **Outfits (*Try the Look*):** `outfits`, `outfit_products`
- **Transaksi, Pembayaran & Refund:** `orders`, `order_items`, `payments`, `refunds`
- **Inventaris & Audit Stok:** `inventory_movements`
- **Ulasan & Pengaturan Toko:** `reviews`, `review_replies`, `store_settings`

---

## 4. Struktur Proyek

```text
Vestyle/
├── apps/
│   ├── frontend/
│   │   ├── public/              # Brand logo, favicon, 106+ catalog WebP HD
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
│   │   ├── vercel.json          # SPA rewrite untuk deploy Vercel
│   │   └── vite.config.ts
│   └── backend/
│       ├── prisma/
│       │   ├── migrations/
│       │   ├── schema.prisma    # 19 tabel + relasi & constraints
│       │   └── seed.ts          # Seed Admin, Kategori, 89 Produk, 16 Outfit, StoreSetting
│       ├── src/
│       │   ├── common/          # Guards, decorators, global filter & response interceptor
│       │   ├── config/          # Environment validation
│       │   ├── database/        # PrismaService
│       │   └── modules/         # 14 domain modules (auth, products, inventory, orders, payments, refunds, outfits, dashboard, email, uploads, dll.)
│       ├── test/                # 6 Real HTTP E2E suites (Supertest)
│       ├── uploads/             # Local product & outfit image storage (gitignored)
│       └── .env.example
├── docker/
├── docs/                        # PRD, User Stories, Architecture, Database, API Spec, Testing, UI Specs
├── docker-compose.yml
├── package.json
└── pnpm-workspace.yaml
```

---

## 5. Cara Instalasi & Menjalankan Lokal

### Prasyarat
- **Node.js** `>= 20` & **pnpm** `>= 10`
- **PostgreSQL** via **Supabase Cloud** (isi `DATABASE_URL` & `DIRECT_URL` di `apps/backend/.env`) atau **Docker Desktop** (`pnpm db:up`)

### Langkah Menjalankan
```bash
# 1. Install seluruh dependencies monorepo
pnpm install

# 2. Salin template env jika belum ada
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env

# 3. Generate Prisma Client, jalankan migrasi, dan isi seed 89 produk + 16 outfit
pnpm db:generate
pnpm --filter @vestyle/backend exec prisma migrate deploy
pnpm db:seed

# 4. Jalankan Backend (Terminal 1 -> http://localhost:3000/api/v1)
pnpm dev:backend

# 5. Jalankan Frontend (Terminal 2 -> http://localhost:5173)
pnpm dev:frontend
```

---

## 6. Perintah Pengujian & Validasi

| Perintah | Fungsi |
| --- | --- |
| `pnpm typecheck` | Pengecekan TypeScript frontend & backend |
| `pnpm lint` | Pengecekan ESLint frontend & backend |
| `pnpm build` | Build production frontend (`vite build`) & backend (`nest build`) |
| `pnpm test:backend` | Menjalankan 10 unit test suite backend |
| `pnpm test:backend:e2e` | Menjalankan 6 E2E HTTP test suite backend (Supertest) |
| `pnpm test:backend:cov` | Menjalankan seluruh 16 suite test + laporan code coverage (`82%+`) |

---

## 7. Dokumentasi Teknis Lengkap

Seluruh dokumen spesifikasi tersedia di folder [`docs/`](./docs/):
- [`PRD.md`](./docs/PRD.md), [`USER_STORIES.md`](./docs/USER_STORIES.md)
- [`ARCHITECTURE.md`](./docs/ARCHITECTURE.md), [`TECH-STACK.md`](./docs/TECH-STACK.md)
- [`DATABASE.md`](./docs/DATABASE.md), [`API_SPESIFICATION.md`](./docs/API_SPESIFICATION.md)
- [`IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md), [`TESTING.md`](./docs/TESTING.md)
- [`design-user.md`](./docs/design-user.md), [`design-admin.md`](./docs/design-admin.md)
