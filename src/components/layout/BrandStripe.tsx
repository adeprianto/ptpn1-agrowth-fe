/**
 * Garis tipis tiga warna logo PTPN di tepi bawah pita atas. Porsinya
 * mengikuti peran warna: hijau utama paling lebar, lalu emas (sekunder) dan
 * biru (tersier).
 *
 * Blok logo sidebar memakai `solid` (hijau saja) dan header memakai garis
 * tiga warna, jadi di layar lebar keduanya terbaca sebagai satu garis
 * hijau → emas → biru dari kiri ke kanan.
 *
 * Dipasang di dalam elemen ber-`position: relative`.
 */
export function BrandStripe({ solid = false }: { solid?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 flex h-1">
      <span className="flex-[3] bg-primary-500" />
      {!solid && (
        <>
          <span className="flex-[2] bg-secondary-300" />
          <span className="flex-1 bg-tertiary-600" />
        </>
      )}
    </div>
  );
}
