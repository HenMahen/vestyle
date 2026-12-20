# ARCHITECTURE.md

**Project:** Fashion E-Commerce Web Application
**Version:** 1.0
**Status:** Implemented & Deployed (December 2026 — Frontend Vercel, Backend Azure App Service Linux Node 22 LTS, Database Supabase PostgreSQL)
**Architecture Pattern:** Modular Monolith
**Repository Strategy:** Monorepo

---

## 1. Project Overview

Fashion E-Commerce adalah aplikasi web yang memungkinkan pelanggan menjelajahi produk fashion, memilih varian produk, mengelola wishlist dan shopping cart, melakukan checkout, melakukan simulasi pembayaran, serta memantau status pesanan.

Aplikasi menyediakan dua role utama yang memiliki hak akses berbeda:

- **Customer:** Menjelajahi produk, mengelola wishlist dan cart, melakukan pembelian, mengelola alamat, mengajukan refund, serta memberikan review.
- **Admin:** Mengelola produk, stok, pesanan, refund, review, dan melihat dashboard penjualan.

Guest juga dapat mengakses halaman publik tanpa harus melakukan autentikasi, tetapi tidak dapat menggunakan fitur khusus Customer.

### 1.1 Architectural Goals

Arsitektur aplikasi dirancang dengan tujuan:

1. Memisahkan frontend dan backend agar pengembangan lebih terstruktur.
2. Menggunakan pendekatan modular agar setiap fitur memiliki tanggung jawab yang jelas.
3. Menjaga konsistensi data, khususnya pada transaksi dan manajemen stok.
4. Mengimplementasikan autentikasi dan otorisasi yang aman.
5. Mempermudah testing, debugging, dan pengembangan fitur baru.
6. Memenuhi persyaratan teknis Final Project Pemrograman Framework.
7. Memastikan struktur kode mudah dipahami dan dijelaskan saat presentasi.

---

## 2. Architecture Pattern

### 2.1 Modular Monolith

Aplikasi menggunakan pola **Modular Monolith**.

Dalam pendekatan ini, seluruh backend berjalan sebagai satu aplikasi NestJS, tetapi kode dibagi menjadi beberapa modul berdasarkan domain bisnis.

Setiap modul memiliki tanggung jawab masing-masing dan berkomunikasi melalui service atau mekanisme dependency injection NestJS.

Contoh:

- ProductsModule bertanggung jawab atas manajemen produk.
- InventoryModule bertanggung jawab atas manajemen stok.
- OrdersModule bertanggung jawab atas proses pemesanan.
- PaymentsModule bertanggung jawab atas simulasi pembayaran.

Modul tidak boleh mengakses detail internal modul lain secara sembarangan. Interaksi antarmodul sebaiknya dilakukan melalui service atau kontrak yang jelas.

### 2.2 Why Modular Monolith?

Modular Monolith dipilih dibandingkan Microservices karena:

- Proyek dikerjakan secara individu.
- Seluruh fitur dapat dijalankan dalam satu backend.
- Tidak memerlukan komunikasi antarmicroservice.
- Lebih mudah melakukan debugging dan testing.
- Mendukung pemisahan tanggung jawab tanpa menambah kompleksitas deployment.

Arsitektur ini juga memungkinkan pengembangan lebih lanjut apabila suatu saat aplikasi membutuhkan pemisahan layanan tertentu.

---

## 3. High-Level System Architecture

### 3.1 System Architecture Diagram

```mermaid
flowchart TB
    USER["Users<br/>Guest / Customer / Admin"]

    subgraph FRONTEND["Frontend Application"]
        REACT["React + TypeScript + Vite"]
        ROUTER["React Router"]
        UI["UI Components & Pages"]
        QUERY["TanStack Query"]
        STATE["Zustand (Optional)"]
        LOCAL["Browser Local Storage<br/>Cart & Wishlist"]

        REACT --> ROUTER
        REACT --> UI
        UI --> QUERY
        UI --> STATE
        STATE --> LOCAL
    end

    subgraph BACKEND["Backend Application - NestJS"]
        API["REST API"]
        AUTH["Authentication & Authorization"]
        PRODUCT["Product & Catalog Modules"]
        INVENTORY["Inventory Module"]
        ORDER["Order Module"]
        PAYMENT["Payment Module"]
        REFUND["Refund Module"]
        REVIEW["Review Module"]
        EMAIL["Email Module"]
        UPLOAD["Upload Module"]

        API --> AUTH
        API --> PRODUCT
        API --> INVENTORY
        API --> ORDER
        API --> PAYMENT
        API --> REFUND
        API --> REVIEW
        API --> EMAIL
        API --> UPLOAD
    end

    subgraph DATA["Data Layer"]
        PRISMA["Prisma ORM"]
        DB[("PostgreSQL")]
        FILES["Local Server File Storage"]
    end

    MAIL["Email Service<br/>Nodemailer"]
    PAYMENT_SIM["Payment Simulation"]

    USER --> FRONTEND
    QUERY <-->|"HTTP / JSON"| API
    LOCAL -.->|"Cart & Wishlist Data"| QUERY

    AUTH --> PRISMA
    PRODUCT --> PRISMA
    INVENTORY --> PRISMA
    ORDER --> PRISMA
    PAYMENT --> PRISMA
    REFUND --> PRISMA
    REVIEW --> PRISMA

    PRISMA --> DB
    UPLOAD --> FILES
    EMAIL --> MAIL
    PAYMENT --> PAYMENT_SIM
```

