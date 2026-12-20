# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# VESTYLE — Fashion E-Commerce Platform

**Version:** 1.0
**Status:** Implemented & Deployed (December 2026)

> **Catatan Sinkronisasi (Desember 2026):** Seluruh fitur inti telah diimplementasikan dan di-deploy live pada Vercel (`https://vestyle.vercel.app`), Azure App Service Linux Node 22 LTS (`vestyle-api-mahen`), dan Supabase PostgreSQL. Pembaruan utama dibanding draft awal: katalog berisi 89 produk hasil seed (90 produk aktif live termasuk item uji Admin `Black Leather Jacket`) dengan seluruh harga di bawah Rp 1.000.000 untuk kompatibilitas QRIS, 16 outfit *Try the Look* (maks. 8 produk/outfit), ambang stok rendah `< 10` unit, pembayaran Midtrans Snap Sandbox, email nyata via Gmail SMTP (8 event), serta fitur AI Cutout client-side di Admin Studio.
**Project Type:** Individual Final Project — Framework Programming
**Application Type:** Single-Vendor Fashion E-Commerce
**Primary Language:** Indonesian documentation; English identifiers in code

---

## 1. Product Overview

### 1.1 Product Description

VESTYLE adalah aplikasi web e-commerce fashion yang menggabungkan pengalaman berbelanja online dengan tampilan visual editorial dan interaktif.

VESTYLE berfokus pada produk fashion bergaya Korean Minimalist dan Streetwear. Produk ditujukan untuk penggunaan unisex dan tidak menonjolkan brand tertentu.

Keunikan utama VESTYLE terletak pada pengalaman visual homepage dan halaman kategori. Homepage menggunakan efek **Liquid Blob Masking / Cursor Reveal** pada hero section, sedangkan halaman kategori menampilkan produk menggunakan display visual yang disesuaikan dengan jenis produk.

VESTYLE juga menyediakan fitur Outfit Inspiration, yaitu kumpulan outfit yang ditampilkan melalui foto model editorial. Pengguna dapat melihat produk yang menyusun suatu outfit dan membeli satu produk atau seluruh produk dalam outfit tersebut.

Aplikasi menggunakan sistem single-vendor, sehingga seluruh produk dan pesanan dikelola oleh satu toko melalui akun admin.

### 1.2 Product Vision

Menjadi platform fashion e-commerce dengan pengalaman berbelanja yang visual, modern, dan intuitif, sehingga pengguna tidak hanya mencari produk, tetapi juga mendapatkan inspirasi dalam memadukan pakaian.

### 1.3 Product Positioning

- Fashion style: Korean Minimalist + Streetwear.
- Target market: Gen Z, mahasiswa, dan fashion enthusiast.
- Product type: Generic fashion products tanpa penekanan pada brand tertentu.
- Product audience: Unisex.
- Price positioning: Campuran, menyesuaikan jenis produk.
- Store model: Single-vendor e-commerce.

---

## 2. Product Goals

### 2.1 Primary Goals

1. Membangun aplikasi e-commerce fashion dengan frontend dan backend yang terintegrasi.
2. Menyediakan pengalaman eksplorasi produk melalui tampilan visual yang berbeda berdasarkan kategori.
3. Mengimplementasikan fitur e-commerce inti, termasuk autentikasi, katalog, keranjang, checkout, pembayaran simulasi, dan manajemen pesanan.
4. Menyediakan dashboard admin untuk mengelola produk, stok, pesanan, pelanggan, dan konten homepage.
5. Mengimplementasikan backend menggunakan NestJS dengan arsitektur modular dan database relasional.
6. Menerapkan validasi, keamanan, dan automated testing sesuai kebutuhan tugas akhir.

### 2.2 Success Criteria

Proyek dianggap memenuhi tujuan apabila:

- Customer dapat melihat dan mencari produk.
- Customer dapat melihat detail produk dan variasinya.
- Customer dapat membuat akun dan melakukan autentikasi.
- Customer dapat menambahkan produk ke keranjang dan melakukan checkout.
- Sistem dapat menjalankan simulasi pembayaran.
- Sistem dapat mengelola stok dan masa reservasi pembayaran.
- Customer dapat melihat riwayat serta status pesanan.
- Customer dapat memberikan review setelah pesanan selesai dikirim.
- Admin dapat melakukan CRUD produk dan mengelola stok.
- Admin dapat mengelola pesanan dan konten homepage.
- Seluruh fitur utama memiliki pengujian yang sesuai.

---

## 3. User Roles and Permissions

VESTYLE memiliki dua jenis pengguna.

### 3.1 Guest

Guest adalah pengunjung yang belum login.

Hak akses:

- Melihat homepage.
- Melihat seluruh kategori produk.
- Melihat katalog produk.
- Melihat detail produk.
- Melihat Outfit Inspiration.
- Melihat detail outfit.
- Melihat rating dan review produk.
- Melakukan registrasi dan login.

Batasan:

- Tidak dapat menambahkan produk ke keranjang.
- Tidak dapat melakukan checkout.
- Tidak dapat memberikan review.
- Tidak dapat mengakses halaman akun.

### 3.2 Customer

Customer adalah pengguna yang sudah memiliki akun dan login.

Hak akses:

