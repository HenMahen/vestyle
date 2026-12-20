# USER STORIES --- Fashion E-Commerce

> **Dokumen kebutuhan fungsional dan teknis**\
> Versi: 2.0\
> Status: Requirement hasil klarifikasi\
> Platform: Fashion E-Commerce Web Application

------------------------------------------------------------------------

## 1. Gambaran Umum

Aplikasi ini merupakan platform e-commerce fashion yang memungkinkan
Customer menjelajahi katalog produk pakaian, memilih varian, menyimpan
produk favorit, mengelola keranjang, melakukan checkout, membayar
pesanan melalui simulasi pembayaran, memantau status pesanan, serta
memberikan ulasan.

Admin bertanggung jawab mengelola produk, stok, pesanan, ulasan, dan
melihat ringkasan penjualan. **Admin tidak memiliki fitur untuk
mengelola kategori maupun subkategori produk.** Kategori dan subkategori
merupakan data yang disediakan/dikelola di luar ruang lingkup fitur
Admin aplikasi ini.

Dokumen ini menggabungkan kebutuhan fungsional hasil tanya-jawab dan
kebutuhan teknis tugas akhir Framework Programming. Jika suatu detail
belum ditentukan, hal tersebut ditandai pada bagian *Asumsi dan Hal yang
Perlu Diputuskan*, bukan dianggap sebagai keputusan final.

## 2. Tujuan Sistem

1.  Menyediakan pengalaman belanja fashion secara online.
2.  Memudahkan Customer menemukan produk melalui pencarian, filter, dan
    pengurutan.
3.  Mendukung pengelolaan produk dan stok berdasarkan varian.
4.  Menyediakan alur keranjang, checkout, pembayaran simulasi, pesanan,
    pembatalan, dan refund.
5.  Menyediakan dashboard ringkasan penjualan untuk Admin.
6.  Menerapkan autentikasi, otorisasi, validasi, penyimpanan file, dan
    pengujian backend.

## 3. Aktor dan Hak Akses

Sistem memiliki dua role:

  -----------------------------------------------------------------------
  Aktor                               Deskripsi
  ----------------------------------- -----------------------------------
  Guest                               Pengunjung yang belum login. Dapat
                                      menjelajahi katalog dan melihat
                                      detail produk.

  Customer                            Pengguna terdaftar yang dapat
                                      menggunakan fitur belanja, pesanan,
                                      alamat, Wishlist, dan review.

  Admin                               Pengelola operasional yang dapat
                                      mengelola produk, stok, pesanan,
                                      dan review serta melihat dashboard.
  -----------------------------------------------------------------------

### 3.1 Matriks Hak Akses

  Fitur                                          Guest   Customer       Admin
  -------------------------------------------- ------- ---------- -----------
  Melihat katalog dan detail produk                 Ya         Ya          Ya
  Mencari, memfilter, dan mengurutkan produk        Ya         Ya          Ya
  Mengelola Cart                                 Tidak         Ya       Tidak
  Mengelola Wishlist                             Tidak         Ya       Tidak
  Checkout dan membuat pesanan                   Tidak         Ya       Tidak
  Melihat pesanan sendiri                        Tidak         Ya       Tidak
  Mengelola alamat sendiri                       Tidak         Ya       Tidak
  Membuat/mengubah review pembelian sendiri      Tidak         Ya       Tidak
  Mengelola produk dan variannya                 Tidak      Tidak          Ya
  Mengelola stok                                 Tidak      Tidak          Ya
  Mengelola pesanan                              Tidak      Tidak          Ya
  Mengelola review dan membalas review           Tidak      Tidak          Ya
  Melihat dashboard penjualan                    Tidak      Tidak          Ya
  Mengelola kategori/subkategori                 Tidak      Tidak   **Tidak**

## 4. Aturan Bisnis Global

### 4.1 Katalog dan Produk

1.  Kategori utama yang tersedia adalah **Men** dan **Women**.
2.  Kategori dan subkategori tidak dapat dikelola oleh Admin melalui
    aplikasi.
3.  Produk dapat memiliki beberapa gambar.
4.  Admin dapat memilih gambar utama (*primary image*) dan mengatur
    urutan gambar.
5.  Produk dapat memiliki varian ukuran (*size*) dan warna (*color*).
6.  Stok dicatat per kombinasi varian. Contoh: ukuran M warna Black
    memiliki stok tersendiri dari ukuran M warna White.
7.  Produk memiliki status `DRAFT`, `ACTIVE`, atau `ARCHIVED`.
8.  Hanya produk yang berstatus `ACTIVE` yang ditampilkan sebagai produk
    yang dapat dibeli.
9.  Produk dapat menjadi bagian dari lebih dari satu outfit.
10. Satu outfit dapat berisi maksimal empat produk.
11. Setiap outfit memiliki nama outfit, deskripsi singkat styling, satu gambar cover editorial (foto model mengenakan look lengkap yang diunggah Admin), dan tag gender model (Men atau Women).
12. Total harga outfit dihitung secara dinamis dari akumulasi harga produk penyusun yang aktif (bukan produk fisik terpisah dan tidak ada harga bundle diskon khusus).
13. Fitur Shop This Look memungkinkan Customer memilih satu, sebagian, atau seluruh produk dari outfit, memilih varian ukuran dan warna per produk, lalu menambahkannya ke Cart sebagai item produk individual.
14. Jika ada produk dalam outfit yang kehabisan stok, outfit tetap ditampilkan pada katalog/showcase, namun produk yang habis stok ditandai dengan label `OUT OF STOCK` dan dinonaktifkan dari pemilihan.

### 4.2 Cart dan Wishlist

1.  Customer harus login untuk menggunakan Cart dan Wishlist.
2.  Data Cart dan Wishlist disimpan menggunakan Local Storage pada
    browser.
