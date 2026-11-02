// DUMMY DATA dashboard — satu sumber untuk card ringkasan, chart, dan tabel,
// supaya angka yang sama tidak mungkin berbeda antar komponen.
// Nanti tiap bagian diganti hasil GET /api/v1/dashboard/...

// Urutan entity (kolom tabel & sumbu X chart)
export const ENTITIES = ["HO", "1", "2", "3", "5", "7", "8"] as const;
export type Entity = (typeof ENTITIES)[number];

export const TAHUN_ANGGARAN = 2026;
/** Jumlah bulan yang dihitung untuk rata-rata bulanan (dummy: setahun penuh) */
export const BULAN_BERJALAN = 12;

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

type LevelValues = Record<LevelKey, number>;

// Random ber-seed (hasil selalu sama) supaya tidak hydration mismatch
function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

// ── Kepesertaan ──────────────────────────────────────────────────────────
// Jumlah peserta per entity per level BOD.
// GET /api/v1/dashboard/peserta-per-regional
const pesertaRaw: ({ regional: Entity } & LevelValues)[] = [
  {
    regional: "HO",
    level1: 12,
    level2: 28,
    level3: 28,
    level4: 131,
    level5: 120,
    level6: 88,
  },
  {
    regional: "1",
    level1: 2,
    level2: 6,
    level3: 8,
    level4: 52,
    level5: 85,
    level6: 130,
  },
  {
    regional: "2",
    level1: 3,
    level2: 8,
    level3: 10,
    level4: 63,
    level5: 97,
    level6: 142,
  },
  {
    regional: "3",
    level1: 2,
    level2: 7,
    level3: 9,
    level4: 59,
    level5: 90,
    level6: 125,
  },
  {
    regional: "5",
    level1: 3,
    level2: 9,
    level3: 11,
    level4: 69,
    level5: 104,
    level6: 150,
  },
  {
    regional: "7",
    level1: 3,
    level2: 8,
    level3: 10,
    level4: 58,
    level5: 92,
    level6: 136,
  },
  {
    regional: "8",
    level1: 1,
    level2: 4,
    level3: 5,
    level4: 37,
    level5: 61,
    level6: 87,
  },
];

/** Karpim = BOD-1 s/d BOD-3, Karpel = BOD-4 s/d BOD-6 */
export const KARPIM_LEVELS: readonly Level[] = [1, 2, 3];
export const KARPEL_LEVELS: readonly Level[] = [4, 5, 6];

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

const sumLevels = (row: LevelValues, levels: readonly Level[] = LEVELS) =>
  levels.reduce((sum, level) => sum + row[levelKey(level)], 0);

// DUMMY — target peserta & jumlah karyawan per level belum ada di backend.
// Target dibuat di sekitar jumlah terlatih (sebagian kecil sudah terlampaui),
// jumlah karyawan selalu lebih besar dari target.
// GET /api/v1/dashboard/peserta-per-regional (field target & headcount)
function buildTargetKaryawan(row: LevelValues, seed: number) {
  const rand = seededRandom(seed);
  const targetPeserta = {} as LevelValues;
  const karyawan = {} as LevelValues;
  for (const level of LEVELS) {
    const key = levelKey(level);
    const terlatih = row[key];
    targetPeserta[key] = Math.max(
      Math.round(Math.max(terlatih, 1) * (0.9 + rand() * 1.6)),
      1,
    );
    karyawan[key] = Math.round(targetPeserta[key] * (1.3 + rand() * 1.2)) + 1;
  }
  return { targetPeserta, karyawan };
}

export const pesertaPerRegional: PesertaDatum[] = pesertaRaw.map(
  (row, index) => ({
    ...row,
    total: sumLevels(row),
    karpim: sumLevels(row, KARPIM_LEVELS),
    karpel: sumLevels(row, KARPEL_LEVELS),
    ...buildTargetKaryawan(row, index * 17 + 3),
  }),
);