- Seluruh hak akses Guest.
- Mengelola profil.
- Mengubah password.
- Mengelola beberapa alamat pengiriman.
- Menambahkan dan menghapus produk dari keranjang.
- Mengubah kuantitas produk dalam keranjang.
- Melakukan checkout.
- Melakukan pembayaran simulasi.
- Melihat riwayat pesanan.
- Melihat status dan detail pesanan.
- Membatalkan pesanan sebelum pembayaran.
- Memberikan rating dan review setelah pesanan DELIVERED.

### 3.3 Admin

Admin merupakan pengelola utama toko VESTYLE.

Ketentuan:

- Hanya terdapat satu akun admin untuk MVP.
- Akun admin dibuat melalui database seeding.
- Tidak tersedia registrasi admin secara publik.
- Admin memiliki akses ke dashboard dan seluruh fitur pengelolaan toko.

Hak akses:

- Mengelola produk.
- Melihat referensi kategori dan subkategori (read-only; dikelola melalui seed database).
- Mengelola outfit collections.
- Mengelola pesanan dan persetujuan refund.
- Mengelola stok.
- Melihat data pelanggan.
- Melihat, menghapus, dan membalas review (maksimal 1 balasan per review).
- Melihat analytics.
- Mengubah konfigurasi dasar toko (Store Settings & flat shipping rate).

---

## 4. Product Scope

### 4.1 In Scope

Fitur yang termasuk dalam MVP:

1. Homepage editorial dengan Liquid Blob Masking.
2. Navigasi kategori.
3. Halaman kategori dengan display visual khas.
4. Product catalog.
5. Product detail.
6. Outfit Inspiration dan Outfit Detail.
7. Authentication dan authorization.
8. Customer profile.
9. Multiple shipping addresses.
10. Shopping cart.
11. Checkout.
12. Simulated payment.
13. Order management.
14. Inventory management.
15. Product review dan rating.
16. Admin dashboard.
17. Homepage content management.
18. Analytics.
19. Email notification.
20. Automated testing.

### 4.2 Out of Scope

Fitur berikut tidak termasuk MVP:

- Virtual try-on menggunakan karakter 3D.
- Integrasi Blender dan Three.js untuk penggantian pakaian.
- Augmented Reality (AR).
- AI outfit recommendation.
- AI chatbot.
- Payment gateway sungguhan.
- Integrasi API kurir.
- Marketplace multi-vendor.
- Seller registration.
- Voucher dan coupon.
- Flash sale.
- Campaign management yang kompleks.
- Sistem refund melalui payment gateway sungguhan.
- Live chat.
- Loyalty points.

---

## 5. Homepage Requirements

Homepage merupakan halaman utama dan identitas visual VESTYLE.

### 5.1 Homepage Structure

Urutan section homepage:

1. Hero Section — Liquid Blob Masking.
2. Category Navigation.
3. Trending Now.
4. New Arrivals.
5. Best Sellers.
6. All Products.

Tidak ada display hanger, shoe gallery, atau outfit carousel kategori di homepage. Display visual khas kategori ditempatkan pada halaman kategori masing-masing.

### 5.2 Hero Section

Hero menggunakan efek Liquid Blob Masking atau Cursor Reveal.

Konsep:

- Gambar pertama menampilkan seorang model dengan Outfit A.
- Gambar kedua menampilkan model yang sama dengan Outfit B.
- Ketika kursor bergerak di area hero, bagian gambar kedua muncul melalui mask berbentuk blob.
- Area reveal mengikuti pergerakan kursor.
- Ketika kursor keluar, tampilan kembali ke gambar awal.

Ketentuan:

- Kedua gambar harus memiliki model dan komposisi visual yang konsisten.
- Gambar diunggah dan dikelola oleh admin.
- Efek masking diimplementasikan pada frontend.
- Hero menyediakan headline, subheadline, dan CTA.
- CTA dapat mengarahkan pengguna ke katalog atau outfit terkait.
- Pada perangkat touchscreen, interaksi hover diganti dengan interaksi tap atau tombol reveal.

Tidak menggunakan karakter 3D dinamis.

### 5.3 Category Navigation

Kategori utama:

- Tops.
- Bottoms.
- Shoes.
- Accessories.
- Outfits.

Perilaku:

- Setiap kategori mengarahkan pengguna ke halaman kategori tersendiri.
- Navigasi kategori dapat diakses dari homepage.
- Kategori dapat diakses melalui navigasi utama website.

### 5.4 Trending Now

Menampilkan produk pilihan admin.

Ketentuan:

- Admin menentukan produk yang ditampilkan.
- Admin dapat mengubah produk pilihan.
- Produk memiliki foto, nama, dan harga.
- Produk dapat dibuka ke Product Detail.

### 5.5 New Arrivals

Menampilkan produk yang baru ditambahkan.

Ketentuan:

- Data diambil otomatis berdasarkan waktu produk dibuat atau dipublikasikan.
- Admin tidak perlu memilih produk satu per satu.
- Produk terbaru yang aktif dan tersedia dapat ditampilkan.

### 5.6 Best Sellers

Menampilkan produk dengan jumlah penjualan tertinggi.

Ketentuan:

