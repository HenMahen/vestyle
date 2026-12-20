# TESTING.md

## 1. Tujuan

Dokumen ini mendefinisikan strategi pengujian aplikasi Fashion E-Commerce agar implementasi sesuai user stories, API contract, aturan akses, dan business logic. Dokumen ini juga menjadi acuan pemenuhan ketentuan Final Project Pemrograman Framework.

## 2. Ketentuan Pengujian dari Tugas Akhir PBKK

Berdasarkan dokumen tugas akhir:
- Pengujian backend E2E menggunakan **Jest**.
- Gunakan **Supertest** untuk pengujian request/response HTTP.
- Gunakan **`@nestjs/testing`** untuk membuat testing module jika backend menggunakan NestJS.
- Minimal terdapat satu file E2E test, misalnya `test/app.e2e-spec.ts`.
- Test harus memanggil endpoint HTTP sebenarnya melalui siklus request/response.
- Target code coverage backend minimal **70%**.
- Coverage report dibuat menggunakan script coverage Jest yang tersedia, misalnya `pnpm test:cov` pada template tugas.
- Cakupan test meliputi authentication/authorization, upload, CRUD, search/filter/pagination, error scenarios, dan alur pengguna lengkap.

Jika backend final tidak menggunakan NestJS, gunakan tooling yang sesuai untuk mencapai tujuan pengujian tersebut dan pastikan kesesuaiannya dengan persyaratan tugas.

## 3. Jenis Pengujian

### 3.1 Unit Test
Menguji unit secara terisolasi, terutama:
- perhitungan subtotal dan total;
- validasi quantity dan stok;
- aturan perubahan status order;
- validasi input;
- helper filter, sorting, dan pagination;
- service yang memiliki business logic.

### 3.2 Integration Test
Menguji interaksi antarbagian:
- service dengan database test;
- repository/ORM dan relasi;
- autentikasi dengan guard;
- penyimpanan file dan metadata;
- pembuatan order dan perubahan stok;
- pemicu email setelah transaksi berhasil.

### 3.3 End-to-End (E2E) Test
Menguji aplikasi melalui endpoint HTTP dengan request/response nyata. Untuk NestJS gunakan Jest, Supertest, dan `@nestjs/testing`. Inisialisasi aplikasi test dengan middleware, pipes, guards, dan konfigurasi yang relevan dengan aplikasi utama.

### 3.4 Frontend Test
Jika tooling frontend tersedia, uji validasi form, pemilihan varian, update quantity, cart state, filter/sorting, loading/empty/error states, serta tampilan berdasarkan status autentikasi. Frontend test melengkapi, bukan menggantikan, backend E2E.

## 4. Test Environment

Gunakan environment terpisah dari development dan production:
- database test terpisah;
- environment variables khusus test;
- email menggunakan mock/fake transport atau inbox test;
- file upload menggunakan direktori sementara;
- data uji bukan data customer sungguhan;
- secret test tidak digunakan di production.

Contoh konfigurasi (sesuaikan nama variabel dengan implementasi):

```env
NODE_ENV=test
DATABASE_URL=<TEST_DATABASE_URL>
JWT_ACCESS_SECRET=<TEST_ACCESS_SECRET>
JWT_REFRESH_SECRET=<TEST_REFRESH_SECRET>
UPLOAD_DIR=<TEMPORARY_TEST_UPLOAD_DIRECTORY>
SMTP_HOST=<TEST_SMTP_HOST>
SMTP_PORT=<TEST_SMTP_PORT>
SMTP_USER=<TEST_SMTP_USER>
SMTP_PASSWORD=<TEST_SMTP_PASSWORD>
```

Jangan menaruh secret sungguhan di file ini atau repository.

## 5. Test Lifecycle

