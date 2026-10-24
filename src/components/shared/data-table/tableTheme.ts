/**
 * Warna judul tabel. Dipakai semua `<thead>` — DataTable maupun tabel yang
 * dirakit sendiri — supaya tampilannya seragam.
 *
 * Judul kolom memakai hijau emerald tua (primary-900) dengan teks putih
 * (kontras ±10:1), jadi baris judul langsung terbaca sebagai bagian merek. Ditulis
 * utuh (bukan dirangkai) supaya Tailwind tetap menemukan kelasnya.
 */
export const TABLE_HEAD_CLASS = "bg-primary-900 text-white";

/** Garis di bawah judul kolom. */
export const TABLE_HEAD_BORDER_CLASS = "border-b border-primary-950";
