// Laporan Final Project Pemrograman Framework — VESTYLE
// Format: Laporan akademik polos (Times New Roman 12pt, hitam putih, tanpa ornamen warna)

#set document(
  title: "Laporan Final Project Pemrograman Framework — VESTYLE",
  author: "Mahendra Agung Darmawan",
)

#set page(
  paper: "a4",
  margin: (top: 2.5cm, bottom: 2.5cm, left: 3cm, right: 2.5cm),
  numbering: none,
)

#set text(
  font: "Times New Roman",
  size: 12pt,
  fill: black,
  lang: "id",
)

#set par(
  justify: true,
  leading: 0.9em,
  spacing: 1.1em,
)

#set heading(numbering: "1.1")

#show heading: set text(
  font: "Times New Roman",
  fill: black,
  weight: "bold",
)

#show heading.where(level: 1): it => {
  pagebreak(weak: true)
  v(0.2cm)
  align(center)[
    #if it.numbering != none [
      #text(size: 14pt, weight: "bold")[BAB #counter(heading).display(). #upper(it.body)]
    ] else [
      #text(size: 14pt, weight: "bold")[#upper(it.body)]
    ]
  ]
  v(0.4cm)
}

#show heading.where(level: 2): it => {
  v(0.32cm)
  block(breakable: false, text(size: 12pt, weight: "bold")[#counter(heading).display() #it.body])
  v(0.08cm)
}

#show heading.where(level: 3): it => {
  v(0.22cm)
  block(breakable: false, text(size: 12pt, weight: "bold")[#counter(heading).display() #it.body])
  v(0.05cm)
}

// Polos tanpa latar warna untuk kode/URL/path
#show raw: set text(
  font: "Courier New",
  size: 9.5pt,
  fill: black,
)

#show link: set text(fill: black)

// Tabel rapi, boleh terpotong antar halaman dengan header berulang, dan teks sel rata kiri (tidak stretched)
#show figure: set block(breakable: true)
#show table: set par(justify: false, leading: 0.72em)
#show table: set text(font: "Times New Roman", size: 10.5pt, fill: black)
#show table: it => {
  show raw: set text(font: "Courier New", size: 8.5pt, fill: black)
  it
}
#show table.cell: set block(breakable: false)

#set table(
  stroke: 0.5pt + black,
  fill: none,
  inset: (x: 6pt, y: 5pt),
)

#set figure.caption(separator: ". ")
#show figure.caption: set text(font: "Times New Roman", size: 10.5pt, fill: black)

// ============================================================
// HALAMAN SAMPUL
// ============================================================

#align(center)[
  #v(0.8cm)
  #text(size: 14pt, weight: "bold")[LAPORAN FINAL PROJECT]
  #v(0.25cm)
  #text(size: 13pt, weight: "bold")[MATA KULIAH PEMROGRAMAN FRAMEWORK]

  #v(2.0cm)
  #text(size: 16pt, weight: "bold")[
    VESTYLE: PENGEMBANGAN APLIKASI WEB\
    E-COMMERCE FASHION BERBASIS REACT, NESTJS,\
    DAN POSTGRESQL
  ]

  #v(2.4cm)
  #text(size: 12pt)[Disusun oleh:]
  #v(0.3cm)
  #text(size: 12pt, weight: "bold")[Mahendra Agung Darmawan]
  #v(0.15cm)
  #text(size: 12pt)[NRP: 5025241032]

  #v(2.0cm)
  #text(size: 12pt)[Dosen Pengampu:]
  #v(0.25cm)
  #text(size: 12pt, weight: "bold")[Moch. Nafkhan Alzamzami, S.T., M.T.]

  #v(2.2cm)
  #text(size: 12pt, weight: "bold")[
    DEPARTEMEN INFORMATIKA\
    FAKULTAS TEKNOLOGI ELEKTRO DAN INFORMATIKA CERDAS\
    INSTITUT TEKNOLOGI SEPULUH NOPEMBER\
    SURABAYA\
    2026
  ]
]

// ============================================================
// TAUTAN PENTING & DAFTAR ISI
// ============================================================

#pagebreak()
#set page(
  numbering: "1",
  number-align: center,
)
#counter(page).update(1)