// ── Jam pembelajaran ─────────────────────────────────────────────────────
// RKAP jam per orang di tiap level BOD. Target jam = RKAP peserta × jam/orang,
// jadi target jam per entity & per level diturunkan dari target peserta.
// GET /api/v1/dashboard/jam-pembelajaran
export const JAM_PER_ORANG_RKAP: Record<Level, number> = {
  1: 40,
  2: 40,
  3: 32,
  4: 32,
  5: 24,
  6: 20,
};

export type JamDatum = {
  regional: Entity;
  target: number;
  realisasi: number;
  /** RKAP jam per level BOD (RKAP peserta × jam/orang) */
  targetJam: LevelValues;
} & LevelValues;

// DUMMY — realisasi jam/orang dibuat di sekitar RKAP jam/orang, jadi sebagian
// level bisa melebihi target kalau pesertanya juga melebihi.
export const jamPerRegional: JamDatum[] = pesertaPerRegional.map(
  (row, index) => {
    const rand = seededRandom(index * 13 + 5);
    const targetJam = {} as LevelValues;
    const realisasiJam = {} as LevelValues;
    for (const level of LEVELS) {
      const key = levelKey(level);
      targetJam[key] = row.targetPeserta[key] * JAM_PER_ORANG_RKAP[level];
      realisasiJam[key] = Math.round(
        row[key] * JAM_PER_ORANG_RKAP[level] * (0.55 + rand() * 0.6),
      );
    }
    return {
      regional: row.regional,
      ...realisasiJam,
      targetJam,
      target: sumLevels(targetJam),
      realisasi: sumLevels(realisasiJam),
    };
  },
);

// Target jam per level BOD (konsolidasi seluruh entity)
export const targetJamPerLevel = Object.fromEntries(
  LEVELS.map((level) => [
    level,
    jamPerRegional.reduce(
      (sum, row) => sum + row.targetJam[levelKey(level)],
      0,
    ),
  ]),
) as Record<Level, number>;

// ── Jam per bidang kompetensi ────────────────────────────────────────────
// Bidang sama dengan pilihan "Bidang Pelatihan" di form program pembelajaran.
// GET /api/v1/dashboard/jam-per-bidang
export const BIDANG = [
  "Tanaman",
  "Pengolahan",
  "Teknik",
  "Keuangan",
  "SDM",
  "IT",
  "Umum",
] as const;
export type Bidang = (typeof BIDANG)[number];

// Porsi target jam per bidang; jamnya dibagi dari total target jam
const bobotTargetBidang: Record<Bidang, number> = {
  Tanaman: 250,
  Pengolahan: 220,
  Teknik: 200,
  Keuangan: 120,
  SDM: 115,
  IT: 100,
  Umum: 120,
};

// Porsi dasar tiap bidang, lalu divariasikan per entity supaya tidak seragam
const bobotBidang: Record<Bidang, number> = {
  Tanaman: 180,
  Pengolahan: 150,
  Teknik: 120,
  Keuangan: 70,
  SDM: 130,
  IT: 50,
  Umum: 60,
};

export type JamBidangLevel = Record<Bidang, Record<LevelKey, number>>;

/**
 * Realisasi jam per entity → bidang → level BOD. Jam tiap sel entity×level
 * (jamPerRegional) dibagi ke 7 bidang, jadi totalnya selalu cocok.
 */
export const jamBidangPerEntity = Object.fromEntries(
  jamPerRegional.map((row, entityIndex) => {
    const rand = seededRandom(entityIndex * 31 + 7);
    const cube = Object.fromEntries(
      BIDANG.map((bidang) => [bidang, {} as Record<LevelKey, number>]),
    ) as JamBidangLevel;

    for (const level of LEVELS) {
      const key = levelKey(level);
      const parts = allocate(
        row[key],
        BIDANG.map((bidang) => bobotBidang[bidang] * (0.6 + rand() * 0.8)),
      );
      BIDANG.forEach((bidang, i) => {
        cube[bidang][key] = parts[i];
      });
    }
    return [row.regional, cube];
  }),
) as Record<Entity, JamBidangLevel>;

