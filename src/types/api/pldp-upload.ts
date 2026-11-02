/**
 * Upload angkatan PLDP dari Excel
 * (backend: App\Services\PldpUpload\PldpUploadService).
 */
import type { ProgramBatchSector } from "./development-program";
import type { PsdmUploadIssue } from "./psdm-upload";

/** Isu per baris Excel; `row` 0 = isu tingkat file. Bentuknya sama dengan upload PSDM. */
export type PldpUploadIssue = PsdmUploadIssue;

export interface PldpUploadBatch {
  key: string;
  /** new = angkatan baru; replace = mengganti angkatan dengan program, nomor, dan bidang yang sama */
  status: "new" | "replace";
  program_code: string;
  program_name: string;
  batch_number: number;
  sector: ProgramBatchSector | null;
  sector_label: string | null;
  /** null = tanpa penyelenggara */
  vendor: string | null;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  /** Ada tahap terjadwal yang jam/harinya belum diisi (boleh, hanya ditandai) */
  hours_missing: boolean;
  participants: number;
  unregistered: number;
  cost_amount: number | null;
  service_fee: number | null;
  total_cost: number;
  /** Angkatan yang akan diganti; null untuk angkatan baru */
  existing: { id: number; participants: number; total_cost: number } | null;
}

/** POST /program-batches/upload/preview */
export interface PldpUploadPreviewResource {
  /** null kalau masih ada error: upload tidak bisa disimpan */
  upload_token: string | null;
  expires_in_minutes: number | null;
  summary: {
    batches_new: number;
    batches_replaced: number;
    participants: number;
    unregistered: number;
    total_cost: number;
    errors: number;
    warnings: number;
  };
  batches: PldpUploadBatch[];
  errors: PldpUploadIssue[];
  warnings: PldpUploadIssue[];
}

/** POST /program-batches/upload/commit */
export interface PldpUploadCommitResource {
  created: number;
  replaced: number;
  batch_ids: number[];
}
