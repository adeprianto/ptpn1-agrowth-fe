import type {
  PositionTitlePayload,
  PositionTitleResource,
  PositionTitleSummaryResource,
} from "@/types/api/master-data";
import { levelBodLabel } from "@/features/pegawai/model/pegawai";
import { toMasterItem, type MasterItem } from "./masterData";

/**
 * Level yang dikenal backend (enum BodLevel), urut dari atas:
 * 0 = BOD (direksi), 1-6 = BOD-1 s.d. BOD-6, 7 = BOC (komisaris).
 */
export const BOD_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export const bodLevelLabel = (level: number) => levelBodLabel(level);

/** Nilai filter "belum diisi" untuk level, job group, dan job function. */
export const FILTER_NONE = "none";

/** Satu jabatan dalam bentuk yang dipakai komponen. */
export interface Jabatan {
  id: string;
  kode: string;
  nama: string;
  namaSap: string | null;
  level: number | null;
  levelLabel: string | null;
  jobGroup: MasterItem | null;
  jobFunction: MasterItem | null;
  /** Hanya terisi di detail */
  jumlahPegawai: number | null;
}

/** Isian form jabatan; semua teks supaya cocok dengan `<Input>`/`<Select>`. */
export interface JabatanInput {
  kode: string;
  nama: string;
  namaSap: string;
  level: string;
  jobGroupId: string;
  jobFunctionId: string;
}

export interface JabatanSummary {
  total: number;
  dipakai: number;
  kosong: number;
  belumLengkap: number;
  tanpaLevel: number;
  tanpaJobGroup: number;
  tanpaJobFunction: number;
  perLevel: { level: number; label: string; total: number }[];
}

export function toJabatan(resource: PositionTitleResource): Jabatan {
  return {
    id: String(resource.id),
    kode: resource.code,
    nama: resource.name,
    namaSap: resource.name_sap,
    level: resource.level_bod?.value ?? null,
    levelLabel: resource.level_bod?.label ?? null,
    jobGroup: resource.job_group ? toMasterItem(resource.job_group) : null,
    jobFunction: resource.job_function ? toMasterItem(resource.job_function) : null,
    jumlahPegawai: resource.employees_count ?? null,
  };
}

export function toJabatanSummary(resource: PositionTitleSummaryResource): JabatanSummary {
  return {
    total: resource.total,
    dipakai: resource.used,
    kosong: resource.unused,
    belumLengkap: resource.incomplete,
    tanpaLevel: resource.missing_level,
    tanpaJobGroup: resource.missing_job_group,
    tanpaJobFunction: resource.missing_job_function,
    perLevel: resource.by_level.map((item) => ({
      level: item.value,
      label: item.label,
      total: item.total,
    })),
  };
}

const orNull = (value: string) => {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

const idOrNull = (value: string) => (value === "" ? null : Number(value));

export function toPositionTitlePayload(input: JabatanInput): PositionTitlePayload {
  return {
    code: input.kode.trim(),
    name: input.nama.trim(),
    name_sap: orNull(input.namaSap),
    level_bod: idOrNull(input.level),
    job_group_id: idOrNull(input.jobGroupId),
    job_function_id: idOrNull(input.jobFunctionId),
  };
}

/** Isi form dari jabatan yang sedang diedit. */
export function toJabatanInput(row: Jabatan): JabatanInput {
  return {
    kode: row.kode,
    nama: row.nama,
    namaSap: row.namaSap ?? "",
    level: row.level === null ? "" : String(row.level),
    jobGroupId: row.jobGroup?.id ?? "",
    jobFunctionId: row.jobFunction?.id ?? "",
  };
}