Untuk E2E test:
- `beforeAll`: buat testing module, inisialisasi aplikasi, konfigurasi middleware/pipes/guards yang diperlukan, dan siapkan database test.
- `beforeEach`: bersihkan/reset data test, lalu buat fixture seperti user, admin, produk, dan token.
- `afterEach`: bersihkan file sementara atau state yang dibuat test jika diperlukan.
- `afterAll`: tutup aplikasi, koneksi database, dan resource lain.

Jangan membersihkan database development atau production. Gunakan database test khusus.

## 6. Pola Penulisan Test

Gunakan pola **AAA (Arrange, Act, Assert)**:
1. Arrange — siapkan data dan kondisi awal.
2. Act — jalankan fungsi atau request.
3. Assert — verifikasi status, response, dan perubahan data.

Gunakan `describe` berdasarkan fitur/endpoint dan nama `it`/`test` yang menggambarkan perilaku.

Contoh struktur yang dapat digunakan:

```text
test/
├── app.e2e-spec.ts
├── auth.e2e-spec.ts
├── products.e2e-spec.ts
├── uploads.e2e-spec.ts
├── orders.e2e-spec.ts
├── payments-refunds.e2e-spec.ts
├── reviews-outfits.e2e-spec.ts
└── admin.e2e-spec.ts
```

Struktur tersebut adalah usulan, bukan klaim bahwa file sudah tersedia.

## 7. Test Matrix

### 7.1 Authentication and Authorization

| Skenario | Hasil yang diharapkan |
|---|---|
| Registrasi dengan data valid | Akun berhasil dibuat |
| Email tidak valid | Validasi gagal |
| Email sudah digunakan | Registrasi ditolak |
| Password tersimpan | Hash, bukan plain text |
| Login dengan kredensial valid | Token diberikan sesuai kontrak |
| Login dengan password salah | Login ditolak |
| Refresh token valid | Token diperbarui sesuai desain |
| Refresh token invalid/kedaluwarsa | Ditolak |
| Endpoint terlindungi tanpa token | `401 Unauthorized` |
| Customer mengakses endpoint admin | `403 Forbidden` |
| Customer mengakses data customer lain | Ditolak, data tidak bocor |
| Logout/revoke (jika didukung) | Token/sesi tidak dapat digunakan lagi sesuai desain |

### 7.2 Product, Variants, Outfits & Categories (Read-Only)

| Skenario | Hasil yang diharapkan |
|---|---|
| Admin membuat produk valid | Produk berhasil dibuat (`DRAFT`/`ACTIVE`/`ARCHIVED`) |
| Customer membuat produk | `403 Forbidden` |
| Field wajib tidak dikirim | `400 Bad Request` |
| Harga/stok tidak valid | `400 Bad Request` |
| Ambil produk yang ada (`ACTIVE`) | Data dikembalikan; `DRAFT`/`ARCHIVED` tersembunyi dari publik |
| Ambil ID tidak ada | `404 Not Found` |
| Admin mengubah produk | Perubahan tersimpan (snapshot order lama tidak berubah) |
| Admin mengarsipkan/menghapus produk | Produk dengan histori order diarsipkan (`ARCHIVED`) |
| Customer mengubah/menghapus produk | `403 Forbidden` |
| Ambil daftar kategori (`GET /categories`) | Kategori (`Men`/`Women`) & subkategori hasil seed dikembalikan |
| Admin membuat/mengubah/menghapus kategori | Tidak tersedia di MVP (kategori dikelola via seed) |
| Admin membuat outfit dengan 1–4 produk | Berhasil; total harga dihitung dinamis tanpa diskon bundle |
| Admin menambah > 4 produk ke satu outfit | Ditolak validasi backend |

### 7.3 Search, Filter, Sort, and Pagination

Uji:
- pencarian berdasarkan nama/deskripsi;
- filter kategori;
- filter rentang harga;
- filter ketersediaan stok;
- filter ukuran/warna jika atribut tersedia;
- sorting harga naik/turun dan terbaru;
- sorting popularitas hanya jika data/definisinya tersedia;
- halaman pertama, halaman berikutnya, dan halaman di luar jangkauan;
- kombinasi search + filter + sort + pagination;
- parameter query tidak valid.