#align(center)[
  #text(size: 13pt, weight: "bold")[TAUTAN PENTING PROYEK]
]
#v(0.2cm)
#table(
  columns: (30%, 70%),
  align: (left, left),
  table.header([*Tautan*], [*Alamat URL*]),
  [Website Live], [#link("https://vestyle.vercel.app")[`https://vestyle.vercel.app`]],
  [Video Demo Presentasi], [#link("https://youtu.be/p1xm-6PNvlk")[`https://youtu.be/p1xm-6PNvlk`]],
  [Video Demo (Alternatif Drive)], [#link("https://drive.google.com/file/d/18e8HW2FqXBigZdntc_R-vPbQjIULbLVg/view?usp=drivesdk")[`https://drive.google.com/file/d/18e8HW2FqXBigZdntc_R-vPbQjIULbLVg/view?usp=drivesdk`]],
  [Video Preview Web], [#link("https://youtu.be/yJoS2JZ5DXo")[`https://youtu.be/yJoS2JZ5DXo`]],
  [Repositori GitHub], [#link("https://github.com/HenMahen/vestyle")[`https://github.com/HenMahen/vestyle`]],
)
#v(0.8cm)

#align(center)[
  #text(size: 14pt, weight: "bold")[DAFTAR ISI]
]
#v(0.3cm)
#outline(
  title: none,
  indent: 1.5em,
  depth: 2,
)

// ============================================================
// BAB 1 — PENDAHULUAN
// ============================================================

= PENDAHULUAN

== Latar Belakang
Belanja pakaian secara daring sering terasa kurang menarik karena sebagian besar toko hanya menampilkan daftar foto kotak biasa. Pengguna juga kerap kesulitan membayangkan bagaimana atasan, bawahan, sepatu, dan aksesori terlihat ketika dipadukan menjadi satu gaya yang utuh.

Berdasarkan masalah tersebut, proyek akhir ini mengembangkan *VESTYLE*, yaitu aplikasi web *e-commerce* (toko belanja daring) di bidang fashion bergaya minimalis dan *streetwear* (gaya pakaian kasual modern) dengan model *single-vendor* (satu toko yang dikelola oleh satu pihak admin). Aplikasi ini tidak hanya melayani transaksi jual beli biasa, tetapi juga menghadirkan fitur *Try the Look* (halaman inspirasi satu set pakaian pada model) serta tampilan khusus per kategori, seperti rak gantung baju dan rak sepatu agar pengalaman melihat katalog terasa seperti mengunjungi butik secara langsung.

== Tujuan Pengembangan
Tujuan utama pembuatan aplikasi VESTYLE adalah sebagai berikut:
+ Memenuhi persyaratan tugas akhir mata kuliah Pemrograman Framework, yaitu membangun aplikasi web *full-stack* (mencakup sisi tampilan pengguna sekaligus sisi server dan basis data) dengan fitur autentikasi (proses verifikasi identitas saat login), otorisasi (pembatasan hak akses sesuai peran pengguna), *CRUD* (operasi tambah, baca, ubah, dan hapus data), pencarian dan filter, unggah berkas, notifikasi surel (*email*), serta pengujian otomatis sisi server.
+ Menerapkan arsitektur yang terpisah dan rapi antara *frontend* (bagian tampilan yang dibuka di browser pengguna), *backend* (bagian server yang mengolah logika dan aturan bisnis), dan *database* (basis data tempat penyimpanan informasi secara permanen).
+ Mengintegrasikan simulasi pembayaran menggunakan *Midtrans Sandbox* (layanan perantara pembayaran mode uji coba tanpa menggunakan uang sungguhan) dan pengiriman surel nyata melalui *Gmail SMTP* (protokol pengiriman surel resmi milik Google).

== Ruang Lingkup Aplikasi
Aplikasi VESTYLE dirancang untuk tiga jenis pengunjung:
+ *Guest* (pengunjung yang belum masuk akun): dapat melihat beranda, katalog produk, detail produk, pencarian, filter, dan halaman *Try the Look*.
+ *Customer* (pelanggan yang sudah mendaftar dan masuk akun): dapat mengelola *wishlist* (daftar barang favorit), *cart* (keranjang belanja), alamat pengiriman, membuat pesanan (*checkout*), membayar melalui Midtrans Sandbox, membatalkan pesanan atau mengajukan *refund* (pengembalian dana), serta menulis ulasan produk setelah pesanan diterima.
+ *Admin* (pengelola toko): masuk melalui halaman khusus untuk melihat ringkasan penjualan, mengelola produk dan stok, memproses status pesanan, menyetujui atau menolak *refund*, mengelola koleksi *Try the Look*, memoderasi ulasan, mengirim laporan ringkasan mingguan ke surel, serta mengatur ongkos kirim toko.

== Tautan dan Kredensial Akses untuk Demo
Tabel berikut memuat seluruh alamat situs web dan akun uji yang dapat langsung disalin saat melakukan demonstrasi maupun penilaian.

#figure(
  table(
    columns: (32%, 68%),
    align: (left, left),
    table.header([*Keperluan*], [*Alamat URL / Nilai Akses*]),
    [Website Live (Frontend)], [`https://vestyle.vercel.app`],
    [API Server Live (Backend)], [`https://vestyle-api-mahen-ewgvh9bcbbe6b6dx.eastasia-01.azurewebsites.net/api/v1`],
    [Cek Status Server (Health)], [`https://vestyle-api-mahen-ewgvh9bcbbe6b6dx.eastasia-01.azurewebsites.net/api/v1/health`],
    [Repositori Kode (GitHub)], [`https://github.com/HenMahen/vestyle`],
    [Login Customer], [`https://vestyle.vercel.app/login`],
    [Registrasi Customer], [`https://vestyle.vercel.app/register`],
    [Forgot Password], [`https://vestyle.vercel.app/forgot-password`],
    [Login Admin Portal], [`https://vestyle.vercel.app/admin/login`],
    [Email Admin Demo], [`admin@vestyle.local`],
    [Password Admin Demo], [`ChangeMeAdmin123!`],
    [Simulator Midtrans Sandbox], [`https://simulator.sandbox.midtrans.com/`],
  ),
  caption: [Daftar tautan aktif dan kredensial demo aplikasi VESTYLE],
)

Untuk sisi *Customer*, pengguna dapat membuat akun baru sendiri menggunakan alamat Gmail aktif pada halaman `/register` agar dapat langsung menguji penerimaan surel sambutan dan tautan pengaturan ulang kata sandi (*reset password*).

Catatan keamanan: kredensial rahasia milik server seperti kata sandi basis data *Supabase*, *App Password* Gmail (kata sandi khusus aplikasi dari Google untuk mengirim surel otomatis), kunci rahasia *JWT* (kode acak untuk menandatangani token login), dan *Midtrans Server Key* (kunci rahasia server untuk membuat transaksi pembayaran) tidak dicantumkan di dalam laporan ini. Seluruh rahasia tersebut disimpan secara aman di *Environment Variables* (variabel konfigurasi tersembunyi di luar kode program) pada layanan Azure App Service dan file `.env` lokal yang tidak diunggah ke GitHub.

// ============================================================
// BAB 2 — FITUR APLIKASI DAN DOKUMENTASI WEB
// ============================================================

= FITUR APLIKASI DAN DOKUMENTASI WEB

== Pemenuhan Kebutuhan Fungsional (User Stories)
Berdasarkan ketentuan proyek *E-commerce Dashboard* pada dokumen tugas akhir, seluruh 10 kelompok kebutuhan pengguna (*user stories*, yaitu daftar kebutuhan dilihat dari sudut pandang pengguna) telah diimplementasikan pada VESTYLE sebagai berikut:

#figure(
  table(
    columns: (7%, 28%, 65%),
    align: (center, left, left),
    table.header([*No.*], [*Kelompok Fitur*], [*Implementasi pada VESTYLE*]),
    [1], [Kelola Produk (Admin)], [Tambah, ubah, arsipkan produk, kelola varian ukuran/warna, harga IDR, *SKU* (kode unik stok barang) otomatis, serta unggah banyak gambar berformat JPG/PNG/WebP maks. 5 MB.],
    [2], [Telusuri dan Cari Produk], [Daftar produk dengan *pagination* (pembagian halaman agar tidak memuat terlalu banyak barang sekaligus), pencarian real-time, filter gender/kategori/harga/stok, dan pengurutan.],
    [3], [Keranjang Belanja], [Menambah produk sesuai varian dan stok tersedia, melihat total harga, mengubah jumlah, menghapus item, serta memilih barang dengan *checkbox* sebelum *checkout*.],
    [4], [Pemesanan (*Checkout*)], [Memilih atau menambah alamat pengiriman, menghitung ongkos kirim *flat* (tarif tetap), membuat nomor pesanan unik, reservasi stok 60 menit, dan pembayaran via Midtrans Sandbox.],
    [5], [Kelola Pesanan (Admin)], [Melihat seluruh pesanan masuk, rincian barang dan alamat pelanggan, serta mengubah status pengiriman secara bertahap (`PAID -> PROCESSING -> SHIPPED -> DELIVERED`).],
    [6], [Riwayat Pesanan], [Pelanggan melihat daftar pesanan masa lalu beserta *pagination*, detail transaksi, filter status, serta status pembayaran dan pengembalian dana.],
    [7], [Dashboard Penjualan], [Kartu *KPI* (angka ringkasan kinerja utama seperti pendapatan dan jumlah pesanan), grafik penjualan bulanan, daftar produk terlaris, dan tab laporan harian/mingguan/bulanan.],
    [8], [Manajemen Stok], [Memantau stok fisik, stok yang sedang dipesan (*reserved*), dan stok tersedia. Peringatan otomatis muncul ketika stok tersedia kurang dari 10 unit (*low-stock threshold*).],
    [9], [Ubah, Hapus, dan Refund], [Admin dapat mengubah atau mengarsipkan produk (produk yang pernah dibeli otomatis diarsipkan agar riwayat aman). Pelanggan dapat membatalkan pesanan sebelum diproses dan mengajukan *refund* sebelum pesanan dikirim tiba.],
    [10], [Notifikasi Surel], [8 jenis surel otomatis via Gmail SMTP: sambutan akun baru, *reset password* (tautan 5 menit), konfirmasi pesanan, perubahan status pesanan, pembaruan *refund*, notifikasi pesanan baru admin, peringatan stok `< 10`, dan ringkasan penjualan mingguan.],
  ),
  caption: [Pemenuhan kebutuhan fungsional proyek akhir pada VESTYLE],
)

Selain fitur utama di atas, VESTYLE menambahkan fitur unggulan yaitu *Try the Look* (16 koleksi awal dari *seed* atau data awal otomatis; pada saat dokumentasi diambil tercatat 17 koleksi aktif karena penambahan 1 koleksi baru melalui Admin Console, dengan batas maksimal 8 produk per koleksi), tampilan kategori khusus bergaya butik, animasi logo pembuka *pure-SVG* (gambar vektor berbasis kode yang ringan tanpa file video MP4) berdurasi 1,65 detik, serta *AI Cutout* (fitur penghapus latar belakang foto otomatis berbasis *Artificial Intelligence* yang berjalan langsung di browser admin).

== Dokumentasi Tampilan Halaman Sisi Pengguna (Customer)
Seluruh tangkapan layar di bawah ini diambil langsung dari aplikasi yang sudah *live* (aktif secara daring) di `https://vestyle.vercel.app`. Pada saat pengambilan dokumentasi (20 Desember 2026), terdapat 95 produk aktif (23 *Tops*, 23 *Bottoms*, 13 *Shoes*, dan 36 *Accessories*) serta 17 koleksi *Try the Look*. Seluruh harga produk berada di bawah Rp 1.000.000 agar dapat disimulasikan dengan metode QRIS (kode pembayaran cepat berbasis pemindaian) pada Midtrans Sandbox.

=== Halaman Utama (Homepage)
Halaman utama menampilkan bilah navigasi (*navbar*, menu utama di bagian atas layar) berisi logo *VESTYLE*, tautan ke setiap kategori, pencarian, *wishlist*, ikon keranjang beserta jumlah barang, dan tombol login (berubah menjadi pop-up informasi singkat akun serta tombol *Logout* setelah masuk). Di bawahnya terdapat *Hero Section* (bagian pembuka utama layar), dilanjutkan strip *Popular Outfits*, banner *New Collection* yang bergeser berulang tanpa jeda, serta daftar seluruh produk.

