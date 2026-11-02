/**
 * Upload Program Pembelajaran dari Excel
 * (backend: App\Services\TrainingUpload\TrainingUploadService).
 */
import type { PsdmUploadIssue } from "./psdm-upload";

/** Isu per baris Excel; `row` 0 = isu tingkat file. Bentuknya sama dengan upload PSDM. */
export type TrainingUploadIssue = PsdmUploadIssue;

export interface TrainingUploadProgram {
  /** Nomor baris di Excel */
  row: number;
  /** new = program baru; update = program berkode ini diperbarui; unchanged = sama dengan sistem */
  status: "new" | "update" | "unchanged";
  /** Kode program lama; null untuk program baru (kode dibuat saat disimpan) */
  code: string | null;
  /** Awal kode program baru, mis. "SERT-HC" */
  code_prefix: string | null;
  name: string;
  vendor: string;
  /** Label, mis. "In House Training" */
  hr_development_type: string;
  competency_type: string;
  learning_sector: string;
  tags: string[];
  /** Tidak diisi lewat file: program baru selalu aktif, program lama memakai statusnya */
  active: boolean;
  /** Kolom yang berubah (untuk update), mis. ["nama", "bidang"] */
  changes: string[];
  /** Jenis diganti: jumlah laporan lama yang tetap memakai kategori lamanya */
  existing_reports: number | null;
}

/** POST /trainings/upload/preview */
export interface TrainingUploadPreviewResource {
  /** null kalau masih ada error: upload tidak bisa disimpan */
  upload_token: string | null;
  expires_in_minutes: number | null;
  summary: {
    programs_new: number;
    programs_updated: number;
    programs_unchanged: number;
    errors: number;
    warnings: number;
  };
  programs: TrainingUploadProgram[];
  errors: TrainingUploadIssue[];
  warnings: TrainingUploadIssue[];
}

/** POST /trainings/upload/commit */
export interface TrainingUploadCommitResource {
  created: number;
  updated: number;
  unchanged: number;
  training_ids: number[];
  /** Kode program-program baru, urut sesuai baris file */
  codes: string[];
}
