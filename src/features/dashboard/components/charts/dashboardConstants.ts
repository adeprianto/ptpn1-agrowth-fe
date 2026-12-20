// Konstanta, tipe, dan helper dashboard yang tidak bergantung pada sumber
// data. Datanya disusun di features/dashboard/model/buildDashboard.ts.

/** Kunci entity: "HO" atau nomor regional ("1", "2", ...) */
export type Entity = string;

export const formatEntityShort = (value: string) =>
  value.toUpperCase() === "HO" ? "HO" : `R${value}`;

export const formatEntityName = (value: string) =>
  value.toUpperCase() === "HO" ? "Head Office" : `Regional ${value}`;

// ── Level BOD ────────────────────────────────────────────────────────────
// Level BOD 1–6, sama dengan enum `level_bod` di backend. Data pakai angka,
// label "BOD-n" cuma di tampilan.
export const LEVELS = [1, 2, 3, 4, 5, 6] as const;
export type Level = (typeof LEVELS)[number];
export type LevelKey = `level${Level}`;
export type LevelValues = Record<LevelKey, number>;

export const levelKey = (level: Level): LevelKey => `level${level}`;
export const levelLabel = (level: Level) => `BOD-${level}`;

// Satu warna khas per level BOD (sengaja berbeda-beda, tidak mengikuti tema)
export const LEVEL_COLORS: Record<Level, string> = {
  1: "#562547",
  2: "#0b2228",
  3: "#bfa437",
  4: "#28e2a1",
  5: "#13f977",
  6: "#b2728d",
};

/** Karpim = BOD-1 s/d BOD-3, Karpel = BOD-4 s/d BOD-6 */
export const KARPIM_LEVELS: readonly Level[] = [1, 2, 3];
export const KARPEL_LEVELS: readonly Level[] = [4, 5, 6];

export const emptyLevels = (): LevelValues =>
  Object.fromEntries(LEVELS.map((level) => [levelKey(level), 0])) as LevelValues;

export const sumLevels = (
  row: LevelValues,
  levels: readonly Level[] = LEVELS,
) => levels.reduce((sum, level) => sum + row[levelKey(level)], 0);

export const addLevels = (a: LevelValues, b: LevelValues) =>
  Object.fromEntries(
    LEVELS.map((level) => [
      levelKey(level),
      a[levelKey(level)] + b[levelKey(level)],
    ]),
  ) as LevelValues;

// Warna seri anggaran & realisasi biaya, dipakai chart per-region & tren
export const BIAYA_SERIES = {
  // RKAP = pembanding, jadi tint pucat; realisasi yang gelap paling dulu terbaca
  // (pola yang sama dengan chart peserta & jam di LevelTrendChart)
  target: { name: "RKAP", color: "#a4f4cf", labelText: "#002c22" }, // primary-200 / 950
  realisasi: { name: "Realisasi", color: "#007a55", labelText: "#ffffff" }, // primary-700
} as const;

// Peserta = biru (tertiary) di seluruh dashboard
export const PESERTA_SERIES = {
  // `text` = versi gelap untuk angka/teks (lolos kontras 4,5:1 di atas putih)
  karpim: { name: "Karpim", color: "#78baff", text: "#2e5277" }, // tertiary-400 / 800
  karpel: { name: "Karpel", color: "#366596", text: "#366596" }, // tertiary-700
} as const;

// ── Kepesertaan & jam ────────────────────────────────────────────────────
export type PesertaDatum = {
  regional: Entity;
  total: number;
  karpim: number;
  karpel: number;
  /** Jumlah seluruh karyawan per level BOD di entity ini (terlatih atau belum) */
  karyawan: LevelValues;
  /** Target jumlah karyawan yang harus ikut pelatihan per level BOD */
  targetPeserta: LevelValues;
} & LevelValues;

export type JamDatum = {
  regional: Entity;
  target: number;
  realisasi: number;
  /** RKAP jam per level BOD (RKAP peserta × jam/orang) */
  targetJam: LevelValues;
} & LevelValues;

/** Bidang pembelajaran program PSDM, ditambah "Lainnya" */
export type Bidang = string;
export type JamBidangLevel = Record<Bidang, LevelValues>;

export type JamBidangDatum = {
  bidang: Bidang;
  target: number;
  realisasi: number;
};

// ── Tren bulanan ─────────────────────────────────────────────────────────
export const BULAN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

/** Satu titik tren: nilai RKAP & realisasi di satu bulan */
export interface TrendPoint {
  bulan: string;
  target: number;
  realisasi: number;
}

/** Titik tren yang juga menyimpan rincian per level BOD */
export interface LevelTrendPoint extends TrendPoint {
  targetLevel: LevelValues;
  realisasiLevel: LevelValues;
}

/** Entity tertentu, atau "ALL" = konsolidasi seluruh PTPN 1 */
export type EntityScope = Entity | "ALL";

export const labelScope = (value: EntityScope) =>
  value === "ALL" ? "Seluruh PTPN 1" : formatEntityName(value);

/** Jumlahkan dua titik tren (untuk mode "sampai bulan ini") */
export const addLevelTrend = (
  prev: LevelTrendPoint,
  current: LevelTrendPoint,
): LevelTrendPoint => ({
  ...current,
  target: prev.target + current.target,
  realisasi: prev.realisasi + current.realisasi,
  targetLevel: addLevels(prev.targetLevel, current.targetLevel),
  realisasiLevel: addLevels(prev.realisasiLevel, current.realisasiLevel),
});

// ── Biaya ────────────────────────────────────────────────────────────────
export type KategoriRkap = {
  name: string;
  group: "PSDM" | null;
  anggaran: number;
  realisasi: number;
};

export const kategoriLabel = (item: KategoriRkap) =>
  item.group ? `${item.group} - ${item.name}` : item.name;

export type BreakdownItem = {
  /** Label lengkap, mis. "PSDM - Agro Walet" */
  kategori: string;
  /** Nama tanpa prefiks grup, mis. "Agro Walet" */
  name: string;
  group: KategoriRkap["group"];
  anggaran: number;
  realisasi: number;
};

export type BiayaRegionalDatum = {
  regional: Entity;
  target: number;
  realisasi: number;
  detail: BreakdownItem[];
};

export interface MonthlyCost extends TrendPoint {
  detail: BreakdownItem[];
}

/** Jumlahkan dua bulan beserta rincian kategorinya (mode "sampai bulan ini") */
export const addMonthlyCost = (
  prev: MonthlyCost,
  current: MonthlyCost,
): MonthlyCost => ({
  ...current,
  target: prev.target + current.target,
  realisasi: prev.realisasi + current.realisasi,
  detail: current.detail.map((item, index) => ({
    ...item,
    anggaran: prev.detail[index].anggaran + item.anggaran,
    realisasi: prev.detail[index].realisasi + item.realisasi,
  })),
});