3.  Data harus dipisahkan berdasarkan identitas Customer. Cart dan
    Wishlist milik Customer A hanya dapat diakses kembali oleh Customer
    A, bukan Customer B pada browser yang sama.
4.  Data Local Storage bukan sumber kebenaran untuk harga, ketersediaan,
    atau stok. Backend harus memvalidasi ulang data tersebut.
5.  Wishlist tetap menampilkan produk yang stoknya habis dengan label
    `OUT OF STOCK`.
6.  Penambahan produk ke Cart menampilkan notifikasi kecil dan
    memperbarui jumlah item pada ikon Cart.
7.  Produk tanpa varian dapat langsung ditambahkan ke Cart.
8.  Produk yang memiliki varian mengharuskan Customer memilih varian
    terlebih dahulu.
9.  Produk yang stoknya habis tidak dapat ditambahkan ke Cart.
10. Customer dapat mengubah kuantitas item Cart selama jumlahnya tidak
    melebihi stok varian yang tersedia.
11. Customer dapat memilih item Cart yang akan dibeli menggunakan
    checkbox per item.
12. Saat checkout, item yang stoknya habis dilewati dan Customer diberi
    notifikasi. Customer tetap dapat melanjutkan pembelian item lain
    yang tersedia.

### 4.3 Harga dan Stok

1.  Backend menjadi sumber kebenaran harga dan stok.
2.  Jika harga produk berubah ketika produk berada di Cart, perubahan
    harga diperbarui dan Customer diberi notifikasi.
3.  Jika terjadi perubahan harga pada item yang akan dibeli, Customer
    harus menyetujui harga terbaru sebelum melanjutkan checkout.
4.  Order menyimpan *price snapshot* pada saat order dibuat. Perubahan
    harga produk setelah order dibuat tidak mengubah harga pada order
    tersebut.
5.  Stok direservasi selama satu jam sejak order dibuat.
6.  Jika order berstatus `UNPAID` kedaluwarsa atau dibatalkan, reservasi
    stok dilepaskan.
7.  Jika order yang sudah dibayar dibatalkan dan refund disetujui, stok
    dikembalikan setelah persetujuan refund.
8.  Pengembalian stok harus dilakukan satu kali saja untuk setiap item
    yang memenuhi syarat, meskipun proses persetujuan atau permintaan
    diproses ulang.

### 4.4 Checkout dan Pembayaran

1.  Satu order dapat berisi beberapa produk dan menggunakan satu alamat
    pengiriman.
2.  Customer dapat memilih satu alamat yang tersimpan saat checkout.
3.  Ringkasan checkout menampilkan produk, alamat, metode pembayaran,
    biaya pengiriman, dan total pembayaran.
4.  Metode pembayaran yang tersedia adalah:
    -   Bank Transfer
    -   E-Wallet
5.  Pembayaran merupakan simulasi, bukan integrasi payment gateway
    sungguhan.
6.  Customer melakukan simulasi pembayaran dengan memilih metode
    pembayaran dan menekan tombol **Simulate Successful Payment**.
7.  Order yang belum dibayar memiliki batas waktu pembayaran satu jam
    sejak order dibuat.
8.  Backend harus memvalidasi waktu kedaluwarsa dan status order ketika
    permintaan pembayaran diproses. Order yang sudah `EXPIRED` tidak
    boleh berubah menjadi `PAID`.
9.  Setelah order dibuat, Customer diarahkan ke halaman detail order
    yang menampilkan informasi pembayaran dan countdown.
10. Customer dapat kembali melanjutkan pembayaran pada order yang sama
    selama order belum kedaluwarsa.

### 4.5 Status Order, Pembatalan, dan Refund

Status order, pembayaran, dan refund merupakan tiga hal berbeda dan
harus disimpan secara terpisah.

**Status order:**

-   `UNPAID`
-   `PAID`
-   `PROCESSING`
-   `SHIPPED`
-   `DELIVERED`
-   `CANCELLED`
-   `EXPIRED`

**Status pembayaran:**

-   `PENDING`
-   `PAID`
-   `FAILED` (jika diperlukan untuk hasil simulasi pembayaran)

**Status refund:**

-   `NOT_REQUESTED`
-   `REFUND_PENDING`
-   `REFUNDED`
-   `REFUND_REJECTED`

Aturan alur:

1.  Setelah order dibuat, status awal order adalah `UNPAID` dan
    pembayaran `PENDING`.
2.  Setelah pembayaran simulasi berhasil dan validasi backend lolos,
    order menjadi `PAID`.
3.  Admin dapat memperbarui progres order menjadi `PROCESSING`,
    `SHIPPED`, dan `DELIVERED`.
4.  Customer dapat membatalkan order sebelum status `PROCESSING`.
5.  Pembatalan order yang belum dibayar menghasilkan status `CANCELLED`
    dan reservasi stok dilepaskan.
6.  Jika Customer membatalkan order yang sudah dibayar, Customer wajib
    memberikan alasan pembatalan. Order menjadi `CANCELLED` dan refund
    otomatis dibuat dengan status `REFUND_PENDING`.
7.  Customer dapat mengajukan refund ketika order berstatus `PAID`,
    `PROCESSING`, atau `SHIPPED`, selama belum `DELIVERED`.
8.  Pengajuan refund dari halaman detail order harus menyertakan alasan.
9.  Admin memproses pengajuan refund dan dapat menyetujui atau
    menolaknya.
10. Jika refund disetujui, status refund menjadi `REFUNDED` dan stok
    dikembalikan.
11. Jika refund ditolak, status refund menjadi `REFUND_REJECTED` dan
    stok tidak dikembalikan.
12. Refund tidak dapat diajukan setelah order berstatus `DELIVERED`.
13. Customer dapat melihat seluruh order dalam satu halaman dan
    memfilter berdasarkan status.