- Data dihitung berdasarkan transaksi yang berhasil diselesaikan.
- Pesanan yang dibatalkan atau belum berhasil dibayar tidak dihitung sebagai penjualan.
- Perhitungan menggunakan jumlah unit produk terjual.
- Produk ditampilkan berdasarkan ranking penjualan.

### 5.7 All Products

Menampilkan kumpulan produk VESTYLE.

Ketentuan:

- Menampilkan produk aktif.
- Setiap item menampilkan foto, nama, dan harga.
- Pengguna dapat membuka Product Detail.
- Pengguna dapat membuka katalog lengkap melalui halaman Shop.

### 5.8 Homepage Content Management

Admin dapat mengelola:

- Hero image utama.
- Hero reveal image.
- Hero headline.
- Hero subheadline.
- Hero CTA.
- Produk Trending Now.
- Outfit yang ditampilkan pada homepage jika digunakan sebagai konten pendukung.

New Arrivals dan Best Sellers dihitung otomatis oleh sistem.

---

## 6. Category and Product Catalog

### 6.1 Product Categories

Kategori produk:

| Category    | Product Examples                          | Display Concept                                                    |
| ----------- | ----------------------------------------- | ------------------------------------------------------------------ |
| Tops        | T-shirt, shirt, cardigan, sweater, jacket | Pakaian digantung pada hanger atau clothing rail                   |
| Bottoms     | Trousers, jeans, shorts, skirt            | Celana atau rok digantung pada hanger khusus                       |
| Shoes       | Sneakers, loafers, boots, sandals         | Sepatu ditampilkan dalam curved gallery atau carousel              |
| Accessories | Hats, caps, glasses, bags                 | Topi dan kacamata ditampilkan pada mannequin head atau display rak |
| Outfits     | Complete outfit combinations              | Model editorial mengenakan outfit lengkap dalam carousel           |

Display tersebut merupakan pendekatan visual frontend, bukan simulasi fisik toko atau objek 3D.

### 6.2 Category Page

Setiap kategori memiliki halaman tersendiri.

Ketentuan:

- Menampilkan judul dan deskripsi kategori.
- Menampilkan display visual sesuai kategori.
- Menampilkan produk dalam kategori tersebut.
- Menyediakan navigasi ke detail produk.
- Menyediakan pencarian dan filter produk.
- Memiliki tampilan responsive.

Konsep display:

- Tops: hanger atau clothing rail horizontal yang dapat digeser.
- Bottoms: hanger khusus atau display vertikal.
- Shoes: susunan sepatu berbentuk setengah lingkaran atau carousel.
- Accessories: display kepala manekin dan rak aksesori.
- Outfits: carousel foto model editorial.

Implementasi display dapat menggunakan komponen React dan carousel. Tidak membutuhkan Blender atau model 3D.

### 6.3 Product Attributes

Atribut produk:

| Attribute   | Description                    |
| ----------- | ------------------------------ |
| Product ID  | Identitas produk               |
| Name        | Nama produk                    |
| Description | Deskripsi produk               |
| Price       | Harga produk                   |
| Category    | Kategori produk                |
| Images      | Foto produk                    |
| Colors      | Variasi warna jika tersedia    |
| Sizes       | Variasi ukuran jika tersedia   |
| Stock       | Stok produk atau setiap varian |
| Status      | Status publikasi produk        |

Produk tidak diwajibkan memiliki ukuran dan warna.

### 6.4 Product Variants

Ketentuan:

- Variasi ukuran bersifat opsional.
- Variasi warna bersifat opsional.
- Setiap kombinasi varian memiliki stok tersendiri jika produk menggunakan varian.
- Produk tanpa variasi menggunakan satu default variant.
- Sistem harus memastikan varian yang dipilih tersedia sebelum checkout.

Contoh:

Produk T-shirt memiliki:

- Black / M: 10 unit.
- Black / L: 8 unit.
- White / M: 12 unit.
- White / L: 5 unit.

Produk kacamata dapat menggunakan default variant tanpa ukuran dan warna.

### 6.5 Product Search and Filter

Fitur katalog:

- Search berdasarkan nama produk.
- Filter kategori.
- Filter harga.
- Filter warna jika tersedia.
- Filter ukuran jika tersedia.
- Filter ketersediaan stok.
- Sorting berdasarkan harga atau produk terbaru.
- Pagination.

### 6.6 Product Detail

Informasi:

- Foto produk.
- Nama produk.
- Deskripsi.
- Harga.
- Kategori.
- Pilihan warna jika tersedia.
- Pilihan ukuran jika tersedia.
- Ketersediaan stok.
- Jumlah produk.
- Tombol Add to Cart.
- Rating dan review.
- Produk terkait jika tersedia.

---

## 7. Outfit Inspiration

### 7.1 Overview

Outfit Inspiration menampilkan kombinasi pakaian yang sudah disusun dalam satu look.

Outfit ditampilkan menggunakan foto model editorial, bukan karakter 3D yang mengganti pakaian secara real-time.

### 7.2 Outfit Attributes

Setiap outfit memiliki:

- Outfit ID.
- Outfit name.
- Outfit description.
- Outfit image.
- Model gender presentation: Men atau Women.
- Daftar produk penyusun outfit.
- Total harga outfit.
- Publication status.

### 7.3 Outfit Listing

Outfit ditampilkan dalam carousel.

Fitur:

