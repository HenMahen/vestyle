
# DATABASE DESIGN — FASHION E-COMMERCE

> **Version:** 1.1
> **Status:** Implemented in `apps/backend/prisma/schema.prisma` (Supabase PostgreSQL, December 2026)
> **DBMS:** PostgreSQL
> **ORM:** Prisma ORM
> **Related Documents:** USER_STORIES.md, TECH_STACK.md

---

## 1. Database Overview

Database Fashion E-Commerce dirancang menggunakan relational database dengan PostgreSQL.

Prisma ORM digunakan untuk mengelola interaksi antara backend NestJS dan database.

Database bertanggung jawab menyimpan data utama aplikasi, meliputi:

- User dan authentication.
- Customer addresses.
- Product categories dan subcategories.
- Products dan product variants.
- Product images.
- Outfits.
- Orders dan order items.
- Payments.
- Refunds.
- Inventory movements.
- Reviews dan review replies.

Cart dan Wishlist tidak disimpan sebagai tabel database pada MVP karena keduanya menggunakan Local Storage sesuai requirement aplikasi.

Backend tetap melakukan validasi ulang terhadap harga, stok, dan data produk sebelum checkout.

## 2. Database Technology Decisions

| Component         | Selected Technology |
| ----------------- | ------------------- |
| DBMS              | PostgreSQL          |
| ORM               | Prisma ORM          |
| Primary Key       | UUID                |
| Foreign Key       | UUID                |
| Monetary Data     | DECIMAL(12,2)       |
| Date and Time     | TIMESTAMPTZ         |
| Schema Management | Prisma Migrate      |
| Database Client   | Prisma Client       |

### 2.1 Primary Key

Setiap tabel utama menggunakan UUID sebagai primary key.

Contoh:

```text
id: UUID
```

UUID digunakan agar setiap record memiliki identifier unik.

### 2.2 Monetary Data

Seluruh nominal uang menggunakan tipe Decimal.

Contoh:

- Product price.
- Order item price.
- Subtotal.
- Shipping fee.
- Grand total.
- Refund amount.

Jangan menggunakan floating-point untuk menyimpan nominal uang karena dapat menimbulkan masalah presisi.

### 2.3 Date and Time

Timestamp disimpan secara konsisten dalam UTC.

Contoh:

- created_at
- updated_at
- paid_at
- expires_at
- shipped_at
- delivered_at

Konversi ke zona waktu pengguna dilakukan pada application layer.

### 2.4 Schema Management

Perubahan database dikelola menggunakan Prisma Migrate.

Perintah utama:

```bash
pnpm prisma generate
pnpm prisma migrate dev --name initial_migration
pnpm prisma migrate deploy
```

`prisma generate` digunakan untuk menghasilkan Prisma Client.

`prisma migrate dev` digunakan untuk membuat dan menerapkan migration selama development.

`prisma migrate deploy` digunakan untuk menerapkan migration yang sudah dibuat pada environment deployment.

`prisma db push` dapat digunakan untuk prototyping, tetapi bukan workflow utama untuk database production yang membutuhkan migration history.

## 3. Database Design Principles

Database mengikuti prinsip berikut:

1. **Relational Integrity:** Hubungan antar tabel menggunakan foreign key.
2. **Data Consistency:** Data penting harus memiliki constraint dan validasi.
3. **Transaction Safety:** Operasi stok, order, pembayaran, dan refund harus menggunakan database transaction.
4. **Historical Data:** Informasi transaksi harus tetap dapat ditelusuri meskipun data produk berubah.
5. **Normalization:** Data dipisahkan berdasarkan tanggung jawab entitas.
6. **Auditability:** Perubahan stok dicatat melalui inventory movements.
7. **Backend Validation:** Business rules penting tidak boleh hanya bergantung pada frontend.