#figure(
  image("report-assets/01-home.png", width: 90%),
  caption: [Tampilan halaman utama (Home) VESTYLE pada versi live],
)

=== Halaman Try the Look (Outfits)
Halaman ini menampilkan model dengan potongan latar transparan yang mengenakan satu set pakaian lengkap. Pengguna dapat menyaring koleksi berdasarkan `All`, `Men`, atau `Women`, menggeser antar model menggunakan tombol panah kiri/kanan (posisi panah dikunci tetap agar tidak naik-turun mengikuti panjang daftar item), membuka mode perbesar layar penuh di halaman yang sama (*in-page spotlight*), serta memilih ukuran dan memasukkan satu atau seluruh barang ke keranjang sekaligus.

#figure(
  image("report-assets/02-try-the-look.png", width: 90%),
  caption: [Tampilan halaman Try the Look dengan panel daftar item di sebelah kanan],
)

=== Halaman Kategori Tops dan Bottoms
Kategori *Tops* (atasan) dan *Bottoms* (bawahan) menggunakan tampilan *3D Chrome Hanging Rail* (tampilan rak gantungan baju horizontal dengan efek kedalaman tiga dimensi menggunakan CSS) sehingga pakaian tampak seperti tergantung di butik. Pengguna dapat menggeser rak dengan tetikus (*mouse*), sentuhan layar, atau tombol panah, lalu mengklik pakaian di tengah untuk membuka *modal* (jendela kecil mengambang di atas halaman) inspeksi detail dan pilihan ketersediaan stok.

#figure(
  image("report-assets/03-tops.png", width: 90%),
  caption: [Tampilan halaman kategori Tops dengan rak gantungan baju horizontal],
)

#figure(
  image("report-assets/04-bottoms.png", width: 90%),
  caption: [Tampilan halaman kategori Bottoms dengan clip hanger menghadap pengguna],
)

=== Halaman Kategori Shoes dan Accessories
Kategori *Shoes* (sepatu) menggunakan tampilan *Footwear Wall* (rak dinding kayu untuk sepatu), sedangkan *Accessories* (aksesori) menggunakan tampilan *Atelier Alcoves* (ceruk pajang khusus). Pada halaman *Accessories*, barang yang dipakai di kepala atau leher seperti kacamata, topi, dan syal otomatis dipajang pada manekin kepala, sementara jam tangan dan tas dipajang langsung di atas alas. Ketika barang diklik, jendela detail produk yang sama dengan kategori pakaian akan terbuka tanpa mengharuskan pengguna menggulir halaman.

#figure(
  image("report-assets/05-shoes.png", width: 90%),
  caption: [Tampilan halaman kategori Shoes (VESTYLE Footwear Wall)],
)

#figure(
  image("report-assets/06-accessories.png", width: 90%),
  caption: [Tampilan halaman kategori Accessories (VESTYLE Atelier Alcoves)],
)

=== Halaman Autentikasi (Login Customer dan Admin)
Halaman login *Customer* dan *Admin* dipisahkan secara tegas untuk menjaga keamanan. Pada halaman login *Customer* terdapat tautan menuju registrasi, pengaturan ulang kata sandi (*Forgot Password*), serta tautan kecil menuju *Admin Portal* (gerbang masuk khusus pengelola toko). Meskipun memiliki tautan pintas, masuk ke *Admin Portal* tetap wajib menggunakan email dan kata sandi dengan peran `ADMIN` yang diverifikasi langsung di server.

#figure(
  image("report-assets/07-login.png", width: 85%),
  caption: [Tampilan halaman Login Customer],
)

#figure(
  image("report-assets/08-admin-login.png", width: 85%),
  caption: [Tampilan halaman Login Admin Portal],
)

// ============================================================
// BAB 3 — DESAIN SISTEM DAN ALUR APLIKASI
// ============================================================

= DESAIN SISTEM DAN ALUR APLIKASI

Bab ini menyajikan seluruh rancangan visual arsitektur, alur pengguna, skema basis data, serta gambaran antarmuka aplikasi VESTYLE yang telah disusun di *FigCraft* berdasarkan implementasi nyata pada kode produksi saat ini. File sumber rancangan juga disertakan di repositori pada `docs/VESTYLE-System-Design.figcraft`.

== Peta Halaman Website (Sitemap)
Seluruh 23 rute aktif pada `apps/frontend/src/routes/AppRoutes.tsx` dipisahkan ke dalam tiga area hak akses: halaman publik dan autentikasi (9 rute), area pelanggan yang wajib login (5 rute), serta panel operasional admin (9 rute). Pembatasan akses dijalankan di browser (`ProtectedRoute.tsx`) sekaligus diverifikasi di server menggunakan peran JWT (`RolesGuard`).

#figure(
  image("report-assets/figcraft-01-sitemap.png", width: 100%),
  caption: [Peta halaman (Sitemap) dan pembagian hak akses VESTYLE (FigCraft)],
)

== Daftar Fitur Utama (10 User Stories)
Diagram berikut memetakan sepuluh kebutuhan utama pengguna (*user stories*) yang telah berjalan pada VESTYLE, dibagi menjadi pengalaman pelanggan (pencarian dan filter, keranjang dan favorit, *checkout* Midtrans, riwayat dan ulasan, serta pembatalan dan *refund*) dan operasional admin serta sistem otomatis (kelola produk dan hapus latar AI, kelola status pesanan, *dashboard* KPI dan laporan, manajemen stok, serta 8 notifikasi surel Gmail).

#figure(
  image("report-assets/figcraft-02-user-stories.png", width: 100%),
  caption: [Ringkasan 10 User Stories utama pada VESTYLE (FigCraft)],
)

== Alur Belanja Pelanggan (End to End)
Alur transaksi utama pelanggan terdiri atas enam tahap berurutan: menjelajahi katalog dan *Try the Look*, masuk akun (sandi dienkripsi *Argon2* dengan token 15 menit dan cookie 7 hari), memilih item di keranjang dan menentukan alamat, mengunci stok selama 60 menit saat membuat pesanan, menyelesaikan pembayaran melalui *Midtrans Snap Sandbox*, lalu menerima paket dan menulis ulasan. Cabang pendukung mencakup surel sambutan dan reset sandi 5 menit, pelepasan stok otomatis saat batal atau kedaluwarsa, serta pengajuan *refund* dengan pengembalian stok tepat satu kali.

#figure(
  image("report-assets/figcraft-03-customer-flow.png", width: 100%),
  caption: [Alur belanja pelanggan beserta cabang batal dan refund (FigCraft)],
)

== Alur Kerja Admin, AI Cutout, dan Surel Otomatis
Bagian ini merangkum tiga proses utama pada sisi pengelola toko. Pertama, pemrosesan foto *AI Cutout* berjalan langsung di browser admin (pilihan mode AI ONNX, Instant BFS+Sobel, atau Original WebP) sebelum gambar diperiksa dan disimpan ke server sehingga tidak membebani CPU *Azure App Service*. Kedua, transisi status pesanan wajib mengikuti urutan ketat (`UNPAID`, `PAID`, `PROCESSING`, `SHIPPED`, `DELIVERED`) beserta cabang batal/kedaluwarsa dan *refund*. Ketiga, delapan notifikasi surel otomatis dikirim melalui Gmail SMTP (`smtp.gmail.com:465`), termasuk peringatan ketika stok tersedia turun di bawah 10 unit.

#figure(
  image("report-assets/figcraft-04-admin-flow.png", width: 100%),
  caption: [Alur AI Cutout, status pesanan, aturan stok, dan 8 surel otomatis (FigCraft)],
)

== Skema Database Relasional (ERD 19 Tabel PostgreSQL)
Seluruh 19 tabel pada `apps/backend/prisma/schema.prisma` di Supabase PostgreSQL dikelompokkan ke dalam enam domain: akun dan keamanan (4 tabel), katalog produk (5 tabel), koleksi *Try the Look* (2 tabel), transaksi, pembayaran, dan *refund* (4 tabel), audit stok (1 tabel), serta ulasan dan pengaturan toko (3 tabel). Sementara itu, keranjang belanja (*cart*) dan daftar favorit (*wishlist*) disimpan terpisah per akun di `localStorage` browser agar interaksi terasa instan, sedangkan harga dan stok tetap diverifikasi langsung dari PostgreSQL saat *checkout*.

