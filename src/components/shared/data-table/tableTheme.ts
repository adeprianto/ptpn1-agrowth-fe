/**
 * Warna judul tabel. Dipakai semua `<thead>` — DataTable maupun tabel yang
 * dirakit sendiri — supaya tampilannya seragam.
 *
 * Judul kolom sengaja tanpa pita warna: teks abu kecil di atas garis bawah
 * yang paling tegas di tabel. Warna merek disimpan untuk data dan tombol,
 * jadi isi tabel yang lebih dulu terbaca. Ditulis utuh (bukan dirangkai)
 * supaya Tailwind tetap menemukan kelasnya.
 */
export const TABLE_HEAD_CLASS = "bg-white text-slate-500";

/** Garis di bawah judul kolom; paling tegas di tabel. */
export const TABLE_HEAD_BORDER_CLASS = "border-b border-slate-200";