14. Detail order menampilkan timeline:
    `Order Created → Paid → Processing → Shipped → Delivered`. Tahap
    yang sedang berlangsung harus ditandai dengan jelas.
15. Customer dapat melihat status dan tanggal pengiriman, tetapi tidak
    membutuhkan integrasi pelacakan kurir.

### 4.6 Review

1.  Customer hanya dapat memberikan review untuk produk dari order yang
    telah berstatus `DELIVERED`.
2.  Review berisi rating 1--5 dan komentar teks.
3.  Review tidak mendukung unggahan foto pada versi MVP.
4.  Customer hanya dapat memiliki satu review untuk satu item pembelian
    yang sama.
5.  Customer dapat mengubah review yang telah dibuat untuk pembelian
    tersebut, tetapi tidak dapat membuat review baru untuk pembelian
    yang sama.
6.  Admin dapat melihat dan menghapus review.
7.  Admin dapat memberikan maksimal satu balasan untuk setiap review.

### 4.7 Alamat

1.  Customer dapat menambahkan, mengubah, dan menghapus alamat.
2.  Customer dapat menetapkan satu alamat sebagai alamat utama.
3.  Customer dapat memilih alamat pengiriman yang akan digunakan pada
    checkout.
4.  Satu order menyimpan snapshot alamat pengiriman yang digunakan saat
    checkout agar perubahan alamat profil tidak mengubah alamat order
    yang sudah dibuat.

### 4.8 Email

Email pada implementasi produksi/demo menggunakan **Nodemailer + Gmail SMTP** (Google App Password, 8 event notifikasi aktif).

Email yang dikirim:

1.  Welcome email setelah akun berhasil dibuat. Tidak ada proses
    verifikasi email; Customer dapat langsung login.
2.  Konfirmasi order setelah order berhasil dibuat.
3.  Email reset password yang berisi tautan dengan token yang
    kedaluwarsa setelah **5 menit**.

## 5. User Stories

Format: **Sebagai \[aktor\], saya ingin \[kebutuhan\], sehingga
\[manfaat\].**

### 5.1 Authentication dan Account

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-AUTH-01              Sebagai Guest, saya     Must
                          ingin mendaftar         
                          menggunakan nama,       
                          email, dan password     
                          agar dapat memiliki     
                          akun.                   

  US-AUTH-02              Sebagai Customer, saya  Must
                          ingin langsung login    
                          setelah registrasi      
                          tanpa verifikasi email  
                          agar dapat segera       
                          menggunakan aplikasi.   

  US-AUTH-03              Sebagai Customer, saya  Must
                          ingin login menggunakan 
                          email dan password agar 
                          dapat mengakses fitur   
                          akun.                   

  US-AUTH-04              Sebagai Customer, saya  Must
                          ingin mengubah nama,    
                          email, nomor telepon,   
                          dan password agar       
                          informasi akun tetap    
                          mutakhir.               

  US-AUTH-05              Sebagai Customer, saya  Must
                          ingin meminta reset     
                          password melalui email  
                          agar dapat memperoleh   
                          kembali akses akun.     

  US-AUTH-06              Sebagai Customer, saya  Must
                          ingin menggunakan       
                          tautan reset password   
                          yang memiliki token     
                          kedaluwarsa 5 menit     
                          agar proses reset lebih 
                          aman.                   

  US-AUTH-07              Sebagai Admin, saya     Must
                          ingin mengakses fitur   
                          Admin sesuai role agar  
                          fitur operasional tidak 
                          dapat diakses Customer. 
  -----------------------------------------------------------------------

### 5.2 Homepage dan Catalog

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-CAT-01               Sebagai Guest atau      Should
                          Customer, saya ingin    
                          melihat homepage dengan 
                          visual Liquid Blob      
                          Masking agar mendapat   
                          pengalaman visual yang  
                          menarik.                

  US-CAT-02               Sebagai Guest atau      Must
                          Customer, saya ingin    
                          memilih kategori Men    
                          atau Women dan langsung 
                          menuju halaman kategori 
                          tersebut.               

  US-CAT-03               Sebagai Guest atau      Must
                          Customer, saya ingin    
                          melihat katalog produk  
                          berdasarkan kategori    
                          agar mudah menemukan    
                          produk.                 

  US-CAT-04               Sebagai Guest atau      Must
                          Customer, saya ingin    
                          mencari produk          
                          berdasarkan nama,       
                          deskripsi, kategori,    
                          atau SKU agar dapat     
                          menemukan produk        
                          tertentu.               

  US-CAT-05               Sebagai Guest atau      Must
                          Customer, saya ingin    
                          memfilter produk        
                          berdasarkan kategori,   
                          rentang harga, ukuran,  
                          warna, dan ketersediaan 
                          stok.                   

  US-CAT-06               Sebagai Guest atau      Must
                          Customer, saya ingin    
                          mengurutkan produk      
                          berdasarkan terbaru,    
                          harga termurah, harga   
                          termahal, dan           
                          popularitas.            

  US-CAT-07               Sebagai Guest atau      Must
                          Customer, saya ingin    
                          katalog memuat produk   
                          berikutnya ketika saya  
                          melakukan scroll agar   
                          penjelajahan terasa     
                          berkelanjutan.          

  US-CAT-08               Sebagai Guest atau      Must
                          Customer, saya ingin    
                          melihat detail produk   
                          beserta nama, harga,    
                          deskripsi, dan gambar   
                          agar dapat menilai      
                          produk sebelum membeli. 

  US-CAT-09               Sebagai Guest atau      Should
                          Customer, saya ingin    
                          melihat produk dalam    
                          visual showcase agar    
                          koleksi produk lebih    
                          menarik untuk           
                          dijelajahi.             

  US-CAT-10               Sebagai Guest atau      Should
                          Customer, saya ingin    
                          melihat detail outfit   
                          (nama, deskripsi, cover 
                          editorial, tag gender,  
                          harga dinamis, daftar   
                          produk) dan menggunakan 
                          fitur Shop This Look    
                          untuk memilih varian    
                          dan memasukkan produk   
                          terpilih ke Cart.       
  -----------------------------------------------------------------------

