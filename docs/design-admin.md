# Admin Interface Design — VESTYLE Fashion E-Commerce

> **Referensi Visual:** `docs/design-reference/admin/*.html`
> **Acuan Fungsional:** `PRD.md`, `USER_STORIES.md`, `API_SPESIFICATION.md`
> **Brand Produksi:** VESTYLE *(referensi prototipe HTML menggunakan nama `BLANC Admin Console`; implementasi produksi menggunakan **VESTYLE Admin Console** dan mata uang **IDR / `Rp`** secara konsisten).*

---

## 1. Overview

Dokumen ini mendefinisikan rancangan antarmuka panel **Admin Console** untuk pengelola toko **VESTYLE** (single-vendor). Admin bertanggung jawab memantau ringkasan operasional, mengelola produk (beserta gambar, varian, stok, dan moderasi/balasan ulasan), mengelola stok inventaris, memproses pesanan dan pengajuan refund, mengelola koleksi Outfit (*Try the Look*), melihat data pelanggan, membaca laporan penjualan, serta memperbarui pengaturan toko.

### Tujuan

- Menyediakan dashboard operasional yang tenang, mudah dipindai, dan konsisten dengan identitas editorial storefront.
- Menyediakan alur CRUD terstruktur untuk produk, varian, gambar multi-sudut, inventaris, dan koleksi outfit.
- Memfasilitasi pengelolaan siklus hidup pesanan dan persetujuan/penolakan refund secara akurat.
- Menampilkan metrik penjualan, produk terlaris, dan peringatan stok rendah (`< 10` unit) secara real-time dari backend tanpa data dummy.

### Target Pengguna

- **Admin Toko** (role `ADMIN`, dibuat melalui seeding database, tanpa registrasi publik).

---

## 2. Design System & Layout Shell

Admin Console menggunakan **Design System Token yang sama persis** dengan sisi User (`docs/design-reference/admin/*.html`) agar transisi antar-antarmuka tetap kohesif:

- **Color Palette (Produksi):** Dominan Pure White (`#FFFFFF`), Cool Studio Grey (`#F7F7F8` / `#F3F4F6`), Ink Black (`#141416`), teks sekunder (`#565861`), border `1px` (`#E6E7EB`), accent (`#2F54EB`), dan status error (`#C81E1E`). *(Referensi mockup awal menggunakan `#F7F5F0` / `#68745E`).*
- **Typography (Produksi):** `"Plus Jakarta Sans"` untuk header halaman, judul section, dan angka KPI utama; `"Inter"` (`tabular-nums`) untuk tabel data, form, filter, dan badge status; ikon `Material Symbols Outlined`.
- **Layout Shell Konsisten:**
  - **Left Sidebar (`lg:w-64`, `bg-surface-container-lowest border-r border-outline`):** Header `VESTYLE Admin Console`, daftar menu navigasi vertikal dengan active state indicator, serta footer sidebar berisi identitas admin yang login dan tautan eksternal `View Storefront`.
  - **Top Page Header:** Sub-label kategori halaman (`label-sm` uppercase), judul halaman (`headline-lg`), dan kontrol aksi utama di sisi kanan (mis. pemilih periode atau tombol `+ Add New Product`).
  - **Responsive Behavior:** Pada tablet/mobile, sidebar berubah menjadi top bar / collapsible drawer, dan tabel panjang mendukung *horizontal scrolling*.

---

## 3. Information Architecture

### 3.1 Admin Navigation

Mengacu pada `docs/design-reference/admin/*.html` dan kebutuhan MVP pada `USER_STORIES.md`:

| Menu | Ikon | Isi / Fungsi |
| --- | --- | --- |
| **Dashboard** | `dashboard` | Ringkasan KPI toko, grafik penjualan bulanan, produk terlaris, alert stok rendah, dan order terbaru |
| **Products** | `checkroom` | Daftar katalog produk, editor tambah/ubah produk (info dasar, varian, gambar multi-sudut, status), serta tab/panel moderasi ulasan produk |
| **Inventory** | `inventory_2` | Pemantauan stok per varian (`stock_on_hand`, `stock_reserved`, `available_stock`), filter Low Stock (`< 5`) & Out of Stock (`0`), penyesuaian stok cepat (`-`/`+`) |
| **Orders** | `receipt_long` | Daftar pesanan, filter status, pembaruan status sesuai transisi valid, inspeksi detail order & pelanggan, serta persetujuan/penolakan pengajuan **Refund** |
| **Customers** | `group` | Direktori pelanggan terdaftar, pencarian, dan inspeksi profil serta riwayat pesanan pelanggan |
| **Categories & Outfits** | `category` | Referensi **Categories & Subcategories (Read-Only hasil seed)** dan pengelolaan **Outfit Collections** (maksimal 4 produk per outfit, menggunakan layout 2-kolom card + editor dari `category-UI.html`) |
| **Sales & Reports** | `bar_chart` | Analitik keuangan (`Daily` / `Weekly` / `Monthly`), tren penjualan, pendapatan per kategori, dan tabel produk terlaris |
| **Settings** | `settings` | Profil Admin, ubah password, informasi toko & tarif flat ongkos kirim (`Rp15.000`), dan Logout |