- Menggeser outfit ke kiri dan kanan.
- Membuka Outfit Detail.
- Filter berdasarkan Men dan Women.
- Menampilkan nama dan gambar outfit.
- Menampilkan total harga jika tersedia.

Filter Men/Women menunjukkan tampilan model atau inspirasi outfit, bukan batasan gender pemakaian produk.

### 7.4 Outfit Detail

Informasi:

- Foto model dengan outfit lengkap.
- Nama outfit.
- Deskripsi.
- Produk yang menyusun outfit.
- Harga setiap produk.
- Total harga outfit.
- Ketersediaan produk.
- Tombol melihat Product Detail.
- Tombol Add Selected Item to Cart.
- Tombol Shop This Look.

### 7.5 Shop This Look

Perilaku:

- Customer dapat memilih satu atau beberapa produk dari outfit.
- Customer dapat menambahkan seluruh produk outfit ke cart.
- Produk yang tidak tersedia tidak dapat ditambahkan.
- Sistem memberikan informasi apabila ada produk yang tidak tersedia.
- Harga dan stok tetap divalidasi ketika checkout.

Outfit merupakan kombinasi editorial dari produk katalog, bukan produk fisik terpisah yang memiliki stok sendiri. Total harga outfit dihitung dinamis dari akumulasi harga produk aktif penyusunnya tanpa diskon paket/bundle.

---

## 8. Authentication and Account Management

### 8.1 Registration

Customer dapat membuat akun dengan informasi:

- Full name.
- Email.
- Password.
- Password confirmation.

Validasi:

- Email harus valid.
- Email harus unik.
- Password harus memenuhi ketentuan keamanan.
- Password disimpan dalam bentuk hash.

### 8.2 Login

- Customer login menggunakan email dan password.
- Sistem menghasilkan token autentikasi.
- Endpoint yang dilindungi harus memeriksa autentikasi dan authorization.
- Admin memiliki akses khusus.

### 8.3 Authentication Security

- Password hashing menggunakan bcrypt atau Argon2.
- JWT access token.
- Refresh token jika diterapkan.
- RBAC untuk memisahkan Customer dan Admin.
- Protected endpoints.
- Validasi request.
- Penanganan HTTP 401 dan 403.
- CORS configuration.

### 8.4 Customer Profile

Customer dapat:

- Melihat profil.
- Mengubah nama.
- Mengubah informasi profil.
- Mengubah password.

### 8.5 Shipping Addresses

Customer dapat:

- Menambahkan alamat.
- Mengedit alamat.
- Menghapus alamat.
- Menyimpan beberapa alamat.
- Menentukan alamat default.
- Memilih alamat saat checkout.

Alamat yang digunakan dalam pesanan harus disimpan sebagai snapshot agar perubahan alamat profil tidak mengubah data pesanan lama.

---

## 9. Shopping Cart

### 9.1 Overview

Cart hanya dapat digunakan oleh customer yang sudah login.

Guest dapat melihat produk, tetapi harus login sebelum menambahkan produk ke cart.

### 9.2 Cart Features

- Add to Cart.
- Remove from Cart.
- Update quantity.
- Melihat harga produk.
- Melihat subtotal.
- Melihat varian yang dipilih.
- Melihat informasi stok.

### 9.3 Cart Validation

Sistem harus:

- Memastikan produk masih aktif.
- Memastikan varian masih tersedia.
- Memvalidasi kuantitas.
- Menampilkan perubahan harga jika terjadi perubahan.
- Memeriksa kembali stok saat checkout.

Cart tidak menjadi sumber kebenaran harga atau stok. Backend harus melakukan validasi ulang.

---

## 10. Checkout and Payment

### 10.1 Checkout Requirements

Customer dapat melakukan checkout jika:

- Sudah login.
- Cart memiliki minimal satu item.
- Produk masih aktif.
- Varian masih tersedia.
- Stok mencukupi.
- Alamat pengiriman valid.

### 10.2 Checkout Process

1. Customer membuka cart.
2. Customer memilih produk yang akan dibeli.
3. Customer memilih alamat pengiriman.
4. Sistem menghitung ulang harga produk.
5. Sistem menghitung subtotal.
6. Sistem menghitung ongkir.
7. Sistem menghitung total pembayaran.
8. Customer memilih metode pembayaran.
9. Customer mengonfirmasi checkout.
10. Backend memvalidasi stok dan harga.
11. Sistem membuat order dan order items.
12. Sistem menahan stok sementara.
13. Sistem membuat payment record dengan status UNPAID.
14. Sistem menetapkan waktu kedaluwarsa pembayaran satu jam.
15. Cart diperbarui setelah checkout berhasil.

### 10.3 Shipping Cost

Biaya pengiriman awal:

**Rp15.000 per pesanan.**

Ketentuan:

- Flat rate untuk seluruh pesanan.
- Dapat diubah melalui Store Settings oleh admin.
- Nilai ongkir yang digunakan disimpan pada order.
- Perubahan ongkir tidak mengubah pesanan yang sudah dibuat.

### 10.4 Payment Methods

Metode pembayaran simulasi:

- Bank Transfer.
- E-Wallet.

Tidak menggunakan payment gateway sungguhan.

### 10.5 Payment Simulation

Alur:

1. Customer memilih metode pembayaran.
2. Sistem menampilkan ringkasan pembayaran.
3. Customer menekan tombol Bayar Sekarang.
4. Sistem mensimulasikan pembayaran berhasil.
5. Payment status berubah menjadi PAID.
6. Order status berubah menjadi PROCESSING.
7. Sistem mengirim email konfirmasi pembayaran.

Pembayaran tidak melibatkan transaksi keuangan nyata.

### 10.6 Payment Expiration

Ketentuan:

- Batas waktu pembayaran adalah satu jam sejak checkout berhasil dibuat.
- Selama periode tersebut, stok berada dalam status reserved.
- Jika pembayaran berhasil sebelum batas waktu, reservasi dikonfirmasi.
- Jika waktu pembayaran habis, order dibatalkan karena expired.
- Payment status berubah menjadi EXPIRED.
- Stok yang ditahan dikembalikan.
- Cart dapat digunakan kembali untuk membuat pesanan baru.

Backend harus melakukan pemeriksaan waktu kedaluwarsa. Penggunaan timer frontend saja tidak cukup.

### 10.7 Payment and Order Status

Payment status:

| Status   | Description                                 |
| -------- | ------------------------------------------- |
| UNPAID   | Pesanan menunggu pembayaran                 |
| PAID     | Pembayaran simulasi berhasil                |
| EXPIRED  | Batas waktu pembayaran habis                |
| REFUNDED | Pembayaran telah disimulasikan dikembalikan |

Order status:

| Status     | Description                              |
| ---------- | ---------------------------------------- |
| PENDING    | Pesanan dibuat dan menunggu pembayaran   |
| PROCESSING | Pembayaran berhasil dan pesanan diproses |
| SHIPPED    | Pesanan telah dikirim                    |
| DELIVERED  | Pesanan telah diterima                   |
| CANCELLED  | Pesanan dibatalkan                       |

Payment status dan order status merupakan dua informasi berbeda.

### 10.8 Transaction Integrity

Checkout harus dijalankan menggunakan database transaction.

Operasi yang harus konsisten:

- Validasi harga.
- Validasi stok.
- Pembuatan order.
- Pembuatan order items.
- Reservasi atau pengurangan stok tersedia.
- Pembuatan payment record.

Jika salah satu operasi gagal, perubahan transaksi harus dibatalkan.

---

## 11. Order Management

### 11.1 Customer Order Features

Customer dapat:

- Melihat daftar pesanan.
- Melihat detail pesanan.
- Melihat produk dan varian yang dibeli.
- Melihat total pembayaran.
- Melihat alamat pengiriman.
- Melihat status pesanan.
- Melihat status pembayaran.
- Membatalkan pesanan sebelum pembayaran.

Customer tidak dapat membatalkan pesanan yang sudah dibayar.

### 11.2 Admin Order Features

Admin dapat:

- Melihat seluruh pesanan.
- Melihat detail pesanan.
- Memfilter pesanan berdasarkan status.
- Memperbarui status pesanan.
- Membatalkan pesanan sebelum pengiriman.

Transisi normal:

PENDING → PROCESSING → SHIPPED → DELIVERED

Pesanan juga dapat berakhir dengan CANCELLED.

### 11.3 Admin Cancellation

Admin dapat membatalkan pesanan sebelum status SHIPPED.

Jika pesanan sudah dibayar:

- Order status berubah menjadi CANCELLED.
- Payment status berubah menjadi REFUNDED.
- Sistem mensimulasikan refund.
- Stok dikembalikan.
- Customer menerima notifikasi pembatalan.

Refund tidak dikirim ke rekening atau e-wallet sungguhan.

### 11.4 Stock Restoration

Stok hanya boleh dikembalikan satu kali untuk satu proses pembatalan atau kedaluwarsa.

Sistem harus mencegah pengembalian stok ganda akibat pemrosesan ulang request atau scheduled task.

---

## 12. Inventory Management

Admin dapat:

- Melihat daftar produk.
- Melihat stok setiap varian.
- Mengubah stok.
- Melihat produk yang stoknya rendah.
- Melihat produk yang habis.
- Memperbarui informasi varian.

Stok harus dikelola pada tingkat varian jika produk memiliki variasi.

### 12.1 Stock Reservation

Sistem menggunakan mekanisme reservasi stok ketika checkout berhasil dibuat.

Konsep:

- Available stock: stok yang dapat dibeli.
- Reserved stock: stok yang sedang ditahan oleh pesanan yang belum dibayar.
- Confirmed sale: reservasi yang dikonfirmasi setelah pembayaran berhasil.

Sistem harus memastikan tidak ada dua checkout yang mengambil stok tersedia yang sama secara bersamaan.

---

## 13. Product Reviews and Ratings

### 13.1 Customer Review

Customer hanya dapat memberikan review jika pesanan sudah berstatus DELIVERED.

Ketentuan:

- Satu review per produk untuk setiap item pembelian yang memenuhi syarat.
- Customer hanya dapat memberikan review terhadap produk yang benar-benar dibeli.
- Review memiliki rating.
- Review memiliki komentar.
- Review terhubung dengan customer dan produk.

### 13.2 Review Moderation

Admin dapat:

- Melihat review.
- Melihat rating.
- Menyembunyikan atau menghapus review yang tidak sesuai.
- Memoderasi konten review.

### 13.3 Product Rating

