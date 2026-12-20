# AGENTS.md

## 1. Tujuan

Dokumen ini adalah instruksi utama bagi AI coding agent yang mengembangkan aplikasi Fashion E-Commerce. Tujuannya bukan hanya menghasilkan kode yang berjalan, tetapi memastikan implementasi sesuai kebutuhan, aman, dapat diuji, dan dapat dijelaskan oleh pemilik proyek saat presentasi.

## 2. Sumber Kebenaran

Sebelum mengerjakan fitur, baca dokumen yang relevan. Gunakan urutan acuan berikut:

1. `PRD.md` — tujuan, scope, dan kebutuhan produk.
2. `USER_STORIES.md` — kebutuhan pengguna dan acceptance criteria.
3. `DATABASE.md` — entitas, relasi, constraint, dan aturan data.
4. `API_SPESIFICATION.md` — endpoint, request, response, dan status HTTP.
5. `ARCHITECTURE.md` — pembagian tanggung jawab dan alur sistem.
6. `TECH-STACK.md` — teknologi dan tools yang dipilih.
7. `design-user.md` dan `design-admin.md` — halaman, interaksi, visual tokens, dan aturan akses.
8. `IMPLEMENTATION_PLAN.md` — tahapan implementasi.
9. `TESTING.md` — strategi dan kriteria pengujian.

Jika terdapat konflik:
- Jangan memilih salah satu secara diam-diam.
- Sebutkan dokumen dan bagian yang bertentangan.
- Usulkan penyelesaian yang paling konsisten dengan PRD dan user stories.
- Minta konfirmasi jika konflik mengubah business logic, database, hak akses, atau kontrak API.
- Setelah keputusan disetujui, perbarui dokumen terkait.

## 3. Aturan Kerja

### 3.1 Pahami sebelum mengubah
- Periksa struktur repository dan file yang sudah ada.
- Baca implementasi terkait, bukan hanya nama file.
- Ikuti arsitektur, penamaan, formatting, dan struktur folder yang sudah digunakan.
- Jangan membuat ulang konfigurasi atau komponen yang sebenarnya sudah tersedia.
- Jangan menganggap fitur selesai hanya karena UI sudah dibuat.

### 3.2 Implementasi bertahap
Untuk setiap fitur:
1. Identifikasi user story dan acceptance criteria.
2. Identifikasi dampak ke frontend, backend, database, API, email, dan upload.
3. Tentukan validasi dan aturan otorisasi.
4. Implementasikan perubahan sekecil mungkin yang menyelesaikan kebutuhan.
5. Tambahkan atau perbarui test.
6. Jalankan pemeriksaan yang relevan.
7. Laporkan file yang berubah, hasil test, dan pekerjaan tersisa.

Jangan membangun seluruh aplikasi dalam satu perubahan besar tanpa checkpoint.

### 3.3 Jangan mengarang spesifikasi
- Jangan menciptakan endpoint, field database, role, status, atau aturan bisnis yang tidak didukung dokumentasi.
- Periksa konteks kode dan dokumen lain sebelum menyimpulkan.
- Jika detail tetap belum jelas, ajukan satu pertanyaan yang spesifik atau tandai sebagai keputusan yang perlu dikonfirmasi.
- Jangan mengubah requirement agar lebih mudah diimplementasikan tanpa persetujuan.

### 3.4 Konsistensi lintas layer
Periksa dampak perubahan terhadap database/migration, DTO, validation, service, controller, API response, frontend types/state, autentikasi, otorisasi, email, upload, test, dan dokumentasi.

## 4. Business Logic yang Harus Dijaga

### 4.1 Role dan akses
- Aplikasi memiliki area customer dan admin/seller.
- Guest dapat menjelajahi katalog dan detail produk.
- Wishlist, checkout, riwayat pesanan, profil, dan alamat memerlukan autentikasi sesuai rancangan.
- Customer hanya boleh mengakses data miliknya sendiri.
- Aksi admin harus dilindungi di backend menggunakan authentication dan role authorization.
- Menyembunyikan tombol/menu di frontend bukan pengganti otorisasi backend.
- Gunakan `401 Unauthorized` untuk permintaan tanpa autentikasi valid dan `403 Forbidden` untuk pengguna terautentikasi yang tidak memiliki izin.

### 4.2 Produk, varian, kategori, dan stok
- Produk memiliki kategori/subkategori referensi (dari seed database, **bukan CRUD oleh Admin**), gambar multi-sudut (dengan 1 *primary image*), harga IDR, SKU, status (`DRAFT`, `ACTIVE`, `ARCHIVED`), dan varian kombinasi ukuran/warna (atau *default variant*).
- Jangan mengasumsikan semua produk memiliki kombinasi varian yang sama.
- Validasi varian dan kuantitas sebelum item dimasukkan ke cart; produk `OUT OF STOCK` tidak dapat ditambahkan.
- Quantity pembelian tidak boleh melebihi `available_stock = stock_on_hand - stock_reserved`.
- Validasi ulang stok, status produk (`ACTIVE`), dan harga terbaru di backend saat checkout. Jangan mempercayai data Local Storage atau total dari client.
- Operasi stok dan pembuatan order harus dijalankan dalam database transaction untuk mencegah stok negatif/overselling.
- Low-stock threshold final adalah `available_stock < 10` unit.
- Satu outfit (`Outfits`) berisi maksimal **8 produk** (`MAX_OUTFIT_PRODUCTS = 8`), memiliki tag gender (`Men`/`Women`), 1 foto cover editorial, dan total harga dinamis akumulasi produk aktif **tanpa diskon bundle**.