> **Catatan Ruang Lingkup Penting:**
> - **Tidak ada menu Promotions / Discount:** Sesuai cakupan MVP tanpa fitur diskon, menu *Promotions* dan field *Discount price* dihapus.
> - **Batasan Hak Admin atas Kategori:** Sesuai `USER_STORIES.md` §1 & §5.7, Admin **tidak dapat menambah, mengubah, atau menghapus kategori/subkategori** (`Men`/`Women` beserta subkategori `Tops`, `Bottoms`, `Shoes`, `Accessories` dikelola via seed). Layout 2-kolom dari `category-UI.html` dipakai untuk menampilkan daftar kategori secara *read-only* sekaligus sebagai pola antarmuka **Outfit Management** (`US-ADM-10`).

### 3.2 Sitemap

```text
Admin Console (/admin)
├── Dashboard (/admin)
├── Products (/admin/products)
│   ├── Catalog Directory (Search, Filter, Archive/Delete)
│   ├── Product Wizard / Editor (Basic Info, Variants, Multi-Angle Images, Status)
│   └── Review Moderation Panel (View, Delete, 1 Admin Reply per Review)
├── Inventory (/admin/inventory)
│   ├── Low Stock & Out-of-Stock Alert Banner
│   └── Variant Stock Table (Filter Tabs & +/- Adjustment)
├── Orders (/admin/orders)
│   ├── Order List (Status Filter Tabs, Search, Status Selector)
│   └── Order Inspection Panel (Items, Address Snapshot, Customer Info, Refund Review)
├── Customers (/admin/customers)
│   ├── Registered Customers Directory
│   └── Customer Detail Panel (Profile, Primary Address, Order History)
├── Categories & Outfits (/admin/outfits)
│   ├── Categories & Subcategories Overview [Read-Only Seed Reference]
│   └── Outfit Collections (List + Editor: Name, Description, Gender Tag, 1 Cover Image, Max 4 Products)
├── Sales & Reports (/admin/reports)
│   └── Timeframe Switcher (Daily / Weekly / Monthly), Trend Chart, Category Breakdown, Best Sellers
└── Settings (/admin/settings)
    ├── Admin Profile
    ├── Change Password
    ├── Store Information & Flat Shipping Rate
    └── Admin Session (Logout)
```

---

## 4. Page Specifications

### 4.1 Dashboard (`dashboard-UI.html`)

**Tujuan:** Memberikan ringkasan performa toko dan hal yang membutuhkan tindakan segera oleh Admin.

**Komponen:**
- **Header Controls:** Dropdown periode (mis. *Current Month* / *Full Year*) dan tombol CTA `+ Add Product`.
- **4 KPI Summary Cards:**
  1. `Total Revenue` (`Rp`, dihitung dari transaksi paid/valid dikurangi refund yang disetujui).
  2. `Total Orders` (jumlah order + indikator jumlah order menunggu diproses/dikirim).
  3. `Total Products` (jumlah produk aktif & total kategori).
  4. `Total Customers` (jumlah akun Customer terdaftar).
- **Sales Performance Chart:** Grafik batang vertikal pendapatan bulanan (dalam juta `IDR`) dari data backend.
- **Best-Selling Products:** Daftar ranking produk terlaris berdasarkan **jumlah unit terjual** (disertai nominal gross revenue) + tautan `Manage All`.
- **Low Stock Alerts:** Daftar varian dengan `available_stock < 10` atau `0` (`Out of Stock`), lengkap dengan tombol `Update` / `Restock` yang mengarah ke halaman Inventory.
- **Recent Orders Table:** 4–5 transaksi terbaru menampilkan `Order ID`, `Customer`, `Payment Method`, `Status` badge, dan `Total (Rp)`.

---

### 4.2 Product Management (`product-UI.html`)

**Tujuan:** Mengelola katalog produk, gambar multi-sudut, varian ukuran/warna, status publikasi, dan moderasi ulasan.

