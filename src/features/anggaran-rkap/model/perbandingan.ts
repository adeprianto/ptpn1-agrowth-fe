import { formatNumber, formatRupiah } from "@/lib/format";

export const AMBANG_SELISIH_PERSEN = 50;

export type Perbandingan =
  | { status: "kosong" }
  | { status: "baru"; selisih: number }
  | { status: "nilai"; selisih: number; persen: number; mencolok: boolean };

export function bandingkan(
  sekarang: number | null,
  lalu: number | null,
): Perbandingan {
  if (lalu === null || sekarang === null) return { status: "kosong" };

  if (lalu === 0) {
    return sekarang === 0
      ? { status: "nilai", selisih: 0, persen: 0, mencolok: false }
      : { status: "baru", selisih: sekarang };
  }

  const selisih = sekarang - lalu;

  const persen = Math.round((selisih / lalu) * 1000) / 10;

  return {
    status: "nilai",
    selisih,
    persen,
    mencolok: Math.abs(persen) >= AMBANG_SELISIH_PERSEN,
  };
}

const desimal = (value: number, digits: number) =>
  value.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

export function formatRupiahRingkas(value: number): string {
  const tanda = value < 0 ? "-" : "";
  const mutlak = Math.abs(value);

  if (mutlak >= 1_000_000_000)
    return `${tanda}Rp ${desimal(mutlak / 1_000_000_000, 2)} M`;
  if (mutlak >= 1_000_000)
    return `${tanda}Rp ${desimal(mutlak / 1_000_000, 1)} jt`;
  return formatRupiah(value);
}

export function formatSelisih(selisih: number, ringkas = false): string {
  if (selisih === 0) return ringkas ? "Rp 0" : "0";

  const nilai = ringkas
    ? formatRupiahRingkas(Math.abs(selisih))
    : formatNumber(Math.abs(selisih));
  return `${selisih > 0 ? "▲" : "▼"} ${nilai}`;
}

export function formatPersen(persen: number): string {
  if (persen === 0) return "0%";
  return `${persen > 0 ? "+" : "−"}${desimal(Math.abs(persen), 1)}%`;
}

export function teksPerbandingan(
  sekarang: number | null,
  lalu: number | null,
  tahunLalu: number,
): { teks: string; mencolok: boolean } {
  if (lalu === null)
    return { teks: `vs ${tahunLalu}: belum ada anggaran`, mencolok: false };

  const awal = `vs ${tahunLalu} (${formatRupiahRingkas(lalu)})`;
  const hasil = bandingkan(sekarang, lalu);

  switch (hasil.status) {
    case "kosong":
      return { teks: `${awal}: -`, mencolok: false };
    case "baru":
      return { teks: `${awal}: Baru`, mencolok: false };
    case "nilai":
      return {
        teks: `${awal}: ${formatSelisih(hasil.selisih, true)} (${formatPersen(hasil.persen)})`,
        mencolok: hasil.mencolok,
      };
  }
}
