import type { AlertTone, BadgeTone } from "@/components/ui";
import { BULAN_PANJANG, formatDate } from "@/lib/format";
import type { RkapGroup } from "@/types/api/rkap";
import type {
  RkapBudgetCategory,
  RkapBudgetKind,
  RkapBudgetMonths,
  RkapBudgetNullableAmounts,
  RkapBudgetPayload,
  RkapBudgetPeriodStatus,
  RkapBudgetSheet,
  RkapBudgetSheetPeriod,
  RkapBudgetType,
} from "@/types/api/rkap-budget";
import type AuthUser from "@/types/auth";
import { canManageHeadOffice } from "@/types/auth";

export const ANGGARAN_RKAP_PATH = "/dashboard/anggaran-rkap";

export const BULAN_SINGKAT = BULAN_PANJANG.map((nama) => nama.slice(0, 3));

export const MAKS_DIGIT = 15;

export const KELOMPOK: { group: RkapGroup; label: string }[] = [
  { group: "PSDM", label: "PSDM" },
  { group: "NON_PSDM", label: "Non-PSDM" },
];

export const JENIS_ANGGARAN: {
  kind: RkapBudgetKind;
  type: RkapBudgetType;
  label: string;
}[] = [
  { kind: "lpp", type: "LPP", label: "Anggaran LPP" },
  { kind: "non_lpp", type: "NON_LPP", label: "Anggaran Non-LPP" },
];

const KIND_BY_TYPE: Record<RkapBudgetType, RkapBudgetKind> = {
  LPP: "lpp",
  NON_LPP: "non_lpp",
};

export function isAdminAnggaran(user: AuthUser): boolean {
  return canManageHeadOffice(user);
}

export function tahunOptions(tahunIni: number) {
  return [tahunIni - 1, tahunIni, tahunIni + 1].map((tahun) => ({
    value: String(tahun),
    label: String(tahun),
  }));
}

export function namaKategori(
  kategori: Pick<RkapBudgetCategory, "name">,
): string {
  return kategori.name.replace(/^PSDM - /, "");
}

/* -------------------------------------------------------------------------- */
/* Draft sel                                                                   */
/* -------------------------------------------------------------------------- */

export type DraftCells = Record<string, string>;

export function cellKey(
  jenis: RkapBudgetKind,
  kategoriId: number,
  bulanIndex: number,
): string {
  return `${jenis}:${kategoriId}:${bulanIndex}`;
}

function toDigits(value: number | null): string {
  return value === null ? "" : String(Math.round(value));
}

function toAmount(digits: string): number | null {
  return digits === "" ? null : Number(digits);
}

function savedDigits(
  kategori: RkapBudgetCategory,
  jenis: RkapBudgetKind,
  bulanIndex: number,
): string {
  return toDigits(kategori[jenis].months[bulanIndex] ?? null);
}

export function cellValue(
  kategori: RkapBudgetCategory,
  jenis: RkapBudgetKind,
  bulanIndex: number,
  draft: DraftCells,
): string {
  return (
    draft[cellKey(jenis, kategori.id, bulanIndex)] ??
    savedDigits(kategori, jenis, bulanIndex)
  );
}

export function setCell(
  draft: DraftCells,
  kategori: RkapBudgetCategory,
  jenis: RkapBudgetKind,
  bulanIndex: number,
  digits: string,
): DraftCells {
  const key = cellKey(jenis, kategori.id, bulanIndex);
  const next = { ...draft };

  if (digits === savedDigits(kategori, jenis, bulanIndex)) delete next[key];
  else next[key] = digits;

  return next;
}

export function isRowChanged(
  kategori: RkapBudgetCategory,
  jenis: JenisTampilan,
  draft: DraftCells,
): boolean {
  return Object.keys(draft).some((key) => {
    const [kind, id] = key.split(":");
    return Number(id) === kategori.id && (jenis === "all" || kind === jenis);
  });
}

export function jumlahDiubah(draft: DraftCells, jenis: RkapBudgetKind): number {
  return Object.keys(draft).filter((key) => key.startsWith(`${jenis}:`)).length;
}

/* -------------------------------------------------------------------------- */
/* Total                                                                       */
/* -------------------------------------------------------------------------- */

export interface BarisAnggaran {
  kategori: RkapBudgetCategory;
  values: RkapBudgetMonths;
  total: number | null;
}

export function jumlah(values: (number | null)[]): number | null {
  const terisi = values.filter((value): value is number => value !== null);
  return terisi.length === 0
    ? null
    : terisi.reduce((total, value) => total + value, 0);
}