/** Konsolidasi seluruh entity (Total PTPN) */
export const jamBidangKonsolidasi = Object.fromEntries(
  BIDANG.map((bidang) => [
    bidang,
    Object.fromEntries(
      LEVELS.map((level) => [
        levelKey(level),
        ENTITIES.reduce(
          (sum, entity) =>
            sum + jamBidangPerEntity[entity][bidang][levelKey(level)],
          0,
        ),
      ]),
    ),
  ]),
) as JamBidangLevel;

export type JamBidangDatum = {
  bidang: Bidang;
  target: number;
  realisasi: number;
};

// Target jam per bidang (konsolidasi PTPN); totalnya = total target jam
const targetJamPerBidang = Object.fromEntries(
  allocate(
    jamPerRegional.reduce((sum, row) => sum + row.target, 0),
    BIDANG.map((bidang) => bobotTargetBidang[bidang]),
  ).map((value, index) => [BIDANG[index], value]),
) as Record<Bidang, number>;

export const jamPerBidang: JamBidangDatum[] = BIDANG.map((bidang) => ({
  bidang,
  target: targetJamPerBidang[bidang],
  realisasi: LEVELS.reduce(
    (sum, level) => sum + jamBidangKonsolidasi[bidang][levelKey(level)],
    0,
  ),
}));

// ── Tren bulanan peserta & jam ───────────────────────────────────────────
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

/** Pilihan dropdown entitas, diawali konsolidasi "Seluruh PTPN 1" */
export const ENTITY_SCOPE_OPTIONS = (["ALL", ...ENTITIES] as EntityScope[]).map(
  (value) => ({ value, label: labelScope(value) }),
);

const addLevels = (a: LevelValues, b: LevelValues) =>
  Object.fromEntries(
    LEVELS.map((level) => [
      levelKey(level),
      a[levelKey(level)] + b[levelKey(level)],
    ]),
  ) as LevelValues;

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

/**
 * Bagi nilai setahun per entity × level ke 12 bulan. RKAP dibagi hampir
 * rata, realisasi naik pelan sepanjang tahun. Jumlah 12 bulan selalu sama
 * dengan nilai setahun.
 */
function buildLevelTrend<T extends { regional: Entity }>(
  rows: T[],
  targetOf: (row: T, key: LevelKey) => number,
  realisasiOf: (row: T, key: LevelKey) => number,
  seed: number,
) {
  const perEntity = Object.fromEntries(
    rows.map((row, entityIndex) => {
      const rand = seededRandom(seed + entityIndex * 19);
      const bobotTarget = BULAN.map(() => 1 + rand() * 0.3);
      const bobotRealisasi = BULAN.map(
        (_, month) => (0.6 + month * 0.06) * (0.5 + rand()),
      );
      const targetParts = {} as Record<LevelKey, number[]>;
      const realisasiParts = {} as Record<LevelKey, number[]>;
      for (const level of LEVELS) {
        const key = levelKey(level);
        targetParts[key] = allocate(targetOf(row, key), bobotTarget);
        realisasiParts[key] = allocate(realisasiOf(row, key), bobotRealisasi);
      }
      const points = BULAN.map((bulan, month) => {
        const targetLevel = {} as LevelValues;
        const realisasiLevel = {} as LevelValues;
        for (const level of LEVELS) {
          const key = levelKey(level);
          targetLevel[key] = targetParts[key][month];
          realisasiLevel[key] = realisasiParts[key][month];
        }
        return {
          bulan,
          target: sumLevels(targetLevel),
          realisasi: sumLevels(realisasiLevel),
          targetLevel,
          realisasiLevel,
        };
      });
      return [row.regional, points];
    }),
  ) as Record<Entity, LevelTrendPoint[]>;

  // Konsolidasi = jumlah seluruh entity di bulan yang sama
  const all = BULAN.map((_, month) =>
    ENTITIES.map((entity) => perEntity[entity][month]).reduce(addLevelTrend),
  );
  return { ALL: all, ...perEntity } as Record<EntityScope, LevelTrendPoint[]>;
}

// GET /api/v1/dashboard/peserta/tren?entity=
export const pesertaTrenPerEntity = buildLevelTrend(
  pesertaPerRegional,
  (row, key) => row.targetPeserta[key],
  (row, key) => row[key],
  101,
);