#figure(
  image("report-assets/figcraft-05-erd.png", width: 100%),
  caption: [Ringkasan skema relasional 19 tabel PostgreSQL pada Supabase (FigCraft)],
)

== Tampilan Asli Web dan Arsitektur Server Produksi
Gambar berikut menampilkan ringkasan visual halaman utama aplikasi live di `https://vestyle.vercel.app` beserta susunan arsitektur *deployment* tiga lapis (*Vercel CDN*, *Azure App Service Linux B1*, dan *Supabase PostgreSQL*) yang terhubung dengan *Midtrans Snap Sandbox* dan *Gmail SMTP*.

#figure(
  image("report-assets/figcraft-06-ui-arsitektur.png", width: 100%),
  caption: [Ringkasan tampilan asli web dan arsitektur server 3 lapis (FigCraft)],
)

// ============================================================
// BAB 4 — TEKNOLOGI, STRUKTUR FOLDER, DAN PENJELASAN KODE
// ============================================================

= TEKNOLOGI, STRUKTUR FOLDER, DAN PENJELASAN KODE

== Ringkasan Teknologi (*Tech Stack*)
Aplikasi VESTYLE dibangun dalam satu repositori gabungan yang disebut *monorepo* (satu folder proyek besar yang menampung kode *frontend* dan *backend* sekaligus agar mudah dikelola) menggunakan `pnpm` (pengelola paket/pustaka JavaScript yang hemat ruang dan cepat).

#figure(
  table(
    columns: (20%, 30%, 50%),
    align: (left, left, left),
    table.header([*Bagian*], [*Teknologi*], [*Fungsi dalam Bahasa Sederhana*]),
    [Frontend], [React 19, TypeScript, Vite 7], [Membangun tampilan web yang interaktif dan cepat dimuat. TypeScript membantu mencegah kesalahan tipe data saat menulis kode.],
    [Styling UI], [Tailwind CSS v4, Motion], [Mengatur tata letak, ukuran, huruf, dan animasi transisi langsung di komponen tanpa menulis CSS berulang.],
    [Navigasi dan Data], [React Router, TanStack Query, Zustand], [React Router berpindah halaman tanpa memuat ulang layar. TanStack Query mengambil dan menyimpan sementara (*cache*) data dari server. Zustand menyimpan *state* (data sementara di memori browser) seperti info login dan keranjang.],
    [AI Cutout], [`@imgly/background-removal`, HTML5 Canvas], [Menghapus latar belakang foto produk/outfit langsung di browser admin menggunakan model AI berbasis WebAssembly (kode cepat di browser) tanpa membayar API luar.],
    [Backend], [NestJS 11, TypeScript], [Kerangka kerja server Node.js yang membagi kode ke dalam modul-modul rapi agar logika toko, pesanan, dan login tidak tercampur.],
    [Basis Data], [PostgreSQL (Supabase), Prisma ORM 6], [PostgreSQL adalah basis data berbentuk tabel relasional. Prisma adalah *ORM* (alat penerjemah agar kode TypeScript dapat membaca dan menulis tabel tanpa rawan kesalahan query SQL).],
    [Keamanan], [JWT, HttpOnly Cookie, Argon2, CORS], [JWT adalah token identitas login sementara. *HttpOnly Cookie* adalah tempat penyimpanan token yang tidak dapat dibaca skrip berbahaya. Argon2 mengacak kata sandi sebelum disimpan. CORS membatasi agar hanya website resmi VESTYLE yang boleh meminta data ke server.],
    [Pembayaran], [Midtrans Snap Sandbox], [Menyediakan jendela simulasi pembayaran (QRIS, e-wallet, dan *virtual account* bank) tanpa memotong uang asli.],
    [Surel], [Nodemailer, Gmail SMTP], [Mengirim surel notifikasi asli ke kotak masuk Gmail pengguna dan admin.],
    [Unggah Berkas], [Multer (`memoryStorage`)], [Menangani unggahan foto admin sekaligus mengecek ukuran maks. 5 MB dan *magic bytes* (tanda pengenal isi file asli agar file palsu yang diganti ekstensinya ditolak).],
    [Pengujian], [Jest, Supertest, `@nestjs/testing`], [Menguji fungsi backend dan alur permintaan HTTP secara otomatis untuk memastikan aplikasi berjalan sesuai aturan.],
    [Deployment], [Vercel, Azure App Service, Supabase], [Menaruh tampilan web di Vercel, server API di Azure Linux, dan basis data di Supabase agar bisa diakses lewat internet 24 jam.],
  ),
  caption: [Daftar teknologi utama beserta fungsinya pada aplikasi VESTYLE],
)

== Struktur Folder Utama Proyek
Struktur direktori utama proyek VESTYLE disusun sebagai berikut:

```text
Vestyle/
|-- apps/
|   |-- frontend/              (Aplikasi tampilan React + Vite)
|   |   |-- public/images/     (Logo brand, favicon, dan gambar WebP HD)
|   |   `-- src/
|   |       |-- components/    (Komponen umum: animasi opening, loader, toast)
|   |       |-- features/      (Komponen per fitur: rak baju, sepatu, preview AI)
|   |       |-- layouts/       (Kerangka halaman storefront, auth, dan admin)
|   |       |-- pages/         (Halaman utama, auth, dan pages/admin/)
|   |       |-- routes/        (Daftar rute halaman dan proteksi akses login)
|   |       |-- services/      (Fungsi pemanggil API backend)
|   |       |-- stores/        (Penyimpanan state sementara dengan Zustand)
|   |       |-- types/         (Definisi bentuk data TypeScript)
|   |       `-- utils/         (Bantuan format rupiah, AI cutout, Midtrans)
|   `-- backend/               (Aplikasi server NestJS + Prisma)
|       |-- prisma/            (Schema 19 tabel, migrasi, dan seed data awal)
|       |-- src/
|       |   |-- common/        (Guard keamanan, decorator, filter error, konstanta)
|       |   |-- config/        (Validasi variabel lingkungan / .env)
|       |   |-- database/      (Koneksi PrismaService ke PostgreSQL)
|       |   `-- modules/       (14 modul bisnis: auth, products, orders, dll.)
|       |-- test/              (6 file pengujian E2E HTTP memakai Supertest)
|       `-- uploads/           (Penyimpanan berkas gambar lokal server)
`-- docs/                      (Dokumentasi proyek, markdown, dan laporan ini)
```

== Daftar Lengkap dan Fungsi File Frontend (`apps/frontend/src`)
Seluruh file kode di dalam folder `apps/frontend/src` dikelompokkan berdasarkan foldernya pada tabel berikut.

=== Folder Root, `routes/`, dan `layouts/`
#figure(
  table(
    columns: (36%, 64%),
    align: (left, left),
    table.header([*Path File*], [*Fungsi dan Konsep File*]),
    [`main.tsx`], [Konsep *entry point* (gerbang pertama React): menempelkan aplikasi React ke elemen `#root` pada `index.html` dan memuat stylesheet global.],
    [`App.tsx`], [Konsep *root provider* (pembungkus aplikasi): menyalakan *TanStack Query*, *BrowserRouter*, memeriksa sesi login awal, memuat keranjang dan *wishlist* per user, serta memasang animasi pembuka `OpeningCurtain`.],
    [`index.css`], [Konsep *global styling & keyframes*: mendefinisikan palet warna *Seoul Studio*, tipografi Tailwind v4, bayangan 3D, serta animasi CSS untuk pembukaan logo, gelombang *loader*, dan gerakan keranjang.],
    [`routes/AppRoutes.tsx`], [Konsep *code-splitting* (pemecahan bundel kode per halaman): memetakan seluruh rute URL publik, pelanggan, login, dan 9 halaman admin memakai `React.lazy` agar halaman baru diunduh saat dibuka.],
    [`routes/ProtectedRoute.tsx`], [Konsep *route guard* (penjaga halaman): memeriksa apakah pengguna sudah login dan memiliki peran (`CUSTOMER` atau `ADMIN`) sebelum mengizinkan akses halaman privat.],
    [`layouts/StorefrontLayout.tsx`], [Konsep *shared shell*: kerangka konsisten untuk halaman pembeli berisi *navbar* atas, logo, pencarian, pop-up profil/logout cepat, ikon *wishlist* & *bag*, menu *mobile*, serta *footer*.],
    [`layouts/AuthLayout.tsx`], [Kerangka halaman khusus masuk, daftar, dan *reset password* yang bersih tanpa gangguan navigasi toko.],
    [`layouts/AdminLayout.tsx`], [Kerangka khusus *Admin Console* yang menyediakan *sidebar* (menu samping) navigasi ke 9 halaman operasional serta tombol kembali ke toko.],
  ),
  caption: [Penjelasan file akar, rute, dan layout Frontend],
)