### 4.3 Cart, checkout, pembayaran simulasi, order, dan refund
- Cart dan Wishlist disimpan di **Local Storage** browser yang terisolasi berdasarkan identitas `userId` Customer.
- Subtotal, ongkos kirim flat (default `Rp15.000`, dapat dikonfigurasi di Store Settings), dan total dihitung di backend.
- Pembayaran menggunakan **Midtrans Snap Sandbox** (QRIS, E-Wallet, Virtual Account) dengan verifikasi webhook SHA-512 serta endpoint sinkronisasi status (`/api/v1/payments/:id/sync-midtrans`), dan tetap memiliki opsi simulasi sukses untuk pengujian backend. Tidak ada uang nyata yang terpotong (`MIDTRANS_IS_PRODUCTION=false`).
- Status order, pembayaran, dan refund disimpan terpisah:
  - Order: `UNPAID` (UI: Pending Payment), `PAID`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `EXPIRED`.
  - Payment: `PENDING`, `PAID`, `FAILED`.
  - Refund: `NOT_REQUESTED`, `REFUND_PENDING`, `REFUNDED`, `REFUND_REJECTED`.
- Stok direservasi melalui `stock_reserved` selama **1 jam** saat order dibuat; `stock_on_hand` dikurangi saat pembayaran simulasi berhasil; jika `UNPAID` dibatalkan atau melewati 1 jam (`EXPIRED`), `stock_reserved` dilepaskan.
- Customer dapat membatalkan order **sebelum status `PROCESSING`**. Jika order sudah `PAID`, pembatalan wajib menyertakan alasan dan otomatis membuat refund `REFUND_PENDING`.
- Pengajuan refund manual diizinkan untuk order `PAID`, `PROCESSING`, atau `SHIPPED` (sebelum `DELIVERED`) dengan alasan wajib; persetujuan Admin mengembalikan stok **tepat satu kali** secara idempotent.
- Perubahan status harus divalidasi di backend; jangan menerima transisi sembarang.
- Order history/detail hanya menampilkan pesanan milik customer, kecuali akses admin yang diizinkan.

### 4.4 Email
Email pada produksi/demo menggunakan **Nodemailer + Gmail SMTP** (Google App Password, fallback otomatis `smtp.gmail.com` saat `SMTP_USER` berakhiran `@gmail.com`) untuk 8 event notifikasi: Welcome email, Password reset (token 5 menit), Order confirmation, Order status update, Refund status update, New order admin alert, Low-stock alert (`< 10`), dan Weekly sales summary (`POST /api/v1/admin/dashboard/weekly-summary-email`).
- Kirim email setelah operasi utama berhasil disimpan.
- Kegagalan email tidak boleh membuat transaksi menjadi tidak konsisten.
- Jangan menaruh kredensial email di kode atau repository.

### 4.5 File upload
- Validasi tipe/MIME dan ukuran file di backend.
- Jangan hanya mengandalkan ekstensi atau atribut `accept` di frontend.
- Gunakan nama file yang aman dan cegah path traversal.
- Hubungkan file dengan entitas yang tepat.
- Terapkan otorisasi pada resource terkait.
- Gunakan local server storage sesuai persyaratan tugas, kecuali keputusan proyek berubah secara terdokumentasi.

### 4.6 Review
- Customer hanya dapat memberi review (rating `1–5` dan komentar teks, tanpa upload foto) untuk `order_item` milik sendiri dari order berstatus `DELIVERED`.
- Satu `order_item` hanya boleh memiliki satu review (dapat diedit, tidak diduplikasi).
- Admin dapat melihat, menghapus, serta memberikan **maksimal satu balasan** per review.

## 5. Security Requirements

- Password tidak boleh disimpan plain text; gunakan hashing yang aman.
- Jangan mengirim password/secret ke log, response API, atau frontend.
- Implementasikan JWT access token dan refresh token sesuai desain autentikasi.
- Penempatan token di client harus mengikuti keputusan arsitektur dan mempertimbangkan risiko XSS/CSRF.
- Validasi dan sanitasi input pengguna.
- Gunakan ORM/query parameterization; hindari SQL dari input mentah.
- Konfigurasikan CORS secara eksplisit.
- Lindungi endpoint berdasarkan autentikasi, role, dan kepemilikan resource.
- Gunakan environment variables untuk secret.
- Jangan commit `.env`, private key, token, password, atau data pribadi.
- Error production tidak boleh membocorkan stack trace atau detail internal.