Rating produk dihitung berdasarkan review yang dipublikasikan.

Review yang disembunyikan tidak ikut dihitung dalam rating publik.

---

## 14. Admin Dashboard

### 14.1 Dashboard Overview

Menampilkan ringkasan toko:

- Total Revenue.
- Total Orders.
- Total Products Sold.
- Best Selling Products.
- Sales by Category.
- Monthly Revenue Chart.
- Customer Growth.

Revenue dihitung berdasarkan pesanan yang sudah DELIVERED dan pembayaran berstatus PAID, dikurangi refund simulasi yang terkait.

### 14.2 Product Management

Fitur:

- Create Product.
- Read Product.
- Update Product.
- Delete Product atau menonaktifkan produk.
- Upload Product Images.
- Mengelola kategori.
- Mengelola varian.
- Mengelola harga.
- Mengelola stok.
- Mengatur status publikasi.

### 14.3 Category Reference (Read-Only)

Sesuai kesepakatan ruang lingkup MVP pada `USER_STORIES.md`, kategori utama (`Men`, `Women`) dan subkategori (`Tops`, `Bottoms`, `Shoes`, `Accessories`) disediakan melalui seed database/migrasi. Admin dapat melihat daftar kategori dan jumlah produk terkait, namun tidak tersedia fitur CRUD kategori/subkategori di panel Admin.

### 14.4 Outfit Collection Management

Admin dapat:

- Membuat outfit.
- Mengubah outfit.
- Menghapus outfit.
- Mengunggah 1 foto cover editorial model.
- Mengisi nama dan deskripsi singkat outfit.
- Menentukan tag gender `Men`/`Women`.
- Menghubungkan maksimal 4 produk ke outfit dan mengatur urutannya.
- Mengatur status publikasi (`DRAFT`, `ACTIVE`, `ARCHIVED`).
- Total harga outfit dihitung dinamis dari akumulasi harga produk aktif tanpa diskon bundle.

### 14.5 Homepage Content (Developer-Managed pada MVP)

Pada versi MVP, layout dan aset visual Hero (*Liquid Blob Masking*) dikendalikan di level kode/aset aplikasi oleh developer. Section dinamis seperti `Popular Outfits` dan `All Products` mengambil data langsung dari katalog dan koleksi outfit aktif di backend.

### 14.6 Order Management

Admin dapat:

- Melihat pesanan.
- Melihat detail transaksi.
- Memperbarui status pesanan.
- Membatalkan pesanan sebelum pengiriman.
- Melihat status pembayaran.
- Memproses simulasi refund.

### 14.7 Customer Management

Admin dapat:

- Melihat daftar customer.
- Melihat informasi dasar customer.
- Melihat riwayat pesanan customer.

### 14.8 Review Management

Admin dapat melihat, menyembunyikan, atau menghapus review.

### 14.9 Store Settings

Admin dapat mengatur:

- Biaya pengiriman flat rate.
- Informasi dasar toko.
- Pengaturan terkait email jika diperlukan.

---

## 15. Email Notifications

Sistem menyediakan notifikasi email.

### 15.1 Customer Notifications

| Event              | Notification          |
| ------------------ | --------------------- |
| Order created      | Order confirmation    |
| Payment successful | Payment confirmation  |
| Order shipped      | Shipping notification |
| Order delivered    | Delivery notification |

### 15.2 Admin Notifications

| Event     | Notification           |
| --------- | ---------------------- |
| Low stock | Low stock notification |

Email dikirim menggunakan SMTP.

Untuk development, gunakan SMTP sandbox.

Kegagalan pengiriman email tidak boleh membatalkan transaksi utama atau mengubah hasil checkout.

---

## 16. Technology Stack

### 16.1 Frontend

| Technology     | Purpose                            |
| -------------- | ---------------------------------- |
| React          | UI framework                       |
| TypeScript     | Static typing                      |
| Vite           | Development server dan build tool  |
| Tailwind CSS   | Styling                            |
| React Router   | Routing                            |
| TanStack Query | Server state dan API data fetching |
| Framer Motion  | UI animation                       |
| Embla Carousel | Product dan outfit carousel        |
| Recharts       | Analytics charts                   |

Liquid Blob Masking menggunakan CSS mask dan SVG filters. Tidak membutuhkan Three.js.

### 16.2 Backend

| Technology         | Purpose                      |
| ------------------ | ---------------------------- |
| NestJS             | Backend framework            |
| TypeScript         | Backend programming language |
| Prisma             | ORM                          |
| PostgreSQL         | Relational database          |
| JWT                | Authentication               |
| bcrypt atau Argon2 | Password hashing             |
| class-validator    | Request validation           |
| Multer             | File upload                  |
| Nodemailer         | Email notification           |
| Swagger / OpenAPI  | API documentation            |

### 16.3 Testing

| Technology      | Purpose                  |
| --------------- | ------------------------ |
| Jest            | Unit testing             |
| Supertest       | HTTP integration testing |
| @nestjs/testing | NestJS testing utilities |

Target backend test coverage minimal 70%, serta minimal satu E2E test dengan HTTP lifecycle nyata.

---

## 17. System Architecture

VESTYLE menggunakan pendekatan **Modular Monolith** dengan frontend dan backend terpisah.