### 3.2 Architecture Layers

Aplikasi memiliki beberapa lapisan utama:

| Layer                | Responsibility                                       |
| -------------------- | ---------------------------------------------------- |
| Presentation Layer   | Menampilkan halaman dan komponen UI kepada pengguna  |
| Client State Layer   | Mengelola state frontend, termasuk cart dan wishlist |
| API Layer            | Menangani HTTP request dan response                  |
| Application Layer    | Menjalankan use case dan business logic              |
| Data Access Layer    | Mengakses database melalui Prisma ORM                |
| Persistence Layer    | Menyimpan data permanen di PostgreSQL                |
| Infrastructure Layer | Menangani email, file storage, dan layanan pendukung |

### 3.3 Communication Flow

Komunikasi antarkomponen menggunakan mekanisme berikut:

1. Pengguna melakukan interaksi melalui frontend.
2. Frontend memanggil REST API menggunakan HTTP.
3. NestJS menerima request melalui Controller.
4. Guard dan Validation Pipe memeriksa autentikasi, otorisasi, dan input.
5. Service menjalankan business logic.
6. Prisma ORM berkomunikasi dengan PostgreSQL jika diperlukan.
7. Backend mengembalikan response JSON.
8. Frontend memperbarui tampilan berdasarkan response.

Frontend tidak diperbolehkan mengakses database secara langsung.

---

## 4. Technology Stack

| Component            | Technology      | Purpose                        |
| -------------------- | --------------- | ------------------------------ |
| Frontend Framework   | React           | UI development                 |
| Programming Language | TypeScript      | Type safety                    |
| Build Tool           | Vite            | Frontend development and build |
| Styling              | Tailwind CSS    | UI styling                     |
| Routing              | React Router    | Client-side navigation         |
| Server State         | TanStack Query  | API data fetching and caching  |
| Client State         | Zustand         | Optional global state          |
| Backend Framework    | NestJS          | REST API and business logic    |
| ORM                  | Prisma          | Database access                |
| Database             | PostgreSQL      | Persistent data storage        |
| Authentication       | JWT             | User authentication            |
| Password Hashing     | Argon2          | Secure password storage        |
| Validation           | class-validator | DTO validation                 |
| File Upload          | Multer          | Image upload handling          |
| Email                | Nodemailer      | Email notifications            |
| Testing              | Jest            | Unit and E2E testing           |
| HTTP Testing         | Supertest       | API endpoint testing           |
| Package Manager      | pnpm            | Dependency management          |
| Version Control      | Git & GitHub    | Source code management         |

Optional dependencies should only be added when their functionality is actually needed.

---

## 5. Repository Structure

The project uses a Monorepo approach.

Frontend and backend are maintained in one Git repository but have separate applications and dependencies.