/** Jenis yang ditampilkan di tabel; "all" = gabungan LPP + Non-LPP (hanya dibaca) */
export type JenisTampilan = "all" | RkapBudgetKind;

export function nilaiJenis(
  item: RkapBudgetNullableAmounts | undefined,
  jenis: JenisTampilan,
): number | null {
  if (!item) return null;
  return jenis === "all" ? jumlah([item.lpp, item.non_lpp]) : item[jenis];
}

export function barisAnggaran(
  categories: RkapBudgetCategory[],
  jenis: JenisTampilan,
  draft: DraftCells,
): BarisAnggaran[] {
  if (jenis === "all") {
    const nonLpp = barisAnggaran(categories, "non_lpp", draft);
    return barisAnggaran(categories, "lpp", draft).map((row, index) => {
      const values = row.values.map((value, bulan) =>
        jumlah([value, nonLpp[index].values[bulan]]),
      );
      return { kategori: row.kategori, values, total: jumlah(values) };
    });
  }

  return categories.map((kategori) => {
    const values = kategori[jenis].months.map((_, index) =>
      toAmount(cellValue(kategori, jenis, index, draft)),
    );
    return { kategori, values, total: jumlah(values) };
  });
}

export interface RingkasanBulan {
  months: (number | null)[];
  total: number | null;
}

export function ringkas(rows: BarisAnggaran[]): RingkasanBulan {
  const months = BULAN_PANJANG.map((_, index) =>
    jumlah(rows.map((row) => row.values[index] ?? null)),
  );
  return { months, total: jumlah(months) };
}

/** Sel terisi (termasuk 0) di satu jenis, ikut perubahan yang belum disimpan. */
export function jumlahTerisi(
  categories: RkapBudgetCategory[],
  jenis: RkapBudgetKind,
  draft: DraftCells,
): number {
  return barisAnggaran(categories, jenis, draft)
    .flatMap((row) => row.values)
    .filter((value) => value !== null).length;
}

export function totalAnggaran(
  categories: RkapBudgetCategory[],
  draft: DraftCells,
) {
  const lpp = ringkas(barisAnggaran(categories, "lpp", draft)).total;
  const nonLpp = ringkas(barisAnggaran(categories, "non_lpp", draft)).total;
  return { lpp, nonLpp, all: jumlah([lpp, nonLpp]) };
}

/* -------------------------------------------------------------------------- */
/* Simpan                                                                      */
/* -------------------------------------------------------------------------- */

export function toPayload(
  sheet: RkapBudgetSheet,
  draft: DraftCells,
): RkapBudgetPayload {
  return {
    year: sheet.year,
    entity_id: sheet.entity.id,
    updated_at: sheet.updated_at,
    categories: JENIS_ANGGARAN.flatMap(({ kind, type }) =>
      barisAnggaran(sheet.categories, kind, draft)
        .filter((row) => isRowChanged(row.kategori, kind, draft))
        .map((row) => ({
          rkap_category_id: row.kategori.id,
          type,
          months: row.values,
        })),
    ),
  };
}

export function cellErrorsFrom(
  payload: RkapBudgetPayload,
  errors: Record<string, string[]> | undefined,
): Record<string, string> {
  const hasil: Record<string, string> = {};

  for (const [field, messages] of Object.entries(errors ?? {})) {
    const match = /^categories\.(\d+)\.months\.(\d+)$/.exec(field);
    const item = match ? payload.categories[Number(match[1])] : undefined;
    if (match && item) {
      hasil[
        cellKey(
          KIND_BY_TYPE[item.type],
          item.rkap_category_id,
          Number(match[2]),
        )
      ] = messages[0];
    }
  }

  return hasil;
}

export function jenisDenganError(
  errors: Record<string, string>,
): RkapBudgetKind | null {
  const pertama = Object.keys(errors)[0];
  return pertama ? (pertama.split(":")[0] as RkapBudgetKind) : null;
}

/* -------------------------------------------------------------------------- */
/* Periode pengisian                                                           */
/* -------------------------------------------------------------------------- */

