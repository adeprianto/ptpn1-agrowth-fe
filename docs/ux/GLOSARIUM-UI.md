# Glosarium UI (UX-B13 tahap 1, menunggu persetujuan)

> Hasil pencarian teks yang terlihat user di `src/` per 2026-10-19 (komentar kode tidak dihitung).
> **Belum ada teks yang diganti.** Tahap 2 baru dikerjakan setelah tabel keputusan di bagian 3 disetujui.
> Tidak menyentuh: path URL, field API, nama tipe/komponen, dan istilah BOD / BOC / BRM.

## 1. Ringkasan usulan

| # | Konsep | Istilah baku usulan | Bentuk yang ditemukan | Jumlah teks UI yang berubah |
|---|---|---|---|---|
| 1 | Pengelompokan menurut anggaran/RKAP | **Kategori Pembiayaan** | "Kategori Biaya" | 3 |
| 2 | Pengelompokan menurut jenis pembelajaran (`hr_development_type`) | **Jenis Pengembangan SDM** (lihat keputusan K2) | "Kategori Pembelajaran" | 1 (+1 komentar) |
| 3 | Satu catatan hasil pelaksanaan | **Laporan Realisasi** | "realisasi pelatihan" | 1 |
| 4 | Kumpulan laporan realisasi kategori PSDM | **Laporan PSDM** (nama halaman/grup) | sudah konsisten; lihat catatan 2.4 | 0 |
| 5 | Objek master yang dipilih saat membuat laporan | **Program** / **Program Pembelajaran** (lihat keputusan K3) | "Pelatihan", "Program Pelatihan" | ±25 (tergantung K3) |
| 6 | Peserta yang belum ada di data karyawan | **Peserta Belum Terdaftar** | sudah konsisten | 0 |

## 2. Temuan per konsep

### 2.1 Kategori Pembiayaan (sudah diputuskan)

| Teks sekarang | Lokasi | Usulan |
|---|---|---|
| `${n} Kategori Biaya RKAP` | `features/dashboard/components/BudgetCategoryPanel.tsx:46` | `${n} Kategori Pembiayaan RKAP` (K1) |
| label "Kategori Biaya" | `features/laporan-psdm/components/LaporanDetail.tsx:180` | "Kategori Pembiayaan" |
| header kolom "Kategori Biaya" | `features/laporan-psdm/components/LaporanPerPelatihan.tsx:69` | "Kategori Pembiayaan" |
| "Kategori program sekarang: …" | `features/laporan-psdm/components/LaporanPsdmForm.tsx:375` | "Kategori pembiayaan program sekarang: …" (yang dimaksud memang kategori pembiayaan, bukan jenis program) |

"Kategori Pembiayaan" sudah dipakai di 31 tempat lain (form program, form laporan, upload). Analitik memakai "Kategori RKAP" (`features/analytic/model/analitik.ts:88`) untuk filter yang sama; usulan: biarkan karena konteksnya RKAP, atau ganti juga (K1).

### 2.2 Jenis pembelajaran (`hr_development_type`)

Dokumen B13 mengusulkan **Kategori Pembelajaran**, tetapi teks UI yang ada ternyata mayoritas memakai **Jenis Pengembangan SDM**:

| Teks sekarang | Lokasi |
|---|---|
| "Jenis Pengembangan SDM" | `PelatihanForm.tsx:131,234`, `PelatihanTable.tsx:103,105`, `LaporanDetail.tsx:133`, `LaporanPsdmForm.tsx:388` |
| "Kategori Pembelajaran" | `PelatihanLaporanTable.tsx:101` (header kolom + filter) |
| "Kategori Program" | tidak ada di teks UI (hanya `LaporanPsdmForm.tsx:375`, yang sebenarnya kategori pembiayaan, lihat 2.1) |

Usulan: pakai **Jenis Pengembangan SDM** (cukup ganti 1 header), supaya "Kategori …" khusus untuk pembiayaan dan tidak tertukar.

### 2.3 Laporan Realisasi (sudah diputuskan)

Teks yang menyebut satu record sudah memakai "Laporan realisasi" (toast, dialog hapus, kosong tabel, deskripsi halaman). Sisa:

| Teks sekarang | Lokasi | Usulan |
|---|---|---|
| "Tidak ada realisasi pelatihan untuk kombinasi filter dan periode ini." | `features/analytic/components/AnalitikPengembangan.tsx:255` | "Tidak ada laporan realisasi untuk kombinasi filter dan periode ini." |
| judul template Excel "Template Peserta Pelatihan — Laporan Realisasi Pengembangan SDM" | `app/api/training-realizations/participants-template/route.ts:157` | tergantung K3 ("Template Peserta Program — …") |

### 2.4 Laporan PSDM (sudah diputuskan)

Tidak ada teks yang menyebut satu record sebagai "Laporan PSDM". Pemakaian yang ada sudah benar sebagai nama grup ("laporan PSDM, angkatan PLDP, dan laporan Program Budaya" di `RealisasiRkap.tsx:90,220`). Judul halaman memakai "Laporan Realisasi PSDM" (`model/section.ts:23`) dan "Laporan Realisasi <kategori>" (`section.ts:108`); usulan: **biarkan**, karena tetap terbaca sebagai nama grup.