## 6. Coding Standards

- Gunakan teknologi dalam `TECH-STACK.md`.
- Ikuti konvensi penamaan dan struktur yang sudah ada.
- Utamakan fungsi/komponen kecil dengan tanggung jawab jelas.
- Pisahkan UI, business logic, akses data, dan validasi sesuai arsitektur.
- Hindari duplikasi dan hardcoded data yang seharusnya berasal dari backend.
- Gunakan type yang tepat; hindari `any` kecuali ada alasan.
- Tangani loading, empty, success, dan error states.
- Pastikan form memiliki validasi dan feedback.
- Jangan menambah dependency tanpa alasan yang jelas.

## 7. Frontend Guidelines

- Ikuti `design-user.md` untuk storefront dan `design-admin.md` untuk panel admin (palet Seoul Studio `#FFFFFF` / `#F7F7F8` / `#141416` / accent `#2F54EB`, tipografi `Plus Jakarta Sans` + `Inter`, animasi opening pure-SVG `OpeningCurtain` 1.65s, 3D Chrome Hanging Rails, Footwear Wall, Atelier Alcoves, dan `GarmentDetailsDrawer`).
- Pertahankan gaya editorial, clean, minimal, dan fashion-oriented dengan mata uang **IDR (`Rp`)**.
- Foto produk menjadi elemen visual utama di sisi customer.
- Pastikan responsif pada desktop, tablet, dan mobile.
- Gunakan data API untuk fitur yang sudah terhubung ke backend, bukan dummy permanen.
- Jangan tampilkan aksi yang tidak tersedia atau tidak diizinkan.
- Perhatikan aksesibilitas dasar: label input, fokus keyboard, alt gambar, dan tujuan tombol yang jelas.

## 8. Backend and API Guidelines

- Ikuti kontrak `API_SPESIFICATION.md`.
- Gunakan DTO/schema validation untuk request.
- Controller menangani HTTP concerns; business logic berada di service/use-case layer sesuai arsitektur.
- Gunakan status HTTP dan response shape yang konsisten.
- Terapkan pagination, search, filter, dan sorting di backend.
- Validasi kepemilikan resource pada setiap operasi customer.
- Jangan mengembalikan field sensitif.
- Gunakan transaksi database jika satu operasi mengubah beberapa record yang harus konsisten.

## 9. Database Guidelines

- `DATABASE.md` adalah acuan skema.
- Jangan mengubah nama tabel/kolom, tipe data, relasi, atau constraint tanpa memeriksa dampaknya.
- Gunakan foreign key dan constraint untuk integritas data.
- Ikuti migration/workflow schema dari `TECH-STACK.md`.
- Jangan reset/drop database berisi data penting tanpa izin eksplisit.
- Pisahkan data seed dari data production.

## 10. Testing and Quality Gate

Baca `TESTING.md` sebelum menulis atau mengubah test.
- Jalankan test relevan untuk setiap perubahan.
- Jalankan lint/typecheck/build jika script tersedia.
- Untuk perubahan backend, tambahkan unit/integration/E2E test sesuai dampak.
- Endpoint terlindungi harus diuji dengan token valid, tanpa token, role salah, dan kepemilikan resource.
- Operasi order/stok harus diuji untuk stok cukup dan tidak cukup.
- Jangan mengklaim test lulus jika belum dijalankan.
- Target backend coverage minimal 70% sesuai ketentuan tugas.
- Jangan menghapus/melemahkan test, guard, validasi, atau assertion hanya agar test lolos.

## 11. Scope dan Dokumentasi

Fitur yang masuk P2 (`Refund`, `Review`, `Outfit Collections`, dan `Admin Analytics`) dikerjakan setelah fitur inti P0/P1 stabil sesuai `IMPLEMENTATION_PLAN.md`. Fitur di luar cakupan MVP — seperti **diskon/kupon/promo/halaman Sale/bundle discount**, **CRUD kategori oleh Admin**, **CMS homepage di Admin**, **payment gateway sungguhan**, **integrasi kurir/live tracking**, **upload foto review**, **verifikasi email**, dan **3D virtual try-on / AI** — **tidak boleh** ditambahkan tanpa persetujuan.
Jika implementasi mengubah perilaku atau kontrak, perbarui dokumen yang relevan. Jangan biarkan dokumentasi dan kode saling bertentangan.

## 12. Laporan Setelah Mengerjakan Task

Setelah task, berikan:
1. **Yang dikerjakan** — perubahan fitur/perilaku.
2. **File yang berubah** — daftar file utama.
3. **Validasi** — test/lint/typecheck/build yang dijalankan beserta hasilnya.
4. **Catatan** — keputusan, keterbatasan, risiko, dan TODO.
5. **Dokumentasi** — dokumen yang diperbarui.

Jangan menyatakan task selesai jika acceptance criteria belum terpenuhi.
