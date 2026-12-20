import { EntityType } from "./entity";
import { RkapGroup } from "./rkap";
import type { PsdmUploadIssue } from "./psdm-upload";

export interface RkapBudgetEntity {
  id: number;
  type: Extract<EntityType, "HEAD_OFFICE" | "REGIONAL">;
  name: string;
}

export type RkapBudgetType = "LPP" | "NON_LPP";

export type RkapBudgetKind = "lpp" | "non_lpp";

export type RkapBudgetMonths = (number | null)[];

export type RkapBudgetNullableTotals = Record<
  RkapBudgetKind | "all",
  number | null
>;

export type RkapBudgetNullableAmounts = Record<RkapBudgetKind, number | null>;

export interface RkapBudgetAmounts {
  months: RkapBudgetMonths;
  /** null bila ke-12 bulan belum diisi */
  total: number | null;
}

export interface RkapBudgetCategory {
  id: number;
  code: string;
  name: string;
  group: RkapGroup;
  lpp: RkapBudgetAmounts;
  non_lpp: RkapBudgetAmounts;
}

export type RkapBudgetPeriodStatus =
  "NOT_SET" | "NOT_YET_OPEN" | "OPEN" | "EXTENDED" | "CLOSED";

export interface RkapBudgetSheetPeriod {
  opens_on: string | null;
  closes_on: string | null;
  extended_until: string | null;
  extension_reason: string | null;
  status: RkapBudgetPeriodStatus;
}

/** Anggaran entity yang sama untuk `year − 1`, total setahun saja */
export interface RkapBudgetPrevious {
  year: number;
  categories: ({ id: number } & RkapBudgetNullableAmounts)[];
  totals: RkapBudgetNullableTotals;
}

export interface RkapBudgetSheet {
  year: number;
  entity: RkapBudgetEntity;
  can_edit: boolean;
  entities: RkapBudgetEntity[];
  period: RkapBudgetSheetPeriod;
  categories: RkapBudgetCategory[];
  month_totals: Record<RkapBudgetKind, number[]>;
  totals: Record<RkapBudgetKind | "all", number>;
  previous: RkapBudgetPrevious;
  updated_at: string | null;
  updated_by: string | null;
}

export interface RkapBudgetPayload {
  year: number;
  entity_id: number;
  /** updated_at lembar saat dimuat; backend menolak 409 bila sudah diubah orang lain */
  updated_at: string | null;
  categories: {
    rkap_category_id: number;
    type: RkapBudgetType;
    months: RkapBudgetMonths;
  }[];
}

export interface RkapBudgetExtension {
  entity: RkapBudgetEntity;
  until: string;
  reason: string;
  /** hari ini ≤ `until` */
  active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface RkapBudgetPeriod {
  year: number;
  opens_on: string | null;
  closes_on: string | null;
  /** Status periode umum, tanpa perpanjangan */
  status: Exclude<RkapBudgetPeriodStatus, "EXTENDED">;
  updated_by: string | null;
  extensions: RkapBudgetExtension[];
}

export interface RkapBudgetPeriodPayload {
  opens_on: string;
  closes_on: string;
}

export interface RkapBudgetExtensionPayload {
  until: string;
  reason: string;
}

export interface RkapBudgetSummaryEntity {
  entity: RkapBudgetEntity;
  totals: RkapBudgetNullableTotals;
  previous_totals: RkapBudgetNullableTotals;
  filled_cells: number;
  /** null untuk Head Office (tidak terikat periode) */
  period_status: RkapBudgetPeriodStatus | null;
  extension: { until: string; reason: string } | null;
  updated_at: string | null;
  updated_by: string | null;
}

export interface RkapBudgetSummaryCategory {
  id: number;
  code: string;
  name: string;
  group: RkapGroup;
  /** Hanya entity yang punya baris untuk kategori ini */
  entities: ({ entity_id: number } & RkapBudgetNullableAmounts)[];
  /** Total semua entity tahun lalu */
  previous: RkapBudgetNullableAmounts;
}

export interface RkapBudgetSummary {
  year: number;
  previous_year: number;
  total_cells: number;
  entities: RkapBudgetSummaryEntity[];
  categories: RkapBudgetSummaryCategory[];
  totals: RkapBudgetNullableTotals;
  previous_totals: RkapBudgetNullableTotals;
}

/** Satu kategori di pratinjau upload: total tersimpan vs total di file. */
export interface RkapBudgetUploadCategory {
  code: string;
  name: string;
  lpp: { before: number | null; after: number | null };
  non_lpp: { before: number | null; after: number | null };
  changed_cells: number;
}

/** POST /rkap/budgets/upload/preview — `upload_token` null kalau ada error. */
export interface RkapBudgetUploadPreview {
  upload_token: string | null;
  expires_in_minutes: number | null;
  summary: {
    filled_cells: number;
    total_cells: number;
    changed_cells: number;
    cleared_cells: number;
    total_lpp: number;
    total_non_lpp: number;
    errors: number;
    warnings: number;
  };
  categories: RkapBudgetUploadCategory[];
  errors: PsdmUploadIssue[];
  warnings: PsdmUploadIssue[];
}

/** Target satu level BOD; null = belum diisi */
export interface RkapTargetLevel {
  level_bod: number;
  label: string;
  target_participants: number | null;
  target_hours_per_person: number | null;
  target_learning_hours: number | null;
}

export interface RkapTargetSheet {
  year: number;
  entity: RkapBudgetEntity;
  can_edit: boolean;
  levels: RkapTargetLevel[];
}

export interface RkapTargetPayload {
  year: number;
  entity_id: number;
  levels: Pick<
    RkapTargetLevel,
    "level_bod" | "target_participants" | "target_hours_per_person"
  >[];
}