=== Folder `components/shared/`
#figure(
  table(
    columns: (41%, 59%),
    align: (left, left),
    table.header([*Path File*], [*Fungsi dan Konsep File*]),
    [`components/shared/OpeningCurtain.tsx`], [Konsep *timed splash overlay*: merender animasi logo 5 bagian berbasis SVG selama 1,65 detik saat tab pertama kali dibuka (`sessionStorage`) dan menunggu tab aktif sebelum timer berjalan.],
    [`components/shared/VestyleWaveLoader.tsx`], [Komponen indikator tunggu (*loading*) dengan animasi tulisan `VESTYLE` bergelombang saat data atau halaman sedang dimuat.],
    [`components/shared/CatalogSkeletons.tsx`], [Konsep *loading state*: menampilkan penampung *VestyleWaveLoader* sementara sebelum daftar produk, *wishlist*, *cart*, atau *checkout* selesai diambil dari API.],
    [`components/shared/BoutiqueImage.tsx`], [Konsep *resilient image wrapper*: membungkus tag gambar agar menampilkan latar tunggu halus saat dimuat dan tidak rusak ketika sumber gambar kosong.],
    [`components/shared/ScrollReveal.tsx`], [Konsep *IntersectionObserver*: memicu animasi muncul perlahan pada elemen halaman ketika pengguna menggulir (*scroll*) sampai bagian tersebut.],
    [`components/shared/StorefrontMotionOverlay.tsx`], [Lapisan efek gerak global di atas layar: animasi barang terbang ke ikon keranjang (*fly-to-bag*) serta pop-up hati saat menambah *wishlist*.],
    [`components/shared/ToastContainer.tsx`], [Menampilkan pesan notifikasi mengambang singkat (sukses, info, atau error) di sudut layar dari `toast.store.ts`.],
  ),
  caption: [Penjelasan file komponen umum di `components/shared/`],
)

=== Folder `features/`
#figure(
  table(
    columns: (41%, 59%),
    align: (left, left),
    table.header([*Path File*], [*Fungsi dan Konsep File*]),
    [`features/products/components/NewCollectionBanner.tsx`], [Konsep *infinite carousel* (slide berulang tanpa batas): menaruh kloning slide pertama di ujung trek agar transisi slide 4 kembali ke slide 1 terasa mulus.],
    [`features/products/components/ProductCard.tsx`], [Kartu produk standar di beranda dan pencarian: menampilkan foto utama, harga IDR, tombol cepat *Quick View*, dan tombol simpan *wishlist*.],
    [`features/products/components/GarmentDetailsDrawer.tsx`], [Konsep *quick inspection modal/drawer*: jendela mengambang untuk memilih ukuran/warna (menyembunyikan pilihan warna bila hanya 1 warna), melihat stok, dan menambah ke keranjang.],
    [`features/products/components/TopsHangingRail.tsx`], [Konsep *3D perspective rail*: menampilkan atasan tergantung di palang besi dengan efek rotasi perspektif CSS, geser tetikus/sentuh, dan modal detail terpusat.],
    [`features/products/components/BottomsHangingRail.tsx`], [Konsep *clip-hanger rail*: sama seperti rak atasan, namun bawahan menghadap lurus ke depan dengan gantungan jepit celana/rok dan *preload* sudut belakang.],
    [`features/products/components/ShoesShowcase.tsx`], [Konsep *footwear wall*: menampilkan sepatu di atas rak kayu virtual beserta modal inspeksi detail tanpa perlu menggulir halaman.],
    [`features/products/components/AccessoriesShowcase.tsx`], [Konsep *alcove classification*: mengelompokkan aksesori otomatis; kacamata, topi, dan syal dipajang di manekin kepala, sedangkan jam dan tas dipajang langsung di atas ceruk.],
    [`features/addresses/components/AddressBookSection.tsx`], [Komponen kelola buku alamat pengiriman pelanggan (tambah, ubah, hapus, dan atur alamat utama).],
    [`features/reviews/components/ProductReviewsSection.tsx`], [Menampilkan daftar ulasan pembeli per produk beserta nilai bintang rata-rata dan balasan resmi admin.],
    [`features/orders/order-status.ts`], [Konsep *UI mapper*: memetakan status pesanan dan *refund* dari backend (`UNPAID`, `PAID`, `PROCESSING`, dll.) menjadi label rapi, warna badge, dan hitung mundur waktu reservasi.],
    [`features/admin/components/AdminImageStudioPreview.tsx`], [Panel studio pratinjau langsung saat admin menambah produk/outfit: mensimulasikan tampilan 3D di rak/manekin serta menyediakan tombol pilih mode cutout (`Instant`, `AI`, `Original`).],
  ),
  caption: [Penjelasan file komponen fitur di `features/`],
)

=== Folder `pages/` (Publik, Autentikasi, dan Admin)
#figure(
  table(
    columns: (38%, 62%),
    align: (left, left),
    table.header([*Path File*], [*Fungsi dan Konsep File*]),
    [`pages/CatalogPage.tsx`], [Halaman beranda (`/`) dan kategori (`/categories/:slug`): merender hero banner, *Popular Outfits*, *New Collection*, grid *All Products* dengan pencarian, filter, pengurutan, dan *pagination*, atau showcase per kategori.],
    [`pages/OutfitsPage.tsx`], [Halaman *Try the Look* (`/outfits`): panggung model 3D dengan posisi panah geser terkunci tetap, filter `All/Men/Women`, mode *spotlight* perbesar layar penuh, dan tombol beli satu set outfit.],
    [`pages/ProductDetailPage.tsx`], [Halaman detail produk lengkap (`/products/:slug`): galeri multi-sudut, pilih varian ukuran/warna, tambah ke keranjang/favorit, dan daftar ulasan.],
    [`pages/WishlistPage.tsx`], [Halaman daftar barang favorit pelanggan (`/wishlist`) lengkap dengan tombol pindah cepat ke keranjang atau hapus.],
    [`pages/CartPage.tsx`], [Halaman keranjang (`/cart`): sinkronisasi harga dan stok terbaru dari server, pilih item dengan *checkbox*, ubah jumlah, dan lanjut ke *checkout*.],
    [`pages/CheckoutPage.tsx`], [Halaman pemesanan (`/checkout`): pilih alamat pengiriman, hitung subtotal + ongkos kirim toko, pilih metode bayar, dan buat pesanan ke server.],
    [`pages/OrdersPage.tsx`], [Halaman riwayat pesanan (`/orders`): tampilkan batas waktu bayar 60 menit, tombol buka popup *Midtrans Snap Sandbox*, sinkronisasi status, pembatalan, pengajuan *refund*, dan tulis ulasan.],
    [`pages/AccountPage.tsx`], [Halaman akun pengguna (`/account`): ubah nama/nomor telepon, ganti kata sandi, dan kelola buku alamat.],
    [`pages/auth/LoginPage.tsx`], [Form login pelanggan standar dengan opsi *Remember Me*, tautan ke registrasi, *forgot password*, dan *Admin Portal*.],
    [`pages/auth/AdminLoginPage.tsx`], [Gerbang login khusus admin (`/admin/login`) yang memanggil *endpoint* `/auth/admin/login` untuk verifikasi peran `ADMIN`.],
    [`pages/auth/RegisterPage.tsx`], [Form pendaftaran akun baru dengan validasi kekuatan kata sandi dan langsung masuk setelah berhasil.],
    [`pages/auth/ForgotPasswordPage.tsx`], [Form meminta tautan pemulihan kata sandi yang dikirim ke alamat Gmail pengguna.],
    [`pages/auth/ResetPasswordPage.tsx`], [Halaman pengaturan ulang kata sandi baru menggunakan token dari tautan surel (berlaku 5 menit).],
    [`pages/admin/AdminDashboardPage.tsx`], [Dashboard admin: 4 kartu KPI, grafik pendapatan bulanan, produk terlaris, peringatan stok rendah (`< 10`), dan tabel transaksi terbaru.],
    [`pages/admin/AdminProductsPage.tsx`], [Manajemen produk: direktori + filter/pencarian serta section form studio terpisah untuk tambah/ubah produk, kelola varian (termasuk ukuran XL), dan proses *AI Cutout*.],
    [`pages/admin/AdminInventoryPage.tsx`], [Kontrol stok gudang per varian: lihat fisik vs tereservasi vs tersedia, filter `Low Stock (< 10)` dan `Out of Stock`, serta tambah/kurang stok.],
    [`pages/admin/AdminOrdersPage.tsx`], [Manajemen pesanan admin: pantau semua transaksi, ubah status pengiriman berurutan, dan setujui atau tolak permintaan *refund*.],
    [`pages/admin/AdminCustomersPage.tsx`], [Direktori data pelanggan (*read-only*, hanya baca) beserta alamat utama, total belanja valid, dan daftar pesanan pelanggan.],
    [`pages/admin/AdminOutfitsPage.tsx`], [Studio pengelolaan koleksi *Try the Look*: pilih hingga 8 produk per outfit dan unggah foto cover model dengan *AI Cutout*.],
    [`pages/admin/AdminReviewsPage.tsx`], [Panel moderasi ulasan pelanggan: hapus ulasan melanggar dan tulis/ubah/hapus maksimal 1 balasan resmi admin per ulasan.],
    [`pages/admin/AdminReportsPage.tsx`], [Laporan penjualan interaktif (`Daily`, `Weekly`, `Monthly`), proporsi per subkategori, dan tombol *Email Weekly Summary* ke surel admin.],
    [`pages/admin/AdminSettingsPage.tsx`], [Pengaturan profil admin, ganti kata sandi, serta konfigurasi nama toko dan tarif flat ongkos kirim.],
  ),
  caption: [Penjelasan seluruh halaman di `pages/`, `pages/auth/`, dan `pages/admin/`],
)

