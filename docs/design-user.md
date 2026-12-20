# User Interface Design — VESTYLE Fashion E-Commerce

> **Referensi Visual:** `docs/design-reference/user/*.html`
> **Acuan Fungsional:** `PRD.md`, `USER_STORIES.md`
> **Brand Produksi:** VESTYLE *(identitas produksi menggunakan palet **Contemporary Seoul Studio**: `#FFFFFF` / `#F7F7F8` / `#141416` / aksen `#2F54EB`, tipografi `Plus Jakarta Sans` + `Inter`, dan mata uang **IDR / `Rp`**; nilai `#F7F5F0` / `#68745E` merupakan referensi mockup awal).*

---

## 1. Overview

Dokumen ini mendefinisikan rancangan antarmuka sisi **User/Customer** pada platform e-commerce fashion **VESTYLE** (gaya *Korean Minimalist & Streetwear*, *unisex*). Antarmuka menggabungkan estetika editorial yang bersih dengan eksplorasi visual per kategori, **Side Drawer** cepat untuk pemilihan varian, fitur **Try the Look (Outfits)**, serta alur belanja, checkout, pembayaran simulasi, pembatalan/refund, dan ulasan produk.

### Tujuan

- Memberikan pengalaman belanja fashion yang editorial, minimal, dan mudah dipahami.
- Memungkinkan pengunjung (*Guest*) menjelajahi katalog, showcase kategori, detail produk, dan inspirasi outfit tanpa harus login.
- Melindungi fitur personal dan transaksi (*Wishlist, Cart, Checkout, My Orders, My Account*) menggunakan autentikasi.
- Menampilkan informasi produk, harga, varian ukuran/warna, dan ketersediaan stok secara jelas tanpa fitur diskon/promo atau kompleksitas berlebih pada MVP.

### Target Pengguna

- **Guest:** Pengunjung yang belum login.
- **Customer:** Pengguna terdaftar yang sudah login.

---

## 2. Design System & Visual Tokens

Seluruh halaman User mengadopsi sistem visual editorial yang didefinisikan pada `docs/design-reference/user/*.html`.

### 2.1 Color Palette

| Token | Hex | Penggunaan |
| --- | --- | --- |
| `surface` / `warm-ivory` | `#F7F7F8` | Latar sekunder halaman (*Cool Studio Grey*, di-override dari referensi awal `#F7F5F0`) |
| `surface-container-low` / `secondary-background` | `#EAE7E0` | Latar sekunder, placeholder media, container halus |
| `surface-container` | `#E4E2DD` | Elemen container netral / hover surface |
| `surface-container-lowest` / `pure-white` | `#FFFFFF` | Header sticky, card, Side Drawer, modal |
| `primary` / `muted-olive` | `#141416` | Aksen utama (*Ink Black*), tombol CTA primer, active state (aksen biru: `#2F54EB`) |
| `on-primary` | `#FFFFFF` | Teks/ikon di atas `primary` |
| `primary-container` | `#E8F5DA` | Latar badge status positif (`In Stock`, `Delivered`) |
| `on-primary-container` | `#141E0E` | Teks di atas `primary-container` |
| `secondary` / `dark-charcoal` / `on-surface` | `#252525` | Teks utama, tombol sekunder gelap |
| `on-surface-variant` | `#5F5E5B` | Teks sekunder, label meta, deskripsi |
| `outline` / `neutral-border` | `#DDD9D1` | Garis pemisah tipis (*1px border*) antar section/card |
| `outline-variant` | `#C8C6C2` | Border halus sekunder |
| `error` | `#BA1A1A` | Status error, validasi gagal, `Out of Stock`, `Cancelled` |
| `on-error` | `#FFFFFF` | Teks di atas `error` |

### 2.2 Typography

- **Display / Headline / Title Font:** `"Plus Jakarta Sans"` (`"Inter"` fallback; `"Cormorant Garamond"` tetap dimuat sebagai aksen editorial sekunder).
- **Body / Label Font:** `"Inter"` (`400`, `500`, `600`) — digunakan untuk navigasi, deskripsi produk, harga (`tabular-nums`), form, dan status badge.
- **Iconography:** `Material Symbols Outlined`.