**Layout 2 Bagian (Directory + Editor / Wizard):**
1. **Catalog Directory:**
   - Input pencarian (`Search product or SKU...`), filter kategori/status (`ACTIVE`, `DRAFT`, `ARCHIVED`), dan badge jumlah produk aktif.
   - Tabel produk: Thumbnail + Nama Produk + `SKU`, Kategori/Subkategori, `Price (IDR)`, ringkasan `Variants (Size / Color)`, badge Status (`DRAFT`/`ACTIVE`/`ARCHIVED`), dan aksi `Edit` serta `Archive / Delete`.
   - *Aturan penghapusan:* Produk yang sudah memiliki histori order tidak boleh di-*hard delete* sehingga diarahkan menjadi `ARCHIVED` untuk menjaga keutuhan riwayat transaksi.
2. **Product Editor / Creation Wizard (`Add New Product` / `Edit Product`):**
   - Mendukung alur terstruktur:
     1. **Informasi Dasar:** `Product Name`, `Category` (`Men`/`Women`) & `Subcategory` (`Tops`/`Bottoms`/`Shoes`/`Accessories`), `SKU`, `Price (IDR)`, `Status` (`DRAFT` / `ACTIVE` / `ARCHIVED`), dan `Product Description`. *(Tanpa field Discount Price).*
     2. **Product Images (Multi-Angle):** Upload banyak gambar (`JPG` / `PNG`, maks. `5MB` per file), penanda gambar utama (`Primary` badge), dan pengaturan urutan tampilan gambar.
     3. **Size & Color Variants + Initial Stock:** Pengelolaan kombinasi varian (`size`, `color`, `SKU` varian, `stock_on_hand`), atau *default variant* untuk produk tanpa varian.
   - Tombol `Save Product Changes` / `Create Product`.
3. **Review Moderation (Tab/Panel pada halaman Product atau Detail Produk):**
   - Admin dapat melihat daftar ulasan Customer (rating 1–5 & komentar), menghapus ulasan yang melanggar kebijakan, serta memberikan **maksimal 1 balasan Admin** per ulasan (`Reply` / `Edit Reply` / `Delete Reply`).

---

### 4.3 Inventory Management (`invetntory-UI.html`)

**Tujuan:** Memantau dan memperbarui jumlah stok fisik per kombinasi varian secara akurat.

**Komponen:**
- **Header:** Sub-judul `Stock & Variants / Inventory Management` dan label gudang/pusat stok.
- **Notification Banner:** Peringatan otomatis jumlah varian yang `Out of Stock (0)` dan `Low Stock (< 10 unit)` disertai tombol cepat `View Alerts Only`.
- **Filter Tabs:** `All Variants (N)`, `In Stock (N)`, `Low Stock (N)`, `Out of Stock (N)` + pencarian SKU/nama produk.
- **Inventory Table:**
  - `Product & SKU` (SKU varian), `Color`, `Size`.
  - `Availability` badge (`In Stock` hijau zaitun, `Low Stock` kuning/netral, `Out of Stock` merah `#BA1A1A`).
  - Informasi `Reserved` (`stock_reserved`) vs `Available` (`stock_on_hand - stock_reserved`).
  - Kontrol **Stock Quantity**: Tombol `-`, input angka langsung, dan tombol `+` untuk penyesuaian stok fisik (`stock_on_hand` tidak boleh negatif atau lebih kecil dari `stock_reserved`; setiap perubahan dicatat ke `inventory_movements`).

---

### 4.4 Order & Refund Management (`order-UI.html`)

**Tujuan:** Memantau seluruh transaksi Customer, memperbarui status pemrosesan pesanan, dan meninjau pengajuan refund.

**Layout Split 2 Kolom:**
1. **Kolom Kiri — Filter & Order Table:**
   - Status Filter Tabs: `All Orders`, `Unpaid / Pending`, `Paid`, `Processing`, `Shipped`, `Delivered`, `Cancelled`, `Expired` + search bar (`Search order ID or customer...`).
   - Tabel: `Order ID`, `Customer` (nama & kota), `Date`, `Total (Rp)`, dropdown `Update Status` (hanya mengizinkan transisi valid di backend: `PAID → PROCESSING → SHIPPED → DELIVERED`), dan tombol `Inspect`.
   - Indikator badge apabila order memiliki pengajuan refund (`REFUND_PENDING`).
