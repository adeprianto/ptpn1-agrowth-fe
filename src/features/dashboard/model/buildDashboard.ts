/**
 * Menyusun baris mentah GET /api/rkap/dashboard menjadi bentuk yang dipakai
 * kartu, chart, dan tabel dashboard. Semua angka diturunkan dari baris yang
 * sama, jadi total di ringkasan dan rincian tidak mungkin berbeda.
 */
import type { DashboardData } from "@/types/api/dashboard";
import {
  BULAN,
  KARPEL_LEVELS,
  KARPIM_LEVELS,
  LEVELS,
  emptyLevels,
  kategoriLabel,
  labelScope,
  levelKey,
  sumLevels,
  addLevelTrend,
  type BiayaRegionalDatum,
  type Bidang,
  type Entity,
  type EntityScope,
  type JamBidangDatum,
  type JamBidangLevel,
  type JamDatum,
  type KategoriRkap,
  type Level,
  type LevelTrendPoint,
  type LevelValues,
  type MonthlyCost,
  type PesertaDatum,
} from "../components/charts/dashboardConstants";

export const BIDANG_LAINNYA = "Lainnya";

/** "HO" untuk Head Office, nomor regional untuk REG01 → "1" */
export const entityKey = (entity: DashboardData["entities"][number]): Entity =>
  entity.type === "HEAD_OFFICE"
    ? "HO"
    : entity.code.replace(/^REG0*/i, "") || entity.code;

const isLevel = (level: number | null): level is Level =>
  level !== null && level >= 1 && level <= 6;

const sumBy = <T>(items: T[], value: (item: T) => number) =>
  items.reduce((sum, item) => sum + value(item), 0);

/** Jumlahkan `value` per level BOD dari baris yang lolos `filter` */
function levelsOf<T extends { level: number | null }>(
  rows: T[],
  filter: (row: T) => boolean,
  value: (row: T) => number,
): LevelValues {
  const result = emptyLevels();
  for (const row of rows) {
    if (isLevel(row.level) && filter(row)) {
      result[levelKey(row.level)] += value(row);
    }
  }
  return result;
}

const scaleLevels = (values: LevelValues, factor: number) =>
  Object.fromEntries(
    LEVELS.map((level) => [levelKey(level), values[levelKey(level)] * factor]),
  ) as LevelValues;

