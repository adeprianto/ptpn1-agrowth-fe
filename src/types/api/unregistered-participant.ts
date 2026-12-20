import type { TrainingHistoryResource } from "./employee";
import type { EntityType } from "./entity";

/** incomplete = isian wajib belum lengkap; complete = lengkap tapi belum di data karyawan; resolved = sudah dipindah ke karyawan */
export type UnregisteredParticipantStatus =
  | "incomplete"
  | "complete"
  | "resolved";

/** app/Http/Resources/UnregisteredParticipantResource.php */
export interface UnregisteredParticipantResource {
  id: number;
  sap: string | null;
  name: string | null;
  jenis_kelamin: "L" | "P" | null;
  /** BOD, BOD-1..BOD-6, BOC */
  level_bod: string | null;
  position: string | null;
  entity_id: number | null;
  entity?: { id: number; type: EntityType; code: string; name: string } | null;
  status: UnregisteredParticipantStatus;
  /** Isian wajib yang masih kosong: name, jenis_kelamin, level_bod, entity_id */
  missing_fields: Array<"name" | "jenis_kelamin" | "level_bod" | "entity_id">;
  resolved_employee?: { id: number; nik: string; name: string } | null;
  resolved_at: string | null;
  reports_count?: number;
  /** Hanya di detail: laporan yang memuat peserta ini */
  reports?: Array<{
    id: number | null;
    program_code: string | null;
    program_name: string | null;
    start_date: string | null;
    end_date: string | null;
    rkap_category: { code: string; name: string } | null;
    cost_allocation: string | null;
    duration_learning_hours: number;
    total_cost: number;
  }>;
  /** Hanya di detail: riwayat PSDM + PLDP, sama bentuknya dengan detail pegawai */
  pelatihan?: TrainingHistoryResource;
  program_batches_count?: number;
  /** Hanya di detail: angkatan PLDP yang memuat peserta ini */
  program_batches?: Array<{
    id: number;
    program_code: string | null;
    program_name: string | null;
    batch_number: number | null;
    sector: string | null;
    start_date: string | null;
    end_date: string | null;
  }>;
}

export type UnregisteredParticipantSummary = Record<
  UnregisteredParticipantStatus,
  number
>;

/** PUT /unregistered-participants/{id}: isian yang tidak dikirim tidak diubah */
export interface UnregisteredParticipantPayload {
  sap: string | null;
  name: string | null;
  jenis_kelamin: "L" | "P" | null;
  level_bod: string | null;
  position: string | null;
  entity_id: number | null;
}

/** Hasil pemindahan ke karyawan setelah no SAP diubah; null kalau no SAP tidak berubah */
export interface UnregisteredParticipantRelink {
  /** null = no SAP belum ada di data karyawan */
  employee_id: number | null;
  moved: number;
  /** Id laporan yang sudah memuat karyawan itu (tidak dipindahkan) */
  conflicts: number[];
  /** Id kegiatan assessment yang sudah memuat karyawan itu (tidak dipindahkan) */
  assessment_conflicts: number[];
}