| Token | Desktop | Mobile | Line Height / Tracking |
| --- | --- | --- | --- |
| `display-xl` | `72px` (`400`) | `32px` | `76px` / `-1.5px` |
| `display-lg` | `52px` (`400`) | `30px` | `56px` / `-0.75px` |
| `headline-lg` | `36px` (`500`) | `26px` | `42px` / `-0.4px` |
| `headline-md` | `28px` (`500`) | — | `34px` / `-0.25px` |
| `title-lg` | `22px` (`500`) | — | `28px` / `0px` |
| `title-md` | `16px` (`500`) | — | `22px` / `0px` |
| `body-lg` | `16px` (`400`) | — | `26px` / `0px` |
| `body-md` | `14px` (`400`) | — | `22px` / `0px` |
| `label-lg` | `13px` (`500`) | — | `18px` / `0.4px` (uppercase) |
| `label-sm` | `11px` (`500`) | — | `14px` / `1.1px` (uppercase) |

### 2.3 Spacing, Radius & Motion Tokens

- **Spacing:** `gutter-xs` (`4px`), `gutter-sm` (`8px`), `gutter-md` (`16px`), `gutter-lg` (`24px`), `gutter-xl` (`32px`), `section` (`64px`), `page-margin` (`48px`), max container `1440px`.
- **Border Radius:** Editorial tegas (`none` `0px`, `sm` `2px`, `DEFAULT` `4px`, `md` `8px`, `lg` `12px`, `full` `9999px` untuk pill filter/tag).
- **Motion:**
  - `state-change`: `150ms ease-out` (hover, toggle warna/ukuran, tab filter).
  - `garment-flip`: `420ms cubic-bezier(0.22, 1, 0.36, 1)` (efek flip kartu pakaian 3D CSS `perspective: 1100px`).
  - `drawer-enter`: `320ms cubic-bezier(0.2, 0, 0, 1)` dan `drawer-exit`: `200ms cubic-bezier(0.3, 0, 1, 1)` (Side Drawer kanan).
  - Wajib mendukung `@media (prefers-reduced-motion: reduce)`.

---

## 3. Information Architecture

### 3.1 Main Navigation

Mengacu pada seluruh halaman referensi user (`homepage-UI.html` s.d. `wishlist-UI.html`), navigasi menggunakan **Minimal Editorial Navigation Bar** (`h-20`, sticky top, border bawah `1px #DDD9D1`):

| Posisi | Elemen | Isi / Fungsi |
| --- | --- | --- |
| Kiri | Brand Wordmark (`VESTYLE`) | Tautan kembali ke Homepage (`/`) |
| Kanan | `Search` (`search`) | Membuka/menutup inline search bar panel tepat di bawah navbar |
| Kanan | `Login` / `Account` (`person`) | Menuju halaman Login (jika Guest) atau My Account (jika sudah login) |
| Kanan | `Orders` (`receipt_long`) | Ditampilkan saat Customer login untuk akses cepat ke My Orders |
| Kanan | `Wishlist` (`favorite`) | Menuju halaman Saved Wishlist (wajib login) |
| Kanan | `Cart (N)` (`shopping_bag`) | Menuju halaman Shopping Cart dengan counter jumlah item |

**Category Sub-Navigation Bar** (ditampilkan pada halaman showcase kategori dan katalog):

| Tab | Isi / Fungsi |
| --- | --- |
| `All` | Seluruh produk aktif pada grid katalog Homepage (`#all-products`) |
| `Tops` | Halaman showcase **Tops Hanging Rail** (filter `All Tops`, `Women`, `Men`) |
| `Bottoms` | Halaman showcase **Bottoms Hanging Rail** (filter `All Bottoms`, `Women`, `Men`) |
| `Shoes` | Halaman showcase **Shoes Display Rack** (filter `All Shoes`, `Loafers & Flats`, `Boots & Derbies`) |
| `Accessories` | Halaman showcase **Accessories Display Shelf** (filter `All Pieces`, `Eyewear`, `Headwear`) |
| `Outfits` | Halaman **Try the Look** (inspirasi outfit editorial maksimal 4 produk per look) |

