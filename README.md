# Website Baru DKM Masjid Jami Al-Ishlah

Paket website baru untuk repository GitHub Pages DKM Masjid Jami Al-Ishlah, Kampung Ciutara RW 08.

## File
- `index.html` halaman publik dan area dashboard admin
- `style.css` desain responsif
- `app.js` navigasi, autentikasi Supabase, dan transaksi
- `config.js` tempat Project URL dan publishable/anon key Supabase
- `schema.sql` skema database baru dengan lima buku keuangan
- `cover-masjid-al-ishlah.png` letakkan foto sampul masjid lama di folder yang sama dengan `index.html`

## Penting sebelum online
1. Buat/siapkan project Supabase BARU jika memang ingin memulai database baru. Jangan hapus project lama sebelum data penting dicadangkan.
2. Jalankan `schema.sql` pada SQL Editor project baru.
3. Isi `config.js` dengan Project URL dan publishable/anon key (atau anon key lama jika masih sesuai). Jangan pernah gunakan `service_role`/secret key di website publik.
4. Buat akun melalui Supabase Authentication, lalu masukkan UUID user ke tabel `dkm_admins` menggunakan contoh SQL di bagian akhir `schema.sql`.
5. Upload seluruh file website ke root repository GitHub Pages. Pastikan foto sampul bernama persis `cover-masjid-al-ishlah.png`.

## Catatan fungsi
Website publik dan kerangka dashboard tersedia. Pengelolaan transaksi memerlukan Supabase yang dikonfigurasi dan akun admin aktif. Form transaksi menyimpan transaksi baru sebagai draft (tidak langsung tampil publik). Fitur unggah bukti, pengelolaan agenda/galeri penuh, dan cetak laporan merupakan pengembangan tahap berikutnya; jangan menganggap fitur tersebut sudah aktif.
