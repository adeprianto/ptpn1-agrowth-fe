# UX-B12: Empty state yang membantu

> Baca `README.md` dan `AGENTS.md` dulu. Bila A3 sudah dikerjakan, gunakan `Skeleton`-nya untuk status memuat; bila belum, tahap memuat dikerjakan setelah A3.

## 1. Temuan

- `components/ui/EmptyState.tsx` sudah ada (ikon, judul, deskripsi, slot `action`) tetapi hanya dipakai di `AnalitikPengembangan.tsx` dan `KategoriSegeraHadir.tsx`.
- Semua tabel memakai `components/shared/data-table`. Baris kosongnya hanya **satu sel berisi teks** (`DataTableContent.tsx`, prop `emptyMessage`, bawaan "Tidak ada data yang cocok dengan filter."). Saat memuat, teks "Memuat data..." menggantikannya.
- Banyak tabel mencampur dua keadaan yang berbeda dalam satu kalimat, misalnya "Belum ada kompetensi yang cocok dengan pencarian atau filter." Padahal:
  1. **Belum ada data sama sekali** → user perlu diajak membuat/mengunggah.
  2. **Ada data, tapi filter/pencarian tidak cocok** → user perlu diajak mengubah/menghapus filter.
- Tidak ada tombol aksi pada keadaan kosong.
- `RealisasiRkap.tsx` punya tabel sendiri (bukan `DataTable`) dengan `emptyMessage` terpisah.

## 2. Tujuan

Tabel kosong menjelaskan *kenapa* kosong dan menawarkan *langkah berikutnya*, dengan dua varian yang berbeda.

## 3. Yang dikerjakan

### 3.1 Dukungan di `DataTable`

Tambah opsi baru di `tableConfig.ts` (tetap kompatibel dengan `emptyMessage`):

```ts
empty?: {
  /** Tabel memang belum berisi data (tanpa filter aktif) */
  none?: { title: string; description?: string; action?: ReactNode; icon?: LucideIcon };
  /** Ada data, tetapi pencarian/filter tidak menghasilkan apa pun */
  filtered?: { title?: string; description?: string };
}
```

`DataTableContent` menentukan varian dengan memeriksa apakah ada pencarian atau filter kolom aktif (state sudah dipegang `useDataTableState` / `DataTableContext`; cek nama field sebenarnya di kode). Lalu:

- **`none`** → render `EmptyState` di dalam sel penuh (`colSpan`), dengan ikon, judul, deskripsi, dan `action`.
- **`filtered`** → render `EmptyState` dengan judul "Tidak ada hasil", deskripsi yang menyebut kata kunci bila ada ("Tidak ada hasil untuk 'xyz'"), dan tombol **Hapus semua filter**. Pastikan konteks tabel punya fungsi mereset pencarian + filter; kalau belum ada, tambahkan di `useDataTableState`.
- Jika `empty` tidak diisi, perilaku lama (`emptyMessage`) dipertahankan agar migrasi bisa bertahap.
- Status memuat: ganti teks "Memuat data..." dengan beberapa baris `Skeleton` setinggi baris tabel (jumlah baris = ukuran halaman, maksimal 5–6).
- Cek juga bagaimana tabel menampilkan **error** pengambilan data (`useServerDataTable`); bila hanya kosong, tampilkan `Alert` error + tombol **Coba lagi**. Jangan menyamakan "gagal memuat" dengan "kosong".

### 3.2 Pakai di tabel prioritas

Isi `empty.none` hanya bila ada aksi yang masuk akal dan tombolnya sudah ada di halaman. Tombol hanya tampil jika user berhak melakukannya (ikuti pola role di halaman; jangan mengarang izin baru).

| Tabel | `none` (judul → aksi) |
|---|---|
| Laporan per pelatihan | "Belum ada laporan realisasi" → **Tambah laporan** (dan unggah, bila halamannya menyediakan) |
| Daftar program (halaman kategori Laporan PSDM) | Pertahankan pesan khusus yang sudah ada ("Belum ada program pelatihan berkategori pembiayaan ini…"); rapikan ke `EmptyState` dengan tautan ke Program Pembelajaran |
| Program Pelatihan | "Belum ada program" → **Tambah program** |
| Penyelenggara | "Belum ada penyelenggara" → **Tambah penyelenggara** |
| Kompetensi | "Belum ada kompetensi" → **Tambah kompetensi** |
| PLDP / Kegiatan Budaya | "Belum ada angkatan/kegiatan" → tombol tambah yang sudah ada |
| **Peserta Belum Terdaftar** | Keadaan kosong di sini adalah kabar baik: judul "Tidak ada peserta yang perlu dilengkapi", tanpa tombol aksi |
| Pegawai, Unit, Regional, Jabatan | Cukup varian `filtered` (data master biasanya sudah ada); `none` hanya berupa pesan |

### 3.3 Konsistensi teks

Judul memakai bentuk "Belum ada <objek>" untuk `none` dan "Tidak ada hasil" untuk `filtered`. Gunakan istilah dari glosarium B13 bila sudah disetujui.

## 4. Di luar cakupan

- Ilustrasi/gambar khusus.
- Tabel `RealisasiRkap.tsx` (punya implementasi sendiri); sebutkan sebagai tindak lanjut bila ingin disamakan.
- Mengubah perilaku filter atau pencarian.

## 5. Verifikasi

- Tabel baru tanpa data (akun/entity tanpa data): muncul varian `none` dengan tombol aksi yang benar; tombol hilang untuk role tanpa hak.
- Tabel berisi data lalu cari kata ngawur: muncul varian `filtered` menyebut kata kunci; **Hapus semua filter** mengembalikan data dan mengosongkan kotak pencarian.
- Aktifkan filter kolom saja (tanpa teks pencarian): tetap `filtered`.
- Saat memuat: baris skeleton tampil, tinggi tabel tidak melonjak saat data masuk.
- Matikan backend: tampil error dengan **Coba lagi**, bukan "kosong".
- Tabel yang belum dimigrasi (masih `emptyMessage`) tampil seperti semula.
- Responsif di lebar ponsel: `EmptyState` tidak membuat tabel menggulir ke samping.
- `npm run typecheck`, `eslint --max-warnings 0`, `next build` lolos.

## 6. Hal yang perlu dikonfirmasi

- Daftar tabel yang dimigrasi pada tahap pertama (usulan: 4 pertama di tabel 3.2 plus Peserta Belum Terdaftar).