> **Catatan Ruang Lingkup:** Tidak ada menu **Sale** maupun badge/harga diskon pada navigasi maupun kartu produk.

### 3.2 Sitemap

```text
User Storefront
├── Homepage (/)
│   ├── Hero — Liquid Blob Masking
│   ├── Popular Outfits (4 Look Cards)
│   └── All Products (Filter Category, Sort, Infinite Scroll, Side Drawer)
├── Category Showcases
│   ├── Tops — Hanging Rail (/categories/tops) [Filter: All Tops, Women, Men]
│   ├── Bottoms — Hanging Rail (/categories/bottoms) [Filter: All Bottoms, Women, Men]
│   ├── Shoes — Display Rack (/categories/shoes) [Filter: All Shoes, Loafers & Flats, Boots & Derbies]
│   └── Accessories — Display Shelf (/categories/accessories) [Filter: All Pieces, Eyewear, Headwear]
├── Outfits — Try the Look (/outfits)
│   └── Interactive Lookbook Switcher + Sidebar "In This Look" (Shop This Look)
├── Product Detail (/products/:slug)
│   ├── Multi-Angle Gallery, Variant Selector, Size Guide, Stock Status
│   ├── Reviews & Ratings (with Admin Reply)
│   └── Complete the Silhouette (Related Products)
├── Wishlist (/wishlist) [Login Required]
├── Shopping Cart (/cart) [Login Required]
├── Checkout (/checkout) [Login Required]
├── My Orders (/orders) [Login Required]
│   └── Order Receipt & Tracking Side Drawer (Payment Simulation, Cancel, Refund, Write Review)
└── My Account & Profile (/account) [Login Required]
    ├── Personal Information (Edit Profile)
    ├── Change Password
    ├── Manage Shipping Addresses (Add, Edit, Set Default, Remove)
    └── Session & Sign Out

Authentication (Minimal Auth Header)
├── Login (/login)
├── Register (/register)
├── Forgot Password (/forgot-password)
└── Reset Password (/reset-password)
```

---

## 4. Page Specifications

### 4.1 Homepage (`homepage-UI.html`)

**Tujuan:** Memperkenalkan identitas editorial VESTYLE, menampilkan inspirasi outfit pilihan, dan menyediakan penjelajahan seluruh produk aktif secara cepat melalui Side Drawer.

**Section & Komponen:**
1. **Header + Expandable Inline Search Bar:**
   - Klik ikon `Search` membuka panel input pencarian (`"Search garments, fabrics, or silhouettes..."`) yang mengirimkan query pencarian ke katalog produk (`nama`, `deskripsi`, `kategori`, atau `SKU`).
2. **Hero Section — Liquid Blob Masking:**
   - Menggunakan SVG `<clipPath id="liquid-blob-mask">` dan animasi CSS halus (`blobDrift`), tanpa membutuhkan Three.js.
   - Menampilkan model dengan Outfit A dan gambar kedua (Outfit B) yang terungkap mengikuti pergerakan kursor (atau interaksi tap/tombol reveal pada perangkat touchscreen).
   - Wordmark besar di bagian atas tengah, kutipan editorial (*"Fashion is what you buy, style is what you do with it."*), dan CTA (`Shop Now` menuju `#all-products`, `Explore Outfits` menuju `/outfits`).
3. **Popular Outfits Section:**
   - Grid 4 kartu look editorial (`Look 01` – `Look 04`) dengan foto model, nama look, dan tautan ke halaman `/outfits`.
4. **All Products Section (`#all-products`):**
   - Filter tab kategori (`All`, `Tops`, `Bottoms`, `Shoes`, `Accessories`) + filter rentang harga/ukuran/warna/ketersediaan stok melalui panel/dropdown filter.
   - Sort dropdown (`Featured / Popular`, `Newest`, `Price: Low to High`, `Price: High to Low`, `Name: A–Z`).
   - Grid produk responsif (4 kolom desktop, 2–3 tablet, 2 mobile) dengan **Infinite Scroll** (12 produk per batch permintaan API).
   - Kartu produk menampilkan gambar rasio konsisten, tag kategori, nama produk, harga (`Rp`), deskripsi singkat, badge `OUT OF STOCK` jika stok habis, dan trigger `"Open in Side Drawer →"` (atau klik ke Product Detail).