**Ketentuan teknis katalog:**

-   Setiap permintaan katalog mengambil 12 produk.
-   Frontend menggunakan infinite scroll untuk meminta halaman
    berikutnya.
-   Search, filter, sorting, dan pagination diproses melalui API
    backend.
-   Popularitas dihitung berdasarkan jumlah unit produk yang terjual.
-   Kategori utama adalah Men dan Women. Admin tidak dapat membuat,
    mengubah, atau menghapus kategori maupun subkategori.

### 5.3 Product Detail, Cart, dan Wishlist

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-CART-01              Sebagai Customer, saya  Must
                          ingin membuka detail    
                          produk melalui Side     
                          Drawer ketika memilih   
                          produk pada showcase    
                          agar dapat melihat      
                          informasi tanpa         
                          meninggalkan halaman.   

  US-CART-02              Sebagai Customer, saya  Must
                          ingin memilih ukuran    
                          dan warna pada Side     
                          Drawer jika produk      
                          memiliki varian agar    
                          varian yang dibeli      
                          sesuai kebutuhan.       

  US-CART-03              Sebagai Customer, saya  Must
                          ingin langsung          
                          menambahkan produk      
                          tanpa varian ke Cart    
                          agar proses belanja     
                          lebih praktis.          

  US-CART-04              Sebagai Customer, saya  Must
                          ingin melihat label Out 
                          of Stock dan tombol Add 
                          to Cart yang nonaktif   
                          ketika stok habis agar  
                          tidak memesan produk    
                          yang tidak tersedia.    

  US-CART-05              Sebagai Customer, saya  Must
                          ingin mendapat          
                          notifikasi kecil dan    
                          pembaruan jumlah Cart   
                          setelah menambahkan     
                          produk agar mengetahui  
                          bahwa tindakan          
                          berhasil.               

  US-CART-06              Sebagai Customer, saya  Must
                          ingin mengubah          
                          kuantitas item Cart     
                          selama stok mencukupi   
                          agar dapat menentukan   
                          jumlah pembelian.       

  US-CART-07              Sebagai Customer, saya  Must
                          ingin memilih item Cart 
                          menggunakan checkbox    
                          agar dapat menentukan   
                          produk yang akan        
                          dibeli.                 

  US-CART-08              Sebagai Customer, saya  Must
                          ingin mendapatkan       
                          notifikasi jika harga   
                          produk berubah dan      
                          menyetujui harga        
                          terbaru sebelum         
                          checkout agar tidak ada 
                          perubahan harga tanpa   
                          persetujuan.            

  US-CART-09              Sebagai Customer, saya  Must
                          ingin item yang         
                          kehabisan stok dilewati 
                          saat checkout dan       
                          mendapat notifikasi     
                          agar item lain yang     
                          tersedia tetap dapat    
                          dibeli.                 

  US-WISH-01              Sebagai Customer, saya  Must
                          ingin menyimpan produk  
                          ke Wishlist agar dapat  
                          melihatnya kembali      
                          nanti.                  

  US-WISH-02              Sebagai Customer, saya  Must
                          ingin melihat Wishlist  
                          yang tersimpan agar     
                          dapat mengakses produk  
                          favorit.                

  US-WISH-03              Sebagai Customer, saya  Must
                          ingin tetap melihat     
                          produk Wishlist yang    
                          habis stok dengan label 
                          Out of Stock agar       
                          mengetahui status       
                          ketersediaannya.        

  US-WISH-04              Sebagai Customer, saya  Must
                          ingin Cart dan Wishlist 
                          saya tetap tersedia     
                          setelah login kembali,  
                          tetapi terpisah dari    
                          akun Customer lain pada 
                          browser yang sama.      
  -----------------------------------------------------------------------

### 5.4 Checkout dan Order

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-ORD-01               Sebagai Customer, saya  Must
                          ingin menyimpan         
                          beberapa alamat dan     
                          memilih salah satunya   
                          saat checkout agar      
                          pengiriman sesuai       
                          tujuan.                 

  US-ORD-02               Sebagai Customer, saya  Must
                          ingin melihat ringkasan 
                          produk, alamat, metode  
                          pembayaran, ongkos      
                          kirim, dan total        
                          sebelum membuat order   
                          agar dapat memeriksa    
                          pembelian.              

  US-ORD-03               Sebagai Customer, saya  Must
                          ingin memilih Bank      
                          Transfer atau E-Wallet  
                          sebagai metode          
                          pembayaran agar dapat   
                          menentukan metode       
                          simulasi pembayaran.    

  US-ORD-04               Sebagai Customer, saya  Must
                          ingin membuat satu      
                          order yang dapat berisi 
                          beberapa produk dengan  
                          satu alamat pengiriman  
                          agar checkout lebih     
                          praktis.                

  US-ORD-05               Sebagai Customer, saya  Must
                          ingin melihat halaman   
                          detail order setelah    
                          order dibuat agar dapat 
                          memeriksa informasi     
                          pembayaran.             

  US-ORD-06               Sebagai Customer, saya  Must
                          ingin melihat countdown 
                          pembayaran selama satu  
                          jam agar mengetahui     
                          batas waktu pembayaran. 

  US-ORD-07               Sebagai Customer, saya  Must
                          ingin melanjutkan       
                          pembayaran pada order   
                          yang sama selama belum  
                          kedaluwarsa agar tidak  
                          perlu membuat order     
                          baru.                   

  US-ORD-08               Sebagai Customer, saya  Must
                          ingin melakukan         
                          simulasi pembayaran     
                          dengan tombol Simulate  
                          Successful Payment agar 
                          alur pembayaran dapat   
                          diuji tanpa payment     
                          gateway sungguhan.      

  US-ORD-09               Sebagai Customer, saya  Must
                          ingin melihat daftar    
                          semua order dan         
                          memfilternya            
                          berdasarkan status agar 
                          mudah melacak           
                          pembelian.              

  US-ORD-10               Sebagai Customer, saya  Must
                          ingin melihat timeline  
                          status order dan        
                          penanda tahap saat ini  
                          agar dapat memahami     
                          progres pesanan.        

  US-ORD-11               Sebagai Customer, saya  Must
                          ingin melihat status    
                          dan tanggal pengiriman  
                          agar mengetahui         
                          perkembangan            
                          pengiriman.             

  US-ORD-12               Sebagai Customer, saya  Must
                          ingin membatalkan order 
                          sebelum status          
                          Processing agar dapat   
                          membatalkan pesanan     
                          yang belum diproses.    

  US-ORD-13               Sebagai Customer, saya  Must
                          ingin wajib mengisi     
                          alasan ketika           
                          membatalkan order yang  
                          sudah dibayar agar      
                          alasan pembatalan       
                          tercatat dan refund     
                          otomatis diajukan.      
  -----------------------------------------------------------------------

