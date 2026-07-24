# Testing Checklist

## 1. Form Transaksi

- [ ] Nama transaksi kosong ditolak.
- [ ] Jumlah kosong ditolak.
- [ ] Jumlah 0 ditolak.
- [ ] Jumlah negatif ditolak.
- [ ] Tanggal wajib diisi.
- [ ] Transaksi berhasil ditambahkan.
- [ ] Form kembali kosong setelah transaksi ditambahkan.

## 2. Ringkasan

- [ ] Total pengeluaran berubah setelah transaksi ditambahkan.
- [ ] Jumlah transaksi bertambah.
- [ ] Rata-rata transaksi berubah sesuai data.

## 3. Kategori

- [ ] Food tersedia.
- [ ] Transport tersedia.
- [ ] Fun tersedia.
- [ ] Other tersedia.
- [ ] Kategori custom dapat dibuat.
- [ ] Kategori duplikat ditolak.

## 4. Daftar Transaksi

- [ ] Transaksi tampil setelah ditambahkan.
- [ ] Transaksi dapat dihapus.
- [ ] Konfirmasi hapus muncul.
- [ ] Sorting terbaru berjalan.
- [ ] Sorting terlama berjalan.
- [ ] Sorting jumlah terbesar berjalan.
- [ ] Sorting jumlah terkecil berjalan.

## 5. Budget

- [ ] Limit budget dapat disimpan.
- [ ] Progress budget berubah sesuai total pengeluaran.
- [ ] Sisa budget ditampilkan.
- [ ] Status berubah ketika total melewati limit.
- [ ] Budget tetap tersimpan setelah refresh.

## 6. Grafik

- [ ] Grafik tampil setelah transaksi ditambahkan.
- [ ] Nilai kategori berubah sesuai transaksi.
- [ ] Kategori baru muncul dalam data grafik.

## 7. Tema

- [ ] Dark mode berjalan.
- [ ] Light mode berjalan.
- [ ] Pilihan tema tetap tersimpan setelah refresh.

## 8. Data

- [ ] Data transaksi tetap ada setelah refresh.
- [ ] Export JSON menghasilkan file.
- [ ] File JSON berisi transaksi.
- [ ] File JSON berisi kategori.
- [ ] File JSON berisi budget.
- [ ] Hapus semua transaksi bekerja.

## 9. Responsif

- [ ] Desktop tampil dengan baik.
- [ ] Tablet tampil dengan baik.
- [ ] Mobile tampil dengan baik.
- [ ] Form tetap mudah digunakan di layar kecil.

## 10. Deployment

- [ ] `index.html` berada di root repository.
- [ ] CSS berhasil dimuat.
- [ ] JavaScript berhasil dimuat.
- [ ] Grafik berhasil dimuat.
- [ ] GitHub Pages dapat dibuka.
- [ ] Semua fitur utama berjalan di URL GitHub Pages.
