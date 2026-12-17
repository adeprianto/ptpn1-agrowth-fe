// Format angka khusus dashboard; Rupiah dan angka biasa ada di @/lib/format.

export const formatPercent = (value: number, digits = 1) =>
  `${value.toFixed(digits).replace(".", ",")}%`;

/** 37,4 M / 627,9 jt, untuk label nilai di atas bar */
export const formatCompact = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

/** Rp 32,74 M, ringkas dalam miliar */
export const formatMiliar = (value: number, digits = 2) =>
  `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} M`;

/** Persentase bagian terhadap total; total 0 dianggap 0% */
export const percentOf = (part: number, whole: number) =>
  whole > 0 ? (part / whole) * 100 : 0;