### 5.5 Refund

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-REF-01               Sebagai Customer, saya  Must
                          ingin mengajukan refund 
                          dari halaman detail     
                          order dengan            
                          menyertakan alasan agar 
                          permintaan refund dapat 
                          diproses.               

  US-REF-02               Sebagai Customer, saya  Must
                          ingin mengajukan refund 
                          pada order berstatus    
                          PAID, PROCESSING, atau  
                          SHIPPED selama belum    
                          DELIVERED agar dapat    
                          meminta pengembalian    
                          dana sebelum pesanan    
                          selesai.                

  US-REF-03               Sebagai Admin, saya     Must
                          ingin melihat daftar    
                          pengajuan refund agar   
                          dapat meninjau          
                          permintaan Customer.    

  US-REF-04               Sebagai Admin, saya     Must
                          ingin menyetujui atau   
                          menolak pengajuan       
                          refund agar keputusan   
                          refund dapat dicatat.   

  US-REF-05               Sebagai Customer, saya  Must
                          ingin melihat status    
                          refund agar mengetahui  
                          apakah permintaan saya  
                          sedang diproses,        
                          disetujui, atau         
                          ditolak.                
  -----------------------------------------------------------------------

### 5.6 Review

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-REV-01               Sebagai Customer, saya  Must
                          ingin memberikan rating 
                          1--5 dan komentar pada  
                          produk yang telah saya  
                          terima agar dapat       
                          membagikan pengalaman   
                          pembelian.              

  US-REV-02               Sebagai Customer, saya  Must
                          ingin mengubah review   
                          untuk item pembelian    
                          yang sama agar dapat    
                          memperbarui penilaian   
                          tanpa membuat review    
                          duplikat.               

  US-REV-03               Sebagai Admin, saya     Must
                          ingin melihat review    
                          Customer agar dapat     
                          memantau umpan balik    
                          produk.                 

  US-REV-04               Sebagai Admin, saya     Should
                          ingin menghapus review  
                          agar dapat menangani    
                          review yang tidak       
                          sesuai kebijakan.       

  US-REV-05               Sebagai Admin, saya     Should
                          ingin memberikan satu   
                          balasan pada setiap     
                          review agar dapat       
                          menanggapi masukan      
                          Customer.               
  -----------------------------------------------------------------------

### 5.7 Admin --- Product dan Inventory

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-ADM-01               Sebagai Admin, saya     Must
                          ingin menambahkan       
                          produk melalui wizard   
                          berurutan (informasi    
                          dasar, gambar, varian,  
                          stok) agar proses input 
                          produk terstruktur.     

  US-ADM-02               Sebagai Admin, saya     Must
                          ingin mengubah          
                          informasi produk agar   
                          data katalog tetap      
                          mutakhir.               

  US-ADM-03               Sebagai Admin, saya     Must
                          ingin menghapus atau    
                          mengarsipkan produk     
                          sesuai kebutuhan        
                          operasional agar        
                          katalog tetap           
                          terkelola.              

  US-ADM-04               Sebagai Admin, saya     Must
                          ingin mengunggah        
                          beberapa gambar untuk   
                          satu produk agar        
                          Customer dapat melihat  
                          produk dari beberapa    
                          sisi.                   

  US-ADM-05               Sebagai Admin, saya     Must
                          ingin memilih gambar    
                          utama dan mengatur      
                          urutan gambar produk    
                          agar tampilan katalog   
                          sesuai kebutuhan.       

  US-ADM-06               Sebagai Admin, saya     Must
                          ingin mengelola varian  
                          ukuran dan warna agar   
                          produk memiliki pilihan 
                          yang sesuai.            

  US-ADM-07               Sebagai Admin, saya     Must
                          ingin mengelola stok    
                          untuk setiap kombinasi  
                          ukuran dan warna agar   
                          ketersediaan produk     
                          tercatat secara akurat. 

  US-ADM-08               Sebagai Admin, saya     Must
                          ingin mengatur status   
                          produk menjadi Draft,   
                          Active, atau Archived   
                          agar dapat mengontrol   
                          visibilitas produk.     

  US-ADM-09               Sebagai Admin, saya     Must
                          ingin melihat produk    
                          dengan stok kurang dari 
                          lima sebagai low-stock  
                          products agar dapat     
                          melakukan restock.      

  US-ADM-10               Sebagai Admin, saya     Should
                          ingin mengelola outfit  
                          (nama, deskripsi        
                          singkat, tag gender,    
                          unggah 1 foto cover     
                          editorial, dan memilih  
                          maksimal empat produk)  
                          agar rekomendasi outfit 
                          lengkap dan menarik.    
  -----------------------------------------------------------------------

