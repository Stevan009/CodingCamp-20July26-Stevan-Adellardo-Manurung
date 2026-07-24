# Expense Tracker

Aplikasi web untuk mencatat, mengelola, dan memantau pengeluaran pribadi.

## Fitur

- Tambah transaksi pengeluaran.
- Kategori Food, Transport, Fun, dan Other.
- Tambah kategori custom.
- Total pengeluaran.
- Jumlah transaksi.
- Rata-rata transaksi.
- Sorting berdasarkan tanggal dan jumlah.
- Hapus transaksi.
- Hapus semua transaksi.
- Grafik pengeluaran per kategori menggunakan Chart.js.
- Atur batas pengeluaran atau budget.
- Indikator progress budget.
- Notifikasi ketika pengeluaran melewati budget.
- Dark mode dan light mode.
- Penyimpanan Local Storage.
- Export data ke JSON.
- Tampilan responsif desktop dan mobile.
- Tidak membutuhkan backend.

## Struktur Proyek

```text
expense-tracker/
├── index.html
├── style.css
├── app.js
├── README.md
├── TESTING.md
├── .gitignore
└── .github/
    └── workflows/
        └── deploy-pages.yml
```

## Menjalankan di Kiro

1. Extract ZIP.
2. Buka folder `expense-tracker` di Kiro.
3. Pastikan `index.html`, `style.css`, dan `app.js` berada di root folder.
4. Jalankan menggunakan preview atau server lokal.
5. Buka website di browser.
6. Ikuti checklist pada `TESTING.md`.

## Menjalankan Secara Lokal

Cara paling sederhana adalah membuka `index.html` di browser.

Untuk pengembangan, gunakan server lokal. Anda dapat menggunakan Live Server atau fitur preview yang tersedia di environment Anda.

## Upload ke GitHub

1. Buat repository baru di GitHub.
2. Upload seluruh isi folder proyek.
3. Pastikan `index.html` berada di root repository.
4. Commit perubahan ke branch `main`.

## GitHub Pages

Repository ini sudah menyediakan workflow GitHub Actions untuk deployment GitHub Pages.

Setelah upload:

1. Buka `Settings` repository.
2. Pilih `Pages`.
3. Pastikan GitHub Actions digunakan sebagai source deployment.
4. Push perubahan ke branch `main`.
5. GitHub Actions akan menjalankan proses deployment.
6. Buka URL GitHub Pages yang diberikan GitHub.

Jika Anda memilih deployment manual dari branch, Anda juga dapat memilih branch `main` dan folder root.

## Data

Aplikasi menggunakan Local Storage browser.

Data tidak tersimpan di server.

Data tidak otomatis tersinkronisasi antar perangkat.

Gunakan tombol Export JSON untuk membuat salinan data.

## Chart.js

Grafik menggunakan Chart.js melalui CDN.

Koneksi internet diperlukan saat halaman pertama kali memuat library Chart.js.

## Pengujian

Gunakan `TESTING.md` sebelum melakukan submission.
