/**
 * Bentuk data API modul Assessment (`/api/v1/assessments`).
 *
 * Yang dicatat hanya biaya assessment per peserta; assessment tidak punya
 * biaya perjalanan dinas (transport, akomodasi, perdiem).
 */
export interface AssessmentFeedbackResource {
  id: number;
  feedback_date: string;
  notes: string | null;
  total_participants: number;
  total_cost: number;
  participants?: { assessment_participant_id: number; feedback_cost: number }[];
}

export interface AssessmentFeedbackPayload {
  feedback_date: string;
  notes: string | null;
  participants: { assessment_participant_id: number; feedback_cost: number }[];
}

export interface AssessmentParticipantResource {
  id: number;
  /** null = peserta belum terdaftar di data karyawan */
  employee_id: number | null;
  is_registered: boolean;
  unregistered_participant_id: number | null;
  /** Hanya untuk peserta belum terdaftar */
  unregistered_status: "incomplete" | "complete" | "resolved" | null;
  nik_sap: string | null;
  name: string;
  position_title_name: string | null;
  level_bod: { value: number; label: string } | null;
  entity: { id: number; name: string } | null;
  regional_name: string | null;
  assessment_cost: number;
  feedback?: {
    id: number;
    feedback_date: string;
    feedback_cost: number;
  } | null;
}

export interface AssessmentActivityResource {
  id: number;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  year: number;
  month: number;
  vendor: { id: number | null; name: string | null } | null;
  /** Selalu Head Office untuk saat ini */
  budget_entity?: { id: number; name: string } | null;
  source: "form" | "upload";
  total_participants: number;
  /** Jumlah biaya assessment seluruh peserta */
  assessment_cost: number;
  feedback_cost: number;
  total_cost: number;
  participants?: AssessmentParticipantResource[];
  feedbacks?: AssessmentFeedbackResource[];
  created_at: string;
  updated_at: string;
}

export interface AssessmentActivityPayload {
  name: string;
  vendor_id: number | null;
  description: string | null;
  start_date: string;
  end_date: string;
  /** Hanya POST: peserta ikut disimpan bersama kegiatannya (bentuk sama dengan PUT /{id}/participants) */
  participants?: AssessmentParticipantPayload[];
}

/** Satu baris di body POST / dan PUT /{id}/participants */
export interface AssessmentParticipantPayload {
  /** Ada = peserta lama yang dipertahankan */
  id?: number;
  employee_id: number | null;
  /** Diabaikan backend kalau `employee_id` terisi (snapshot diisi sendiri) */
  nik_sap?: string | null;
  name?: string;
  position_title_name?: string | null;
  level_bod?: number | null;
  entity_id?: number | null;
  assessment_cost: number;
}

export interface AssessmentSummary {
  year: number;
  total_activities: number;
  total_participants: number;
  total_cost: number;
  /** 12 baris, Januari–Desember */
  monthly: {
    month: number;
    activities: number;
    participants: number;
    total_cost: number;
  }[];
}

export interface AssessmentOptions {
  /** Tahun yang punya kegiatan, terbaru dulu */
  years: number[];
  /** Vendor yang dipakai kegiatan (pada tahun terpilih bila `year` dikirim) */
  vendors: { id: number; name: string }[];
}