Verifikasi isi data, urutan, metadata pagination, dan jumlah hasil sesuai kontrak API.

### 7.4 File Upload

| Skenario | Hasil yang diharapkan |
|---|---|
| Admin upload gambar valid | Berhasil |
| Upload tanpa autentikasi | `401 Unauthorized` |
| Upload oleh role tidak berwenang | `403 Forbidden` |
| Tipe file tidak diizinkan | Ditolak |
| File melebihi batas ukuran | Ditolak, misalnya `413 Payload Too Large` |
| Upload beberapa gambar jika didukung | Jumlah dan relasi sesuai batas |
| Nama file/path berbahaya | Tidak menyebabkan path traversal |
| Upload gagal di tengah proses | Tidak meninggalkan metadata/file yatim |
| Hapus produk dengan gambar terkait | File ditangani sesuai kebijakan |

Validasi harus dilakukan di backend. Periksa lokasi penyimpanan dan relasi metadata dengan produk.

### 7.5 Cart and Wishlist (Local Storage & Checkout Revalidation)

Cart dan Wishlist disimpan di **Local Storage** browser per `userId` (`fashion-shop:customer:<userId>:cart` / `wishlist`), bukan tabel database maupun endpoint CRUD terpisah di MVP.

| Skenario | Hasil yang diharapkan |
|---|---|
| Guest mencoba akses Cart / Wishlist | Diminta login |
| Isolasi data antar Customer di browser yang sama | Customer B tidak melihat Cart/Wishlist Customer A |
| Produk tanpa varian ditambah ke Cart | Langsung tersimpan |
| Produk bervarian ditambah tanpa pilih varian | Ditolak di UI; wajib memilih size/color |
| Quantity melebihi stok / produk stok habis | Ditolak; item habis stok dilewati saat checkout dengan notifikasi |
| Tambah produk yang sama ke Wishlist | Tidak membuat duplikasi |
| Harga produk berubah saat item berada di Cart | Backend mendeteksi perubahan saat checkout (`409`) & meminta persetujuan |

### 7.6 Checkout, Payment Simulation, Order, Reservation & Refund

| Skenario | Hasil yang diharapkan |
|---|---|
| Checkout dengan alamat/stok/item valid | Order `UNPAID` dibuat, harga & alamat disimpan sebagai snapshot, `stock_reserved` bertambah, `expires_at = +1 jam` |
| Checkout tanpa autentikasi | `401 Unauthorized` |
| Checkout item kosong / alamat bukan milik user | Ditolak (`400`/`403`/`404`) |
| Harga berubah sebelum checkout tanpa konfirmasi | Ditolak (`409`) hingga Customer menyetujui harga terbaru |
| Stok berkurang sebelum checkout / request bersamaan | Ditolak jika `available_stock` tidak cukup; mencegah overselling & stok negatif |
| Simulasi pembayaran (`Simulate Successful Payment`) valid | Order menjadi `PAID`, Payment `PAID`, `stock_on_hand` & `stock_reserved` berkurang |
| Simulasi pembayaran pada order `EXPIRED` / lewat 1 jam | Ditolak; tidak boleh berubah menjadi `PAID` |
| Order `UNPAID` melewati 1 jam (`EXPIRED`) | Status menjadi `EXPIRED` & `stock_reserved` dilepaskan 1× |
| Customer melihat order miliknya / akses order orang lain | Berhasil untuk milik sendiri; ditolak (`403`) untuk milik Customer lain |
| Customer membatalkan order `UNPAID` | Status `CANCELLED` & `stock_reserved` dilepaskan |
| Customer membatalkan order `PAID` sebelum `PROCESSING` | Wajib alasan; status `CANCELLED` & refund `REFUND_PENDING` otomatis dibuat |
| Customer membatalkan order setelah `PROCESSING` | Ditolak (`409`) |
| Customer mengajukan refund (`PAID`/`PROCESSING`/`SHIPPED`, belum `DELIVERED`) | Wajib alasan; status refund `REFUND_PENDING`; tolak jika `DELIVERED` atau duplikat |
| Admin menyetujui refund (`Approve`) | Status `REFUNDED`, stok dikembalikan **tepat satu kali** (idempotent) |
| Admin menolak refund (`Reject`) | Status `REFUND_REJECTED`, stok tidak dikembalikan |
| Admin mengubah status (`PAID→PROCESSING→SHIPPED→DELIVERED`) | Berhasil untuk transisi valid; `409 Conflict` untuk transisi ilegal |