**Batasan hak Admin:** Admin tidak dapat menambah, mengubah, menghapus,
atau mengelola kategori maupun subkategori.

### 5.8 Admin --- Order dan Dashboard

  -----------------------------------------------------------------------
  ID                      User Story              Prioritas
  ----------------------- ----------------------- -----------------------
  US-ADM-11               Sebagai Admin, saya     Must
                          ingin melihat daftar    
                          order agar dapat        
                          memantau transaksi      
                          Customer.               

  US-ADM-12               Sebagai Admin, saya     Must
                          ingin melihat detail    
                          order beserta informasi 
                          pembayaran agar dapat   
                          memeriksa transaksi.    

  US-ADM-13               Sebagai Admin, saya     Must
                          ingin memperbarui       
                          status order sesuai     
                          tahapan pemrosesan agar 
                          Customer dapat melihat  
                          progres pesanan.        

  US-ADM-14               Sebagai Admin, saya     Must
                          ingin memproses refund  
                          dengan simulasi         
                          pengembalian dana agar  
                          alur refund dapat diuji 
                          tanpa integrasi layanan 
                          keuangan sungguhan.     

  US-ADM-15               Sebagai Admin, saya     Must
                          ingin melihat ringkasan 
                          penjualan pada          
                          dashboard agar dapat    
                          memantau performa toko. 

  US-ADM-16               Sebagai Admin, saya     Must
                          ingin melihat produk    
                          terlaris berdasarkan    
                          jumlah unit terjual     
                          agar dapat mengetahui   
                          produk dengan penjualan 
                          tertinggi.              

  US-ADM-17               Sebagai Admin, saya     Must
                          ingin melihat daftar    
                          produk dengan stok      
                          kurang dari lima agar   
                          dapat mengantisipasi    
                          kehabisan stok.         
  -----------------------------------------------------------------------

## 6. Kebutuhan Fungsional

  -----------------------------------------------------------------------
  ID                                  Kebutuhan
  ----------------------------------- -----------------------------------
  FR-01                               Sistem menyediakan registrasi,
                                      login, logout, dan pengelolaan
                                      akun.

  FR-02                               Sistem menggunakan autentikasi
                                      berbasis JWT access token dan
                                      refresh token.

  FR-03                               Sistem menerapkan role Customer dan
                                      Admin serta pembatasan akses
                                      melalui guard/middleware.

  FR-04                               Sistem melakukan hashing password
                                      sebelum menyimpannya.

  FR-05                               Sistem menyediakan katalog, detail
                                      produk, pencarian, filter, sorting,
                                      dan pagination.

  FR-06                               Sistem menyediakan pengelolaan Cart
                                      dan Wishlist per Customer pada
                                      Local Storage.

  FR-07                               Sistem menyediakan pengelolaan
                                      alamat Customer.

  FR-08                               Sistem menyediakan checkout dan
                                      pembuatan order.

  FR-09                               Sistem menyediakan simulasi
                                      pembayaran Bank Transfer dan
                                      E-Wallet.

  FR-10                               Sistem mengelola reservasi stok,
                                      kedaluwarsa order, pembatalan, dan
                                      refund.

  FR-11                               Sistem menyediakan pengelolaan
                                      produk, gambar, varian, dan stok
                                      oleh Admin.

  FR-12                               Sistem menyediakan pengelolaan
                                      review oleh Customer dan Admin.

  FR-13                               Sistem mengirim welcome email,
                                      konfirmasi order, dan email reset
                                      password.

  FR-14                               Sistem menyediakan dashboard
                                      penjualan, produk terlaris, dan
                                      low-stock products.

  FR-15                               Sistem menyimpan gambar produk pada
                                      penyimpanan lokal server.

  FR-16                               Sistem menyediakan pengelolaan dan
                                      tampilan outfit (nama, deskripsi
                                      singkat, tag gender Men/Women, 1
                                      foto cover editorial, hingga 4
                                      produk), total harga dinamis, serta
                                      fitur Shop This Look untuk memilih
                                      varian dan menambahkan produk
                                      terpilih ke Cart secara individual.
  -----------------------------------------------------------------------

## 7. Kebutuhan Non-Fungsional dan Teknis

### 7.1 Arsitektur dan Teknologi

1.  Frontend menggunakan framework modern atau template engine.
2.  Backend menggunakan NestJS.
3.  Backend menyediakan REST API untuk fitur utama.
4.  Struktur aplikasi memisahkan tanggung jawab controller, service, dan
    data-access layer sesuai arsitektur yang digunakan.
5.  Validasi input dilakukan di backend.

### 7.2 Keamanan

1.  Password wajib disimpan dalam bentuk hash, bukan plaintext.
2.  Endpoint privat harus memerlukan autentikasi.
3.  Endpoint Admin harus memeriksa role Admin.
4.  Input pengguna harus divalidasi dan kesalahan ditangani dengan
    respons yang sesuai.
5.  Backend tidak boleh mempercayai harga, stok, total pembayaran, atau
    status order yang dikirim langsung oleh frontend.
6.  Token reset password harus memiliki masa berlaku 5 menit dan hanya
    dapat digunakan satu kali.
7.  Akses data Cart, Wishlist, alamat, dan order harus dibatasi
    berdasarkan pemiliknya.

### 7.3 File Upload

1.  Sistem mendukung unggahan beberapa gambar produk.
2.  File disimpan pada penyimpanan lokal server.
3.  Sistem memvalidasi tipe file dan ukuran file.
4.  Sistem menyediakan pemilihan gambar utama dan pengaturan urutan
    gambar.