=== Folder `services/`, `stores/`, `types/`, dan `utils/`
#figure(
  table(
    columns: (36%, 64%),
    align: (left, left),
    table.header([*Path File*], [*Fungsi dan Konsep File*]),
    [`services/api-client.ts`], [Konsep *HTTP client & token interceptor*: pembungkus `fetch` yang menyisipkan header `Authorization: Bearer <token>`, menyimpan token di memori RAM agar aman dari XSS, dan melakukan *silent refresh* saat token kedaluwarsa (HTTP `401`).],
    [`services/auth.service.ts`], [Kumpulan fungsi API autentikasi: login user/admin, register, refresh token, logout, lupa dan reset kata sandi.],
    [`services/products.service.ts`], [Kumpulan fungsi API katalog publik & admin: ambil daftar/detail produk, CRUD produk/varian, unggah gambar, dan atur ulang urutan gambar.],
    [`services/outfits.service.ts`], [Fungsi API publik dan admin untuk membaca, membuat, mengubah, dan menghapus koleksi outfit *Try the Look*.],
    [`services/inventory.service.ts`], [Fungsi API admin untuk membaca daftar stok varian, daftar stok rendah, dan penyesuaian stok manual.],
    [`services/orders.service.ts`], [Fungsi API pesanan, pembayaran Midtrans (*snap token* dan sinkronisasi status), pembatalan, pengajuan/persetujuan *refund*, dan penyesuaian ongkos kirim.],
    [`services/addresses.service.ts`], [Fungsi API CRUD buku alamat pengiriman pelanggan.],
    [`services/reviews.service.ts`], [Fungsi API membaca ulasan, membuat/mengubah/menghapus ulasan pembeli, dan moderasi/balasan admin.],
    [`services/dashboard.service.ts`], [Fungsi API dashboard KPI, laporan penjualan, daftar pelanggan, pengaturan toko publik/admin, dan pengiriman email laporan mingguan.],
    [`services/health.service.ts`], [Fungsi pemanggil `/api/v1/health` untuk mengecek kesehatan API server.],
    [`stores/auth.store.ts`], [Konsep *global auth state* (Zustand): menyimpan objek `user` dan status sesi (`idle`, `loading`, `authenticated`, `unauthenticated`) untuk seluruh komponen.],
    [`stores/cart.store.ts`], [Konsep *isolated persisted store*: mengelola item keranjang di memori sekaligus `localStorage` terpisah per `userId` (`vestyle:customer:<id>:cart`).],
    [`stores/wishlist.store.ts`], [Mengelola daftar ID produk favorit pelanggan per `userId` di `localStorage`.],
    [`stores/ui.store.ts`], [Menyimpan state antarmuka kecil seperti buka/tutup jendela *Quick View* produk.],
    [`stores/motion.store.ts`], [Mengatur antrean koordinat animasi item terbang ke keranjang (*fly-to-bag*) dan pop-up hati *wishlist*.],
    [`stores/toast.store.ts`], [Menyimpan antrean pesan notifikasi singkat (*toast*) yang otomatis menghilang.],
    [`types/api.types.ts`, `auth.types.ts`, `product.types.ts`, `customer.types.ts`, `order.types.ts`, `admin-analytics.types.ts`], [Konsep *strict static typing* (kontrak tipe TypeScript): mendefinisikan bentuk data respons API, user, produk/varian/outfit, alamat, pesanan, pembayaran, *refund*, dan analitik dashboard agar editor langsung mendeteksi kesalahan nama properti.],
    [`utils/image-cutout.ts`], [Mesin pemroses gambar di browser (`AI Cutout` berbasis `@imgly/background-removal`, `Instant Cutout` berbasis BFS *flood-fill* + deteksi tepi *Sobel*, `Original` WebP, serta *auto-trim* Canvas).],
    [`utils/media.ts`], [Membentuk URL lengkap gambar dari backend dan menyematkan parameter versi (`?v=hd3`) agar browser langsung memuat aset katalog terbaru tanpa terjebak *cache* lama.],
    [`utils/currency.ts`], [Memformat angka harga ke format mata uang Rupiah Indonesia (`Rp 349.000`).],
    [`utils/color-swatch.ts`], [Menerjemahkan nama warna teks (seperti `Midnight Navy` atau `Espresso`) menjadi kode warna Hex untuk lingkaran kecil info warna produk.],
    [`utils/midtrans-snap.ts`], [Memuat pustaka skrip `snap.js` milik Midtrans Sandbox ke halaman web hanya ketika pelanggan hendak melakukan pembayaran.],
  ),
  caption: [Penjelasan file layanan API, state store, definisi tipe, dan utilitas Frontend],
)

== Daftar Lengkap dan Fungsi File Backend (`apps/backend`)
Seluruh file kode di dalam `apps/backend` dijelaskan sesuai struktur folder dan modulnya di bawah ini.