```text
fashion-ecommerce/
│
├── apps/
│   │
│   ├── frontend/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   ├── components/
│   │   │   │   ├── ui/
│   │   │   │   ├── layout/
│   │   │   │   └── shared/
│   │   │   │
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── products/
│   │   │   │   ├── cart/
│   │   │   │   ├── wishlist/
│   │   │   │   ├── checkout/
│   │   │   │   ├── orders/
│   │   │   │   ├── reviews/
│   │   │   │   ├── outfits/
│   │   │   │   └── admin/
│   │   │   │
│   │   │   ├── pages/
│   │   │   ├── layouts/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   ├── stores/
│   │   │   ├── routes/
│   │   │   ├── types/
│   │   │   ├── utils/
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   │
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   └── backend/
│       ├── src/
│       │   ├── common/
│       │   │   ├── decorators/
│       │   │   ├── filters/
│       │   │   ├── guards/
│       │   │   ├── interceptors/
│       │   │   ├── pipes/
│       │   │   └── constants/
│       │   │
│       │   ├── config/
│       │   ├── database/
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── users/
│       │   │   ├── addresses/
│       │   │   ├── products/
│       │   │   ├── inventory/
│       │   │   ├── cart/
│       │   │   ├── orders/
│       │   │   ├── payments/
│       │   │   ├── refunds/
│       │   │   ├── reviews/
│       │   │   ├── outfits/
│       │   │   ├── uploads/
│       │   │   └── email/
│       │   │
│       │   ├── app.module.ts
│       │   └── main.ts
│       │
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts
│       │
│       ├── test/
│       ├── uploads/
│       ├── package.json
│       └── nest-cli.json
│
├── docs/
│   ├── USER_STORIES.md
│   ├── DATABASE.md
│   ├── TECH_STACK.md
│   └── ARCHITECTURE.md
│
├── .gitignore
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

Note:

- Struktur dapat berkembang sesuai kebutuhan implementasi.
- Folder `uploads/` hanya digunakan untuk penyimpanan file lokal dan tidak boleh berisi file yang masuk ke Git.
- Folder `modules/` di backend berisi fitur-fitur yang memiliki tanggung jawab domain masing-masing.
- Folder `common/` berisi komponen lintas modul yang dapat digunakan kembali.
- Folder `docs/` menjadi dokumentasi utama proyek.

### 5.1 Backend Module Structure

Setiap modul backend sebaiknya memiliki struktur konsisten.

Contoh ProductsModule:

```text
products/
├── products.module.ts
├── products.controller.ts
├── products.service.ts
├── dto/
│   ├── create-product.dto.ts
│   ├── update-product.dto.ts
│   └── query-product.dto.ts
└── interfaces/
```

Tanggung jawab setiap file:

| File       | Responsibility                                            |
| ---------- | --------------------------------------------------------- |
| Module     | Mendaftarkan controller, provider, dan dependency         |
| Controller | Menerima HTTP request dan mengembalikan response          |
| Service    | Menjalankan business logic                                |
| DTO        | Memvalidasi dan mendefinisikan input                      |
| Interface  | Mendefinisikan kontrak atau tipe tambahan jika diperlukan |

Controller sebaiknya tidak berisi business logic yang kompleks.

---

## 6. Backend Module Responsibilities

### 6.1 AuthModule

Mengelola autentikasi pengguna.

Responsibilities:

- User registration.
- User login.
- Access token generation.
- Refresh token rotation.
- Logout.
- Password hashing.
- Password reset.
- Authentication validation.

### 6.2 UsersModule

Mengelola informasi pengguna.

Responsibilities:

- Retrieve user profile.
- Update user profile.
- Manage customer information.
- Admin user management jika diperlukan.

### 6.3 AddressesModule

Mengelola alamat pengiriman Customer.

Responsibilities:

- Create address.
- Retrieve addresses.
- Update address.
- Delete address.
- Set default address.

Sistem harus menjaga agar setiap Customer yang memiliki alamat mempunyai tepat satu alamat default.

### 6.4 ProductsModule

Mengelola katalog produk.

Responsibilities:

- Create product.
- Retrieve products.
- Update product.
- Archive product.
- Manage product images.
- Manage product variants.
- Search and filtering.
- Sorting and pagination.
- Retrieve product details.

Category dan subcategory merupakan data yang dikelola melalui seed atau mekanisme developer, bukan melalui Admin UI.

### 6.5 InventoryModule

Mengelola stok produk dan varian.

Responsibilities:

- Manage stock quantities.
- Reserve stock.
- Release reserved stock.
- Deduct stock after successful payment.
- Return stock after approved refund sesuai aturan bisnis.
- Track inventory movements.
- Detect low-stock variants.

Stock availability dihitung menggunakan:

```text
available_stock = stock_on_hand - stock_reserved
```

Stok tidak boleh bernilai negatif.

### 6.6 CartModule

Mendukung validasi data keranjang saat checkout.

Cart dan wishlist disimpan di browser Local Storage sesuai keputusan proyek.

Backend tidak mempercayai data cart dari frontend. Seluruh informasi produk, harga, varian, dan ketersediaan stok harus diperiksa ulang sebelum pesanan dibuat.

### 6.7 OrdersModule

Mengelola seluruh siklus pesanan.

Responsibilities:

- Create order.
- Validate checkout.
- Generate order number.
- Store order item snapshots.
- Store shipping address snapshot.
- Retrieve order history.
- Retrieve order details.
- Update order status.
- Cancel eligible orders.

### 6.8 PaymentsModule

Mengelola simulasi pembayaran.

Responsibilities:

- Create payment record.
- Retrieve payment details.
- Simulate successful payment.
- Validate payment expiration.
- Update payment status.
- Update related order payment status.

Tidak ada integrasi payment gateway sungguhan pada versi MVP.

### 6.9 RefundsModule

Mengelola permintaan pengembalian dana.

Responsibilities:

- Customer refund request.
- Admin approval.
- Admin rejection.
- Refund status management.
- Stock return coordination.
- Prevent duplicate refund processing.

### 6.10 ReviewsModule

Mengelola review produk.

Responsibilities:

- Create review.
- Update review.
- Delete review.
- Retrieve product reviews.
- Admin review moderation.
- Admin reply to review.

Review hanya dapat dibuat untuk order item yang telah berstatus Delivered.

### 6.11 OutfitsModule

Mengelola kombinasi outfit.

Responsibilities:

- Create outfit.
- Update outfit.
- Delete outfit.
- Retrieve outfit.
- Associate products with outfits.

Satu outfit maksimal memiliki empat produk. Satu produk dapat digunakan dalam beberapa outfit.

### 6.12 UploadsModule

Mengelola upload file.

Responsibilities:

- Receive uploaded images.
- Validate file type.
- Validate file size.
- Store files locally.
- Generate file paths.
- Associate image metadata with products.
- Delete unused files when appropriate.

### 6.13 EmailModule

Mengelola email notification.

Responsibilities:

- Welcome email after registration.
- Order confirmation email.
- Password reset email.
- Other relevant order notifications.

Email dikirim setelah operasi database terkait berhasil dilakukan.

Kegagalan pengiriman email tidak boleh menyebabkan transaksi database yang sudah berhasil menjadi gagal.

### 6.14 DashboardModule & SettingsModule

Menyediakan analitik operasional serta konfigurasi dasar toko untuk Admin Console (`design-admin.md`):

- **DashboardModule:** Agregasi total revenue, total orders, tren penjualan harian/mingguan/bulanan, produk terlaris berdasarkan unit terjual, daftar varian *low-stock* (`< 10` unit), serta pengiriman email ringkasan mingguan (`POST /api/v1/admin/dashboard/weekly-summary-email`).
- **SettingsModule:** Membaca dan memperbarui informasi dasar toko (*store name*, mata uang `IDR`, kontak dukungan, alamat pengiriman toko, dan tarif flat ongkos kirim default `Rp15.000`).

---

## 7. Authentication & Authorization Architecture

### 7.1 Authentication Flow

Aplikasi menggunakan JWT dengan access token dan refresh token.

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant API as NestJS API
    participant DB as PostgreSQL

    User->>FE: Submit Login
    FE->>API: POST /auth/login
    API->>DB: Validate User Credentials
    DB-->>API: User Data
    API->>API: Verify Password
    API->>API: Generate Access & Refresh Tokens
    API-->>FE: Access Token + Refresh Cookie
    FE-->>User: Login Successful

    FE->>API: Request Protected Endpoint
    API->>API: Validate Access Token
    API-->>FE: Protected Resource

    FE->>API: POST /auth/refresh
    API->>API: Validate Refresh Cookie
    API->>DB: Verify Refresh Token
    DB-->>API: Valid Session
    API->>API: Rotate Tokens
    API-->>FE: New Access Token + Refresh Cookie
```

