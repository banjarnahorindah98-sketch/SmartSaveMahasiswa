SMARTSAVE WEB
=============

Cara menjalankan secara lokal
1. Ekstrak folder ZIP.
2. Buka folder smartsave-web.
3. Jalankan index.html melalui browser.

Cara publikasi GitHub Pages
1. Unggah seluruh ISI folder smartsave-web ke root repository (index.html harus terlihat di halaman utama repository).
2. Pastikan folder assets ikut terunggah bersama index.html, style.css, dan script.js.
3. Buka Settings > Pages. Pilih Deploy from a branch, branch main, folder /(root), lalu Save.

Fitur
- Registrasi dan login lokal.
- Catatan pemasukan dan pengeluaran.
- Anggaran harian dihitung dari saldo dan sisa hari, maksimal Rp50.000 per hari.
- Peringatan saat pemakaian mencapai 80% dan saat melewati batas.
- Sisa batas harian dipindahkan ke tabungan bebas saat hari berikutnya dibuka.
- Wishlist dengan target dan progres.
- Alokasi tabungan bebas ke Wishlist atau dana cadangan.

Catatan penting
Versi ini merupakan website statis yang menyimpan data menggunakan localStorage di browser. Data akun dan transaksi tidak tersimpan di database online, tidak otomatis tersinkronisasi antarperangkat, dan tidak dapat diakses lintas browser. Password pada versi demo ini juga belum menggunakan autentikasi server. Gunakan data simulasi, bukan informasi keuangan atau password penting. Untuk layanan publik multi-pengguna yang sungguhan, diperlukan backend, database, dan autentikasi yang aman.