5. **Garment Details Side Drawer (Global Quick-View Drawer):**
   - Panel slide-over kanan (`max-w-[440px]`) berisi foto produk, nama, harga (`Rp`), deskripsi, pemilih **Color** dan **Size**, status stok, tombol `Add to Bag — <Harga>`, dan tautan `View Full Detail`.

---

### 4.2 Category Visual Showcases (`tops-UI.html`, `bottoms-UI.html`, `UI-shoes.html`, `accesories-UI.html`)

**Tujuan:** Memberikan pengalaman visual berbeda untuk setiap kategori fashion menggunakan komponen React + CSS tanpa objek 3D/Blender.

Semua halaman kategori memiliki:
- **Sub-Navigation Bar:** `All | Tops | Bottoms | Shoes | Accessories | Outfits`.
- **Editorial Quote Headline:**
  - **Tops Hanging Rail:** `“Style is art.”` — filter tab `All Tops`, `Women`, `Men`. Menampilkan produk atasan pada *hanging rail* dengan kartu pakaian interaktif (`garment-flip` 3D CSS saat hover/fokus) dan tombol `Inspect Piece` yang membuka Side Drawer `Top Details`.
  - **Bottoms Hanging Rail:** `“Proportion is everything.”` — filter tab `All Bottoms`, `Women`, `Men`. Menampilkan celana/rok pada *hanging rail* dan tombol `Inspect Piece` ke Side Drawer `Bottom Details`.
  - **Shoes Display Rack:** `“Every step is anchored.”` — filter tab `All Shoes`, `Loafers & Flats`, `Boots & Derbies`. Menampilkan sepatu pada susunan rak/kurva display dengan label harga dan tombol `Inspect` ke Side Drawer `Footwear Specification` (pemilih ukuran `EU 38–42`).
  - **Accessories Display Shelf:** `“Detail defines the silhouette.”` — filter tab `All Pieces`, `Eyewear`, `Headwear`. Menampilkan aksesori pada rak/mannequin shelf display dan tombol `Inspect Piece` ke Side Drawer `Accessory Details` (ukuran `One Size` atau varian warna).

---

### 4.3 Outfits — Try the Look (`outfit-UI.html`)

**Tujuan:** Menampilkan inspirasi outfit editorial (maksimal 4 produk per outfit) dan memungkinkan Customer membeli satu, sebagian, atau seluruh produk penyusunnya.

**Komponen (Split Editorial Layout):**
1. **Panel Kiri — Lookbook Stage:**
   - Judul besar `"Try the Look."` + filter gender model (`All`, `Men`, `Women`).
   - Foto cover editorial tunggal (model mengenakan *look* lengkap yang diunggah Admin).
   - Kontrol navigasi look: tombol `prev` / `next`, pill selector bernomor (`01`, `02`, `03 ...`), dan tombol `play/pause` untuk rotasi otomatis lookbook.
2. **Panel Kanan — Sidebar `"In this look"`:**
   - Nama outfit, deskripsi singkat styling, dan daftar produk penyusun (maksimal 4 item bernomor `1`–`4`).
   - Setiap item menampilkan kategori, nama produk, harga satuan (`Rp`), thumbnail, dan pemilih varian (`Size` / `Color`) serta tombol `+` / checkbox untuk menambahkan ke Cart secara individual (**Shop This Look**).
   - Jika ada produk dalam outfit yang stoknya habis, outfit tetap ditampilkan, namun item tersebut diberi badge `OUT OF STOCK` dan dinonaktifkan dari pemilihan.
   - **Ringkasan Harga & CTA:**
     - Menampilkan **Total Look Price** yang dihitung **secara dinamis dari akumulasi harga produk penyusun yang aktif** (tanpa harga paket khusus atau diskon bundle).
     - Tombol `Add Selected / Available Look to Bag →` yang memasukkan produk terpilih (yang tersedia) ke Cart sebagai item individual.

---

### 4.4 Product Detail (`product-detail-UI.html`)

**Tujuan:** Memberikan informasi lengkap produk sebelum Customer memasukkan ke Wishlist atau Cart, serta menampilkan ulasan pembeli.