### 7.2 Token Storage

| Token         | Storage         |
| ------------- | --------------- |
| Access Token  | Frontend memory |
| Refresh Token | HttpOnly Cookie |

Refresh cookie menggunakan konfigurasi keamanan yang sesuai dengan environment:

- HttpOnly enabled.
- Secure enabled in production.
- SameSite configured according to deployment topology.
- Appropriate cookie expiration and path.

Backend juga harus menggunakan proteksi CSRF yang sesuai untuk endpoint yang mengandalkan cookie autentikasi.

Refresh token sebaiknya disimpan dalam bentuk hash di database dan dirotasi ketika digunakan.

### 7.3 Role-Based Access Control

Sistem memiliki tiga tipe akses:

| Role     | Access                              |
| -------- | ----------------------------------- |
| Guest    | Public pages and product browsing   |
| Customer | Customer features and personal data |
| Admin    | Administrative features             |

Authorization dilakukan melalui NestJS Guards.

Contoh:

```text
Public Endpoint:
GET /products

Authenticated Endpoint:
GET /orders/my-orders

Customer Only:
POST /orders
POST /refunds

Admin Only:
POST /products
PATCH /orders/:id/status
PATCH /refunds/:id/approve
```

Backend wajib memeriksa ownership. Customer hanya dapat mengakses alamat, pesanan, review, dan data pribadi miliknya sendiri.

---

## 8. Frontend Architecture

### 8.1 Frontend Responsibilities

Frontend bertanggung jawab atas:

- Rendering UI.
- Navigation dan routing.
- Form input dan client-side validation.
- Fetching data dari backend.
- Menampilkan loading dan error states.
- Managing temporary UI state.
- Menyimpan cart dan wishlist di Local Storage.
- Menampilkan data sesuai role pengguna.

Frontend tidak bertanggung jawab atas keputusan bisnis yang bersifat kritis, seperti harga final, ketersediaan stok, status pembayaran, dan validasi refund.

### 8.2 State Management

Frontend membagi state menjadi beberapa jenis:

| State Type              | Tool               | Usage                                       |
| ----------------------- | ------------------ | ------------------------------------------- |
| Server State            | TanStack Query     | Products, orders, reviews, profiles         |
| Global UI State         | Zustand (Optional) | Modal, drawer, temporary UI state           |
| Persistent Client State | Local Storage      | Cart and wishlist                           |
| Component State         | React useState     | Form, tabs, temporary interactions          |
| Authentication State    | Memory             | Current access token and user session state |

### 8.3 Cart & Wishlist

Cart dan wishlist disimpan menggunakan Local Storage.

Data disimpan dengan pemisahan berdasarkan identitas Customer agar data pengguna tidak tercampur ketika beberapa akun digunakan pada browser yang sama.

Contoh key:

```text
cart_user_123
wishlist_user_123

cart_user_456
wishlist_user_456
```

Ketika pengguna logout, data tidak boleh terbaca oleh akun lain.

Local Storage bukan sumber data yang dipercaya untuk:

- Product price.
- Product stock.
- Variant availability.
- Final checkout total.

Backend selalu melakukan validasi ulang.

---

## 9. Data Architecture

### 9.1 Database Architecture

Database menggunakan PostgreSQL dengan Prisma ORM.

Prisma bertanggung jawab sebagai lapisan akses database.

```mermaid
flowchart TB
    MODULES["NestJS Modules"]
    SERVICE["Business Logic / Services"]
    PRISMA["Prisma Client"]
    DB[("PostgreSQL")]

    MODULES --> SERVICE
    SERVICE --> PRISMA
    PRISMA --> DB
```

### 9.2 Data Persistence