### 2.5 "Pelatihan" untuk objek master program (butuh keputusan K3)

Menu sudah bernama "Program Pembelajaran" / "Master Program Pembelajaran" (`config/navigation.ts:100,109,117`), tetapi halaman dan pesannya masih "Program Pelatihan" / "Pelatihan":

| Teks sekarang | Lokasi |
|---|---|
| breadcrumb & judul "Program Pelatihan", "Tambah Program Pelatihan Baru", "Edit Program Pelatihan", "Lengkapi Data Program Pelatihan" | `PelatihanList.tsx:91,96`, `PelatihanForm.tsx:190-196` |
| "Seluruh data program pelatihan PTPN 1…" | `PelatihanList.tsx:97` |
| "Pelatihan yang sudah punya data realisasi tidak bisa dihapus." | `PelatihanList.tsx:122` |
| toast `Pelatihan "<nama>" berhasil …` / "Pelatihan gagal …" | `PelatihanForm.tsx:123-127`, `PelatihanList.tsx:82-83` |
| "Data Pelatihan", "Simpan Pelatihan", "Memuat data pelatihan..." | `PelatihanForm.tsx:199-206` |
| "Belum ada program pelatihan yang cocok…" | `PelatihanTable.tsx:80` |
| "Pilih pelatihan, lalu tambahkan…" | `LaporanPsdmList.tsx:123-124` |
| "Gagal memuat data pelatihan" | `LaporanPsdmList.tsx:167`, `LaporanPerPelatihan.tsx:226`, `PelatihanList.tsx:105` |
| "Belum ada laporan realisasi untuk pelatihan ini." | `LaporanPerPelatihan.tsx:194` |
| "Pelatihan ini non-aktif, sehingga laporannya…" | `model/laporan.ts:75` |
| "Tidak ada pelatihan yang cocok…" | `PelatihanLaporanTable.tsx:204` |
| breadcrumb fallback "Pelatihan" | `LaporanDetail.tsx:70`, `LaporanPsdmForm.tsx:344` |
| "Terisi otomatis dari program pelatihan yang dilaporkan" | `LaporanPsdmForm.tsx:362` |

**Pelatihan yang TIDAK diganti** (maknanya kegiatan/atribut pelatihan nyata, bukan objek master):

- Label atribut: "Nama Pelatihan", "Penyelenggara Pelatihan", "Bidang Pelatihan", "Tag Pelatihan", "Deskripsi Pelatihan", "Jenis Kompetensi Pelatihan" (form & tabel program), karena ini nama kolom yang sudah dikenal user. *Opsional* bila K3 = "Program": "Nama Program" dst.
- Pelaksanaan: "Waktu & Lokasi Pelatihan", "Metode Pelatihan", "Kota Pelatihan", "Durasi Pelatihan", "Rincian Pelatihan" (form/detail laporan).
- Biaya: "Biaya Pelatihan", "Jenis Biaya Pelatihan", "Biaya Pelatihan per Peserta/Kegiatan" (juga dipakai di template Excel; mengganti teks template mengubah header kolom yang dicocokkan saat impor, **jangan diganti**).
- Penyelenggara: "Penyelenggara Pelatihan" (nama master tersendiri).
- Dashboard/pegawai/dummy: "Tren Peserta Pelatihan", "Pelatihan Diikuti", "Total Jam Pelatihan", "Riwayat Pengajuan Pelatihan", data dummy.
- Placeholder header "Cari pegawai, unit, pelatihan..." (`Header.tsx:57`).

## 3. Keputusan yang dibutuhkan

| Kode | Pertanyaan | Usulan |
|---|---|---|
| K1 | Dashboard "Kategori Biaya RKAP" → "Kategori Pembiayaan RKAP"? Filter analitik "Kategori RKAP" ikut diganti? | Ya untuk dashboard; filter analitik **dibiarkan** "Kategori RKAP" |
| K2 | Nama baku `hr_development_type`: "Jenis Pengembangan SDM" atau "Kategori Pembelajaran"? | **Jenis Pengembangan SDM** (sudah dipakai di 6 tempat; "Kategori" disimpan untuk pembiayaan) |
| K3 | Objek master: "Program" saja, atau "Program Pembelajaran" di semua teks? | Judul/breadcrumb halaman: **Program Pembelajaran** (sama dengan menu). Kalimat & toast: **Program** (mis. `Program "X" berhasil disimpan`, "Pilih program, lalu…"). Label atribut ("Nama Pelatihan" dst.) dibiarkan |
| K4 | Template Excel peserta: judul "Template Peserta Pelatihan" ikut diganti? | Judul boleh diganti; **header kolom jangan** (dipakai pencocokan impor) |

## 4. Temuan untuk backend (dicatat saja, tidak diubah dari frontend)

- Pesan backend "Program ini belum punya kategori pembiayaan…" sudah memakai istilah baku.
- Pesan relink / upload dari backend belum diaudit istilahnya; perlu dicek di sesi backend bila ingin seragam penuh.