**Komponen:**
- Breadcrumb (`VESTYLE / <Kategori> / <Nama Produk>`) dan tombol `← Back to <Kategori>`.
- **Kolom Kiri — Multi-Angle Photo Gallery:**
  - Foto utama resolusi tinggi dengan indikator sudut (`01 / Front Silhouette`) dan daftar thumbnail gambar untuk berpindah sudut.
- **Kolom Kanan — Product Specification:**
  - Tag koleksi/kategori dan `SKU`.
  - Nama produk (`Cormorant Garamond`), harga (`Rp`), dan deskripsi material/potongan.
  - **Color Selector** (swatch/tombol warna) & **Size Selector** (`XS`, `S`, `M`, `L`, `XL`, atau `EU`, atau `One Size`) disertai tombol `Size Guide` (modal panduan ukuran).
  - Status ketersediaan stok (`In Stock (N left)`, `Low Stock`, atau `Out of Stock`).
  - Quantity selector (dibatasi maksimal stok tersedia).
  - Tombol primer `Add to Cart — <Harga>` (nonaktif jika `Out of Stock`) dan tombol ikon `Wishlist` (`favorite`).
- **Customer Reviews Section:**
  - Rata-rata rating bintang (`1–5`) dan jumlah ulasan.
  - Daftar ulasan teks dari pembeli terverifikasi (`DELIVERED`) beserta balasan Admin (maksimal 1 balasan per ulasan). *Tidak ada unggahan foto pada ulasan sesuai cakupan MVP.*
- **Complete the Silhouette (Related Products):**
  - Grid 4 produk terkait pada kategori/gaya senada + tautan `View Styled Looks →` menuju halaman Outfits.

---

### 4.5 Wishlist (`wishlist-UI.html`)

**Akses:** Wajib login. Data disimpan di Local Storage terisolasi per `userId` (`vestyle:customer:<userId>:wishlist`).

**Komponen:**
- Header `"Curated Selection / Saved Wishlist"` dengan penghitung jumlah item (`N Saved Pieces`).
- Grid kartu produk tersimpan:
  - Tombol hapus cepat (`×`) di sudut kanan atas.
  - Tag kategori & warna, badge status stok (`In Stock`, `Low Stock`, atau `OUT OF STOCK`).
  - Foto, nama produk, harga (`Rp`).
  - Tombol `Add to Cart` (membuka pemilih varian atau menonaktifkan tombol jika `OUT OF STOCK`) dan `Remove from Wishlist`.
- **Empty State:** Ikon `favorite_border`, teks *"Your wishlist is currently empty"*, dan CTA `Explore Collection`.

---

### 4.6 Shopping Cart (`shopping-cart-UI.html`)

**Akses:** Wajib login. Data disimpan di Local Storage terisolasi per `userId` (`vestyle:customer:<userId>:cart`), dan divalidasi ulang oleh backend saat checkout.

**Komponen:**
- Breadcrumb (`VESTYLE / Shopping Cart`), tautan `← Continue Shopping`, judul `"Selected Pieces / Shopping Cart (N Items)"`.
- **Kolom Kiri — Daftar Item Cart:**
  - **Checkbox per item** untuk memilih produk yang akan diikutsertakan saat checkout.
  - Thumbnail, kategori, nama produk, info varian (`Color · Size`), harga satuan (`Rp`).
  - Stepper kuantitas (`-` / `qty` / `+`, dibatasi stok varian) dan tombol `Remove`.
  - Notifikasi inline apabila harga produk berubah (meminta persetujuan harga terbaru sebelum checkout) atau item kehabisan stok (otomatis dilewati saat checkout dengan notifikasi).
- **Kolom Kanan — Sticky `Order Summary`:**
  - Subtotal item terpilih (`Rp`).
  - Estimasi Ongkos Kirim (tarif flat toko, mis. `Rp 15.000`).
  - Total Pembayaran (`Subtotal + Biaya Pengiriman`). *Tidak ada perhitungan pajak terpisah atau input kode promo/diskon pada MVP.*
  - Tombol `Proceed to Checkout →`.
- **Empty State:** Ikon `shopping_bag`, pesan keranjang kosong, dan CTA `Browse Collection`.