Data dibagi berdasarkan jenis penyimpanan:

| Data                    | Storage               |
| ----------------------- | --------------------- |
| Users                   | PostgreSQL            |
| Products                | PostgreSQL            |
| Product Variants        | PostgreSQL            |
| Product Images Metadata | PostgreSQL            |
| Actual Image Files      | Local Server Storage  |
| Orders                  | PostgreSQL            |
| Payments                | PostgreSQL            |
| Refunds                 | PostgreSQL            |
| Reviews                 | PostgreSQL            |
| Outfits                 | PostgreSQL            |
| Addresses               | PostgreSQL            |
| Inventory Movements     | PostgreSQL            |
| Cart                    | Browser Local Storage |
| Wishlist                | Browser Local Storage |

### 9.3 Database Transaction

Operasi yang memengaruhi beberapa entitas sekaligus harus menggunakan database transaction.

Contoh:

- Checkout dan stock reservation.
- Payment success dan stock deduction.
- Refund approval dan stock return.
- Outfit creation dan product association.

Tujuannya adalah menjaga konsistensi data ketika terjadi kegagalan pada salah satu langkah.

### 9.4 Monetary Data

Seluruh nilai uang harus menggunakan tipe Decimal pada database.

Jangan menggunakan floating-point arithmetic untuk perhitungan uang.

Harga produk pada Order Item harus disimpan sebagai snapshot agar riwayat transaksi tidak berubah ketika harga katalog diperbarui.

---

## 10. Core Business Process Architecture

### 10.1 Product Browsing

```mermaid
flowchart TD
    A["Customer Opens Product Page"]
    B["Frontend Requests Products"]
    C["Backend Validates Query"]
    D["Products Service"]
    E["Prisma Queries Database"]
    F["Return Product Data"]
    G["Frontend Displays Products"]

    A --> B --> C --> D --> E --> F --> G
```

Product listing mendukung:

- Search by product name or description.
- Filter by category.
- Filter by price range.
- Filter by availability.
- Sort by price, latest, or popularity.
- Backend pagination.

Frontend menggunakan infinite scroll dengan mengambil 12 produk setiap request.

### 10.2 Checkout & Stock Reservation

```mermaid
flowchart TD
    A["Customer Opens Checkout"]
    B["Frontend Sends Cart Data"]
    C["Backend Validates User and Address"]
    D["Validate Product and Variant"]
    E["Validate Current Price and Stock"]
    F{"All Items Valid?"}
    G["Create Order and Order Items"]
    H["Reserve Stock"]
    I["Create Payment Record"]
    J["Set Reservation Expiration"]
    K["Commit Database Transaction"]
    L["Return Order Details"]
    M["Return Validation Error"]

    A --> B --> C --> D --> E --> F
    F -->|Yes| G --> H --> I --> J --> K --> L
    F -->|No| M
```

Checkout rules:

1. Backend mengambil harga aktual dari database.
2. Backend memeriksa ketersediaan stok setiap varian.
3. Backend memeriksa perubahan harga.
4. Jika harga berubah, Customer harus menyetujui harga terbaru sebelum checkout.
5. Produk yang sudah out of stock tidak dapat dipesan.
6. Backend membuat order dan menyimpan snapshot harga.
7. Backend melakukan reservasi stok.
8. Backend membuat payment record.
9. Reservasi stok berlaku selama satu jam sejak order dibuat.

Semua operasi yang mengubah stok dan membuat pesanan harus dilakukan secara atomik.

### 10.3 Payment Simulation

```mermaid
sequenceDiagram
    actor Customer
    participant FE as Frontend
    participant API as NestJS
    participant DB as PostgreSQL

    Customer->>FE: Click Simulate Successful Payment
    FE->>API: POST /payments/:id/simulate-success
    API->>API: Validate User Ownership
    API->>DB: Check Payment and Expiration
    DB-->>API: Payment Data
    API->>API: Validate Payment Status
    API->>DB: Update Payment and Order
    API->>DB: Deduct Reserved Stock
    API->>DB: Record Inventory Movement
    API-->>FE: Payment Success
    FE-->>Customer: Show Updated Order
```

Payment rules:

- Pembayaran hanya dapat dilakukan selama reservasi masih berlaku.
- Payment hanya dapat berhasil satu kali.
- Backend memvalidasi status pembayaran dan waktu kedaluwarsa.
- Pembayaran berhasil mengubah status order menjadi Paid.
- Stok yang direservasi dikurangi dari stock_on_hand dan stock_reserved.
- Inventory movement dicatat.
- Operasi pembayaran dan pengurangan stok dilakukan dalam satu database transaction.

Endpoint simulasi tidak boleh menerima perubahan status pembayaran langsung dari input frontend.

### 10.4 Expired Reservation

Apabila Customer tidak menyelesaikan pembayaran dalam satu jam:

1. Payment ditandai sebagai expired.
2. Order diperbarui sesuai aturan status pesanan.
3. Reserved stock dilepaskan.
4. Inventory movement dicatat.
5. Customer tidak dapat melanjutkan pembayaran dari order yang sudah expired.

Pelepasan reservasi harus idempotent, sehingga proses yang dijalankan lebih dari sekali tidak akan mengembalikan stok secara berlebihan.