=== Folder `prisma/`, Root `src/`, `config/`, `database/`, dan `common/`
#figure(
  table(
    columns: (40%, 60%),
    align: (left, left),
    table.header([*Path File*], [*Fungsi dan Konsep File*]),
    [`prisma/schema.prisma`], [Konsep *single source of truth* (sumber kebenaran utama skema database): mendefinisikan 19 model/tabel, *enum* (pilihan nilai tetap), relasi, dan *index* PostgreSQL.],
    [`prisma/migrations/` \ `20261201000000_initial_schema/` \ `migration.sql` & `migration_lock.toml`], [Catatan perintah SQL pembuatan awal seluruh tabel dan pengunci jenis database PostgreSQL agar migrasi antar-lingkungan konsisten.],
    [`prisma/seed.ts`], [Skrip pengisi data awal (*seeder*): membuat akun admin, 2 kategori & 8 subkategori, 89 produk HD, 16 outfit *Try the Look*, dan pengaturan toko default.],
    [`src/main.ts`], [Titik awal server NestJS: memanggil `configureApp`, membuka akses folder berkas gambar statis (`/uploads/` dan *fallback* katalog), serta mendengarkan *port* server.],
    [`src/app.module.ts`], [Konsep *root module*: menggabungkan seluruh 14 modul fitur, `PrismaModule`, `ConfigModule`, serta memasang pembatas laju permintaan global (*ThrottlerGuard* maks. 100 req/menit untuk mencegah spam).],
    [`src/app.setup.ts`], [Konsep *reusable bootstrap config* (dipakai bersama oleh server utama dan pengujian E2E): mengatur awalan `/api/v1`, *cookie-parser*, aturan *CORS*, *ValidationPipe* global, filter error, dan format respons seragam.],
    [`src/config/env.validation.ts`], [Konsep *fail-fast configuration*: memvalidasi seluruh variabel `.env` saat server baru menyala agar server langsung menolak jalan jika kunci penting (seperti `DATABASE_URL` atau rahasia JWT) kosong.],
    [`src/database/prisma.module.ts` & `prisma.service.ts`], [Menyediakan satu koneksi `PrismaClient` bersama ke PostgreSQL (*singleton*, dibagi ke semua modul) dan memutus koneksi dengan rapi saat server dimatikan.],
    [`src/common/constants/app.constants.ts`], [Menyimpan konstanta aturan bisnis pusat: `LOW_STOCK_THRESHOLD = 10`, `MAX_OUTFIT_PRODUCTS = 8`, reservasi stok `60` menit, batas reset password `5` menit, dan batas upload `5 MB`.],
    [`src/common/decorators/current-user.decorator.ts`, `roles.decorator.ts`, `response-message.decorator.ts`], [Konsep *custom decorator*: penanda ringkas di *controller* untuk mengambil data user yang login, menentukan peran yang diizinkan (`@Roles`), dan menyetel pesan sukses API.],
    [`src/common/guards/jwt-auth.guard.ts`, `roles.guard.ts`, & `roles.guard.spec.ts`], [Konsep *RBAC guard* (penjaga akses berbasis peran): memeriksa token JWT valid (401 jika tidak valid) dan memeriksa kecocokan peran (403 jika bukan haknya), disertai unit testnya.],
    [`src/common/filters/http-exception.filter.ts`], [Konsep *global exception filter*: menangkap seluruh error aplikasi maupun error validasi agar selalu mengembalikan JSON error yang seragam tanpa membocorkan informasi sensitif server.],
    [`src/common/interceptors/transform-response.interceptor.ts`], [Konsep *response wrapper*: membungkus seluruh jawaban sukses controller ke format standar `{ success: true, message, data, meta }` secara otomatis.],
  ),
  caption: [Penjelasan file Prisma, konfigurasi pusat, database, dan `common/` Backend],
)

=== Folder `src/modules/` (14 Modul Bisnis)
Setiap modul bisnis di NestJS umumnya terdiri dari `*.module.ts` (pendaftaran modul dan ketergantungan antar-layanan), `*.controller.ts` (penerima permintaan HTTP & pengirim jawaban), `*.service.ts` (pusat logika bisnis & query database), `dto/*.dto.ts` (aturan validasi input memakai `class-validator`), serta `*.service.spec.ts` (unit test terisolasi).

#figure(
  table(
    columns: (35%, 65%),
    align: (left, left),
    table.header([*Modul dan File*], [*Fungsi dan Konsep Modul*]),
    [Modul `auth/` (`auth.module.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.service.spec.ts`, `jwt.strategy.ts`, 4 DTO: `register`, `login`, `forgot-password`, `reset-password`)], [Konsep *hybrid JWT + HttpOnly Refresh Token*: mengacak kata sandi dengan *Argon2*, memverifikasi login customer vs admin, menerbitkan *access token* 15 menit + cookie *refresh token* 7 hari (rotasi token & deteksi pencurian token), serta mengirim tautan reset kata sandi 5 menit sekali pakai.],
    [Modul `users/` (`users.module.ts`, `users.controller.ts`, `users.service.ts`, `users.service.spec.ts`, 2 DTO: `update-profile`, `change-password`)], [Mengelola baca/ubah profil akun pengguna dan perubahan kata sandi dengan verifikasi sandi lama terlebih dahulu.],
    [Modul `addresses/` (`addresses.module.ts`, `addresses.controller.ts`, `addresses.service.ts`, `addresses.service.spec.ts`, 2 DTO: `create-address`, `update-address`)], [Mengelola buku alamat pengiriman milik pelanggan (CRUD), memastikan hanya pemilik akun yang bisa mengubah alamatnya, dan otomatis mengatur ulang alamat utama (*default*).],
    [Modul `products/` (`products.module.ts`, `products.controller.ts`, `products.service.ts`, 7 DTO: `query-products`, `create-product`, `update-product`, `update-product-status`, `create-variant`, `update-variant`, `reorder-images`)], [Mengelola katalog publik (pencarian kata kunci, filter kategori/gender/rentang harga/stok, pengurutan, *pagination*) dan operasi admin (tambah/ubah produk, kelola multi-varian dan multi-gambar, atur urutan foto, serta arsipkan otomatis produk yang sudah memiliki histori transaksi).],
    [Modul `inventory/` (`inventory.module.ts`, `inventory.controller.ts`, `inventory.service.ts`, `inventory.service.spec.ts`, 2 DTO: `query-inventory`, `adjust-inventory`)], [Mengelola stok fisik dan tereservasi per varian secara transaksional, menyaring daftar varian stok rendah (`< 10`), serta mencatat riwayat penyesuaian stok manual ke `InventoryMovement`.],
    [Modul `orders/` (`orders.module.ts`, `orders.controller.ts`, `orders.service.ts`, `orders.service.spec.ts`, 4 DTO: `create-order`, `query-orders`, `update-order-status`, `cancel-order`)], [Konsep *ACID database transaction*: memvalidasi harga & stok asli di server saat *checkout*, membuat pesanan dengan salinan (*snapshot*) alamat dan harga, mereservasi stok 60 menit, membatalkan otomatis pesanan kedaluwarsa, serta memvalidasi urutan perpindahan status pengiriman admin.],
    [Modul `payments/` (`payments.module.ts`, `payments.controller.ts`, `payments.service.ts`)], [Konsep *payment gateway integration*: membuat token transaksi *Midtrans Snap Sandbox*, memproses notifikasi *webhook* dari Midtrans dengan verifikasi SHA-512, menyinkronkan status bayar manual, dan mengurangi `stockOnHand` saat status resmi menjadi `PAID`.],
    [Modul `refunds/` (`refunds.module.ts`, `refunds.controller.ts`, `refunds.service.ts`, 2 DTO: `request-refund`, `review-refund`)], [Konsep *idempotent stock return*: menerima pengajuan *refund* pelanggan dan memproses persetujuan atau penolakan admin. Menggunakan kunci referensi unik agar pengembalian stok barang hanya terjadi tepat satu kali.],
    [Modul `outfits/` (`outfits.module.ts`, `outfits.controller.ts`, `outfits.service.ts`, `dto/outfit.dto.ts`)], [Mengelola koleksi *Try the Look* (hingga 8 produk per koleksi, tag `MEN`/`WOMEN`, cover gambar) dan menghitung total harga dinamis dari produk aktif penyusunnya.],
    [Modul `reviews/` (`reviews.module.ts`, `reviews.controller.ts`, `reviews.service.ts`, `dto/review.dto.ts`)], [Konsep *verified buyer review*: memvalidasi bahwa pengulas benar-benar membeli produk tersebut pada pesanan berstatus `DELIVERED`, serta fitur moderasi dan maksimal 1 balasan admin.],
    [Modul `dashboard/` (`dashboard.module.ts`, `dashboard.controller.ts`, `dashboard.service.ts`, `dashboard.service.spec.ts`, `dto/dashboard.dto.ts`)], [Menyediakan endpoint publik/admin untuk pengaturan toko & ongkos kirim, agregasi KPI penjualan, grafik bulanan, laporan harian/mingguan/bulanan, daftar pelanggan, dan pemicu surel laporan mingguan.],
    [Modul `email/` (`email.module.ts`, `email.service.ts`, `email.service.spec.ts`)], [Mengirim 8 template surel HTML melalui *Nodemailer + Gmail SMTP* dengan *fallback* otomatis `smtp.gmail.com` dan penanganan error agar kegagalan surel tidak menggagalkan transaksi database.],
    [Modul `uploads/` (`uploads.module.ts`, `uploads.service.ts`, `uploads.service.spec.ts`)], [Memeriksa ukuran maks. 5 MB dan *magic bytes* (JPEG/PNG/WebP), menamai berkas dengan UUID acak agar aman, menyimpannya ke disk server, dan mencegah akses keluar folder (*path traversal*).],
    [Modul `health/` (`health.module.ts`, `health.controller.ts`, `health.service.ts`, `health.service.spec.ts`)], [Menguji koneksi aktif ke PostgreSQL (`SELECT 1`) dan mengembalikan status kesehatan API untuk pemantauan server Azure.],
  ),
  caption: [Penjelasan lengkap 14 modul bisnis Backend di `apps/backend/src/modules/`],
)

