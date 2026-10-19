# UX-A5: Peringatan saat meninggalkan form yang belum disimpan

> Baca `README.md` dan `AGENTS.md` dulu. Next 16.3.2: periksa panduan navigasi/`Link`/`useRouter` di `node_modules/next/dist/docs/` sebelum menulis, karena **App Router tidak punya event rute (`router.events`) untuk memblokir navigasi**.

## 1. Temuan

- 10 halaman form memakai `FormPageLayout` (Kompetensi, Laporan PSDM, Struktur Departemen, Master Jabatan, Unit, Pegawai, Penyelenggara, PLDP, Kegiatan Budaya, Program Pelatihan).
- 8 di antaranya memakai `useFormValues` (state isian + pengisian otomatis saat data edit selesai dimuat). Master Jabatan dan Tambah Pegawai (dummy, belum ada endpoint) memakai `useState` biasa.
- Tombol **Batal** adalah `ButtonLink` ke `backHref`; panah kembali adalah `Link`; menu sidebar dan breadcrumb juga `Link`. Semuanya keluar dari form tanpa konfirmasi.
- Form Laporan PSDM paling berisiko: peserta, biaya per peserta, dan tanggal bisa panjang diisi.
- Tidak ada deteksi "belum disimpan" di mana pun (`isDirty` hanya ada di tabel).

## 2. Tujuan

Jika user sudah mengubah isian lalu mencoba pergi (menu, breadcrumb, Batal, panah kembali, tutup tab, muat ulang), tampilkan konfirmasi **"Tinggalkan halaman ini? Perubahan yang belum disimpan akan hilang."** Jika form belum diubah, tidak ada gangguan sama sekali.

## 3. Desain

### 3.1 Mendeteksi "ada perubahan" (dirty)

Tambahkan nilai ketiga pada `useFormValues`:

```ts
const [values, setValues, dirty] = useFormValues(detail.data, toUnitFormValues, emptyForm);
```

- Baseline = `initial` untuk mode tambah; = `map(source)` begitu data edit selesai dimuat (disimpan bersamaan dengan `setValues` di blok "adjusting state" yang sudah ada).
- `dirty` = nilai sekarang tidak sama secara mendalam dengan baseline. Tulis `isEqualDeep` kecil di `lib/` (objek, array, tanggal, primitif); jangan memakai `JSON.stringify` bila ada nilai `File`/`undefined` yang penting.
- Perubahan ini kompatibel: pemanggil lama yang hanya mengambil dua elemen tidak terpengaruh. Tetap perbarui 8 form agar meneruskan `dirty`.
- Master Jabatan dan Tambah Pegawai: hitung `dirty` dengan membandingkan ke `emptyForm`.

### 3.2 Menjaga navigasi

`components/shared/UnsavedChangesProvider.tsx` (baru), dipasang di `MainLayout`. Menyediakan:

```ts
useUnsavedChangesGuard(dirty: boolean): void
```

Saat `dirty === true` hook mendaftarkan dua hal:

1. **`beforeunload`**: peringatan bawaan browser untuk tutup tab, muat ulang, dan ketik URL lain.
2. **Pencegat klik tautan internal** (listener `click` fase capture di `document`):
   - Abaikan: klik dengan Ctrl/Cmd/Shift/Alt, tombol bukan kiri, `target="_blank"`, atribut `download`, `href` diawali `#`, tautan eksternal, dan tautan ke URL yang sama.
   - Selain itu: `preventDefault()` + `stopPropagation()`, simpan `href`, buka `ConfirmDialog` ("Tinggalkan halaman ini?", konfirmasi "Tinggalkan", batal "Tetap di halaman", `variant="danger"`).
   - Saat dikonfirmasi: lepas penjaga lalu `router.push(href)`.
   - Listener di fase capture pada `document` berjalan sebelum handler React di root, sehingga `onClick` milik `Link` Next tidak jalan. Tunjukkan lewat uji manual bahwa ini benar di versi terpasang.

Pemasangan di `FormPageLayout`: tambah prop opsional `dirty?: boolean`. `FormPageLayout` yang memanggil `useUnsavedChangesGuard(dirty && !saving)`, sehingga tiap form cukup meneruskan `dirty={dirty}`.

### 3.3 Setelah simpan berhasil

Form memindahkan halaman dengan `router.push(...)` dari kode (bukan klik tautan), jadi pencegat klik tidak ikut campur dan `beforeunload` tidak terpicu pada navigasi sisi klien. Meski begitu: saat `saving` bernilai true, penjaga dinonaktifkan; dan ketika komponen form dilepas (unmount) penjaga otomatis dilepas.

## 4. Batasan yang harus dinyatakan jujur

- **Tombol Back/Forward browser tidak tercakup** pada tahap ini. App Router tidak menyediakan cara resmi membatalkan `popstate`. Pendekatan "sentinel history entry" bisa dicoba, tetapi rapuh terhadap router Next. Jangan dikerjakan di tahap ini; catat sebagai kemungkinan tahap lanjutan.
- Modal berisi form (`RumpunModal`, `PesertaBelumTerdaftarModal`, `KelolaPesertaModal`, `RegionalFormModal`) tidak ikut. Penutupan lewat Escape atau klik area gelap bisa menghilangkan isian. Opsional, tahap lanjutan: konfirmasi di `onClose` bila ada perubahan.

## 5. Di luar cakupan

- Draf otomatis (autosave) ke `localStorage`.
- Peringatan untuk tabel/filter (bukan isian form).

## 6. Verifikasi

Per form (minimal Unit, Program Pelatihan, Laporan PSDM, Master Jabatan):

- Buka form tambah, **tidak diubah** → klik menu lain: langsung pindah tanpa dialog.
- Ubah satu isian → klik menu / breadcrumb / Batal / panah kembali: dialog muncul; **Tetap di halaman** menutup dialog dan isian utuh; **Tinggalkan** berpindah.
- Ubah isian lalu kembalikan ke nilai awal: tidak dianggap berubah.
- Mode edit: buka halaman edit, tunggu data tampil, **jangan** ubah apa pun → tidak ada dialog (memastikan baseline benar setelah data dimuat).
- Ubah isian lalu tutup tab / tekan F5: muncul peringatan browser.
- Ubah isian lalu **Simpan** berhasil: berpindah ke daftar **tanpa** dialog, dan toast sukses tampil.
- Simpan gagal (validasi): tetap di form, isian utuh, dan penjaga tetap aktif.
- Ctrl+klik menu: membuka tab baru tanpa dialog.
- `npm run typecheck`, `eslint --max-warnings 0`, `next build` lolos.

## 7. Hal yang perlu dikonfirmasi

- Cukup dengan cakupan di atas (tanpa tombol Back browser)? Pertimbangannya: sebagian besar user pindah lewat sidebar/breadcrumb, bukan tombol Back.