### 17.1 High-Level Architecture

Frontend React berkomunikasi dengan backend NestJS melalui REST API.

Backend memproses business logic dan mengakses PostgreSQL melalui Prisma.

File gambar diunggah melalui backend dan disimpan pada persistent storage.

### 17.2 Backend Module Proposal

- AuthModule.
- UsersModule.
- ProductsModule.
- CategoriesModule.
- VariantsModule.
- CartModule.
- CheckoutModule.
- PaymentsModule.
- OrdersModule.
- InventoryModule.
- AddressesModule.
- OutfitsModule.
- ReviewsModule.
- HomepageModule.
- AnalyticsModule.
- UploadsModule.
- NotificationsModule.
- SettingsModule.

Pembagian final modul dapat disesuaikan berdasarkan relasi domain ketika implementasi dimulai.

### 17.3 Data Flow

Contoh alur pembelian:

1. Customer melakukan aksi pada frontend.
2. Frontend mengirim request ke REST API.
3. Controller menerima request.
4. DTO melakukan validasi input.
5. Service menjalankan business logic.
6. Prisma mengakses PostgreSQL.
7. Backend mengembalikan response.
8. Frontend memperbarui tampilan.

---

## 18. File and Image Management

### 18.1 Product Images

- Gambar diunggah melalui admin.
- File disimpan di backend.
- Database menyimpan metadata atau path gambar.
- Produk dapat memiliki beberapa gambar.
- File harus divalidasi berdasarkan tipe dan ukuran.
- File yang tidak valid harus ditolak.

### 18.2 Hero and Outfit Images

Gambar hero, reveal, kategori, dan outfit dikelola melalui admin.

### 18.3 Storage

Development:

`apps/backend/uploads/`

Deployment:

Menggunakan persistent disk atau volume.

Penyimpanan lokal tanpa persistent volume tidak boleh digunakan untuk deployment karena file dapat hilang ketika server direstart atau redeploy.

---

## 19. Security Requirements

Sistem harus menerapkan:

1. Password hashing.
2. JWT authentication.
3. Role-based access control.
4. Protected endpoints.
5. Request validation.
6. File upload validation.
7. Input sanitization sesuai konteks.
8. CORS configuration.
9. Secure environment variables.
10. Error handling yang konsisten.
11. Validasi kepemilikan resource customer.
12. Validasi ulang harga dan stok pada checkout.
13. Database transaction untuk operasi penting.

Secret, password, dan credential tidak boleh ditulis langsung di source code atau committed ke repository.

---

## 20. Non-Functional Requirements

### 20.1 Performance

- Gambar harus dioptimalkan.
- Hindari memuat seluruh gambar resolusi tinggi secara langsung.
- Gunakan lazy loading untuk gambar di luar viewport.
- Carousel tidak boleh menyebabkan layout shift yang mengganggu.
- Hero animation harus tetap responsif.

### 20.2 Responsive Design

Website harus mendukung:

- Desktop.
- Tablet.
- Mobile.

Liquid Blob Masking harus memiliki alternatif interaksi untuk perangkat touchscreen.

### 20.3 Maintainability

- Kode frontend dan backend harus modular.
- Gunakan TypeScript.
- Hindari business logic di dalam UI component.
- Hindari duplikasi business logic.
- Gunakan DTO dan service pada backend.
- Pisahkan configuration dan environment variables.

### 20.4 Reliability

- Checkout harus konsisten.
- Stok tidak boleh negatif.
- Stok tidak boleh dikembalikan dua kali.
- Email failure tidak boleh menggagalkan transaksi.
- Pembayaran kedaluwarsa harus diproses dengan benar.

---

## 21. Testing Requirements

### 21.1 Unit Testing

Prioritas:

- Authentication service.
- Product service.
- Cart service.
- Checkout service.
- Payment service.
- Inventory service.
- Order service.
- Review service.

### 21.2 Integration Testing

Pengujian meliputi:

- Authentication.
- Authorization.
- Product CRUD.
- Product image upload.
- Search, filter, pagination.
- Cart operations.
- Checkout.
- Stock reservation.
- Payment simulation.
- Payment expiration.
- Order cancellation.
- Review validation.
- Error handling.

### 21.3 End-to-End Testing

Minimal satu E2E test menggunakan HTTP lifecycle nyata.

Contoh alur:

1. Customer melakukan login.
2. Customer melihat produk.
3. Customer menambahkan produk ke cart.
4. Customer melakukan checkout.
5. Sistem menahan stok.
6. Customer menyelesaikan pembayaran simulasi.
7. Order berubah menjadi PROCESSING.
8. Admin memperbarui status menjadi SHIPPED.
9. Admin memperbarui status menjadi DELIVERED.
10. Customer memberikan review.

### 21.4 Coverage

Target backend test coverage minimal 70%.

Fokus utama pada critical business logic dan API.

---

## 22. MVP Data Scope

Data awal untuk demonstrasi:

- 20–30 produk dummy.
- Belasan outfit collections.
- Beberapa kategori utama.
- Satu akun admin.
- Beberapa akun customer untuk pengujian.
- Data transaksi untuk menguji analytics.

Data produk harus memiliki relasi yang konsisten antara produk, kategori, varian, stok, dan outfit.

---

## 23. Deployment Requirements

Arsitektur deployment:

