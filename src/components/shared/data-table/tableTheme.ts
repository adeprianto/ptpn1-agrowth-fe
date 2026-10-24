/**
 * Warna judul tabel. Dipakai semua `<thead>` — DataTable maupun tabel yang
 * dirakit sendiri — supaya tampilannya seragam.
 *
 * Judul kolom memakai hijau tema (primary-700) dengan teks putih (kontras
 * 5,2:1), jadi baris judul langsung terbaca sebagai bagian merek. Ditulis
 * utuh (bukan dirangkai) supaya Tailwind tetap menemukan kelasnya.
 */
export const TABLE_HEAD_CLASS = "bg-primary-700 text-white";

/** Garis di bawah judul kolom. */
export const TABLE_HEAD_BORDER_CLASS = "border-b border-primary-800";