export function buildDashboard(data: DashboardData) {
  const ENTITIES = data.entities.map(entityKey);
  const idOf = new Map(data.entities.map((e) => [entityKey(e), e.id]));
  const forEntity = (entity: Entity) => (row: { entity_id: number }) =>
    row.entity_id === idOf.get(entity);

  // ── Target per entity & level ──────────────────────────────────────────
  const targetPesertaOf = (entity: Entity) =>
    levelsOf(data.targets, forEntity(entity), (row) => row.participants);
  const targetJamOf = (entity: Entity) =>
    levelsOf(
      data.targets,
      forEntity(entity),
      (row) => row.participants * row.hours_per_person,
    );

  // ── Kepesertaan ────────────────────────────────────────────────────────
  const pesertaPerRegional: PesertaDatum[] = ENTITIES.map((regional) => {
    const levels = levelsOf(data.participants, forEntity(regional), (r) => r.count);
    return {
      regional,
      ...levels,
      total: sumLevels(levels),
      karpim: sumLevels(levels, KARPIM_LEVELS),
      karpel: sumLevels(levels, KARPEL_LEVELS),
      karyawan: levelsOf(data.headcount, forEntity(regional), (r) => r.count),
      targetPeserta: targetPesertaOf(regional),
    };
  });

  // ── Jam pembelajaran ───────────────────────────────────────────────────
  const jamPerRegional: JamDatum[] = ENTITIES.map((regional) => {
    const levels = levelsOf(data.hours, forEntity(regional), (r) => r.hours);
    const targetJam = targetJamOf(regional);
    return {
      regional,
      ...levels,
      targetJam,
      target: sumLevels(targetJam),
      realisasi: sumLevels(levels),
    };
  });

  const targetJamPerLevel = Object.fromEntries(
    LEVELS.map((level) => [
      level,
      sumBy(jamPerRegional, (row) => row.targetJam[levelKey(level)]),
    ]),
  ) as Record<Level, number>;

  // ── Jam per bidang (PSDM; selain itu "Lainnya") ───────────────────────
  const BIDANG: Bidang[] = [...Object.values(data.sectors), BIDANG_LAINNYA];
  const bidangOf = (sector: string | null) =>
    (sector && data.sectors[sector]) || BIDANG_LAINNYA;

  const jamBidangOf = (filter: (row: DashboardData["hours"][number]) => boolean) =>
    Object.fromEntries(
      BIDANG.map((bidang) => [
        bidang,
        levelsOf(
          data.hours,
          (row) => filter(row) && bidangOf(row.sector) === bidang,
          (row) => row.hours,
        ),
      ]),
    ) as JamBidangLevel;

  const jamBidangPerEntity = Object.fromEntries(
    ENTITIES.map((entity) => [entity, jamBidangOf(forEntity(entity))]),
  ) as Record<Entity, JamBidangLevel>;
  const jamBidangKonsolidasi = jamBidangOf(() => true);

  // target jam per bidang belum ada di RKAP: realisasi saja
  const jamPerBidang: JamBidangDatum[] = BIDANG.map((bidang) => ({
    bidang,
    target: 0,
    realisasi: sumLevels(jamBidangKonsolidasi[bidang]),
  }));

  // ── Tren bulanan peserta & jam ────────────────────────────────────────
  // shortcut: target RKAP hanya tahunan, jadi dibagi rata 12 bulan; ganti kalau target per bulan diisi
  function buildLevelTrend<T extends { entity_id: number; level: number | null; month: number }>(
    rows: T[],
    value: (row: T) => number,
    targetOf: (entity: Entity) => LevelValues,
  ) {
    const perEntity = Object.fromEntries(
      ENTITIES.map((entity) => {
        const targetLevel = scaleLevels(targetOf(entity), 1 / 12);
        const points: LevelTrendPoint[] = BULAN.map((bulan, index) => {
          const realisasiLevel = levelsOf(
            rows,
            (row) => forEntity(entity)(row) && row.month === index + 1,
            value,
          );
          return {
            bulan,
            target: sumLevels(targetLevel),
            realisasi: sumLevels(realisasiLevel),
            targetLevel,
            realisasiLevel,
          };
        });
        return [entity, points];
      }),
    ) as Record<Entity, LevelTrendPoint[]>;

    // konsolidasi = jumlah seluruh entity di bulan yang sama
    const zero = (bulan: string): LevelTrendPoint => ({
      bulan,
      target: 0,
      realisasi: 0,
      targetLevel: emptyLevels(),
      realisasiLevel: emptyLevels(),
    });
    const all = BULAN.map((bulan, month) =>
      ENTITIES.map((entity) => perEntity[entity][month]).reduce(addLevelTrend, zero(bulan)),
    );
    return { ALL: all, ...perEntity } as Record<EntityScope, LevelTrendPoint[]>;
  }

  const pesertaTrenPerEntity = buildLevelTrend(
    data.participants,
    (row) => row.count,
    targetPesertaOf,
  );
  const jamTrenPerEntity = buildLevelTrend(data.hours, (row) => row.hours, targetJamOf);

  // ── Biaya per kategori ─────────────────────────────────────────────────
  const amountOf = (
    rows: DashboardData["costs"],
    entity: Entity | null,
    categoryId: number,
    month?: number,
  ) =>
    sumBy(
      rows.filter(
        (row) =>
          row.category_id === categoryId &&
          (entity === null || forEntity(entity)(row)) &&
          (month === undefined || row.month === month),
      ),
      (row) => row.amount,
    );

  const kategoriOf = (
    entity: Entity | null,
    month?: number,
    costs: DashboardData["costs"] = data.costs,
  ): KategoriRkap[] =>
    data.categories.map((category) => ({
      group: category.group === "PSDM" ? "PSDM" : null,
      // nama di master sudah berprefiks "PSDM - "; prefiks ditambah lagi oleh kategoriLabel
      name: category.name.replace(/^PSDM\s*-\s*/i, ""),
      anggaran: amountOf(data.budgets, entity, category.id, month),
      realisasi: amountOf(costs, entity, category.id, month),
    }));

  const kategoriPerEntity = Object.fromEntries(
    ENTITIES.map((entity) => [entity, kategoriOf(entity)]),
  ) as Record<Entity, KategoriRkap[]>;
  const kategoriKonsolidasi = kategoriOf(null);

  const toDetail = (kategori: KategoriRkap[]) =>
    kategori.map((k) => ({
      kategori: kategoriLabel(k),
      name: k.name,
      group: k.group,
      anggaran: k.anggaran,
      realisasi: k.realisasi,
    }));

  const biayaOf = (costs: DashboardData["costs"]): BiayaRegionalDatum[] =>
    ENTITIES.map((regional) => {
      const kategori = kategoriOf(regional, undefined, costs);
      return {
        regional,
        target: sumBy(kategori, (k) => k.anggaran),
        realisasi: sumBy(kategori, (k) => k.realisasi),
        detail: toDetail(kategori),
      };
    });
  // default: per regional peserta (entity beban); alokasi = seluruh laporan ke Alokasi Biaya-nya
  const biayaPerRegional = biayaOf(data.costs);
  const biayaPerAlokasi = biayaOf(data.costs_by_allocation);

  const developmentCostByEntity = Object.fromEntries(
    ENTITIES.map((entity) => [
      entity,
      BULAN.map((bulan, index): MonthlyCost => {
        const detail = toDetail(kategoriOf(entity, index + 1));
        return {
          bulan,
          target: sumBy(detail, (d) => d.anggaran),
          realisasi: sumBy(detail, (d) => d.realisasi),
          detail,
        };
      }),
    ]),
  ) as Record<Entity, MonthlyCost[]>;

  const tertinggi = biayaPerRegional.reduce<BiayaRegionalDatum | null>(
    (best, row) => (best === null || row.realisasi > best.realisasi ? row : best),
    null,
  );
  const ringkasanBiaya = {
    anggaran: sumBy(biayaPerRegional, (row) => row.target),
    realisasi: sumBy(biayaPerRegional, (row) => row.realisasi),
    entityTertinggi: tertinggi && {
      regional: tertinggi.regional,
      realisasi: tertinggi.realisasi,
    },
  };

  return {
    TAHUN_ANGGARAN: data.year,
    years: data.years,
    /** Minimal 1 supaya rata-rata bulanan tidak dibagi nol */
    BULAN_BERJALAN: Math.max(data.months_elapsed, 1),
    budgetsVisible: data.budgets_visible,
    ENTITIES,
    /** id entity di backend dari kuncinya ("HO", "1", ...) */
    entityIdOf: (entity: Entity) => idOf.get(entity),
    /** Pilihan dropdown entitas, diawali konsolidasi "Seluruh PTPN 1" */
    ENTITY_SCOPE_OPTIONS: (["ALL", ...ENTITIES] as EntityScope[]).map((value) => ({
      value,
      label: labelScope(value),
    })),
    ENTITY_OPTIONS: ENTITIES.map((value) => ({ value, label: labelScope(value) })),
    BIDANG,
    pesertaPerRegional,
    jamPerRegional,
    targetJamPerLevel,
    jamPerBidang,
    jamBidangPerEntity,
    jamBidangKonsolidasi,
    pesertaTrenPerEntity,
    jamTrenPerEntity,
    kategoriPerEntity,
    kategoriKonsolidasi,
    biayaPerRegional,
    biayaPerAlokasi,
    ringkasanBiaya,
    developmentCostByEntity,
  };
}

export type DashboardModel = ReturnType<typeof buildDashboard>;
