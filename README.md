# Website Resmi DKM Masjid Jami Al-Ishlah

Website statis mandiri untuk Masjid Jami Al-Ishlah, Kampung Ciutara RW 08, Desa Pondokkaso Landeuh, Kecamatan Parungkuda, Kabupaten Sukabumi. Hosting direncanakan melalui GitHub Pages, sedangkan autentikasi, database, dan penyimpanan foto menggunakan Supabase.

## Isi paket

- `index.html` — halaman publik dan dashboard admin.
- `style.css` — tampilan responsif untuk HP dan komputer.
- `app.js` — fungsi navigasi, login, CRUD kegiatan/transaksi/RAB/galeri, laporan, dan donasi.
- `config.js` — URL dan publishable key Supabase.
- `schema.sql` — tabel, indeks, RLS, dan kebijakan Storage.
- `assets/cover-masjid-al-ishlah.png` — cover yang disiapkan untuk beranda.
- `DOMAIN-SETUP.md` — langkah konfigurasi domain kustom.

## Penting: bedakan akun pengelola dan akun login website

- Gmail IRMATA dapat dipakai untuk login ke dashboard Supabase dan mengelola proyek.
- Website admin menggunakan akun Supabase Auth yang diizinkan di tabel `public.dkm_admins`. Email admin yang disiapkan di petunjuk ini adalah `dafaaprizal74@gmail.com`.
- GitHub dan ChatGPT tidak harus menggunakan email yang sama.
- Jangan pernah memasukkan atau membagikan Supabase `service_role` / secret key. File `config.js` hanya boleh berisi project URL dan publishable key.

## 1. Siapkan Supabase

1. Login ke Supabase menggunakan akun pengelola yang dipilih (akun Google IRMATA boleh digunakan).
2. Buka proyek DKM yang memang akan dipakai. Pastikan project URL-nya cocok dengan `SUPABASE_URL` pada `config.js`. Jangan membuat proyek baru jika proyek lama yang benar masih tersedia.
3. Buka **SQL Editor**, buat query baru, tempel seluruh isi `schema.sql`, lalu jalankan.
4. Skrip menyiapkan tabel `dkm_*`, kebijakan RLS, dan bucket `dkm-gallery`. Skrip kebijakan dibuat agar aman dijalankan ulang.
5. Buka **Authentication → Users**. Buat/invite user untuk email admin website `dafaaprizal74@gmail.com` (atau email pemilik yang diputuskan DKM). Tetapkan kata sandi melalui alur Supabase Auth; jangan menaruh kata sandi di file website.
6. Setelah user Auth tersedia, buka bagian paling bawah `schema.sql`. Salin blok `insert into public.dkm_admins...`, hilangkan tanda komentar `--`, sesuaikan email jika perlu, lalu jalankan. Pastikan tepat satu akun pemilik yang diberi hak admin.
7. Pada **Authentication → URL Configuration**, nanti tambahkan URL GitHub Pages dan domain final ke Site URL / Redirect URLs.

Tidak ada pendaftaran admin publik. Pengunjung hanya dapat membaca konten yang dipublikasikan. Operasi tulis dibatasi oleh RLS untuk user yang tercatat di `dkm_admins`.

## 2. Periksa konfigurasi

Buka `config.js` dan pastikan:

- `SUPABASE_URL` menunjuk ke proyek DKM yang benar.
- `SUPABASE_PUBLISHABLE_KEY` adalah publishable/anon key dari proyek yang sama.
- Jangan gunakan `service_role` atau secret key di browser.

Supabase JS dimuat dari CDN pada bagian bawah `index.html`, sehingga browser pengunjung membutuhkan koneksi internet.

## 3. Upload ke GitHub Pages

1. Ekstrak ZIP di perangkat.
2. Buka repository GitHub `website-dkm-al-ishlah` yang sudah dibuat pada akun GitHub IRMATA.
3. Upload **isi folder ZIP ke root repository**, bukan folder pembungkusnya. Pastikan `index.html`, `app.js`, `config.js`, `schema.sql`, `style.css`, `README.md`, dan folder `assets/` terlihat langsung di root.
4. Commit perubahan ke branch `main`.
5. Buka **Settings → Pages**.
6. Pada Build and deployment, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu Save.
7. Tunggu GitHub Pages menerbitkan alamat `https://USERNAME.github.io/website-dkm-al-ishlah/`.
8. Tambahkan alamat tersebut ke Supabase **Authentication → URL Configuration**.

## 4. Uji sebelum diumumkan

- Buka website dari HP dan komputer.
- Pastikan cover tampil dan menu navigasi bekerja.
- Pastikan pengunjung hanya melihat data publik.
- Login admin dengan email/kata sandi Auth yang sudah diizinkan.
- Uji tambah, edit, dan hapus kegiatan; transaksi kas; transaksi kegiatan; RAB; foto; dan informasi donasi.
- Uji cetak ke PDF dan unduh CSV.
- Pastikan user non-admin tidak dapat melakukan perubahan.

Catatan: ZIP tidak dapat menguji kredensial Auth atau kebijakan proyek Supabase secara nyata. Uji login dan database baru dapat dinyatakan lulus setelah dijalankan pada proyek Supabase yang benar.

## 5. Domain .com

Domain usulan: `masjidalishlahciutara.com`. Ketersediaan dan kepemilikan domain belum diverifikasi dan domain belum dibeli.

Setelah domain benar-benar dibeli:
1. GitHub repository → **Settings → Pages → Custom domain**.
2. Masukkan domain yang dibeli.
3. Atur DNS mengikuti nilai yang ditampilkan GitHub.
4. Tunggu DNS aktif, lalu aktifkan HTTPS.
5. Tambahkan URL HTTPS final ke Supabase Authentication URL Configuration.

## Pembukuan dan publikasi

- Kas masjid disimpan dengan `book_type='kas'` dan `event_id` kosong.
- Pembukuan kegiatan disimpan dengan `book_type='event'` dan wajib memilih kegiatan terkait.
- Pemasukan dan pengeluaran dicatat sebagai transaksi terpisah.
- RAB dicatat terpisah dari transaksi aktual.
- Hanya transaksi yang ditandai **Publikasikan transaksi** yang muncul di laporan publik.
- Jangan mempublikasikan transaksi sebelum diperiksa dan disahkan pengurus.

## Batasan paket

Paket ini adalah aplikasi website statis yang terhubung ke Supabase. ZIP telah diperiksa struktur dan sintaks JavaScript-nya, tetapi aktivasi admin, penerapan SQL pada proyek Supabase, pengujian jaringan langsung, serta pengaktifan domain tetap memerlukan tindakan pada akun pemilik.