=== Folder `test/` (Pengujian End-to-End Backend)
#figure(
  table(
    columns: (40%, 60%),
    align: (left, left),
    table.header([*Path File*], [*Fungsi dan Konsep File*]),
    [`test/jest-e2e.json`], [Konfigurasi *runner* Jest khusus untuk menjalankan seluruh file uji E2E (`*.e2e-spec.ts`) menggunakan `ts-jest`.],
    [`test/app.e2e-spec.ts`], [Menguji *endpoint* dasar `/api/v1/health` dan memastikan prefix API serta struktur respons aplikasi menyala dengan benar.],
    [`test/auth.e2e-spec.ts`], [Menguji siklus autentikasi penuh via HTTP: registrasi, login, penolakan password salah (`401`), akses admin oleh customer ditolak (`403`), *refresh token*, lupa dan reset password, serta profil.],
    [`test/addresses.e2e-spec.ts`], [Menguji CRUD alamat pengiriman pelanggan beserta proteksi agar pengguna tidak dapat melihat atau mengubah alamat milik pengguna lain.],
    [`test/products.e2e-spec.ts`], [Menguji pencarian, filter, *pagination*, CRUD produk admin, pengelolaan varian, serta validasi unggah gambar (menolak file bukan gambar `400` dan ukuran terlalu besar `413`).],
    [`test/orders-payments-refunds.e2e-spec.ts`], [Menguji siklus transaksi nyata: buat pesanan (*checkout*), validasi stok tereservasi, simulasi bayar sukses, perubahan status admin, pembatalan, serta pengajuan & persetujuan *refund* dengan pengembalian stok 1 kali.],
    [`test/dashboard-reviews-outfits.e2e-spec.ts`], [Menguji CRUD outfit (hingga 8 produk), penulisan ulasan hanya setelah `DELIVERED`, balasan admin, statistik dashboard, serta tombol kirim surel ringkasan mingguan.],
  ),
  caption: [Penjelasan file pengujian End-to-End di `apps/backend/test/`],
)

== Ringkasan Skema Basis Data (19 Tabel Relasional)
Skema lengkap berada di file `apps/backend/prisma/schema.prisma` dan terbagi ke dalam enam kelompok:
+ *Akun dan Keamanan (4 tabel)*: `User`, `RefreshToken`, `PasswordResetToken`, `Address`.
+ *Katalog Produk (5 tabel)*: `Category`, `Subcategory`, `Product`, `ProductImage`, `ProductVariant`.
+ *Koleksi Try the Look (2 tabel)*: `Outfit`, `OutfitProduct`.
+ *Transaksi (4 tabel)*: `Order`, `OrderItem`, `Payment`, `Refund`.
+ *Audit Stok (1 tabel)*: `InventoryMovement`.
+ *Ulasan dan Pengaturan Toko (3 tabel)*: `Review`, `ReviewReply`, `StoreSetting`.

Data *cart* (keranjang) dan *wishlist* sengaja tidak disimpan sebagai tabel database, melainkan di `localStorage` browser per pengguna agar respons klik terasa instan. Meski demikian, setiap kali pengguna menekan *Checkout*, backend tetap memverifikasi ulang harga asli, status produk aktif, dan ketersediaan stok langsung dari PostgreSQL agar tidak ada manipulasi dari sisi browser.

// ============================================================
// BAB 5 — PENGUJIAN DAN DEPLOYMENT
// ============================================================

= PENGUJIAN DAN DEPLOYMENT

== Hasil Pengujian Otomatis Backend dan Cakupan Kode (*Coverage*)
Sesuai persyaratan tugas akhir Pemrograman Framework, pengujian otomatis sisi server dilakukan menggunakan *Jest*, *Supertest* (alat simulasi permintaan HTTP nyata ke server), dan `@nestjs/testing` dengan target *code coverage* (persentase baris kode yang ikut teruji) minimal 70%.

Pada pengujian ulang tanggal 20 Desember 2026 pukul 20.55 WIB melalui perintah `pnpm --filter @vestyle/backend run test:cov` (waktu eksekusi `32,604` detik), seluruh rangkaian uji lulus tanpa kesalahan:
- *Unit Test* (uji fungsi terpisah): 10 *test suite* lulus.
- *E2E Test* (uji *End-to-End*, yaitu simulasi alur permintaan HTTP penuh dari awal sampai akhir): 6 *test suite* lulus (`app`, `auth`, `addresses`, `products`, `orders-payments-refunds`, dan `dashboard-reviews-outfits`; pada eksekusi terpisah `test:e2e` tercatat `18/18` pengujian lulus dalam `70,4` detik).
- *Total*: *16 dari 16 suite lulus (56 dari 56 test lulus)*.

#figure(
  table(
    columns: (35%, 25%, 20%, 20%),
    align: (left, center, center, center),
    table.header([*Metrik Cakupan (Coverage)*], [*Hasil Aktual*], [*Syarat Minimal*], [*Status*]),
    [Statements (Pernyataan Kode)], [82,87%], [70,00%], [Lulus],
    [Functions (Fungsi)], [88,79%], [70,00%], [Lulus],
    [Lines (Baris Kode)], [82,55%], [70,00%], [Lulus],
    [Branches (Percabangan Logika)], [55,09%], [Tidak dibatasi], [Tercatat],
  ),
  caption: [Ringkasan hasil code coverage backend VESTYLE (Jest, 20 Desember 2026 pukul 20.55 WIB)],
)

#figure(
  image("report-assets/10-backend-coverage-test.png", width: 88%),
  caption: [Bukti output terminal code coverage backend Jest (`test:cov`, 16/16 suite, 56/56 test lulus)],
)

#figure(
  image("report-assets/09-backend-e2e-test.png", width: 92%),
  caption: [Bukti output terminal pengujian End-to-End (E2E) backend menggunakan Jest dan Supertest (6/6 suite, 18/18 test lulus)],
)

Selain pengujian backend, pemeriksaan kode sisi *frontend* dan *backend* menggunakan `eslint` (pemeriksa kerapian kode), `tsc` (pemeriksa tipe data TypeScript), `vite build`, dan `nest build` juga seluruhnya lulus tanpa *error*.

== Arsitektur Deployment (Penerbitan Web ke Internet)
Agar website dapat diakses publik secara gratis tanpa kartu kredit/debit, aplikasi VESTYLE diterbitkan (*deploy*) menggunakan tiga layanan awan (*cloud*) yang saling terhubung:
+ *Frontend — Vercel (`https://vestyle.vercel.app`)*: Menyajikan hasil *build* React/Vite lewat *CDN* (jaringan server global untuk mempercepat pemuatan halaman) beserta aturan `vercel.json` agar halaman seperti `/outfits` atau `/admin/products` tidak menampilkan *error* 404 ketika pengguna menekan tombol *refresh*.
+ *Backend — Microsoft Azure App Service Linux (`vestyle-api-mahen`)*: Memanfaatkan paket *Azure for Students* (kredit gratis US\$100 selama 365 hari) dengan spesifikasi *Basic B1* di wilayah *East Asia* dan fitur *Always On* (server selalu menyala sehingga tidak lambat akibat "tertidur" seperti layanan gratis lain). Server ini dipilih memakai sistem operasi *Linux Node 22 LTS* karena beberapa pustaka seperti `argon2` dan `@prisma/client` membutuhkan *native binary* (file mesin khusus sistem operasi) versi Linux (`debian-openssl-3.0.x`), serta jauh lebih ringan dan stabil dibandingkan server Windows.
+ *Basis Data — Supabase PostgreSQL*: Menyimpan 19 tabel data secara terpisah dan permanen, menggunakan *transaction pooler* (jalur pengelolaan koneksi database agar tidak kewalahan) pada port `6543` untuk transaksi aplikasi dan port `5432` untuk migrasi struktur tabel.

Seluruh konfigurasi variabel lingkungan penting di Azure (termasuk `FRONTEND_URL` dan `CORS_ORIGIN` yang mengarah ke `https://vestyle.vercel.app`) telah terpasang. Perbaikan cadangan otomatis (*fallback*) pada `email.service.ts` juga telah aktif sehingga log server Azure mencatat koneksi `SMTP transporter configured via smtp.gmail.com:465`.