2. **Kolom Kanan — `Order Details` Panel:**
   - Header Order ID + Status Order, Status Pembayaran, dan Status Refund.
   - Daftar item pesanan (`Product`, `Variant · Size · Qty`, harga snapshot `Rp`), `Shipping Fee`, dan `Total`.
   - **Customer Information:** Nama, Email & Telepon, Alamat Pengiriman snapshot, serta Metode Pembayaran simulasi.
   - **Refund Review Section** *(muncul ketika ada refund `REFUND_PENDING` atau riwayat refund)*:
     - Menampilkan alasan pembatalan/refund dari Customer.
     - Tombol `Approve Refund` (status menjadi `REFUNDED` dan stok dikembalikan tepat 1 kali secara idempotent) dan `Reject Refund` (status menjadi `REFUND_REJECTED`, stok tidak dikembalikan) beserta input catatan Admin (`adminNote`).

---

### 4.5 Customer Management (`customer-UI.html`)

**Tujuan:** Membantu Admin melihat direktori pelanggan dan riwayat transaksinya (hanya baca untuk menjaga privasi dan integritas akun).

**Layout Split 2 Kolom:**
1. **Kolom Kiri — `Registered Customers` Table:**
   - Search bar (`Search name, email, or city...`) + badge total pelanggan.
   - Kolom: Nama + Email/Kota, jumlah `Orders`, `Total Spend (Rp)`, dan tombol `Inspect` / `Viewing`.
2. **Kolom Kanan — Customer Detail Panel:**
   - Avatar inisial, Nama Lengkap, tanggal bergabung.
   - `Email & Phone`, `Primary Shipping Address` (alamat default Customer).
   - `Customer Order History`: daftar ringkas order milik pelanggan tersebut (Order ID, tanggal, status, total).
   - *Batasan:* Tidak menampilkan password atau data sensitif autentikasi, dan Admin tidak mengedit profil/password Customer.

---

### 4.6 Categories (Read-Only) & Outfit Collections (`category-UI.html`)

**Tujuan:** Menyelaraskan tampilan visual 2-kolom `category-UI.html` dengan aturan bisnis `USER_STORIES.md` dan `PRD.md`.

**Layout 2 Kolom:**
1. **Bagian 1 — Referensi Kategori & Subkategori (Read-Only):**
   - Menampilkan kartu kategori utama (`Men`, `Women`) dan subkategori (`Tops`, `Bottoms`, `Shoes`, `Accessories`) hasil seeding database beserta jumlah produk di dalamnya.
   - Sesuai aturan bisnis MVP, **tidak ada tombol Add/Edit/Delete Kategori** pada antarmuka Admin.
2. **Bagian 2 — Outfit Collections Management (*Try the Look*):**
   - Menggunakan tata letak kartu + panel editor dari `category-UI.html`:
     - **Daftar Outfit:** Kartu look editorial (thumbnail cover, nama outfit, tag gender `Men`/`Women`, jumlah produk `≤ 4`, total harga dinamis akumulasi produk aktif, tombol `Edit` dan `Delete`).
     - **Outfit Editor (`Add Outfit` / `Edit Outfit`):**
       - `Outfit Name`
       - `Outfit Description` (deskripsi singkat styling)
       - `Model Gender Tag` (`Men` / `Women`)
       - `Editorial Cover Image` (unggah 1 gambar cover model mengenakan look lengkap)
       - `Select Products (Max 4)`: pemilih hingga 4 produk aktif dari katalog beserta urutan tampilnya (`display_order`).

---

### 4.7 Sales & Reports (`sales-report-UI.html`)

**Tujuan:** Menyajikan analitik performa penjualan berdasarkan data transaksi valid dari backend.

**Komponen:**
- **Timeframe Switcher:** `Daily`, `Weekly`, `Monthly`.
- **4 KPI Cards:** `Period Revenue (Rp)`, `Completed Orders`, `Average Order Value (Rp)`, `Cancellation Rate (%)`.
- **Sales Trends Chart:** Grafik batang tren penjualan harian/mingguan/bulanan.
- **Revenue per Category:** Progress bar proporsi pendapatan per kategori/subkategori (`Shoes`, `Tops`, `Bottoms`, `Accessories`).
- **Best-Selling Products Table:** Ranking produk berdasarkan `Units Sold` (mengecualikan transaksi `UNPAID`, `EXPIRED`, `CANCELLED`, dan `REFUNDED`) dan `Gross Revenue (Rp)`.

---

### 4.8 Admin Settings (`admin-setting-UI.html`)

**Tujuan:** Mengelola akun Admin yang sedang aktif dan konfigurasi dasar toko.

