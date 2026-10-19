# UX-B10: Umpan balik sukses/gagal yang seragam

> Baca `README.md` dan `AGENTS.md` dulu.

## 1. Temuan (sudah dikoreksi dari audit awal)

Mekanisme umpan balik **sudah terpusat**:

- `hooks/useFormSubmit.ts` menampilkan toast sukses/gagal bila `successMessage` diisi dan memetakan error 422 ke field.
- `hooks/useDeleteConfirm.ts` menampilkan toast sukses/gagal untuk hapus; dipakai di 11 daftar.
- `components/ui/Toast.tsx` hanya punya dua nada: `success` dan `error`.

Jadi tidak perlu mengganti mekanismenya. Yang tersisa hanya celah-celah berikut:

| # | Celah | Lokasi |
|---|---|---|
| 1 | Form dummy tidak mengisi `successMessage`, lalu langsung `router.push(...)`. User menekan Simpan dan berpindah halaman tanpa kabar apa pun, padahal tidak ada yang tersimpan. | `MasterJabatanForm.tsx` dan `TambahPegawaiForm.tsx` (keduanya bertanda `DUMMY`/`TODO`) |
| 2 | Pesan sukses tidak seragam: ada yang menyebut nama (`Regional "X" berhasil dihapus`), ada yang tidak (`Kegiatan berhasil ditambahkan`, `Laporan realisasi berhasil dihapus`). | Lihat audit di 3.2 |
| 3 | Tidak ada nada untuk "berhasil, tetapi ada catatan", misalnya upload tersimpan namun ada peserta belum terdaftar, atau relink peserta yang mengembalikan pesan khusus. Saat ini harus dipaksa jadi sukses atau error. | `UploadLaporanPsdm.tsx`, `PesertaBelumTerdaftarModal.tsx` |
| 4 | Toast tidak bisa memuat tautan tindak lanjut (mis. "Lihat daftar peserta belum terdaftar"). | `Toast.tsx` |

## 2. Tujuan

Setiap aksi simpan/hapus/unggah memberi kabar dengan **kalimat berpola sama**, dan ada nada untuk hasil bercatatan.

## 3. Yang dikerjakan

### 3.1 Nada dan aksi pada Toast

- Tambah nada `warning` (amber) dan `info` (biru) pada `ToastTone`, `toneStyle`, dan `DURATION` (warning 8 detik seperti error; info 4 detik).
- `ToastApi` menjadi `success | error | warning | info`, semuanya `(title, description?, options?)`.
- `options?: { action?: { label: string; href: string } }`: tautan kecil di bawah deskripsi (memakai `next/link`).
- Peran ARIA: `error` dan `warning` → `role="alert"`; lainnya `role="status"` (kontainer `aria-live="polite"` yang ada dipertahankan).
- Tetap kompatibel: pemanggil lama `toast.success(title, description)` tidak berubah.

### 3.2 Audit dan penyeragaman kalimat

Pola:

| Aksi | Judul toast |
|---|---|
| Tambah | `<Objek> "<nama>" berhasil ditambahkan` |
| Ubah | `<Objek> "<nama>" berhasil disimpan` |
| Hapus | `<Objek> "<nama>" berhasil dihapus` |
| Gagal | `<Objek> gagal disimpan` / `<Objek> gagal dihapus`, dengan alasan dari backend sebagai deskripsi |

Langkah audit (hasilkan tabel sebelum mengubah):

1. `grep` semua `successMessage` dan `errorMessage` di `features/**` (form dan `useDeleteConfirm`).
2. Tandai yang menyimpang dari pola (tanpa objek, tanpa nama, tata bahasa berbeda).
3. Perbaiki. Contoh yang sudah diketahui: `KegiatanBudayaForm` ("Kegiatan berhasil ditambahkan"), `LaporanPerPelatihan` ("Laporan realisasi berhasil dihapus" tanpa identitas laporan; pakai tanggal mulai atau kode program laporan itu).
4. Daftar yang harus dicek: Kompetensi, Laporan PSDM, Struktur Departemen, Unit, Penyelenggara, PLDP, Kegiatan Budaya, Program Pelatihan, Regional (modal), Rumpun (modal), Peserta Belum Terdaftar (modal), serta 11 pemakai `useDeleteConfirm`.

Gunakan istilah sesuai glosarium B13 bila sudah disetujui.

### 3.3 Hasil bercatatan memakai `warning`

- Upload laporan: bila sukses tapi ada peserta belum terdaftar atau biaya perlu dicek → `toast.warning("Upload selesai dengan catatan", "<n> peserta belum terdaftar, <m> laporan biaya perlu dicek", { action: { label: "Lihat peserta belum terdaftar", href: "/dashboard/peserta-belum-terdaftar" } })`.
- Relink peserta: gunakan `warning` atau `info` sesuai isi `message` dari backend.

### 3.4 Form dummy

**Keputusan: biarkan seperti sekarang** (tanpa toast) selama masih dummy (Master Jabatan, Tambah Pegawai). Jangan menampilkan toast sukses palsu. Begitu endpoint aslinya tersedia, form itu langsung memakai pola standar di 3.2 (`successMessage` pada `useFormSubmit`) dan nada toast baru dari 3.1 bila ada hasil bercatatan.

## 4. Di luar cakupan

- Mengganti library toast.
- Notifikasi persisten (lonceng di header).

## 5. Verifikasi

- Tampilkan tiap nada (success/error/warning/info) lewat halaman uji sementara atau Storybook-lite; pastikan warna, ikon, durasi, dan tombol tutup benar, dan toast berhenti menghitung mundur saat kursor di atasnya.
- Tautan `action` bisa diklik dan memakai navigasi sisi klien.
- Pembaca layar: `warning`/`error` diumumkan segera; `success`/`info` sopan.
- Jalankan satu aksi tiap modul (tambah, ubah, hapus) dan cocokkan kalimat dengan pola di 3.2.
- `npm run typecheck`, `eslint --max-warnings 0`, `next build` lolos.

## 6. Keputusan dan hal yang masih perlu dikonfirmasi

Sudah diputuskan: form dummy dibiarkan; data asli memakai toast baru (lihat 3.4).

Masih terbuka (tidak menghalangi pengerjaan):

- Pegawai ke depan masuk dari impor SAP, jadi form "Tambah Pegawai" mungkin tidak akan pernah tersambung; apakah masih dipertahankan?
