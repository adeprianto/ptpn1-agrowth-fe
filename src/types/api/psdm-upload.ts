/**
 * Upload laporan PSDM per kategori pembiayaan
 * (backend: App\Services\PsdmUpload\PsdmUploadService).
 */

/** Isu per baris Excel; `row` 0 = isu tingkat file. */
export interface PsdmUploadIssue {
  row: number;
  message: string;
}

/** per_activity = biaya di 1 baris dibagi rata; partial_min = terisi sebagian, dipakai nilai terkecil. */
export type PsdmUploadCostRule = "per_activity" | "per_participant" | "partial_min";

export interface PsdmUploadReport {
  key: string;
  /** new = laporan baru; replace = mengganti laporan dengan kunci yang sama */
  status: "new" | "replace";
  program_code: string;
  program_name: string;
  start_date: string;
  end_date: string;
  cost_allocation: string;
  cost_allocation_entity_id: number;
  participants: number;
  unregistered: number;
  cost_rule: PsdmUploadCostRule;
  cost_needs_review: boolean;
  /** Biaya pelatihan + BPD sesuai angka di file */
  total_cost_file: number;
  /** Biaya pelatihan + BPD setelah aturan biaya diterapkan */
  total_cost_system: number;
  /** Laporan yang akan diganti; null untuk laporan baru */
  existing: {
    id: number;
    participants: number;
    total_cost: number;
    rkap_category: string | null;
  } | null;
}

/** POST /training-realizations/upload/preview */
export interface PsdmUploadPreviewResource {
  /** null kalau masih ada error: upload tidak bisa disimpan */
  upload_token: string | null;
  expires_in_minutes: number | null;
  rkap_category: { id: number; code: string; name: string };
  summary: {
    reports_new: number;
    reports_replaced: number;
    participants: number;
    unregistered: number;
    cost_needs_review: number;
    total_cost_file: number;
    total_cost_system: number;
    errors: number;
    warnings: number;
  };
  reports: PsdmUploadReport[];
  errors: PsdmUploadIssue[];
  warnings: PsdmUploadIssue[];
}

/** POST /training-realizations/upload/commit */
export interface PsdmUploadCommitResource {
  created: number;
  replaced: number;
  realization_ids: number[];
}