### 7.7 Review & Admin Reply

| Skenario | Hasil yang diharapkan |
|---|---|
| Customer membuat review untuk item `DELIVERED` miliknya | Berhasil (rating 1–5 + komentar teks) |
| Review untuk order belum `DELIVERED` atau bukan miliknya | Ditolak (`403`/`409`) |
| Buat review kedua untuk `order_item` yang sama | Ditolak; hanya boleh edit review yang sudah ada |
| Admin membalas review pertama kali | Berhasil (maksimal 1 balasan per review) |
| Admin membuat balasan kedua pada review yang sama | Ditolak (`409`) |

### 7.8 Email Notifications

Gunakan mock atau Mailtrap/transport test; jangan mengirim email sungguhan dalam test otomatis.

Uji event MVP:
- **Welcome email** setelah registrasi berhasil;
- **Order confirmation email** setelah order berhasil dibuat;
- **Password reset email** berisi tautan dengan token berlaku **5 menit** (sekali pakai).

Verifikasi penerima, event pemicu, masa berlaku token reset, dan pastikan kegagalan pengiriman email tidak membatalkan transaksi order/registrasi.

### 7.9 Admin Dashboard, Inventory & Settings

Uji:
- hanya Admin berwenang dapat membuka dashboard, laporan penjualan, daftar customer, dan store settings;
- metrik (`Total Revenue`, `Best Sellers`, `Sales Trends`) berasal dari data transaksi valid (mengecualikan `UNPAID`, `EXPIRED`, `CANCELLED`, dan `REFUNDED`);
- filter periode (`daily`, `weekly`, `monthly`) bekerja;
- stok dapat disesuaikan Admin (`stock_on_hand >= 0` & `>= stock_reserved`) dan tercatat di `inventory_movements`;
- low-stock terdeteksi pada `available_stock < 10` unit (`LOW_STOCK_THRESHOLD = 10`);
- customer tidak dapat mengakses endpoint inventaris, customer directory, atau store settings (`403 Forbidden`).

### 7.10 Error and Edge Cases

Uji setidaknya:
- field wajib hilang;
- tipe data salah;
- ID tidak valid;
- resource tidak ditemukan;
- request tanpa autentikasi;
- role tidak memiliki izin;
- akses ke resource milik pengguna lain;
- query pagination/filter tidak valid;
- duplikasi data;
- konflik stok;
- database/email gagal jika dapat disimulasikan;
- file upload invalid;
- request berulang yang dapat menyebabkan transaksi duplikat.

## 8. End-to-End User Flows

### Flow A — Customer Registration and Login
1. Customer registrasi.
2. Backend memvalidasi input dan menyimpan password dalam bentuk hash.
3. Customer login.
4. Backend memberikan token sesuai kontrak.
5. Customer mengakses endpoint terproteksi.

### Flow B — Product Management
1. Admin login.
2. Admin memilih kategori/subkategori hasil seed.
3. Admin membuat produk dan varian.
4. Admin mengunggah gambar multi-sudut & mengatur gambar utama.
5. Customer menemukan produk melalui katalog/search.
6. Customer membuka detail produk.