export function hariIniWib(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function hitungStatusPeriode(
  opensOn: string | null,
  closesOn: string | null,
  extendedUntil: string | null,
  today: string,
): RkapBudgetPeriodStatus {
  const diPeriode =
    opensOn !== null &&
    closesOn !== null &&
    opensOn <= today &&
    today <= closesOn;
  if (diPeriode) return "OPEN";
  if (extendedUntil !== null && today <= extendedUntil) return "EXTENDED";
  if (opensOn === null || closesOn === null) return "NOT_SET";
  if (today < opensOn) return "NOT_YET_OPEN";
  return "CLOSED";
}

export const STATUS_PERIODE: Record<
  RkapBudgetPeriodStatus,
  { label: string; tone: BadgeTone }
> = {
  OPEN: { label: "Dibuka", tone: "emerald" },
  EXTENDED: { label: "Dibuka ulang", tone: "blue" },
  NOT_YET_OPEN: { label: "Belum dibuka", tone: "amber" },
  NOT_SET: { label: "Belum diatur", tone: "amber" },
  CLOSED: { label: "Ditutup", tone: "slate" },
};

export function bannerPeriode(
  period: RkapBudgetSheetPeriod,
  entityName: string,
): { tone: AlertTone; title: string; text?: string } {
  const tgl = (iso: string | null) => formatDate(iso, "short");

  switch (period.status) {
    case "OPEN":
      return {
        tone: "success",
        title: `Periode pengisian dibuka s/d ${tgl(period.closes_on)}`,
      };
    case "EXTENDED":
      return {
        tone: "info",
        title: `Dibuka ulang untuk ${entityName} s/d ${tgl(period.extended_until)}`,
        text: period.extension_reason ?? undefined,
      };
    case "NOT_YET_OPEN":
      return {
        tone: "warning",
        title: `Periode pengisian belum dibuka`,
        text: `Pengisian dibuka ${tgl(period.opens_on)} s/d ${tgl(period.closes_on)}.`,
      };
    case "NOT_SET":
      return {
        tone: "warning",
        title: "Periode pengisian belum dibuka",
        text: "Head Office belum mengatur periode pengisian tahun ini.",
      };
    case "CLOSED":
      return {
        tone: "warning",
        title: `Periode pengisian ditutup sejak ${tgl(period.closes_on)}`,
        text: "Hubungi Head Office bila perlu koreksi.",
      };
  }
}

/** Satu baris info periode untuk admin (HO), pengganti banner Regional. */
export function infoPeriodeAdmin(sheet: RkapBudgetSheet): string {
  const { period } = sheet;
  const tgl = (iso: string | null) => formatDate(iso, "short");
  const umum = hitungStatusPeriode(
    period.opens_on,
    period.closes_on,
    null,
    hariIniWib(),
  );
  const bagian = [
    period.opens_on && period.closes_on
      ? `Periode pengisian ${sheet.year}: ${tgl(period.opens_on)} – ${tgl(period.closes_on)} (${STATUS_PERIODE[umum].label.toLowerCase()}).`
      : `Periode pengisian ${sheet.year} belum diatur.`,
  ];
  if (period.status === "EXTENDED") {
    bagian.push(
      `${sheet.entity.name} dibuka ulang s/d ${tgl(period.extended_until)}.`,
    );
  }
  bagian.push(
    "Sebagai admin, Anda bisa mengubah anggaran entity mana pun kapan saja.",
  );
  return bagian.join(" ");
}

/* -------------------------------------------------------------------------- */
/* Filter di URL                                                               */
/* -------------------------------------------------------------------------- */

export interface FilterAnggaran {
  tahun: number;
  /** null untuk admin = Head Office */
  entityId: number | null;
}

/** `?year=2026&entity_id=5`; tahun di luar pilihan dropdown kembali ke tahun ini. */
export function filterDariUrl(
  params: Pick<URLSearchParams, "get">,
  tahunIni: number,
): FilterAnggaran {
  const tahun = Number(params.get("year"));
  const entityId = Number(params.get("entity_id"));
  return {
    tahun: Math.abs(tahun - tahunIni) <= 1 ? tahun : tahunIni,
    entityId: Number.isInteger(entityId) && entityId > 0 ? entityId : null,
  };
}

export function queryFilter(filter: FilterAnggaran): string {
  const params = new URLSearchParams({ year: String(filter.tahun) });
  if (filter.entityId !== null)
    params.set("entity_id", String(filter.entityId));
  return `?${params}`;
}

/* -------------------------------------------------------------------------- */
/* Info terakhir diubah                                                        */
/* -------------------------------------------------------------------------- */

const WAKTU = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatWaktu(iso: string): string {
  return `${WAKTU.format(new Date(iso))} WIB`;
}

export function infoTerakhirDiubah(sheet: RkapBudgetSheet): string {
  if (!sheet.updated_at) return `Anggaran ${sheet.year} belum pernah disimpan`;

  const oleh = sheet.updated_by ? ` oleh ${sheet.updated_by}` : "";
  return `Terakhir diubah ${formatWaktu(sheet.updated_at)}${oleh}`;
}
