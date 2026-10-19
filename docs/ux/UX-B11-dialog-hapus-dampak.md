# UX-B11: Dialog hapus yang menjelaskan dampak

> Baca `README.md` dan `AGENTS.md` dulu. **Tanpa perubahan backend.**

## 1. Temuan (sudah dikoreksi dari audit awal)

- Seluruh 11 penghapusan sudah memakai `useDeleteConfirm` + `ConfirmDialog`, dan semuanya sudah punya `description`. Jadi kerangkanya ada.
- Isinya kebanyakan **aturan umum**, bukan dampak nyata data yang akan dihapus. Contoh: "Unit hanya bisa dihapus kalau sudah tidak punya pegawai maupun user."
- Yang sudah berhitung: PLDP ("Angkatan beserta N data pesertanya akan dihapus permanen") dan Program Budaya (jumlah laporan entity dan peserta).
- Yang paling perlu dibenahi: **hapus laporan realisasi** (`LaporanPerPelatihan.tsx`). Teksnya hanya "Seluruh data peserta dan biaya di laporan ini ikut terhapus", padahal dampak sebenarnya lebih besar:
  - Backend (`TrainingRealizationController::destroy`) menjalankan `RkapSyncService::forget(...)`, jadi **realisasi RKAP kategori itu ikut berkurang**.
  - Baris laporan sudah membawa `jumlahPeserta`, `totalBiaya`, `tanggalMulai`, `tanggalAkhir`, dan `kategoriBiaya` (lihat `model/laporan.ts`), jadi angkanya bisa ditampilkan tanpa request tambahan.
  - Pelatihan non-aktif mengunci hapus (409); pesan alasannya sudah muncul sebagai toast gagal.
- `ConfirmDialog` hanya menerima `description: string`, sehingga tidak bisa memuat daftar atau angka tebal.

## 2. Tujuan

Sebelum menekan **Hapus**, user melihat: *apa* yang akan hilang (nama/identitas data), *berapa banyak* (angka), dan *efek turunannya* (mis. RKAP berkurang), dengan kalimat yang mudah dipindai.

## 3. Yang dikerjakan

### 3.1 Perluas `ConfirmDialog`

- Tambah prop opsional `children?: ReactNode` yang dirender di bawah `description` (untuk daftar dampak). `description` tetap ada agar pemakai lama tidak berubah.
- Tambah prop opsional `impact?: { label: string; value: string }[]` yang dirender sebagai daftar ringkas dua kolom (label di kiri, nilai tebal di kanan). Pilih salah satu dari `children` atau `impact`; jangan dua-duanya bila terlalu rumit.
- Teks bawaan "Tindakan ini tidak bisa dibatalkan." tampil **selalu** di bagian bawah, bukan hanya saat `description` kosong.
- Fokus awal pada tombol **Batal** untuk dialog `variant="danger"` (hindari Enter yang tak sengaja menghapus). Periksa perilaku `Modal` saat ini sebelum mengubah.

### 3.2 Isi dampak per modul (dari data baris, tanpa request tambahan)

| Modul | Judul | Dampak yang ditampilkan |
|---|---|---|
| **Laporan realisasi** (prioritas) | `Hapus laporan <kode program> (<tanggal mulai> s.d. <tanggal akhir>)?` | Peserta: `jumlahPeserta`; Total biaya: `Rp totalBiaya`; Kategori pembiayaan: `kategoriBiaya`; kalimat: "Realisasi RKAP kategori ini akan berkurang sebesar Rp totalBiaya." |
| Program pelatihan | `Hapus <nama>?` | Bila baris punya jumlah laporan, tampilkan; kalau tidak, pertahankan kalimat aturan saat ini |
| PLDP | tetap | Sudah berhitung; hanya rapikan ke format `impact` |
| Kegiatan Budaya (kegiatan dan laporan entity) | tetap | Sudah berhitung; rapikan ke format `impact` |
| Unit, Regional, Departemen, Jabatan, Penyelenggara, Kompetensi | tetap | Biarkan kalimat aturan (backend yang menolak bila masih dipakai). Jangan menambah request hanya demi angka. |

Aturan: **jangan mengarang angka**. Bila suatu nilai tidak ada di baris, jangan ditampilkan. Jangan menjanjikan efek ("RKAP berkurang") untuk modul yang tidak menyinkronkan RKAP; periksa dulu `RkapSyncService` dan controller masing-masing.

### 3.3 Format angka

Pakai `formatNumber` dan `formatRupiah` dari `lib/format.ts`. Jangan membuat format baru.

## 4. Di luar cakupan

- Konfirmasi dengan mengetik nama (typed confirmation).
- Endpoint backend baru untuk menghitung dampak (mis. jumlah unit yang terdampak) — kerjakan hanya jika nanti diminta.
- Fitur "Urungkan" setelah hapus.

## 5. Verifikasi

- Hapus laporan: dialog menampilkan peserta, total biaya, kategori, dan kalimat dampak RKAP. Angkanya sama dengan baris tabel.
- Setelah dihapus, buka halaman Realisasi RKAP kategori itu: angkanya benar-benar berkurang sebesar total biaya (uji di data uji, jangan di data produksi).
- Dialog PLDP/Budaya tetap benar setelah dirapikan.
- Modul tanpa perubahan angka tetap menampilkan kalimat aturan dan "Tindakan ini tidak bisa dibatalkan.".
- Pelatihan non-aktif: hapus laporan ditolak 409, toast gagal tampil dengan alasan backend, dan dialog tertutup.
- Keyboard: dialog bisa ditutup dengan Escape; fokus awal ada di Batal; fokus tidak keluar dari dialog saat Tab.
- `npm run typecheck`, `eslint --max-warnings 0`, `next build` lolos.

## 6. Hal yang perlu dikonfirmasi

- Untuk laporan, perlukah menampilkan juga nama entity pelapor / alokasi biaya? (Hanya jika tersedia di baris.)