// GET /api/v1/dashboard/jam-pembelajaran/tren?entity=
export const jamTrenPerEntity = buildLevelTrend(
  jamPerRegional,
  (row, key) => row.targetJam[key],
  (row, key) => row[key],
  211,
);

// ── Kategori biaya RKAP ──────────────────────────────────────────────────
// 8 kategori pertama masuk grup PSDM, sisanya kategori biasa.
// Anggaran & realisasi tiap entity = jumlah 14 kategorinya.
// GET /api/v1/dashboard/konsolidasi-anggaran?entity=
export type KategoriRkap = {
  name: string;
  group: "PSDM" | null;
  anggaran: number;
  realisasi: number;
};

const kategoriHO: KategoriRkap[] = [
  {
    group: "PSDM",
    name: "Pengembangan BOD & BOC",
    anggaran: 1_500_000_000,
    realisasi: 1_206_502_000,
  },
  {
    group: "PSDM",
    name: "Agro Walet",
    anggaran: 6_000_000_000,
    realisasi: 5_567_910_620,
  },
  {
    group: "PSDM",
    name: "IHT & Public Training",
    anggaran: 3_500_000_000,
    realisasi: 2_980_442_462,
  },
  {
    group: "PSDM",
    name: "Kursus Jabatan",
    anggaran: 3_500_000_000,
    realisasi: 3_197_500_000,
  },
  {
    group: "PSDM",
    name: "Sertifikasi Jabatan",
    anggaran: 3_000_000_000,
    realisasi: 2_739_000_000,
  },
  {
    group: "PSDM",
    name: "Program Study Banding",
    anggaran: 500_000_000,
    realisasi: 295_500_000,
  },
  {
    group: "PSDM",
    name: "Program Pendidikan Lanjut",
    anggaran: 400_000_000,
    realisasi: 150_000_000,
  },
  {
    group: "PSDM",
    name: "Biaya Perjalanan Dinas",
    anggaran: 2_000_000_000,
    realisasi: 1_738_125_000,
  },
  {
    group: null,
    name: "Assessment",
    anggaran: 2_000_000_000,
    realisasi: 1_666_681_250,
  },
  {
    group: null,
    name: "Rekrutmen",
    anggaran: 4_200_000_000,
    realisasi: 3_881_438_023,
  },
  {
    group: null,
    name: "Onboarding",
    anggaran: 6_500_000_000,
    realisasi: 6_355_500_000,
  },
  {
    group: null,
    name: "Program Budaya Perusahaan",
    anggaran: 1_200_000_000,
    realisasi: 996_000_000,
  },
  {
    group: null,
    name: "Konsultasi Pengembangan SDM",
    anggaran: 1_300_000_000,
    realisasi: 1_107_549_308,
  },
  {
    group: null,
    name: "Inovasi & Riset",
    anggaran: 1_805_411_840,
    realisasi: 859_672_000,
  },
];

// Regional baru punya total anggaran & realisasi; rinciannya dibagi ke 14
// kategori mengikuti pola HO supaya jumlahnya tetap persis sama.
const totalRegional: Record<
  Exclude<Entity, "HO">,
  { anggaran: number; realisasi: number }
> = {
  "1": { anggaran: 1_500_000_000, realisasi: 627_917_647 },
  "2": { anggaran: 2_106_943_750, realisasi: 1_866_943_741 },
  "3": { anggaran: 2_260_410_000, realisasi: 1_755_910_000 },
  "5": { anggaran: 3_332_941_750, realisasi: 1_791_510_338 },
  "7": { anggaran: 2_100_000_000, realisasi: 2_151_421_750 },
  "8": { anggaran: 1_114_970_960, realisasi: 651_675_000 },
};

/**
 * Bagi `total` (bilangan bulat) sesuai bobot. Sisa pembulatan diberikan ke
 * bagian dengan pecahan terbesar, supaya tidak menumpuk di satu bagian.
 */