Implementasi dapat menggunakan scheduled task melalui `@nestjs/schedule` atau mekanisme pemrosesan kedaluwarsa lain yang sesuai.

### 10.5 Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Paid: Payment Successful
    Pending --> Expired: Payment Timeout
    Pending --> Cancelled: Customer Cancellation
    Paid --> Processing
    Processing --> Shipped
    Shipped --> Delivered

    Paid --> Cancelled: Eligible Cancellation
    Processing --> RefundPending: Refund Requested
    Shipped --> RefundPending: Refund Requested

    Cancelled --> RefundPending: Paid Order Refund
    RefundPending --> Refunded: Admin Approved
    RefundPending --> RefundRejected: Admin Rejected

    Expired --> [*]
    Delivered --> [*]
    Refunded --> [*]
    RefundRejected --> [*]
```

Catatan:

- Status diagram merupakan gambaran alur bisnis.
- Status payment dan status order disimpan sebagai atribut terpisah.
- Detail enum dan aturan transisi harus mengikuti `DATABASE.md` dan business rules.
- Pembatalan oleh Customer hanya diperbolehkan sebelum order masuk Processing.
- Refund dapat diajukan untuk status yang memenuhi ketentuan refund.
- Order yang sudah Delivered tidak dapat diajukan refund melalui mekanisme ini.

### 10.6 Refund Process

```mermaid
flowchart TD
    A["Customer Requests Refund"]
    B["Backend Validates Order"]
    C{"Eligible for Refund?"}
    D["Create Refund Request"]
    E["Admin Reviews Request"]
    F{"Admin Decision"}
    G["Approve Refund"]
    H["Return Stock Exactly Once"]
    I["Update Refund and Order Status"]
    J["Reject Refund"]
    K["Update Refund Status"]

    A --> B --> C
    C -->|Yes| D --> E --> F
    C -->|No| J
    F -->|Approve| G --> H --> I
    F -->|Reject| J --> K
```

Refund rules:

- Customer harus memberikan alasan refund.
- Admin dapat menyetujui atau menolak refund.
- Stock return dilakukan tepat satu kali ketika refund disetujui sesuai business rules.
- Setiap perubahan stok dicatat pada Inventory Movement.
- Proses approval harus menggunakan database transaction.
- Duplicate approval tidak boleh menyebabkan pengembalian stok berulang.

---

## 11. File Upload Architecture

Aplikasi menggunakan local server storage untuk menyimpan gambar produk.

Alur upload:

```mermaid
flowchart TD
    A["Admin Selects Images"]
    B["Frontend Sends Multipart Form Data"]
    C["Upload Controller"]
    D["Validate Authentication and Role"]
    E["Validate MIME Type and File Size"]
    F{"Valid File?"}
    G["Store File Locally"]
    H["Save Image Metadata to PostgreSQL"]
    I["Return Image Information"]
    J["Return Upload Error"]

    A --> B --> C --> D --> E --> F
    F -->|Yes| G --> H --> I
    F -->|No| J
```

Upload requirements:

- Hanya Admin yang dapat mengunggah gambar produk.
- Hanya format gambar yang diperbolehkan.
- Batas ukuran file harus diterapkan.
- Nama file harus dibuat unik.
- File path disimpan dalam database.
- File tidak boleh disimpan langsung sebagai binary di database.
- File harus dapat diakses melalui endpoint atau static file serving yang dikonfigurasi dengan aman.
- File yang tidak lagi digunakan perlu ditangani agar tidak menumpuk.

---

## 12. Email Architecture

Email dikirim menggunakan Nodemailer.

Email yang didukung:

| Event                  | Recipient       |
| ---------------------- | --------------- |
| Registration           | Customer        |
| Order Confirmation     | Customer        |
| Password Reset         | Requesting User |
| Relevant Order Updates | Customer        |

Email flow:

```mermaid
flowchart TD
    A["Business Event"]
    B["Business Service"]
    C["Email Module"]
    D["Nodemailer"]
    E["SMTP Provider"]
    F["Recipient Receives Email"]

    A --> B --> C --> D --> E --> F