5.  File yang diunggah tidak boleh dapat mengeksekusi kode berbahaya.

### 7.4 Search, Filter, Sorting, dan Pagination

1.  Search, filter, sorting, dan pagination dilakukan melalui query API
    backend.
2.  Endpoint katalog mendukung parameter pencarian dan filter yang telah
    ditentukan.
3.  Setiap permintaan katalog mengambil 12 produk.
4.  Frontend menerapkan infinite scroll dengan meminta halaman
    berikutnya ketika diperlukan.

### 7.5 Email

1.  Pengiriman email produksi menggunakan **Nodemailer + Gmail SMTP** (dan di-mock saat unit/E2E test).
2.  Sistem mengirim welcome email setelah registrasi berhasil.
3.  Sistem mengirim konfirmasi order setelah order dibuat.
4.  Sistem mengirim tautan reset password dengan token yang berlaku
    selama lima menit.

### 7.6 Pengujian

1.  Backend menggunakan Jest, Supertest, dan `@nestjs/testing` untuk
    pengujian.
2.  Target cakupan pengujian backend minimal **70%**.
3.  Minimal tersedia satu file E2E test.
4.  Pengujian mencakup endpoint terautentikasi dan tidak terautentikasi.
5.  Pengujian mencakup CRUD, upload file, search/filter, validasi, dan
    penanganan error.
6.  Pengujian mencakup alur utama dari awal hingga akhir, termasuk
    registrasi/login, katalog, Cart, checkout, pembayaran, order,
    pembatalan/refund, dan fitur Admin yang relevan.

## 8. Kriteria Penerimaan Utama

Kriteria berikut menjadi acuan untuk memastikan implementasi sesuai
requirement.

### 8.1 Authentication

-   Registrasi menerima nama, email, dan password.
-   Email yang sudah digunakan tidak dapat didaftarkan kembali.
-   Password disimpan dalam bentuk hash.
-   Customer dapat login tanpa verifikasi email.
-   Endpoint privat menolak permintaan tanpa autentikasi yang valid.
-   Endpoint Admin menolak akses dari Customer.
-   Token reset password tidak berlaku setelah lima menit atau setelah
    digunakan.

### 8.2 Catalog

-   Guest dapat melihat katalog dan detail produk.
-   Pencarian dapat mencocokkan nama, deskripsi, kategori, dan SKU.
-   Filter dan sorting dapat digunakan bersamaan jika parameter valid.
-   API mengembalikan maksimal 12 produk per permintaan katalog.
-   Infinite scroll mengambil halaman berikutnya tanpa mengulang item
    yang sama.
-   Produk nonaktif tidak dapat dibeli.
-   Outfit menampilkan nama, deskripsi singkat, tag gender model, 1 foto cover editorial, dan daftar produk (maksimal 4).
-   Total harga outfit dihitung dinamis dari akumulasi harga produk penyusun yang aktif.
-   Customer dapat memilih produk outfit, menentukan ukuran/warna varian, dan menambahkannya ke Cart sebagai item produk individual (Shop This Look).
-   Produk dalam outfit yang habis stok ditandai dengan label `OUT OF STOCK` dan dinonaktifkan dari pemilihan tanpa menyembunyikan outfit.

### 8.3 Cart dan Wishlist

-   Customer A tidak dapat melihat Cart atau Wishlist Customer B.
-   Produk dengan varian mengharuskan pemilihan varian.
-   Produk tanpa varian dapat langsung ditambahkan.
-   Produk dengan stok nol tidak dapat ditambahkan.
-   Kuantitas Cart tidak dapat melebihi stok varian.
-   Harga dan stok divalidasi ulang oleh backend sebelum order dibuat.

### 8.4 Order dan Pembayaran

-   Satu order dapat memiliki beberapa item dan satu alamat pengiriman.
-   Order menyimpan snapshot harga dan alamat pada saat dibuat.
-   Reservasi stok berlaku satu jam.
-   Order yang kedaluwarsa tidak dapat dibayar.
-   Validasi status dan waktu pembayaran dilakukan di backend.
-   Order yang belum dibayar dan dibatalkan/kedaluwarsa melepaskan
    reservasi stok.
-   Customer tidak dapat membatalkan order setelah masuk status
    `PROCESSING`.

### 8.5 Refund

-   Refund hanya dapat diajukan untuk order berstatus `PAID`,
    `PROCESSING`, atau `SHIPPED` dan belum `DELIVERED`.
-   Pengajuan refund harus memiliki alasan.
-   Pembatalan order yang sudah dibayar otomatis membuat refund
    berstatus `REFUND_PENDING`.
-   Refund yang disetujui mengembalikan stok satu kali.
-   Refund yang ditolak tidak mengembalikan stok.

### 8.6 Review

-   Review hanya dapat dibuat untuk pembelian yang telah `DELIVERED`.
-   Rating harus berada pada rentang 1--5.
-   Satu item pembelian hanya memiliki satu review dari Customer
    terkait.
-   Review dapat diedit, tetapi tidak dapat diduplikasi untuk pembelian
    yang sama.
-   Satu review hanya memiliki maksimal satu balasan Admin.

### 8.7 Admin

-   Admin dapat mengelola produk, gambar, varian, stok, order, dan
    review sesuai hak akses.
-   Admin tidak dapat mengelola kategori atau subkategori.
-   Low-stock berarti stok varian kurang dari 5 unit.
-   Produk terlaris dihitung berdasarkan jumlah unit terjual.

## 9. Status dan Transisi Penting

### 9.1 Alur Order Normal

`UNPAID → PAID → PROCESSING → SHIPPED → DELIVERED`

### 9.2 Order Tidak Dibayar

`UNPAID → EXPIRED`

Reservasi stok dilepaskan ketika order kedaluwarsa.

