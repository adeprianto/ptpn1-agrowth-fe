/**
 * Bagian orang ke-`index` (mulai 0) saat `total` rupiah dibagi rata ke `count`
 * orang, dalam rupiah bulat. Sisa pembagian diberikan Rp1 ke baris-baris
 * teratas, jadi jumlah semua bagian selalu tepat `total`.
 * Contoh: Rp100 ke 3 orang -> 34, 33, 33.
 */
export function evenShare(total: number, count: number, index: number): number {
  if (count <= 0) return 0;

  const base = Math.floor(total / count);
  return base + (index < total - base * count ? 1 : 0);
}