```

Email hanya dikirim setelah operasi bisnis utama berhasil.

Untuk MVP, pengiriman dapat dilakukan langsung melalui EmailModule. Jika pengiriman gagal, error harus dicatat dan tidak boleh membatalkan transaksi utama.

Produksi/demo menggunakan **Gmail SMTP** (Google App Password) dengan fallback otomatis `smtp.gmail.com` apabila `SMTP_USER` berakhiran `@gmail.com`. Kegagalan SMTP dicatat di log dan tidak menggagalkan transaksi database utama.

---

## 13. Security Architecture

Security merupakan tanggung jawab utama backend.

### 13.1 Security Measures

| Area                    | Implementation             |
| ----------------------- | -------------------------- |
| Password                | Argon2 hashing             |
| Authentication          | JWT                        |
| Refresh Token           | HttpOnly Cookie            |
| Authorization           | Role-Based Access Control  |
| Request Validation      | DTO + Validation Pipe      |
| Database Access         | Prisma ORM                 |
| CORS                    | Explicit allowed origins   |
| File Upload             | MIME and size validation   |
| Sensitive Configuration | Environment variables      |
| Ownership Validation    | Backend service validation |
| Error Handling          | Global exception filter    |

### 13.2 Important Security Rules

1. Password tidak boleh disimpan dalam bentuk plain text.
2. JWT harus memiliki expiration time.
3. Refresh token harus divalidasi dan dirotasi.
4. Customer tidak boleh mengakses data Customer lain.
5. Admin-only endpoint harus dilindungi dengan role guard.
6. Input pengguna harus divalidasi di backend.
7. Harga dan stok tidak boleh dipercaya dari frontend.
8. Secret key tidak boleh dimasukkan ke repository.
9. Error response tidak boleh membocorkan informasi sensitif.
10. Endpoint yang menggunakan refresh cookie harus memiliki perlindungan CSRF yang sesuai.
11. Rate limiting sebaiknya diterapkan pada endpoint sensitif seperti login dan password reset.

---

## 14. API Architecture

Backend menyediakan REST API dengan format JSON.

Contoh endpoint:

| Method | Endpoint                       | Access        | Purpose               |
| ------ | ------------------------------ | ------------- | --------------------- |
| POST   | /auth/register                 | Public        | Register              |
| POST   | /auth/login                    | Public        | Login                 |
| POST   | /auth/refresh                  | Cookie        | Refresh token         |
| POST   | /auth/logout                   | Authenticated | Logout                |
| GET    | /products                      | Public        | Product listing       |
| GET    | /products/:id                  | Public        | Product detail        |
| POST   | /products                      | Admin         | Create product        |
| PATCH  | /products/:id                  | Admin         | Update product        |
| GET    | /orders/my-orders              | Customer      | Order history         |
| POST   | /orders                        | Customer      | Checkout              |
| GET    | /orders/:id                    | Owner/Admin   | Order details         |
| POST   | /payments/:id/simulate-success | Customer      | Simulate payment      |
| POST   | /refunds                       | Customer      | Request refund        |
| PATCH  | /refunds/:id/approve           | Admin         | Approve refund        |
| PATCH  | /refunds/:id/reject            | Admin         | Reject refund         |
| POST   | /reviews                       | Customer      | Create review         |
| POST   | /uploads/products              | Admin         | Upload product images |

Endpoint di atas merupakan gambaran awal. Detail request body, response schema, query parameters, dan seluruh endpoint akan didokumentasikan lebih lanjut pada `API_SPECIFICATION.md`.

### 14.1 Standard Response

Contoh successful response:

```json
{
  "success": true,
  "message": "Request successful",
  "data": {
    "id": "example-id"
  }
}
```

Contoh error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "statusCode": 400,
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

HTTP status codes yang digunakan:

| Status | Meaning                             |
| ------ | ----------------------------------- |
| 200    | OK                                  |
| 201    | Created                             |
| 400    | Bad Request                         |
| 401    | Unauthorized                        |
| 403    | Forbidden                           |
| 404    | Not Found                           |
| 409    | Conflict                            |
| 413    | Payload Too Large                   |
| 422    | Unprocessable Entity, if applicable |
| 500    | Internal Server Error               |

---

## 15. Testing Architecture

Testing dilakukan menggunakan:

- Jest.
- Supertest.
- @nestjs/testing.

### 15.1 Testing Levels

| Testing Type        | Purpose                                         |
| ------------------- | ----------------------------------------------- |
| Unit Testing        | Test individual services and business logic     |
| Integration Testing | Test interactions between modules and database  |
| E2E Testing         | Test real HTTP endpoints and complete workflows |

### 15.2 Critical Test Scenarios

Authentication:

- Successful registration.
- Successful login.
- Invalid credentials.
- Access protected endpoint without token.
- Access Admin endpoint as Customer.
- Refresh token rotation.
- Logout and refresh token invalidation.

Product:

- Create product.
- Update product.
- Retrieve product.
- Search and filtering.
- Pagination.
- Invalid product data.

Upload:

- Valid image upload.
- Invalid file type.
- File exceeding size limit.
- Unauthorized upload.

Checkout and Inventory:

- Successful checkout.
- Insufficient stock.
- Invalid product variant.
- Price changed before checkout.
- Concurrent stock reservation.
- Reservation expiration.
- Duplicate payment processing.

Order and Refund:

- Customer order history.
- Unauthorized order access.
- Valid cancellation.
- Invalid cancellation.
- Valid refund request.
- Admin refund approval.
- Admin refund rejection.
- Duplicate stock return prevention.

Review:

- Review for delivered order item.
- Review for undelivered order item.
- Duplicate review prevention.
- Review ownership validation.

### 15.3 Coverage Target

Backend code coverage must reach at least **70%**, according to the Final Project requirements.

Coverage should prioritize critical business logic and API endpoints rather than only maximizing the percentage.

---

## 16. Deployment Architecture

Development and production environments must use separate configuration.

### 16.1 Development

```text
Developer Machine
│
├── Frontend
│   └── Vite Development Server
│
├── Backend
│   └── NestJS Development Server
│
├── Database
│   └── PostgreSQL
│
└── Local Storage
    └── Backend uploads directory
```

### 16.2 Production

```text
User Browser
    |
    v