### Flow C — Customer Purchase & Simulated Payment
1. Customer login.
2. Customer mencari dan membuka detail produk (atau outfit *Try the Look*).
3. Customer memilih varian dan quantity.
4. Customer menambahkan item ke cart (Local Storage per `userId`).
5. Customer checkout dengan alamat tersimpan.
6. Backend memvalidasi ulang harga dan stok, lalu mereservasi stok selama 1 jam (`UNPAID`).
7. Email konfirmasi order dipicu.
8. Customer menekan **Simulate Successful Payment** sebelum 1 jam (`PAID`), stok fisik dikurangi.
9. Customer melihat order di My Orders.

### Flow D — Order Management & Review
1. Admin login dan membuka daftar order.
2. Admin melihat detail order.
3. Admin memperbarui status melalui transisi valid (`PAID → PROCESSING → SHIPPED → DELIVERED`).
4. Customer melihat timeline status terbaru.
5. Customer menulis atau mengubah review (rating 1–5 + komentar) untuk item `DELIVERED`.

### Flow E — Customer Cancellation & Refund
1. Customer membuka order miliknya.
2. Jika masih `UNPAID`, pembatalan melepas `stock_reserved` (`CANCELLED`).
3. Jika sudah `PAID` (sebelum `PROCESSING`), pembatalan menyertakan alasan dan membuat refund `REFUND_PENDING` (atau Customer mengajukan refund saat `PAID`/`PROCESSING`/`SHIPPED`).
4. Admin meninjau refund: jika `Approve`, status menjadi `REFUNDED` dan stok dikembalikan tepat 1×; jika `Reject`, stok tidak dikembalikan.

### Flow F — Search, Filter, and Pagination
1. Customer membuka katalog.
2. Customer mengirim kata kunci.
3. Customer menerapkan filter dan sorting.
4. Customer berpindah halaman.
5. Backend mengembalikan hasil dan metadata pagination yang konsisten.

## 9. Coverage

Target minimum tugas adalah **70% code coverage backend**.

Contoh perintah jika script tersedia:

```bash
pnpm test:cov
```

Nama script harus mengikuti `package.json` aktual. Periksa metrik statements, branches, functions, dan lines. Prioritaskan business logic kritis, autentikasi/otorisasi, transaksi order/stok, validasi, dan endpoint utama.

Jangan mengejar angka coverage dengan test yang hanya mengeksekusi kode tanpa assertion bermakna.

## 10. Definition of Done — Testing

Fitur dianggap selesai diuji ketika:
- skenario berhasil dan gagal yang relevan tersedia;
- request, response, dan status HTTP diperiksa;
- autentikasi, role, dan kepemilikan resource diuji;
- perubahan database diverifikasi;
- test tidak bergantung pada urutan eksekusi;
- data dan file sementara dibersihkan;
- test relevan berhasil dijalankan;
- test tidak dilemahkan hanya untuk menghilangkan kegagalan;
- backend coverage minimal 70% sebelum penyerahan akhir.

## 11. Test Report

Isi hasil aktual sebelum final submission:

| Item | Hasil |
|---|---|
| Tanggal pengujian | 20 Desember 2026 |
| Environment | Jest + Supertest (`test` environment) |
| Unit test | Lulus (10 test suite) |
| Integration / E2E test | Lulus (6 E2E HTTP suite: `app`, `auth`, `addresses`, `products`, `orders-payments-refunds`, `dashboard-reviews-outfits`) |
| Backend total test | 16/16 suites, 56/56 tests lulus |
| Backend coverage | 82.87% Statements, 55.09% Branches, 88.79% Functions, 82.55% Lines (melebihi syarat 70%) |
| Build/typecheck/lint | Lulus (`tsc`, `eslint`, `vite build`, `nest build`) |
| Known issues | Tidak ada error kritis; file upload admin baru di server Azure disimpan lokal (`uploads/products`, `uploads/outfits`). |

Jangan mengisi hasil dengan klaim yang belum diverifikasi.
