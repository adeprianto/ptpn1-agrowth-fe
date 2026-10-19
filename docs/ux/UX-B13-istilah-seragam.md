# UX-B13: Istilah yang seragam di seluruh UI

> Baca `README.md` dan `AGENTS.md` dulu. **Pekerjaan dua tahap. Jangan lompat ke tahap 2 sebelum glosarium disetujui.**
> Hanya mengubah **teks yang dilihat user**. Tidak mengganti nama route, field API, nama variabel, atau kolom database.

## 1. Temuan

Hitungan kasar kemunculan di `src/` (teks UI dan komentar):

| Istilah | Muncul | Masalah |
|---|---|---|
| "Laporan PSDM" | ±29 | Nama halaman, tetapi juga dipakai untuk menyebut satu record |
| "Laporan Realisasi" | ±26 | Menyebut satu record yang sama |
| "Realisasi Pelatihan", "Laporan Pelatihan" | 3 + 3 | Varian lain untuk hal yang sama |
| "Kategori Biaya" | masih ada | Keputusan kita: **Kategori Pembiayaan**. Sudah dipakai di form program dan form laporan, tetapi sisa di: `LaporanDetail.tsx` (label "Kategori Biaya"), `LaporanPerPelatihan.tsx` (header kolom "Kategori Biaya"), `dashboard/components/BudgetCategoryPanel.tsx` ("14 Kategori Biaya RKAP") |
| "Kategori Pembelajaran" vs "Kategori Program" | 4 vs 4 | Dua nama untuk pengelompokan jenis pembelajaran (`hr_development_type`) |
| "Pelatihan" vs "Program" vs "Program Pembelajaran" | campur | Menu bertuliskan "Program Pembelajaran", sedangkan dialog/pesan masih "Pelatihan" (mis. "Pelatihan yang sudah punya data realisasi tidak bisa dihapus") |

## 2. Tahap 1 — usulan glosarium (untuk disetujui user)

Ini **usulan awal**; Claude Code menambah daftar lengkapnya hasil pencarian, lalu user memutuskan.

| Konsep | Istilah baku (usulan) | Bentuk yang diganti |
|---|---|---|
| Pengelompokan menurut anggaran/RKAP | **Kategori Pembiayaan** | Kategori Biaya, Kategori Finance, Kategori Keuangan |
| Pengelompokan menurut jenis pembelajaran (hanya analitik) | **Kategori Pembelajaran** | Kategori Program, Kategori Pelatihan |
| Satu catatan hasil pelaksanaan program (data nyata, bukan rencana/target RKAP) | **Laporan Realisasi** | Laporan Pelatihan, Realisasi Pelatihan, "laporan" tanpa kata sifat bila ambigu |
| Kumpulan laporan realisasi dalam kategori PSDM | **Laporan PSDM** (nama grup/halaman per kategori: "Laporan PSDM — <kategori>") | Menyebut satu record sebagai "Laporan PSDM" |
| Objek master yang dipilih saat membuat laporan | **Program** (judul menu tetap "Program Pembelajaran") | "Pelatihan" untuk objek yang sama |
| Peserta yang belum ada di data karyawan | **Peserta Belum Terdaftar** | (sudah konsisten) |

Hal yang **belum diputuskan** dan jangan disentuh: istilah dan tampilan BOD / BOC / BRM.

### Langkah tahap 1 (hasilkan dokumen, belum mengubah kode)

1. Cari semua teks yang terlihat user: teks JSX, `header:`, `label:`, `title:`, `description=`, `placeholder=`, `emptyMessage`, `successMessage`/`errorMessage`, `aria-label`, dan `config/navigation.ts`.
2. Buat tabel: *istilah ditemukan → file:baris → konsep → istilah baku usulan*.
3. Tandai kasus yang butuh keputusan (mis. "Pelatihan" yang bisa berarti program master atau kegiatan nyata).
4. Simpan hasilnya sebagai `docs/ux/GLOSARIUM-UI.md` dan **berhenti** untuk persetujuan user.

## 3. Tahap 2 — penggantian (setelah glosarium disetujui)

- Ganti teks sesuai glosarium yang sudah disetujui, per fitur (satu commit per fitur memudahkan tinjauan).
- Untuk istilah yang dipakai di banyak tempat dan sering berubah (mis. "Kategori Pembiayaan"), cukup satu konstanta bersama di `config/terms.ts` bila memang mengurangi pengulangan; jangan memusatkan semua teks UI.
- Perbarui juga komentar kode yang menyebut istilah lama pada tempat yang diubah, agar tidak membingungkan pembaca berikutnya.
- Jangan mengubah: path URL (`/dashboard/program-pelatihan`, `/dashboard/laporan-psdm`), nama field resource API, nama tipe TypeScript, nama komponen.
- Selaraskan juga pesan yang berasal dari backend bila ada (mis. "Program ini belum punya kategori pembiayaan…" sudah memakai istilah baku). Perubahan teks backend hanya dicatat sebagai temuan, jangan diubah dari sesi frontend.

## 4. Di luar cakupan

- Mengganti nama route atau menata ulang menu.
- Terjemahan ke bahasa lain.
- Gaya penulisan (huruf kapital judul, tanda baca) selain yang menyangkut istilah baku.

## 5. Verifikasi

- `grep -rn -i "kategori biaya"` pada `src/` (di luar komentar yang disengaja) tidak menemukan teks UI tersisa.
- Telusuri alur: Dashboard → PSDM → pilih kategori → daftar program → daftar laporan → detail laporan → form laporan → dialog hapus → toast. Istilah sama di semua langkah.
- Tidak ada perubahan pada URL; tautan lama tetap bekerja.
- `npm run typecheck`, `eslint --max-warnings 0`, `next build` lolos.

## 6. Keputusan dan hal yang perlu dikonfirmasi (di akhir tahap 1)

Sudah diputuskan:

- **Laporan Realisasi** = laporan nyata ("real"), yaitu satu record hasil pelaksanaan. **Laporan PSDM** = laporan (realisasi) yang berada di kategori PSDM, jadi dipakai untuk nama halaman/grup, bukan untuk menyebut satu record. Halaman kategori lain mengikuti pola yang sama (mis. PLDP, Program Budaya) bila relevan.

Masih perlu dikonfirmasi:

1. Pada dashboard, "Kategori Biaya RKAP" menjadi "Kategori Pembiayaan RKAP"?
2. "Kategori Pembelajaran" vs "Kategori Program" untuk `hr_development_type`: pilih satu.
3. Objek master: "Program" saja, atau tetap "Program Pembelajaran" di semua teks?