### 9.3 Pembatalan Sebelum Dibayar

`UNPAID → CANCELLED`

Reservasi stok dilepaskan.

### 9.4 Pembatalan Setelah Dibayar

`PAID → CANCELLED`\
Refund: `NOT_REQUESTED → REFUND_PENDING → REFUNDED / REFUND_REJECTED`

Pembatalan yang dilakukan Customer harus menyertakan alasan.

### 9.5 Pengajuan Refund

Order yang memenuhi syarat (`PAID`, `PROCESSING`, atau `SHIPPED`) dapat
memiliki refund:

`NOT_REQUESTED → REFUND_PENDING → REFUNDED / REFUND_REJECTED`

Refund yang disetujui mengembalikan stok satu kali.

## 10. Asumsi dan Hal yang Perlu Diputuskan

Bagian ini mencatat detail yang belum ditentukan secara eksplisit.
Implementasi perlu menetapkan keputusan sebelum fitur terkait
diselesaikan.

  -----------------------------------------------------------------------
  No.                     Hal yang belum          Catatan & Keputusan
                          ditentukan              Baseline
  ----------------------- ----------------------- -----------------------
  1                       Ongkos kirim            `[DIPUTUSKAN]` Tarif
                                                  flat default
                                                  **Rp15.000** per
                                                  pesanan (dapat diubah
                                                  melalui Store Settings
                                                  oleh Admin).

  2                       Detail alamat           `[DIPUTUSKAN]` Field:
                                                  `label`,
                                                  `recipientName`,
                                                  `phoneNumber`,
                                                  `addressLine`, `city`,
                                                  `province`, dan
                                                  `postalCode` (5 digit).

  3                       Perilaku ketika         `[DIPUTUSKAN]` Alamat
                          menghapus alamat utama  lain tidak otomatis
                                                  menjadi utama;
                                                  Customer memilih alamat
                                                  default baru atau
                                                  memilih alamat saat
                                                  checkout.

  4                       Penghapusan produk yang `[DIPUTUSKAN]` Produk
                          sudah pernah dipesan    dengan riwayat order
                                                  wajib diarsipkan
                                                  (`ARCHIVED`), bukan
                                                  hard delete, agar
                                                  riwayat order tetap
                                                  utuh.

  5                       Penghapusan varian yang `[DIPUTUSKAN]` Varian
                          sudah pernah dipesan    yang sudah pernah
                                                  dipesan
                                                  dinonaktifkan/diarsipkan
                                                  dan tidak di-hard
                                                  delete.

  6                       Perhitungan jumlah unit `[DIPUTUSKAN]` Hitung
                          terjual                 hanya transaksi valid
                                                  yang sudah dibayar dan
                                                  tidak dibatalkan atau
                                                  direfund (`PAID`,
                                                  `PROCESSING`,
                                                  `SHIPPED`,
                                                  `DELIVERED`).

  7                       Pengajuan refund manual `[DIPUTUSKAN]` Satu
                                                  pengajuan refund penuh
                                                  per order pada MVP
                                                  (non-duplikat).

  8                       Status order setelah    `[DIPUTUSKAN]` Status
                          refund disetujui        refund disimpan
                                                  terpisah (`REFUNDED`)
                                                  dari status order
                                                  (`CANCELLED` atau
                                                  status saat pengajuan).

  9                       Durasi penyimpanan data `[DIPUTUSKAN]` Data
                          Local Storage           disimpan terpisah per
                                                  `userId` pada browser;
                                                  saat logout sesi aktif
                                                  dibersihkan agar akun
                                                  lain tidak mengaksesnya.

  10                      Detail outfit           `[DIPUTUSKAN]` Memiliki
                                                  nama outfit, deskripsi
                                                  singkat, tag gender
                                                  (Men/Women), 1 foto cover
                                                  editorial (diunggah Admin),
                                                  total harga dinamis
                                                  (akumulasi produk aktif,
                                                  tanpa diskon bundle),
                                                  fitur Shop This Look
                                                  menambahkan item individual
                                                  ke Cart, dan outfit tetap
                                                  tampil dengan label OUT
                                                  OF STOCK jika stok produk
                                                  habis.

  11                      Pengelolaan stok saat   `[DIPUTUSKAN]` Menggunakan
                          order dibuat            `stock_on_hand` dan
                                                  `stock_reserved`
                                                  terpisah; stok fisik
                                                  dikurangi saat
                                                  pembayaran berhasil.

  12                      Template & pengirim     `[DIPUTUSKAN]` Pengirim
                          email                   menggunakan `SMTP_FROM`
                                                  toko (VESTYLE) via
                                                  Nodemailer + Gmail SMTP
                                                  dengan template HTML
                                                  ringkas untuk Welcome,
                                                  Order Confirmation, dan
                                                  Reset Password.
  -----------------------------------------------------------------------

**Catatan:** Seluruh keputusan baseline di atas selaras dengan `PRD.md`, `DATABASE.md`, `API_SPESIFICATION.md`, `design-user.md`, dan `design-admin.md`.

## 11. Di Luar Ruang Lingkup MVP

1.  Integrasi payment gateway sungguhan.
2.  Integrasi API kurir atau pelacakan pengiriman real-time.
3.  Upload foto pada review.
4.  Verifikasi email sebelum login.
5.  Pengelolaan kategori dan subkategori oleh Admin.
6.  Pengelolaan konten homepage melalui panel Admin; konten homepage
    dikendalikan developer.
7.  Sistem refund ke rekening atau e-wallet sungguhan; refund hanya
    disimulasikan.
8.  Fitur diskon, harga coret, *bundle discount* outfit, kode promo,
    voucher/kupon, dan halaman *Sale*.

------------------------------------------------------------------------

**Akhir dokumen --- USER_STORIES.md**
