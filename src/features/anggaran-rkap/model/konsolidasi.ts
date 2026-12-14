import type { SegmentedOption } from "@/components/ui";
import type { RkapGroup } from "@/types/api/rkap";
import type {
  RkapBudgetSummary,
  RkapBudgetSummaryCategory,
} from "@/types/api/rkap-budget";
import {
  ANGGARAN_RKAP_PATH,
  KELOMPOK,
  jumlah,
  nilaiJenis,
  type JenisTampilan,
} from "./anggaran";

export const KONSOLIDASI_PATH = `${ANGGARAN_RKAP_PATH}/konsolidasi`;

export type TampilanKonsolidasi = "entity" | "kategori";

export const PILIHAN_TAMPILAN: SegmentedOption<TampilanKonsolidasi>[] = [
  { value: "entity", label: "Per entity" },
  { value: "kategori", label: "Per kategori" },
];

/** Filter jenis di tampilan per kategori; "all" = LPP + Non-LPP */
export type JenisKonsolidasi = JenisTampilan;

export const PILIHAN_JENIS: SegmentedOption<JenisKonsolidasi>[] = [
  { value: "all", label: "Semua" },
  { value: "lpp", label: "LPP" },
  { value: "non_lpp", label: "Non-LPP" },
];

/** Halaman isian untuk satu entity + tahun (tombol "Lihat / ubah"). */
export function hrefIsian(tahun: number, entityId: number): string {
  return `${ANGGARAN_RKAP_PATH}?year=${tahun}&entity_id=${entityId}`;
}

/* -------------------------------------------------------------------------- */
/* Ringkasan pengisian                                                         */
/* -------------------------------------------------------------------------- */

export function persenTerisi(filled: number, total: number): number {
  return total === 0 ? 0 : Math.round((filled / total) * 100);
}

export function statistikPengisian(summary: RkapBudgetSummary) {
  return {
    jumlahEntity: summary.entities.length,
    mengisi: summary.entities.filter((item) => item.filled_cells > 0).length,
    lengkap: summary.entities.filter(
      (item) => item.filled_cells >= summary.total_cells,
    ).length,
  };
}

/* -------------------------------------------------------------------------- */
/* Matriks kategori × entity                                                   */
/* -------------------------------------------------------------------------- */

export interface NilaiBaris {
  /** Urutan sama dengan `summary.entities`; null = belum diisi */
  perEntity: (number | null)[];
  total: number | null;
  /** Total semua entity tahun lalu */
  lalu: number | null;
}

export interface BarisKategori extends NilaiBaris {
  kategori: RkapBudgetSummaryCategory;
}

export interface KelompokKategori {
  group: RkapGroup;
  label: string;
  rows: BarisKategori[];
  subtotal: NilaiBaris;
}

function ringkasBaris(rows: NilaiBaris[], jumlahEntity: number): NilaiBaris {
  return {
    perEntity: Array.from({ length: jumlahEntity }, (_, index) =>
      jumlah(rows.map((row) => row.perEntity[index] ?? null)),
    ),
    total: jumlah(rows.map((row) => row.total)),
    lalu: jumlah(rows.map((row) => row.lalu)),
  };
}

export function matriksKategori(
  summary: RkapBudgetSummary,
  jenis: JenisKonsolidasi,
): { kelompok: KelompokKategori[]; total: NilaiBaris } {
  const jumlahEntity = summary.entities.length;
  const rows: BarisKategori[] = summary.categories.map((kategori) => {
    const perEntity = summary.entities.map(({ entity }) =>
      nilaiJenis(
        kategori.entities.find((item) => item.entity_id === entity.id),
        jenis,
      ),
    );

    return {
      kategori,
      perEntity,
      total: jumlah(perEntity),
      lalu: nilaiJenis(kategori.previous, jenis),
    };
  });

  const kelompok = KELOMPOK.map(({ group, label }) => {
    const anggota = rows.filter((row) => row.kategori.group === group);
    return {
      group,
      label,
      rows: anggota,
      subtotal: ringkasBaris(anggota, jumlahEntity),
    };
  }).filter((item) => item.rows.length > 0);

  return { kelompok, total: ringkasBaris(rows, jumlahEntity) };
}