**Komponen (Form Cards Terpisah):**
1. **Admin Profile:** `Full Name`, `Admin Email`, `Role` (read-only `ADMIN`), tombol `Save Admin Profile`.
2. **Change Password:** `Current Password`, `New Password` (min. 8 karakter), `Confirm Password`, tombol `Update Password`.
3. **Store Information:** `Store Name` (`VESTYLE`), `Primary Currency` (`IDR`), `Flat Shipping Rate (IDR)` (default `15000`), `Support Email & WhatsApp`, `Dispatch Address`, tombol `Save Store Information`.
4. **Admin Session:** Identitas sesi aktif dan tombol `Logout`.

---

## 5. Access Rules and Authorization

| Fitur | Admin | Customer |
| --- | --- | --- |
| Admin Dashboard & Sales Reports | Boleh | Tidak boleh (`403 Forbidden`) |
| Product CRUD, Images & Variants | Boleh | Tidak boleh |
| Review Moderation & 1 Reply | Boleh | Tidak boleh (hanya review miliknya) |
| Inventory Management | Boleh | Tidak boleh |
| Order Management & Refund Approval | Boleh | Tidak boleh |
| Customer Directory (Read-Only) | Boleh | Tidak boleh |
| Outfit Collections CRUD | Boleh | Tidak boleh |
| Category / Subcategory CRUD | **Tidak ada di MVP** (Seed/Developer only) | Tidak boleh |
| Store & Admin Settings | Boleh | Tidak boleh |

Semua pembatasan wajib ditegakkan di backend menggunakan JWT Auth Guard dan Role Guard (`ADMIN`), bukan hanya menyembunyikan menu di frontend.

---

## 6. Key Admin Workflows

### 6.1 Tambah Produk & Varian
`Dashboard / Products` → `Add New Product` → Isi Info Dasar & Harga → Unggah Gambar Multi-Sudut & Pilih Primary → Tambah Varian (Size/Color/SKU) & Stok Awal → Simpan (`DRAFT` atau `ACTIVE`).

### 6.2 Pemrosesan Order & Refund
`Orders` → Filter `Paid` → `Inspect` Order → Ubah Status `PROCESSING` → `SHIPPED` → `DELIVERED` → *(Jika ada `REFUND_PENDING`)* → Tinjau Alasan → `Approve Refund` (stok kembali 1×) atau `Reject Refund`.

### 6.3 Penyesuaian Stok Rendah
`Dashboard (Low Stock Alerts)` → Klik `Update` → `Inventory` → Sesuaikan qty dengan `-`/`+` → Backend catat `InventoryMovement`.

---

## 7. UI States, Error Handling & Out of Scope

- **UI States:** Seluruh halaman wajib memiliki *Loading skeleton*, *Empty state*, *Error state*, validasi form inline, *Success toast/feedback*, serta *Confirmation dialog* sebelum aksi destruktif (arsip/hapus produk, hapus outfit, approve/reject refund, hapus review).
- **Out of Scope MVP:**
  - Promotion / Coupon / Flash Sale / Discount Price Management.
  - Category / Subcategory CRUD oleh Admin.
  - Homepage Banner / Hero CMS oleh Admin (dikendalikan developer pada MVP).
  - Multi-admin role & Audit Log terpisah.
  - Export CSV/PDF laporan.

---

## 8. Definition of Done

Sisi Admin siap apabila:
- Seluruh 9 area halaman Admin (termasuk `/admin/dashboard`, `/admin/products`, `/admin/inventory`, `/admin/orders`, `/admin/customers`, `/admin/outfits`, `/admin/reviews`, `/admin/reports`, dan `/admin/settings`) konsisten dengan design tokens produksi Seoul Studio (`#FFFFFF` / `#F7F7F8` / `#141416` / `#2F54EB`, `Plus Jakarta Sans` + `Inter`).
- Admin dapat melakukan CRUD produk (studio upload-first + preview 3D + **AI Cutout / Instant Cutout / WebP** client-side via `@imgly/background-removal`), upload multi-gambar dengan validasi (JPG/PNG/WebP maks. 5MB), mengelola varian (termasuk XL) & stok (`low-stock < 10`), mengelola outfit (maks. **8 produk** + 1 cover image), memperbarui status order valid, memproses refund secara idempotent, memoderasi review + 1 balasan, serta membaca analitik dan mengirim *Weekly Sales Summary Email* dari data backend nyata.
- Seluruh endpoint Admin terlindungi guard otorisasi backend dan tidak memuat fitur diskon ataupun CRUD kategori.
