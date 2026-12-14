/** Bentuk data API modul Rekrutmen (`/api/v1/recruitments`). */

export interface RecruitmentStageResource {
  id: number;
  /** 1..n, urutan tahapan di program */
  sort_order: number;
  name: string;
  /** Boleh kosong untuk saat ini; kalau terisi, `end_date` juga terisi */
  start_date: string | null;
  end_date: string | null;
  /** Kolom generated dari `start_date`; null kalau belum bertanggal */
  year: number | null;
  month: number | null;
  participant_count: number;
  cost: number;
  /** Persen peserta tahap ini dari tahap sebelumnya; null untuk tahap pertama */
  pass_rate_from_previous: number | null;
  /** Peserta lebih banyak dari tahap sebelumnya (tidak ditolak, hanya ditandai) */
  exceeds_previous: boolean;
}

export interface RecruitmentProgramResource {
  id: number;
  name: string;
  year: number;
  description: string | null;
  field: string | null;
  field_label: string | null;
  vendor: {id: number | null; name: string | null} | null;
  entity: {id: number, name: string; type: EntityTypeCode} | null;
  /** Selalu Head Office untuk saat ini */
  budget_entity: { id: number; name: string } | null;
  total_stages: number;
  total_cost: number;
  /** Peserta tahapan pertama; null kalau belum ada tahapan */
  initial_participants: number | null;
  /** Peserta tahapan terakhir; null kalau belum ada tahapan */
  final_participants: number | null;
  /** Hanya ada di GET /{id} dan respons perubahan tahapan */
  stages?: RecruitmentStageResource[];
  created_at: string;
  updated_at: string;
}

export interface RecruitmentProgramPayload {
  name: string;
  year: number;
  field: string;
  entity_id: number;
  vendor_id: number | null;
  description: string | null;
}

export type EntityTypeCode = "HEAD_OFFICE" | "REGIONAL" | "UNIT";

export interface RecruitmentOptions {
  fields: {value: string; label: string}[];
  entities: {id: number; name: string; type: EntityTypeCode}[];
}

export interface RecruitmentParticipantGroup {
  key: string | number | null;
  label: string;
  programs: number;
  initial_participants: number;
  final_participants: number;
}

export interface RecruitmentStagePayload {
  name: string;
  start_date: string | null;
  end_date: string | null;
  participant_count: number;
  cost: number;
}

/**
 * Respons tambah/ubah/hapus/urutkan tahapan: program lengkap dengan
 * tahapannya (total sudah dihitung ulang) dan peringatan yang tidak menolak
 * penyimpanan, mis. peserta lebih banyak dari tahap sebelumnya. Isi `data`
 * di envelope ApiResponse.
 */
export interface RecruitmentStageMutationResponse {
  program: RecruitmentProgramResource;
  warnings: string[];
}

export interface RecruitmentSummary {
  year: number;
  total_programs: number;
  total_cost: number;
  /** Jumlah peserta tahapan pertama semua program */
  total_initial_participants: number;
  /** Jumlah peserta tahapan terakhir semua program */
  total_final_participants: number;
  /** 12 baris, Januari–Desember; bulan dari `start_date` tahapan */
  monthly: { month: number; stages: number; cost: number }[];
  /** Tahapan tanpa tanggal: masuk tahun program, tidak masuk bulan mana pun */
  undated: { stages: number; cost: number };
  by_field: RecruitmentParticipantGroup[];
  by_entity: RecruitmentParticipantGroup[];
}