## 4. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--o{ PASSWORD_RESET_TOKENS : has
    USERS ||--o{ ADDRESSES : owns
    USERS ||--o{ ORDERS : places
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ REVIEW_REPLIES : writes

    CATEGORIES ||--o{ SUBCATEGORIES : contains
    CATEGORIES ||--o{ PRODUCTS : classifies
    SUBCATEGORIES ||--o{ PRODUCTS : classifies

    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has

    PRODUCTS ||--o{ OUTFIT_PRODUCTS : included_in
    OUTFITS ||--o{ OUTFIT_PRODUCTS : contains

    USERS ||--o{ OUTFiTS : creates

    USERS ||--o{ ORDERS : creates
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : referenced_by
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : selected_as

    ORDERS ||--o| PAYMENTS : has
    ORDERS ||--o| REFUNDS : has

    PRODUCT_VARIANTS ||--o{ INVENTORY_MOVEMENTS : tracks

    ORDER_ITEMS ||--o| REVIEWS : reviewed_by
    REVIEWS ||--o| REVIEW_REPLIES : receives
```

Catatan: Diagram konseptual di atas menggambarkan hubungan utama. Detail constraint, optionality, dan nama relasi final mengikuti Prisma Schema.

## 5. Database Entities

### 5.1 Users

Menyimpan informasi pengguna aplikasi.

| Field         | Type         | Constraint       | Description        |
| ------------- | ------------ | ---------------- | ------------------ |
| id            | UUID         | PK               | User identifier    |
| name          | VARCHAR(150) | NOT NULL         | Full name          |
| email         | VARCHAR(255) | UNIQUE, NOT NULL | User email         |
| phone_number  | VARCHAR(30)  | NULL             | Phone number       |
| password_hash | VARCHAR(255) | NOT NULL         | Hashed password    |
| role          | ENUM         | NOT NULL         | CUSTOMER / ADMIN   |
| created_at    | TIMESTAMPTZ  | NOT NULL         | Creation timestamp |
| updated_at    | TIMESTAMPTZ  | NOT NULL         | Update timestamp   |

### 5.2 Refresh Tokens

Menyimpan informasi refresh token pengguna.

| Field      | Type         | Constraint | Description          |
| ---------- | ------------ | ---------- | -------------------- |
| id         | UUID         | PK         | Token identifier     |
| user_id    | UUID         | FK         | Related user         |
| token_hash | VARCHAR(255) | NOT NULL   | Hashed refresh token |
| expires_at | TIMESTAMPTZ  | NOT NULL   | Expiration timestamp |
| revoked_at | TIMESTAMPTZ  | NULL       | Revocation timestamp |
| created_at | TIMESTAMPTZ  | NOT NULL   | Creation timestamp   |

Refresh token disimpan secara aman dan dapat dicabut ketika pengguna logout atau sesi tidak lagi valid.

### 5.3 Password Reset Tokens

Menyimpan token untuk proses reset password.

| Field      | Type         | Constraint | Description          |
| ---------- | ------------ | ---------- | -------------------- |
| id         | UUID         | PK         | Token identifier     |
| user_id    | UUID         | FK         | Related user         |
| token_hash | VARCHAR(255) | NOT NULL   | Hashed reset token   |
| expires_at | TIMESTAMPTZ  | NOT NULL   | Expiration timestamp |
| used_at    | TIMESTAMPTZ  | NULL       | Usage timestamp      |
| created_at | TIMESTAMPTZ  | NOT NULL   | Creation timestamp   |

Reset token memiliki masa berlaku lima menit sesuai requirement.

Token hanya boleh digunakan satu kali.

### 5.4 Addresses

Menyimpan alamat pengiriman Customer.

| Field          | Type         | Constraint | Description          |
| -------------- | ------------ | ---------- | -------------------- |
| id             | UUID         | PK         | Address identifier   |
| user_id        | UUID         | FK         | Address owner        |
| label          | VARCHAR(60)  | NOT NULL         | Label (Home/Office)  |
| recipient_name | VARCHAR(150) | NOT NULL   | Recipient name       |
| phone_number   | VARCHAR(30)  | NOT NULL   | Contact number       |
| address_line   | TEXT         | NOT NULL   | Full address         |
| city           | VARCHAR(100) | NOT NULL   | City                 |
| province       | VARCHAR(100) | NOT NULL   | Province             |
| postal_code    | VARCHAR(20)  | NOT NULL   | Postal code          |
| is_default     | BOOLEAN      | NOT NULL   | Default address flag |
| created_at     | TIMESTAMPTZ  | NOT NULL   | Creation timestamp   |
| updated_at     | TIMESTAMPTZ  | NOT NULL   | Update timestamp     |

Aturan:

- Setiap Customer memiliki tepat satu alamat default jika sudah memiliki alamat.
- Customer dapat memiliki beberapa alamat.
- Alamat yang digunakan pada order disimpan sebagai snapshot pada order agar perubahan alamat tidak mengubah riwayat transaksi.

### 5.5 Categories

Menyimpan kategori utama produk.

| Field | Type         | Constraint       | Description         |
| ----- | ------------ | ---------------- | ------------------- |
| id    | UUID         | PK               | Category identifier |
| name  | VARCHAR(100) | UNIQUE, NOT NULL | Category name       |
| slug  | VARCHAR(120) | UNIQUE, NOT NULL | Category slug       |

Kategori utama:

- Men
- Women

Data kategori tidak dikelola melalui Admin Dashboard.

Data awal dikelola melalui seed atau migration.

### 5.6 Subcategories

Menyimpan subkategori produk.

| Field       | Type         | Constraint | Description            |
| ----------- | ------------ | ---------- | ---------------------- |
| id          | UUID         | PK         | Subcategory identifier |
| category_id | UUID         | FK         | Parent category        |
| name        | VARCHAR(100) | NOT NULL   | Subcategory name       |
| slug        | VARCHAR(120) | NOT NULL   | Subcategory slug       |

Contoh:

- Tops
- Shirts
- Pants
- Jackets
- Dresses

Subcategory juga dikelola melalui seed atau migration, bukan Admin Dashboard.

### 5.7 Products

Menyimpan informasi utama produk.

| Field          | Type         | Constraint       | Description               |
| -------------- | ------------ | ---------------- | ------------------------- |
| id             | UUID         | PK               | Product identifier        |
| category_id    | UUID         | FK               | Category reference        |
| subcategory_id | UUID         | FK               | Subcategory reference     |
| name           | VARCHAR(200)  | NOT NULL         | Product name              |
| slug           | VARCHAR(220)  | UNIQUE, NOT NULL | Product slug              |
| description    | TEXT          | NOT NULL         | Product description       |
| base_price     | DECIMAL(12,2) | NOT NULL         | Default display price     |
| status         | ENUM          | NOT NULL         | DRAFT / ACTIVE / ARCHIVED |
| created_at     | TIMESTAMPTZ  | NOT NULL         | Creation timestamp        |
| updated_at     | TIMESTAMPTZ  | NOT NULL         | Update timestamp          |

Product memiliki satu atau beberapa Product Variants.

Harga dan stok dikelola pada level Product Variant agar setiap kombinasi ukuran dan warna dapat memiliki harga atau stok tersendiri jika dibutuhkan.

### 5.8 Product Images

Menyimpan metadata gambar produk.

| Field      | Type         | Constraint | Description        |
| ---------- | ------------ | ---------- | ------------------ |
| id         | UUID         | PK         | Image identifier   |
| product_id | UUID         | FK         | Related product    |
| file_name  | VARCHAR(255) | NOT NULL   | Stored filename    |
| file_path  | TEXT         | NOT NULL   | Local storage path |
| is_primary | BOOLEAN      | NOT NULL   | Primary image flag |
| sort_order | INTEGER      | NOT NULL   | Display order      |
| created_at | TIMESTAMPTZ  | NOT NULL   | Creation timestamp |

Ketentuan:

- Satu produk dapat memiliki banyak gambar.
- Satu gambar ditentukan sebagai primary image.
- Urutan gambar dapat diubah.
- File disimpan pada local server storage.
- Database hanya menyimpan metadata dan lokasi file.

### 5.9 Product Variants

Menyimpan kombinasi ukuran dan warna produk.

| Field          | Type          | Constraint       | Description        |
| -------------- | ------------- | ---------------- | ------------------ |
| id             | UUID          | PK               | Variant identifier |
| product_id     | UUID          | FK               | Related product    |
| sku            | VARCHAR(100)  | UNIQUE, NOT NULL | Unique SKU         |
| size           | VARCHAR(30)   | NULL             | Product size       |
| color          | VARCHAR(50)   | NULL             | Product color      |
| price          | DECIMAL(12,2) | NOT NULL         | Variant price (inherits base_price by default) |
| stock_on_hand  | INTEGER       | NOT NULL         | Physical stock                                 |
| stock_reserved | INTEGER       | NOT NULL         | Reserved stock                                 |
| is_active      | BOOLEAN       | NOT NULL         | Active flag for soft-disabling ordered variants |
| created_at     | TIMESTAMPTZ   | NOT NULL         | Creation timestamp |
| updated_at     | TIMESTAMPTZ   | NOT NULL         | Update timestamp   |

Available stock:

```text
available_stock = stock_on_hand - stock_reserved
```

Contoh:

```text
stock_on_hand = 20
stock_reserved = 5

available_stock = 15
```

Aturan:

- Stok tidak boleh negatif.
- Reserved stock tidak boleh melebihi physical stock.
- SKU harus unik.
- Produk tanpa pilihan ukuran atau warna tetap dapat menggunakan satu default variant.

### 5.10 Outfits

Menyimpan informasi outfit yang ditampilkan pada aplikasi (sesuai keputusan Poin 10 `USER_STORIES.md`).

| Field            | Type         | Constraint       | Description                   |
| ---------------- | ------------ | ---------------- | ----------------------------- |
| id               | UUID         | PK               | Outfit identifier             |
| created_by       | UUID         | FK               | Admin creator                 |
| name             | VARCHAR(150) | NOT NULL         | Outfit name                   |
| slug             | VARCHAR(180) | UNIQUE, NOT NULL | Outfit slug                   |
| description      | TEXT         | NULL             | Short styling description     |
| gender_tag       | ENUM         | NOT NULL         | `MEN` / `WOMEN`               |
| cover_image_path | VARCHAR(500) | NOT NULL         | Single editorial cover image  |
| status           | ENUM         | NOT NULL         | `DRAFT` / `ACTIVE` / `ARCHIVED` |
| created_at       | TIMESTAMPTZ  | NOT NULL         | Creation timestamp            |
| updated_at       | TIMESTAMPTZ  | NOT NULL         | Update timestamp              |

Total harga outfit dihitung secara dinamis pada application layer dari akumulasi harga produk penyusun yang berstatus `ACTIVE` (tanpa diskon bundle).

### 5.11 Outfit Products

Menghubungkan Outfit dengan Products.

| Field         | Type    | Constraint         | Description         |
| ------------- | ------- | ------------------ | ------------------- |
| id            | UUID    | PK                 | Relation identifier |
| outfit_id     | UUID    | FK                 | Outfit reference    |
| product_id    | UUID    | FK                 | Product reference   |
| display_order | INTEGER | NOT NULL DEFAULT 0 | Display sequence    |

Aturan:

- Satu outfit dapat memiliki maksimal empat produk.
- Satu produk dapat digunakan pada beberapa outfit.
- Produk yang sama tidak boleh ditambahkan dua kali pada outfit yang sama.
- Batas maksimal empat produk divalidasi melalui backend transaction.

### 5.12 Orders

Menyimpan informasi pesanan Customer.

| Field            | Type          | Constraint       | Description            |
| ---------------- | ------------- | ---------------- | ---------------------- |
| id               | UUID          | PK               | Order identifier       |
| order_number     | VARCHAR(50)   | UNIQUE, NOT NULL | Order number           |
| user_id          | UUID          | FK               | Customer reference     |
| status              | ENUM          | NOT NULL         | Order status           |
| payment_status      | ENUM          | NOT NULL         | Payment status         |
| refund_status       | ENUM          | NOT NULL         | Refund status          |
| subtotal            | DECIMAL(12,2) | NOT NULL         | Product subtotal       |
| shipping_fee        | DECIMAL(12,2) | NOT NULL         | Shipping fee           |
| total_amount        | DECIMAL(12,2) | NOT NULL         | Final total            |
| cancellation_reason | TEXT          | NULL             | Reason when cancelled  |
| recipient_name      | VARCHAR(150)  | NOT NULL         | Address snapshot       |
| phone_number        | VARCHAR(30)   | NOT NULL         | Address snapshot       |
| shipping_address    | TEXT          | NOT NULL         | Address snapshot       |
| city                | VARCHAR(100)  | NOT NULL         | Address snapshot       |
| province            | VARCHAR(100)  | NOT NULL         | Address snapshot       |
| postal_code         | VARCHAR(20)   | NOT NULL         | Address snapshot       |
| expires_at          | TIMESTAMPTZ   | NULL             | Reservation expiration |
| paid_at             | TIMESTAMPTZ   | NULL             | Payment timestamp      |
| shipped_at          | TIMESTAMPTZ   | NULL             | Shipping timestamp     |
| delivered_at        | TIMESTAMPTZ   | NULL             | Delivery timestamp     |
| cancelled_at        | TIMESTAMPTZ   | NULL             | Cancellation timestamp |
| created_at          | TIMESTAMPTZ   | NOT NULL         | Creation timestamp     |
| updated_at          | TIMESTAMPTZ   | NOT NULL         | Update timestamp       |

Order status:

```text
UNPAID (ditampilkan sebagai Pending Payment pada UI)
PAID
PROCESSING
SHIPPED
DELIVERED
CANCELLED
EXPIRED
```

Payment status (unified across `orders.payment_status` and `payments.status`):

```text
PENDING
PAID
FAILED
EXPIRED
```

Refund status:

```text
NOT_REQUESTED
REFUND_PENDING
REFUNDED
REFUND_REJECTED
```

Status order, payment, dan refund dipisahkan karena ketiganya memiliki lifecycle yang berbeda.

### 5.13 Order Items

Menyimpan produk yang dibeli pada sebuah order.

| Field        | Type          | Constraint | Description           |
| ------------ | ------------- | ---------- | --------------------- |
| id           | UUID          | PK         | Order item identifier |
| order_id     | UUID          | FK         | Related order         |
| product_id   | UUID          | FK         | Related product       |
| variant_id   | UUID          | FK         | Purchased variant     |
| product_name | VARCHAR(200)  | NOT NULL   | Product name snapshot |
| sku          | VARCHAR(100)  | NOT NULL   | SKU snapshot          |
| size         | VARCHAR(30)   | NULL       | Size snapshot         |
| color        | VARCHAR(50)   | NULL       | Color snapshot        |
| unit_price   | DECIMAL(12,2) | NOT NULL   | Price at purchase     |
| quantity     | INTEGER       | NOT NULL   | Purchased quantity    |
| subtotal     | DECIMAL(12,2) | NOT NULL   | Item subtotal         |

Order Items menyimpan snapshot informasi produk agar perubahan nama, SKU, ukuran, warna, atau harga produk tidak mengubah riwayat transaksi.

### 5.14 Payments

Menyimpan informasi pembayaran order.

| Field          | Type          | Constraint | Description                          |
| -------------- | ------------- | ---------- | ------------------------------------ |
| id             | UUID          | PK         | Payment identifier                   |
| order_id       | UUID          | FK, UNIQUE | Related order                        |
| payment_method | ENUM          | NOT NULL   | BANK_TRANSFER / E_WALLET             |
| amount         | DECIMAL(12,2) | NOT NULL   | Payment amount                       |
| status         | ENUM          | NOT NULL   | PENDING / PAID / FAILED / EXPIRED    |
| paid_at        | TIMESTAMPTZ   | NULL       | Payment timestamp                    |
| created_at     | TIMESTAMPTZ   | NOT NULL   | Creation timestamp                   |
| updated_at     | TIMESTAMPTZ   | NOT NULL   | Update timestamp                     |

Pembayaran pada MVP menggunakan simulasi.

Tidak ada integrasi payment gateway sungguhan.

### 5.15 Refunds

Menyimpan informasi refund order.

| Field        | Type          | Constraint | Description                               |
| ------------ | ------------- | ---------- | ----------------------------------------- |
| id           | UUID          | PK         | Refund identifier                         |
| order_id     | UUID          | FK, UNIQUE | Related order                             |
| requested_by | UUID          | FK         | Customer reference                        |
| reviewed_by  | UUID          | FK, NULL   | Admin reference                           |
| reason       | TEXT          | NOT NULL   | Refund reason                             |
| status       | ENUM          | NOT NULL   | PENDING / APPROVED / REJECTED / COMPLETED |
| amount       | DECIMAL(12,2) | NOT NULL   | Refund amount                             |
| reviewed_at  | TIMESTAMPTZ   | NULL       | Review timestamp                          |
| completed_at | TIMESTAMPTZ   | NULL       | Completion timestamp                      |
| created_at   | TIMESTAMPTZ   | NOT NULL   | Creation timestamp                        |

Aturan:

- Refund memerlukan alasan dari Customer.
- Admin dapat menyetujui atau menolak refund.
- Refund yang disetujui dapat disimulasikan sebagai selesai.
- Pengembalian stok hanya dilakukan satu kali.
- Refund yang ditolak tidak mengembalikan stok.

**Catatan:** Rancangan awal menggunakan satu refund penuh per order. Partial refund belum termasuk dalam MVP.

### 5.16 Inventory Movements

Menyimpan histori perubahan stok produk.

| Field         | Type         | Constraint | Description            |
| ------------- | ------------ | ---------- | ---------------------- |
| id            | UUID         | PK         | Movement identifier    |
| variant_id    | UUID         | FK         | Related variant        |
| movement_type | ENUM         | NOT NULL   | Movement type          |
| quantity      | INTEGER      | NOT NULL   | Quantity changed       |
| reference_key | VARCHAR(150) | UNIQUE     | Idempotency reference  |
| note          | TEXT         | NULL       | Additional information |
| created_at    | TIMESTAMPTZ  | NOT NULL   | Creation timestamp     |

Movement type:

```text
STOCK_IN
STOCK_ADJUSTMENT
STOCK_RESERVED
STOCK_RELEASED
STOCK_SOLD
STOCK_RETURNED
```

Inventory movements digunakan untuk melacak perubahan stok.

`reference_key` digunakan untuk mencegah satu proses stok tercatat berulang kali.

### 5.17 Reviews

Menyimpan ulasan Customer terhadap produk yang telah dibeli.

| Field         | Type        | Constraint | Description        |
| ------------- | ----------- | ---------- | ------------------ |
| id            | UUID        | PK         | Review identifier  |
| user_id       | UUID        | FK         | Customer reference |
| order_item_id | UUID        | FK, UNIQUE | Purchased item     |
| rating        | INTEGER     | NOT NULL   | Rating 1–5        |
| comment       | TEXT        | NOT NULL   | Review comment     |
| created_at    | TIMESTAMPTZ | NOT NULL   | Creation timestamp |
| updated_at    | TIMESTAMPTZ | NOT NULL   | Update timestamp   |

Aturan:

- Review hanya dapat dibuat untuk Order Item yang sudah DELIVERED.
- Satu Order Item hanya memiliki satu Review.
- Rating bernilai 1 sampai 5.
- Review dapat diedit.
- Review tidak dapat dibuat berulang untuk pembelian yang sama.
- Foto review tidak termasuk MVP.

### 5.18 Review Replies

Menyimpan balasan Admin terhadap Review.

| Field      | Type        | Constraint | Description        |
| ---------- | ----------- | ---------- | ------------------ |
| id         | UUID        | PK         | Reply identifier   |
| review_id  | UUID        | FK, UNIQUE | Related review     |
| admin_id   | UUID        | FK         | Admin reference    |
| reply      | TEXT        | NOT NULL   | Reply content      |
| created_at | TIMESTAMPTZ | NOT NULL   | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL   | Update timestamp   |

Aturan:

- Satu review hanya memiliki maksimal satu balasan Admin.
- Admin dapat mengedit balasan.
- Admin dapat menghapus balasan.

### 5.19 Store Settings

Menyimpan konfigurasi dasar toko (single-row configuration untuk single-vendor store).

| Field             | Type          | Constraint | Description                              |
| ----------------- | ------------- | ---------- | ---------------------------------------- |
| id                | UUID          | PK         | Settings identifier                      |
| store_name        | VARCHAR(120)  | NOT NULL   | Store display name (default `VESTYLE`)   |
| currency          | VARCHAR(10)   | NOT NULL   | Primary currency (default `IDR`)         |
| flat_shipping_fee | DECIMAL(12,2) | NOT NULL   | Flat shipping rate (default `15000.00`)  |
| support_contact   | VARCHAR(180)  | NULL       | Support email / WhatsApp                 |
| dispatch_address  | TEXT          | NULL       | Store dispatch address                   |
| updated_at        | TIMESTAMPTZ   | NOT NULL   | Update timestamp                         |

## 6. Main Relationships

| Relationship                          | Cardinality | Description                                       |
| ------------------------------------- | ----------- | ------------------------------------------------- |
| User - Refresh Tokens                 | 1:N         | User dapat memiliki beberapa refresh token        |
| User - Addresses                      | 1:N         | User dapat memiliki beberapa alamat               |
| User - Orders                         | 1:N         | Customer dapat memiliki banyak order              |
| Category - Subcategories              | 1:N         | Category memiliki banyak subcategory              |
| Category - Products                   | 1:N         | Category memiliki banyak product                  |
| Product - Product Images              | 1:N         | Product memiliki banyak gambar                    |
| Product - Product Variants            | 1:N         | Product memiliki beberapa variant                 |
| Outfit - Products                     | N:M         | Outfit dapat berisi beberapa product              |
| Order - Order Items                   | 1:N         | Order memiliki beberapa item                      |
| Order - Payment                       | 1:1         | Satu order memiliki maksimal satu payment         |
| Order - Refund                        | 1:1         | Satu order memiliki maksimal satu refund pada MVP |
| Product Variant - Inventory Movements | 1:N         | Variant memiliki histori stok                     |
| Order Item - Review                   | 1:1         | Item pembelian memiliki maksimal satu review      |
| Review - Review Reply                 | 1:1         | Review memiliki maksimal satu balasan             |

## 7. Important Business Rules

### 7.1 Cart and Wishlist

Cart dan Wishlist tidak memiliki tabel database pada MVP.

Data disimpan di Local Storage dengan key berdasarkan identitas Customer.

Contoh:

```text
fashion_cart_<user_id>
fashion_wishlist_<user_id>
```

Backend tetap memvalidasi:

- Product availability.
- Variant availability.
- Current product price.
- Available stock.
- Quantity.

Local Storage tidak boleh dianggap sebagai sumber kebenaran untuk harga dan stok.

### 7.2 Stock Reservation

Ketika Customer membuat order:

1. Backend mengambil data produk dan variant terbaru.
2. Backend memvalidasi harga dan stok.
3. Backend membuat order dan order items.
4. Backend meningkatkan `stock_reserved`.
5. Backend membuat inventory movement.
6. Backend membuat payment dengan status PENDING.
7. Backend menetapkan waktu kedaluwarsa reservasi satu jam.

Seluruh operasi harus dilakukan secara transaction-safe.

Available stock:

```text
available_stock = stock_on_hand - stock_reserved
```

Jika pembayaran berhasil:

```text
stock_on_hand = stock_on_hand - quantity
stock_reserved = stock_reserved - quantity
```

Jika pembayaran gagal atau reservasi kedaluwarsa:

```text
stock_reserved = stock_reserved - quantity
```

Pengurangan dan pelepasan stok harus dipastikan hanya terjadi satu kali.

### 7.3 Payment

Payment menggunakan simulasi.

Customer memilih:

- Bank Transfer.
- E-Wallet.

Customer dapat menekan tombol:

```text
Simulate Successful Payment
```

Backend harus memeriksa:

- Order masih `UNPAID` (UI: Pending Payment).
- Payment masih `PENDING`.
- Reservasi stok belum kedaluwarsa.
- Order belum dibatalkan.

Jika valid:

- Payment menjadi `PAID` (atau `SUCCESS` pada record payment).
- Order menjadi `PAID`.
- `paid_at` diisi.

### 7.4 Order Status

Alur utama:

```text
UNPAID (Pending Payment)
   |
   v
PAID
   |
   v
PROCESSING
   |
   v
SHIPPED
   |
   v
DELIVERED
```

Customer dapat membatalkan order sebelum status PROCESSING sesuai aturan bisnis.

Order yang sudah dibayar tetapi dibatalkan harus memiliki alasan pembatalan dan masuk ke proses refund.

### 7.5 Refund

Alur refund:

```text
Customer requests refund
          |
          v
      REFUND_PENDING
          |
          v
    Admin reviews
       /      \
      /        \
 APPROVED    REJECTED
    |
    v
 COMPLETED
```

Aturan:

- Refund dapat diminta pada status PAID, PROCESSING, atau SHIPPED sesuai requirement.
- Refund tidak dapat diminta setelah DELIVERED.
- Admin dapat menyetujui atau menolak refund.
- Jika disetujui, proses refund disimulasikan.
- Stok dikembalikan satu kali setelah refund disetujui dan diselesaikan sesuai alur implementasi.
- Jika ditolak, stok tidak dikembalikan.

Detail status akhir order setelah refund perlu ditetapkan dalam implementasi.

### 7.6 Product Status

Product memiliki tiga status:

```text
DRAFT
ACTIVE
ARCHIVED
```

Hanya produk ACTIVE yang dapat ditampilkan sebagai produk yang dapat dibeli.

Produk yang memiliki histori transaksi sebaiknya tidak dihapus secara permanen tanpa mempertimbangkan referensi order.

### 7.7 Review

Customer hanya dapat memberikan review jika:

- Order sudah DELIVERED.
- Order Item benar-benar berasal dari pembelian Customer tersebut.
- Order Item belum memiliki review.

### 7.8 Outfit

Satu outfit maksimal berisi empat produk.

Aturan ini divalidasi oleh backend dalam transaction.

## 8. Database Constraints and Indexing

Constraint yang direkomendasikan:

| Table               | Constraint                    |
| ------------------- | ----------------------------- |
| Users               | Email unique                  |
| Refresh Tokens      | User foreign key              |
| Categories          | Name and slug unique          |
| Subcategories       | Category foreign key          |
| Products            | Slug unique                   |
| Product Variants    | SKU unique                    |
| Outfit Products     | Unique outfit_id + product_id |
| Orders              | Order number unique           |
| Payments            | Unique order_id               |
| Refunds             | Unique order_id               |
| Inventory Movements | Unique reference_key          |
| Reviews             | Unique order_item_id          |
| Review Replies      | Unique review_id              |

Additional PostgreSQL constraints:

1. `stock_on_hand >= 0`.
2. `stock_reserved >= 0`.
3. `stock_reserved <= stock_on_hand`.
4. `quantity > 0`.
5. `rating BETWEEN 1 AND 5`.
6. `price >= 0`.
7. `amount >= 0`.

### 8.1 Partial Unique Index

Beberapa aturan membutuhkan PostgreSQL partial unique index.

Contoh:

**Satu alamat default per user:**

```sql
CREATE UNIQUE INDEX one_default_address_per_user
ON addresses (user_id)
WHERE is_default = TRUE;
```

**Satu gambar utama per produk:**

```sql
CREATE UNIQUE INDEX one_primary_image_per_product
ON product_images (product_id)
WHERE is_primary = TRUE;
```

Constraint ini dapat ditambahkan melalui SQL migration jika belum dapat didefinisikan langsung pada Prisma Schema.

### 8.2 Recommended Indexes

| Table               | Column         | Purpose                |
| ------------------- | -------------- | ---------------------- |
| Products            | category_id    | Category filtering     |
| Products            | subcategory_id | Subcategory filtering  |
| Products            | status         | Product visibility     |
| Products            | created_at     | Sorting by newest      |
| Product Variants    | product_id     | Variant lookup         |
| Orders              | user_id        | Customer order history |
| Orders              | status         | Order filtering        |
| Orders              | created_at     | Date filtering         |
| Order Items         | order_id       | Order detail           |
| Reviews             | user_id        | Customer reviews       |
| Inventory Movements | variant_id     | Inventory history      |

Index tambahan untuk pencarian nama dan deskripsi produk dapat dipertimbangkan setelah pola query diketahui.

## 9. Local Storage Structure

Cart:

```json
{
  "userId": "customer-uuid",
  "items": [
    {
      "productId": "product-uuid",
      "variantId": "variant-uuid",
      "quantity": 2,
      "selected": true
    }
  ]
}
```

Wishlist:

```json
{
  "userId": "customer-uuid",
  "items": [
    {
      "productId": "product-uuid"
    }
  ]
}
```

Catatan:

- Harga tidak disimpan sebagai sumber kebenaran.
- Stok tidak disimpan sebagai sumber kebenaran.
- Data harus dipisahkan berdasarkan identitas pengguna.
- Saat logout, data harus ditangani sesuai kebijakan sesi aplikasi.
- Backend harus memvalidasi ulang data sebelum checkout.

## 10. Data Derived from Database

Data berikut dihitung dari tabel terkait dan tidak perlu disimpan sebagai data utama.

| Data                   | Calculation                      |
| ---------------------- | -------------------------------- |
| Available Stock        | stock_on_hand - stock_reserved   |
| Product Sold Units     | Total quantity sold              |
| Total Revenue          | Sum of valid paid order amounts  |
| Total Orders           | Count of orders                  |
| Best Selling Products  | Product ranking by sold quantity |
| Low Stock Variants     | Available stock below threshold  |
| Average Product Rating | Average review rating            |

Untuk dashboard Admin:

- Best-selling products dihitung berdasarkan unit terjual.
- Low-stock variants menggunakan threshold kurang dari 5 unit sesuai requirement proyek.
- Definisi penjualan harus konsisten, terutama ketika order dibatalkan atau direfund.

## 11. Prisma Implementation Notes

### 11.1 Prisma Schema

Seluruh model dan relasi utama didefinisikan dalam:

```text
prisma/
└── schema.prisma
```

Prisma Schema menjadi sumber deklarasi model database.

### 11.2 Migration Workflow

Development workflow:

```bash
pnpm prisma migrate dev --name initial_schema
pnpm prisma generate
```

Setelah perubahan model:

```bash
pnpm prisma migrate dev --name add_product_variant
pnpm prisma generate
```

Deployment:

```bash
pnpm prisma migrate deploy
```

### 11.3 Transaction Management

Gunakan Prisma transaction untuk operasi yang membutuhkan konsistensi beberapa tabel.

Contoh:

- Membuat order dan reservasi stok.
- Memproses pembayaran.
- Membatalkan order dan melepaskan stok.
- Menyelesaikan refund dan mengembalikan stok.

Gunakan idempotency key atau mekanisme sejenis untuk mencegah operasi yang sama diproses dua kali.

## 12. Open Questions and Assumptions

Beberapa keputusan bisnis masih harus dikonfirmasi sebelum schema final dibuat.

| No. | Topic                     | Current Assumption / Decision                                                               |
| --- | ------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | Shipping Fee              | `[DIPUTUSKAN]` Default flat rate `Rp15.000` (dapat diubah via `store_settings`)            |
| 2   | Address Deletion          | Aman dihapus karena order menyimpan snapshot alamat; blokir/pilih default baru jika utama   |
| 3   | Product Deletion          | `[DIPUTUSKAN]` Produk dengan histori transaksi diarsipkan (`ARCHIVED`), bukan hard delete   |
| 4   | Variant Deletion          | Varian yang sudah pernah dipesan dinonaktifkan/diarsipkan agar histori item order terjaga   |
| 5   | Partial Refund            | Tidak termasuk MVP; satu refund penuh per order                                             |
| 6   | Order Status after Refund | `refund_status` dilacak terpisah (`REFUNDED`); status order tetap `CANCELLED` / sebelumnya |
| 7   | Sold Units                | Hitung item dari order `PAID`/`PROCESSING`/`SHIPPED`/`DELIVERED` non-cancelled & non-refund |
| 8   | Category Management       | `[DIPUTUSKAN]` Category dan subcategory dikelola melalui seed/migration (read-only Admin)   |
| 9   | Default Variant           | Produk tanpa ukuran/warna menggunakan satu default variant                                  |
| 10  | Outfit Details            | `[DIPUTUSKAN]` Nama, deskripsi singkat, `gender_tag`, 1 cover image, harga dinamis tanpa diskon |
| 11  | Default Address           | Customer yang memiliki alamat mempunyai maksimal satu alamat default (`is_default = TRUE`) |
| 12  | Refund Stock Return       | Pengembalian stok dilakukan tepat satu kali secara idempotent menggunakan `reference_key`   |

## 13. Final Notes

Dokumen ini merupakan rancangan database untuk Fashion E-Commerce MVP.

Implementasi akhir harus tetap mengikuti:

- USER_STORIES.md
- TECH_STACK.md
- API_SPECIFICATION.md
- ARCHITECTURE.md

Perubahan terhadap struktur database harus dicatat melalui Prisma Migrate.

Business rules yang berhubungan dengan stok, order, pembayaran, dan refund harus divalidasi di backend dan diuji melalui unit testing serta E2E testing.

---

**Document Status:** Implemented (19 Prisma models, migrated cleanly on Supabase PostgreSQL)
**DBMS:** PostgreSQL
**ORM:** Prisma ORM