Frontend Hosting
    |
    | HTTPS / REST API
    v
Backend Hosting
    |
    ├── PostgreSQL Database
    ├── Local File Storage
    └── SMTP Email Provider
```

Deployment considerations:

- Frontend and backend may be deployed separately.
- PostgreSQL must be accessible from the backend environment.
- Production environment variables must be configured securely.
- Uploaded files must persist across application restarts and deployments.
- Database migrations must be executed during deployment.
- HTTPS must be enabled in production.
- CORS must allow only trusted frontend origins.

**Important:** Local server storage is suitable for development and for production only when the hosting provider provides persistent storage. Ephemeral deployment filesystems will cause uploaded images to disappear after redeployment or restart. The storage strategy must be checked before selecting the production host.

---

## 17. Environment Configuration

Environment variables must be stored in `.env` files and excluded from Git.

Example backend `.env.example`:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=

JWT_ACCESS_SECRET=
JWT_ACCESS_EXPIRES_IN=15m

JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=7d

FRONTEND_URL=http://localhost:5173

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=

UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880
```

Example frontend `.env.example`:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

Rules:

- `.env.example` may be committed.
- Actual `.env` files must not be committed.
- Production secrets must be configured through the hosting provider.
- Secret values must never be exposed through frontend environment variables.

---

## 18. Architectural Constraints and Business Rules

The following rules must be respected throughout implementation.

### 18.1 Data Integrity

- PostgreSQL is the source of truth.
- Prices and stock are validated by the backend.
- Order items store price snapshots.
- Order addresses store address snapshots.
- Inventory movements must be recorded.
- Stock changes must be transactional.
- Payment processing must be idempotent.
- Refund stock return must happen exactly once.

### 18.2 User Access

- Guest can browse public products.
- Customer can only access their own private data.
- Admin has access to administrative features.
- Category and subcategory management is not available through Admin UI.

### 18.3 Product Management

- Product status supports DRAFT, ACTIVE, and ARCHIVED.
- Products may have multiple variants.
- Stock is managed per variant.
- Product images support multiple images.
- Each product has one primary image.
- Products with historical orders should not be hard-deleted in a way that breaks transaction history.

### 18.4 Shopping and Checkout

- Cart and wishlist are stored in Local Storage.
- Cart data is separated by Customer identity.
- Out-of-stock products cannot be purchased.
- Checkout revalidates all product and variant information.
- Price changes require Customer approval.
- Stock reservations expire after one hour.

### 18.5 Order and Refund

- One order can contain multiple products.
- One order uses one shipping address.
- Payment is simulated.
- Customer can cancel before Processing.
- Refund is subject to business eligibility rules.
- Admin approval is required for refund processing.

### 18.6 Review

- Only Delivered order items can be reviewed.
- One review is allowed per purchased order item.
- Reviews can be edited but not duplicated.
- Admin may reply once to each review.

---

## 19. Architecture Decision Records

The following decisions are considered approved for the initial implementation.

| ID      | Decision                                | Reason                                               |
| ------- | --------------------------------------- | ---------------------------------------------------- |
| ADR-001 | Use Modular Monolith                    | Simpler than Microservices for an individual project |
| ADR-002 | Use Monorepo                            | Centralized project management                       |
| ADR-003 | Use React + Vite                        | Flexible frontend development                        |
| ADR-004 | Use NestJS                              | Modular backend framework                            |
| ADR-005 | Use PostgreSQL                          | Relational transactional database                    |
| ADR-006 | Use Prisma ORM                          | Type-safe database access                            |
| ADR-007 | Use REST API                            | Simple and standardized communication                |
| ADR-008 | Use JWT Authentication                  | Required authentication mechanism                    |
| ADR-009 | Use HttpOnly Refresh Cookie             | Reduces JavaScript access to refresh tokens          |
| ADR-010 | Use Local Storage for Cart and Wishlist | Avoids persistent cart tables for the MVP            |
| ADR-011 | Use Local Server File Storage           | Matches assignment requirements                      |
| ADR-012 | Use Payment Simulation                  | Avoids real payment gateway integration              |
| ADR-013 | Use Jest and Supertest                  | Meets backend testing requirements                   |

Changes to these decisions should be documented when they materially affect system structure or behavior.

---

## 20. Future Considerations

The following features are not required for the initial MVP but may be considered in future development:

- Real payment gateway integration.
- Cloud object storage.
- Background job queue for email and expiration processing.
- Advanced analytics dashboard.
- Automated inventory notifications.
- Caching with Redis.
- Dedicated search engine.
- Automated deployment pipeline.

These features should only be introduced when there is a clear requirement.

---

## 21. Related Documentation

| Document                 | Description                                     |
| ------------------------ | ----------------------------------------------- |
| `USER_STORIES.md`      | Functional requirements and user stories        |
| `DATABASE.md`          | Database schema, relationships, and constraints |
| `TECH_STACK.md`        | Technology choices and development tools        |
| `ARCHITECTURE.md`      | System architecture and component interactions  |
| `API_SPECIFICATION.md` | REST API endpoint specifications                |

---

**End of Document**

**Version:** 1.0
**Architecture:** Modular Monolith
**Repository:** Monorepo
**Last Updated:** 2026-11-24