function allocate(total: number, weights: number[]) {
  const sumWeights = weights.reduce((sum, w) => sum + w, 0);
  const exact = weights.map((w) => (total * w) / sumWeights);
  const parts = exact.map(Math.floor);
  let remainder = total - parts.reduce((sum, p) => sum + p, 0);
  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);
  for (const { index } of byFraction) {
    if (remainder <= 0) break;
    parts[index] += 1;
    remainder -= 1;
  }
  return parts;
}

function splitLikeHO(total: { anggaran: number; realisasi: number }) {
  const anggaran = allocate(
    total.anggaran,
    kategoriHO.map((k) => k.anggaran),
  );
  const realisasi = allocate(
    total.realisasi,
    kategoriHO.map((k) => k.realisasi),
  );
  return kategoriHO.map((k, i) => ({
    ...k,
    anggaran: anggaran[i],
    realisasi: realisasi[i],
  }));
}

export const kategoriPerEntity: Record<Entity, KategoriRkap[]> = {
  HO: kategoriHO,
  "1": splitLikeHO(totalRegional["1"]),
  "2": splitLikeHO(totalRegional["2"]),
  "3": splitLikeHO(totalRegional["3"]),
  "5": splitLikeHO(totalRegional["5"]),
  "7": splitLikeHO(totalRegional["7"]),
  "8": splitLikeHO(totalRegional["8"]),
};

/** Konsolidasi seluruh entity, per kategori */
export const kategoriKonsolidasi: KategoriRkap[] = kategoriHO.map((k, i) => ({
  ...k,
  anggaran: ENTITIES.reduce(
    (sum, e) => sum + kategoriPerEntity[e][i].anggaran,
    0,
  ),
  realisasi: ENTITIES.reduce(
    (sum, e) => sum + kategoriPerEntity[e][i].realisasi,
    0,
  ),
}));

export const kategoriLabel = (item: KategoriRkap) =>
  item.group ? `${item.group} - ${item.name}` : item.name;

// ── Biaya per regional ───────────────────────────────────────────────────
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

// Diturunkan dari rincian kategori, jadi total & rincian tidak mungkin beda
// GET /api/v1/dashboard/biaya-per-regional
export const biayaPerRegional: BiayaRegionalDatum[] = ENTITIES.map(
  (regional) => {
    const kategori = kategoriPerEntity[regional];
    return {
      regional,
      target: kategori.reduce((sum, k) => sum + k.anggaran, 0),
      realisasi: kategori.reduce((sum, k) => sum + k.realisasi, 0),
      detail: kategori.map((k) => ({
        kategori: kategoriLabel(k),
        name: k.name,
        group: k.group,
        anggaran: k.anggaran,
        realisasi: k.realisasi,
      })),
    };
  },
);

// ── Ringkasan biaya (dipakai card ringkasan & tile KPI) ──────────────────
const maxBy = <T>(items: T[], value: (item: T) => number) =>
  items.reduce((best, item) => (value(item) > value(best) ? item : best));

const entityTertinggi = maxBy(biayaPerRegional, (row) => row.realisasi);

/** Konsolidasi seluruh entity (HO + regional) */
export const ringkasanBiaya = {
  anggaran: biayaPerRegional.reduce((sum, row) => sum + row.target, 0),
  realisasi: biayaPerRegional.reduce((sum, row) => sum + row.realisasi, 0),
  entityTertinggi: {
    regional: entityTertinggi.regional,
    realisasi: entityTertinggi.realisasi,
    kategoriTerbesar: maxBy(entityTertinggi.detail, (d) => d.realisasi)
      .kategori,
  },
};

// ── Format angka ─────────────────────────────────────────────────────────
export const formatNumber = (value: number) => value.toLocaleString("id-ID");

export const formatRupiah = (value: number) =>
  `Rp ${value.toLocaleString("id-ID")}`;

export const formatPercent = (value: number, digits = 1) =>
  `${value.toFixed(digits).replace(".", ",")}%`;

/** 37,4 M / 627,9 jt — untuk label nilai di atas bar */
export const formatCompact = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

/** Rp 32,74 M — ringkas dalam miliar */
export const formatMiliar = (value: number, digits = 2) =>
  `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} M`;
