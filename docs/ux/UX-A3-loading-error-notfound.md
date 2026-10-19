# UX-A3: Halaman `loading`, `error`, dan `not-found`

> Baca `README.md` dan `AGENTS.md` dulu. **Next di proyek ini 16.3.2**: baca panduan "loading", "error handling", dan "not-found" di `node_modules/next/dist/docs/` sebelum menulis file di `app/`. Jangan mengandalkan ingatan tentang API versi lama.

## 1. Temuan

- Tidak ada satu pun `loading.tsx`, `error.tsx`, `global-error.tsx`, atau `not-found.tsx` di bawah `src/app/`.
- `app/dashboard/layout.tsx` adalah server component asinkron (`getSessionUser()`), membungkus semua halaman dengan `AuthProvider` dan `MainLayout`.
- Sebagian besar halaman adalah client component yang memuat datanya sendiri (`useAsyncData`, `useServerDataTable`) dan sudah punya status memuat sendiri ("Memuat data...", `DetailPageState`). Jadi manfaat `loading.tsx` terbatas pada fase perpindahan segmen dan halaman yang punya pekerjaan server.
- Yang paling terasa: kalau komponen melempar error saat render (data tak terduga, `undefined.map`, dan sebagainya), user melihat halaman error bawaan Next atau layar kosong, tanpa jalan kembali.
- Komponen yang sudah ada dan bisa dipakai ulang: `Alert`, `Button`, `ButtonLink`, `EmptyState`, `Spinner`, `Card`.

## 2. Tujuan

1. Error tak terduga menampilkan halaman ramah dengan tombol **Coba lagi** dan **Kembali ke Dashboard**, tanpa menghilangkan sidebar dan header.
2. URL yang tidak ada menampilkan halaman "tidak ditemukan" dengan jalan kembali.
3. Perpindahan antar halaman menampilkan kerangka (skeleton) yang mirip bentuk halaman, bukan area kosong.

## 3. Yang dibuat

### 3.1 `components/ui/Skeleton.tsx` (baru)

- Blok abu-abu dengan `animate-pulse`. Props: `className`.
- Hormati `prefers-reduced-motion` (`motion-reduce:animate-none`).
- Dekoratif: `aria-hidden="true"`. Kerangka halaman yang membungkusnya memakai `role="status"` + teks sembunyi `sr-only` "Memuat halaman".
- Ekspor lewat `components/ui/index.ts`.

### 3.2 `components/shared/PageSkeleton.tsx` (baru)

Kerangka umum halaman: baris breadcrumb, judul + deskripsi, satu baris kartu ringkasan (3 kartu), lalu satu blok tabel (header + 6 baris). Satu bentuk umum cukup; tidak perlu skeleton khusus per halaman.

### 3.3 `app/dashboard/loading.tsx`

Merender `PageSkeleton`. Di dalam `MainLayout`, jadi sidebar dan header tetap tampil.

### 3.4 `app/dashboard/error.tsx`

Client component (`"use client"`), props sesuai panduan Next versi terpasang (`error`, `reset`; cek apakah namanya berubah di 16.x).

- Judul: "Terjadi kendala saat menampilkan halaman".
- Isi: "Halaman ini tidak bisa ditampilkan. Coba muat ulang; kalau masih terjadi, hubungi admin dan sebutkan kode di bawah."
- Tombol: **Coba lagi** (memanggil `reset()`), **Kembali ke Dashboard** (`ButtonLink` ke `/dashboard`).
- Tampilkan `error.digest` sebagai "Kode referensi" bila ada (kecil, abu-abu). **Jangan tampilkan `error.message` mentah** di produksi.
- `useEffect` → `console.error(error)` supaya tetap terbaca di konsol saat debug.

### 3.5 `app/dashboard/not-found.tsx` dan `app/not-found.tsx`

- Aturan Next: `not-found.tsx` bersarang hanya dipakai saat `notFound()` dipanggil di segmen itu. URL yang tidak cocok dengan route apa pun ditangani `app/not-found.tsx` di root (tanpa layout dashboard). Karena itu **keduanya perlu**.
- Isi sama: "Halaman tidak ditemukan", penjelasan singkat, tombol **Kembali ke Dashboard**.
- Versi root harus berdiri sendiri (tanpa sidebar), cukup kartu di tengah layar.

### 3.6 `app/global-error.tsx`

Menangkap error di root layout (termasuk `ToastProvider`). Wajib berisi `<html>` dan `<body>` sendiri. Isi minimal: pesan + tombol muat ulang (`reset()`) + tautan `/dashboard`. Pakai gaya inline/kelas Tailwind sederhana; jangan bergantung pada komponen yang ada di dalam provider.

## 4. Di luar cakupan

- Skeleton khusus per halaman, dan `loading.tsx` untuk setiap sub-rute.
- Mengubah `DetailPageState` atau pesan "Memuat data..." pada tabel (ditangani B12).
- Pelaporan error ke layanan eksternal (Sentry dan sejenisnya).

## 5. Verifikasi

- Dev: buat halaman uji sementara yang melempar error saat render → `error.tsx` tampil, sidebar tetap ada, **Coba lagi** memuat ulang segmen. Hapus halaman uji setelahnya.
- Buka `/dashboard/ngawur-123` dan `/ngawur-123` → halaman tidak ditemukan yang sesuai.
- Throttle jaringan (DevTools "Slow 4G") lalu pindah antar menu → skeleton tampil sebentar, tanpa layout bergeser (CLS) saat konten asli masuk.
- Penting: error overlay dev Next menutupi `error.tsx`. Uji perilaku akhir lewat `next build && next start`.
- Pembaca layar: skeleton diumumkan sekali sebagai "Memuat halaman", bukan tiap blok.
- `npm run typecheck`, `eslint --max-warnings 0`, `next build` lolos.

## 6. Hal yang perlu dikonfirmasi

- Apakah teks halaman error di atas sudah sesuai, dan perlukah menampilkan kontak admin tertentu (email/WA) di sana?