- Frontend: static hosting.
- Backend: Node.js hosting dengan persistent storage.
- Database: managed PostgreSQL.
- File upload: persistent disk atau volume.
- Configuration: environment variables.

Tidak diwajibkan menggunakan Docker, Redis, Kubernetes, atau microservices pada MVP.

---

## 24. Business Rules Summary

| ID    | Business Rule                                                                        |
| ----- | ------------------------------------------------------------------------------------ |
| BR-01 | Hanya customer yang login dapat menggunakan cart                                     |
| BR-02 | Guest dapat melihat katalog dan detail produk                                        |
| BR-03 | Checkout membutuhkan autentikasi                                                     |
| BR-04 | Harga dan stok divalidasi ulang oleh backend                                         |
| BR-05 | Stok ditahan ketika checkout berhasil dibuat                                         |
| BR-06 | Masa reservasi pembayaran adalah satu jam                                            |
| BR-07 | Pembayaran simulasi berhasil ketika customer menekan Bayar Sekarang                  |
| BR-08 | Pembayaran kedaluwarsa menyebabkan order CANCELLED dan stok dikembalikan             |
| BR-09 | Pembayaran berhasil mengubah order menjadi PROCESSING                                |
| BR-10 | Customer hanya dapat membatalkan pesanan sebelum pembayaran                          |
| BR-11 | Admin dapat membatalkan pesanan sebelum SHIPPED                                      |
| BR-12 | Pembatalan pesanan yang sudah dibayar menghasilkan simulasi refund                   |
| BR-13 | Stok hanya boleh dikembalikan satu kali                                              |
| BR-14 | Customer hanya dapat review produk dari pesanan DELIVERED                            |
| BR-15 | Satu review diperbolehkan per produk pada setiap item pembelian yang memenuhi syarat |
| BR-16 | Best Sellers dihitung dari transaksi berhasil diselesaikan                           |
| BR-17 | Trending Now dipilih secara manual oleh admin                                        |
| BR-18 | New Arrivals dihitung otomatis                                                       |
| BR-19 | Ongkir default adalah Rp15.000 per pesanan                                           |
| BR-20 | Order menyimpan snapshot alamat dan harga transaksi                                  |
| BR-21 | Revenue menghitung pesanan DELIVERED dan PAID, dikurangi simulasi refund             |

---

## 25. Development Principles

Pengembangan VESTYLE mengikuti pendekatan Spec-Driven Development dan AI-Assisted Coding.

Prinsip:

1. Dokumentasi menjadi acuan utama implementasi.
2. Implementasi dilakukan per fitur, bukan seluruh aplikasi sekaligus.
3. Setiap fitur memiliki acceptance criteria.
4. AI coding agent harus memahami dokumentasi sebelum mengubah kode.
5. Tidak boleh menambahkan dependency tanpa alasan yang jelas.
6. Business logic harus berada di backend.
7. Frontend tidak boleh menjadi sumber kebenaran harga, stok, dan status transaksi.
8. Setiap fitur penting harus memiliki test.
9. Perubahan business rules harus diikuti pembaruan dokumentasi.
10. Developer harus memahami kode yang dihasilkan AI dan mampu menjelaskan alur implementasinya.

---

## 26. Definition of Done

MVP VESTYLE dianggap selesai apabila:

- [ ] Homepage dan Liquid Blob Masking berfungsi.
- [ ] Navigasi kategori berfungsi.
- [ ] Seluruh halaman kategori tersedia.
- [ ] Product catalog dan Product Detail tersedia.
- [ ] Outfit Inspiration dan Outfit Detail tersedia.
- [ ] Registration dan login berfungsi.
- [ ] Customer profile dan addresses tersedia.
- [ ] Shopping cart berfungsi.
- [ ] Checkout berfungsi.
- [ ] Stock reservation berfungsi.
- [ ] Payment simulation berfungsi.
- [ ] Payment expiration satu jam berfungsi.
- [ ] Order management berfungsi.
- [ ] Admin dashboard tersedia.
- [ ] Product dan inventory management berfungsi.
- [ ] Outfit management & review moderation berfungsi.
- [ ] Review dan rating berfungsi.
- [ ] Email notifications berfungsi.
- [ ] Backend coverage mencapai minimal 70%.
- [ ] Minimal satu E2E test berhasil.
- [ ] Website responsive.
- [ ] Source code dan dokumentasi tersedia.
- [ ] Developer mampu menjelaskan implementasi dan business logic.

---

## 27. Final Scope Statement

VESTYLE adalah single-vendor fashion e-commerce dengan identitas visual editorial yang menggabungkan Korean Minimalist dan Streetwear.

Fokus utama proyek adalah pengalaman eksplorasi produk melalui homepage Liquid Blob Masking, category-specific visual displays, serta Outfit Inspiration berbasis foto editorial.

Sistem e-commerce mencakup autentikasi, katalog, variasi produk, keranjang, checkout, simulasi pembayaran, reservasi stok, manajemen pesanan, review, dan dashboard admin.

VESTYLE tidak menggunakan virtual try-on 3D, AI recommendation, payment gateway sungguhan, maupun integrasi API kurir pada MVP.

**PRD ini menjadi acuan utama bagi seluruh dokumen teknis dan proses implementasi VESTYLE.**
