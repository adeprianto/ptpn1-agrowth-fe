# Rencana Peningkatan UX (dikerjakan bertahap)

> Repo utama: `pengembangan-sdm-frontend` (Next.js 16.3.2, React 19.2, TypeScript, Tailwind).
> Satu file = satu pekerjaan. Setiap file berdiri sendiri dan bisa dikerjakan tanpa yang lain, kecuali yang disebut di kolom "Catatan".

## Baca dulu sebelum mengerjakan apa pun

1. `AGENTS.md` di root frontend: versi Next ini **berbeda dari yang umum diketahui**. Sebelum menyentuh `app/` (routing, `loading`, `error`, `not-found`, layout), baca panduan yang sesuai di `node_modules/next/dist/docs/`.
2. Ikuti gaya kode yang sudah ada: komentar berbahasa Indonesia, kelas Tailwind dikelompokkan dengan komentar (lihat `Spinner.tsx`, `EmptyState.tsx`), komponen UI dari `@/components/ui`, logika per fitur di `features/<domain>/`.
3. Yang boleh diubah: hanya frontend, kecuali file menyebut perubahan backend secara eksplisit (hanya `UX-B14`).
4. Tidak mengganti nama route, field API, atau kolom database. Perubahan istilah hanya pada teks yang dilihat user.
5. Selesai tiap tahap: `npm run typecheck`, `eslint --max-warnings 0`, `next build`.

## Daftar pekerjaan

| Kode | File | Ringkas | Ukuran | Catatan |
|---|---|---|---|---|
| A3 | `UX-A3-loading-error-notfound.md` | Halaman `loading`, `error`, `not-found` | Kecil | Membuat komponen `Skeleton`, dipakai ulang oleh B12 |
| A5 | `UX-A5-peringatan-perubahan-belum-disimpan.md` | Peringatan sebelum meninggalkan form yang belum disimpan | Sedang | Menyentuh infrastruktur semua form; kerjakan terpisah |
| B10 | `UX-B10-umpan-balik-sukses-seragam.md` | Pesan sukses/gagal seragam | Kecil | Sebagian besar sudah beres lewat hook; tinggal celahnya |
| B11 | `UX-B11-dialog-hapus-dampak.md` | Dialog hapus yang menjelaskan dampak | Kecil | Tanpa perubahan backend |
| B12 | `UX-B12-empty-state.md` | Tampilan tabel kosong yang membantu | Sedang | Lebih enak setelah A3 (memakai `Skeleton`) |
| B13 | `UX-B13-istilah-seragam.md` | Istilah seragam di seluruh UI | Kecil | Dua tahap: usulan glosarium dulu, baru ganti teks |
| B14 | `UX-B14-badge-pekerjaan-tertunda.md` | Badge jumlah pekerjaan yang menunggu | Sedang | **Perlu perubahan backend kecil** (satu endpoint) |

## Urutan yang disarankan

1. **A3** (paling murah, langsung terasa, dan menyediakan `Skeleton`)
2. **B13** (tahap 1: setujui glosarium dulu; mencegah teks baru di B10–B12 memakai istilah yang nanti diganti)
3. **B12**
4. **B10**
5. **B11**
6. **A5** (menyentuh `FormPageLayout` dan `useFormValues`; sebaiknya setelah B10 supaya tidak bentrok di file form yang sama)
7. **B14** (butuh backend; kerjakan paling akhir atau paralel di sesi terpisah)

Urutan boleh diubah. Satu-satunya keterkaitan nyata: B12 dan A3 berbagi `Skeleton`; B13 sebaiknya sebelum B10–B12 karena ketiganya menulis teks baru.

## Catatan koreksi dari audit awal

Audit awal menyebut `Toast` hanya dipakai di 5 modul. Itu terlalu rendah: hampir semua toast keluar lewat hook `useFormSubmit` dan `useDeleteConfirm`, bukan lewat `useToast` langsung. Ruang lingkup B10 dan B11 diperkecil sesuai temuan sebenarnya (lihat masing-masing file).

## Ditunda (bukan bagian dari rencana ini)

- Istilah dan pemodelan BOD / BOC / BRM: menunggu konfirmasi.
- Butir UX lain dari audit (pencarian header, filter di URL, data dummy, menu "Segera Hadir", dan seterusnya).