---

### 4.7 Checkout & Simulasi Pembayaran (`checkout-UI.html`)

**Akses:** Wajib login. Header minimal terdedikasi (`VESTYLE`, `Checkout Aman`, `← Kembali ke Keranjang`).

**Struktur 2 Kolom:**
1. **Kolom Kiri — 3 Langkah Checkout:**
   - **Langkah 1: Alamat Pengiriman**
     - Pemilih alamat tersimpan milik Customer (otomatis memilih alamat utama/*Default* jika ada) atau opsi input alamat baru (Nama Lengkap, Nomor Telepon, Alamat Lengkap, Kota/Kabupaten, Provinsi, Kode Pos).
   - **Langkah 2: Biaya Pengiriman**
     - Menampilkan tarif pengiriman standar **Flat Rate** yang berlaku pada konfigurasi toko (default `Rp 15.000` per pesanan). *Tidak ada pemilihan kurir real-time pada MVP.*
   - **Langkah 3: Metode Pembayaran (Simulasi)**
     - Pilihan metode simulasi: **Transfer Bank** (pilihan bank VA simulasi: BCA, Mandiri, BNI, BRI) atau **E-Wallet** (GoPay, OVO, DANA). *Tidak ada input kartu kredit sungguhan.*
2. **Kolom Kanan — Sticky `Ringkasan Pesanan`:**
   - Daftar item yang dipilih, varian, kuantitas, dan harga terbaru hasil validasi backend.
   - Subtotal, Biaya Pengiriman, Total Pembayaran (`Rp`).
   - Tombol `Buat Pesanan` (membuat order berstatus `UNPAID`, mengunci reservasi stok selama 1 jam, dan mengarahkan Customer ke halaman detail/konfirmasi order).
3. **Layar Detail / Konfirmasi Order & Simulasi Pembayaran:**
   - Menampilkan Nomor Order, countdown batas waktu pembayaran **1 jam**, rincian metode pembayaran yang dipilih, dan tombol **`Simulate Successful Payment`** untuk menyelesaikan simulasi pembayaran selama order belum kedaluwarsa (`EXPIRED`).

---

### 4.8 My Orders & Order Receipt Drawer (`my-orders-UI.html`)

**Akses:** Wajib login.

**Komponen:**
- Header `"Client Archive / My Orders"` dengan sub-navigasi akun: `My Orders` | `My Account / Profile`.
- **Filter & Search Bar:**
  - Status pill filter: `All`, `Unpaid / Pending`, `Paid`, `Processing`, `Shipped`, `Delivered`, `Cancelled`, `Expired`.
  - Dropdown `Date Range` (`All Dates`, `Last 30 Days`, `Last 3 Months`, `This Year`).
  - Input pencarian berdasarkan nomor order atau nama produk.
- **Order Cards:**
  - Header kartu: Order Number (`#VST-...`), Order Date, Payment Method, Total (`Rp`), dan Status Badge.
  - Ringkasan item + alamat tujuan pengiriman.
  - **Visual Timeline 5 Tahap:** `Order Created → Paid → Processing → Shipped → Delivered` dengan penanda tahap aktif yang jelas (serta penanda `Cancelled` / `Expired` bila berlaku).
  - Status refund jika ada (`REFUND_PENDING`, `REFUNDED`, `REFUND_REJECTED`).
  - Tombol cepat: `Simulate Successful Payment` (jika masih `UNPAID` & belum expired), `Cancel Order` (jika belum `PROCESSING`), `Order Details` (membuka drawer).
- **Order Receipt & Tracking Side Drawer (`sm:w-[460px]`):**
  - Rincian item yang dibeli (*price snapshot*), snapshot alamat pengiriman, metode pembayaran, subtotal + ongkir + total, dan tanggal status pengiriman.
  - Aksi kontekstual sesuai status order:
    - `UNPAID`: Tombol `Simulate Successful Payment` (dengan countdown 1 jam) dan `Cancel Order`.
    - `PAID`: Tombol `Cancel Order` (wajib mengisi alasan pembatalan; otomatis membuat pengajuan refund `REFUND_PENDING`) atau `Request Refund`.
    - `PROCESSING` / `SHIPPED`: Tombol `Request Refund` (wajib mengisi alasan).
    - `DELIVERED`: Tombol `Write Review` / `Edit Review` per item pembelian (rating 1–5 dan komentar teks).

---

### 4.9 My Account & Profile (`myaccount-UI.html`)

**Akses:** Wajib login.

**Komponen:**
- Header `"Private Client / My Account & Profile"` dengan sub-navigasi `My Orders` | `My Account / Profile`.
- **Card 1 — Personal Information:**
  - Tampilan baca + tombol `Edit Profile` yang mengubahnya menjadi form input (`Full Name`, `Email Address`, `Phone Number`) dengan tombol `Save Changes` dan `Cancel`. *(Tanpa dropdown cabang butik/Preferred Boutique karena toko beroperasi sebagai satu platform e-commerce).*
- **Card 2 — Change Password:**
  - Form `Current Password`, `New Password`, `Confirm New Password` dan tombol `Update Password`.
- **Card 3 — Manage Shipping Addresses:**
  - Daftar alamat pengiriman milik Customer (Label mis. `Home`/`Office`, penerima, nomor HP, alamat lengkap, kota, provinsi, kode pos).
  - Badge `Default` pada alamat utama, serta tombol `Set Default`, `Edit`, `Remove` (dengan dialog konfirmasi), dan tombol `+ Add Address` yang membuka form tambah alamat.
- **Card 4 — Session & Sign Out:**
  - Info akun yang sedang login dan tombol `Logout`.

---

### 4.10 Authentication Pages (`login-UI.html`, `register-UI.html`)

Menggunakan **Minimal Auth Header** (Brand Wordmark di kiri + `← Return to Store` di kanan) dan form card terpusat (`max-w-md`, `bg-pure-white border border-outline`):

- **Login:** Input `Email`, `Password` (dengan tombol show/hide `visibility`), tautan `Forgot?`, checkbox `Remember Me`, tombol `Sign In`, dan tautan ke halaman Register.
- **Register:** Input `Name`, `Email`, `Password` (min. 8 karakter), `Confirm Password` dengan validasi kesesuaian inline, tombol `Register Account` (langsung login dan mengirim Welcome Email tanpa verifikasi email), dan tautan ke halaman Login.
- **Forgot Password:** Input `Email` dan tombol kirim tautan reset (pesan konfirmasi netral tanpa membocorkan apakah email terdaftar).
- **Reset Password:** Input `New Password`, `Confirm Password`, validasi token reset (berlaku 5 menit, sekali pakai).

---

## 5. Access Rules

| Halaman / Fitur | Guest (Belum Login) | Customer (Login) |
| --- | --- | --- |
| Homepage & Liquid Blob Hero | Boleh | Boleh |
| Tops / Bottoms / Shoes / Accessories | Boleh | Boleh |
| Outfits (Try the Look) | Boleh | Boleh |
| Search, Filter, Sort, Product Detail & Reviews | Boleh | Boleh |
| Wishlist (Local Storage per `userId`) | Diminta login | Boleh |
| Shopping Cart (Local Storage per `userId`) | Diminta login | Boleh |
| Checkout & Payment Simulation | Wajib login | Boleh |
| My Orders, Cancel Order, Request Refund, Review | Wajib login | Boleh, hanya order miliknya |
| My Account, Profile & Shipping Addresses | Wajib login | Boleh, hanya data miliknya |

---

## 6. User Flows

### 6.1 Browse, Side Drawer & Purchase

```text
Homepage / Category Showcase (Tops, Bottoms, Shoes, Accessories) / Outfits
  → Inspect Piece (Side Drawer) atau buka Product Detail
  → Pilih Color & Size (varian)
  → Add to Cart (wajib login; tersimpan di Local Storage per userId)
  → Shopping Cart (pilih item dengan checkbox, atur qty)
  → Checkout (pilih alamat tersimpan, cek ongkir flat, pilih Bank Transfer / E-Wallet)
  → Place Order (status UNPAID, stok direservasi 1 jam)
  → Simulate Successful Payment (status PAID)
  → My Orders (pantau timeline → Processing → Shipped → Delivered)
  → Write / Edit Review (setelah DELIVERED)
```

### 6.2 Shop This Look (Outfits)

```text
Homepage (Popular Outfits) / Halaman Outfits ("Try the Look")
  → Filter Men/Women atau geser look (01..N)
  → Lihat daftar produk pada sidebar "In this look" (maks. 4 produk)
  → Pilih 1, sebagian, atau seluruh item tersedia + pilih varian per item
  → Add Selected / Available Look to Bag → Masuk sebagai item individual di Cart
```

### 6.3 Cancel Order & Refund Flow

```text
My Orders → Order Details Drawer
  ├── Jika UNPAID → Cancel Order → Status CANCELLED & reservasi stok dilepaskan
  ├── Jika PAID (belum PROCESSING) → Cancel Order (wajib isi alasan) → Status CANCELLED & Refund REFUND_PENDING otomatis dibuat
  └── Jika PAID / PROCESSING / SHIPPED → Request Refund (wajib isi alasan) → Status Refund REFUND_PENDING (ditinjau Admin)
```

---

## 7. Responsive & UI States Requirements

- **Responsive Breakpoints:**
  - **Desktop (`>=1024px`):** Navbar penuh dengan label teks di samping ikon, grid produk 4 kolom, split layout pada *Try the Look* dan *Product Detail*, serta drawer kanan `440px–460px`.
  - **Tablet (`768px–1023px`):** Grid produk 2–3 kolom, layout checkout/account bertumpuk rapi.
  - **Mobile (`<768px`):** Navbar ringkas (ikon tanpa teks berlebih), filter dalam drawer/panel lipat, grid produk 2 kolom, Side Drawer selebar layar (`w-full`).
- **UI States Konsisten:**
  - **Loading:** Skeleton loading untuk grid katalog, detail produk, dan daftar order.
  - **Empty State:** Tampilan informatif + tombol aksi pada Search kosong, Wishlist kosong, Cart kosong, dan Filter Order tanpa hasil.
  - **Error & Validation:** Pesan error inline pada form, toast/alert notifikasi saat API gagal atau stok berubah saat checkout.
  - **Confirmation Dialog:** Konfirmasi sebelum menghapus alamat atau membatalkan order.
  - **Interaction States:** Seluruh elemen interaktif mendukung state `Default`, `Hover/Focus`, `Selected`, `Disabled` (termasuk `OUT OF STOCK`), `Loading`, `Success`, dan `Error`.

---

## 8. Out of Scope (Tidak Masuk MVP)

- Fitur diskon, harga coret, *bundle discount* pada outfit, kode kupon/voucher, maupun halaman *Sale*.
- Payment gateway sungguhan dan kartu kredit nyata.
- Integrasi API kurir / pelacakan resi real-time.
- Upload foto pada review produk.
- Virtual try-on 3D / Blender / Three.js atau rekomendasi AI.

---

## 9. Definition of Done

Sisi User siap apabila:
- Seluruh halaman user (`Homepage`, `Tops`, `Bottoms`, `Shoes`, `Accessories`, `Outfits`, `Product Detail`, `Wishlist`, `Cart`, `Checkout`, `My Orders`, `My Account`, dan `Auth`) mengikuti palet produksi **Seoul Studio** (`#FFFFFF` / `#F7F7F8` / `#141416` / `#2F54EB`) dan tipografi `Plus Jakarta Sans` + `Inter`.
- Animasi pembuka `OpeningCurtain` pure-SVG (`1.65s`), *New Collection* infinite banner, *3D Chrome Hanging Rail* (`Tops` & `Bottoms`), *Footwear Wall* (`Shoes`), *Atelier Alcoves* (`Accessories`), *Try the Look* spotlight zoom (16 look, panah terkunci), dan `GarmentDetailsDrawer` berjalan responsif.
- Alur Cart/Wishlist (terisolasi per `userId` di Local Storage), Checkout (dengan validasi harga & stok backend + reservasi 1 jam), Simulasi Pembayaran, Pembatalan/Refund, dan Review (`DELIVERED`) berjalan sesuai `USER_STORIES.md`.
- Tidak ada fitur diskon/promo/fitur di luar MVP yang ditampilkan secara aktif.
