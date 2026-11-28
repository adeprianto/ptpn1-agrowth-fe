// ============================================================
// Enum (cermin PHP enum di backend, disimpan sebagai string)
// ============================================================
export type OnboardingPhase =
  | "previous"
  | "field_learning"
  | "project_assignment"
  | "ojt"
  | "appointment";

/** Tahap yang punya jadwal & dihitung progress-nya per CKP (tanpa `previous`). */
export type ScheduledPhase = Exclude<OnboardingPhase, "previous">;

/**
 * Tahap di jadwal batch. Corporate Knowledge Learning (CKL) diikuti semua CKP,
 * jadi hanya ada di kalender batch dan tidak dicatat lokasinya per CKP.
 */
export type BatchPhase = "corporate_knowledge_learning" | ScheduledPhase;

export type BatchStatus = "draft" | "berjalan" | "selesai";
export type RecruitmentSource = "internal" | "eksternal";
export type Religion =
  | "islam"
  | "kristen"
  | "katolik"
  | "hindu"
  | "buddha"
  | "konghucu";
// TODO: lengkapi dari Excel (enum Strata di backend masih sementara)
export type Strata = "slta" | "diploma" | "d3" | "d4" | "s1" | "s2";
/** App\Enums\OnboardingField; label diambil dari GET /onboarding/options. */
export type OnboardingField =
  | "tanaman"
  | "teknik_pengolahan"
  | "keuangan"
  | "personalia";
export type Gender = "L" | "P";
/** 1 = lokasi awal, 2 = dipindah ke (hanya FL, PA & OJT). */
export type PlacementSequence = 1 | 2;
export type PhaseScheduleStatus = "selesai" | "berjalan" | "akan_datang";

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

export interface IdName {
  id: number;
  name: string;
}

/** Bentuk error 422 Laravel: { field: [pesan] } */
export type ValidationErrors = Record<string, string[]>;

// ============================================================
// Batch
// ============================================================
export interface BatchPhaseSchedule {
  phase: BatchPhase;
  label: string;
  start_date: string | null;
  end_date: string | null;
}

export interface BatchListItem {
  id: number;
  name: string;
  status: Option<BatchStatus>;
  calendar_year: string | null;
  start_date: string | null;
  end_date: string | null;
  participants_count: number;
  current_phase: Option<BatchPhase> | null;
  /** Total biaya onboarding (CKL + Field Learning); null kalau belum ada biaya yang diisi */
  ckl_cost_total: number | null;
}

export interface BatchDetail {
  id: number;
  name: string;
  status: Option<BatchStatus>;
  calendar_year: string | null;
  phases: BatchPhaseSchedule[];
  /** Hanya ada di GET detail; batch baru bisa dihapus kalau 0 */
  participants_count?: number;
}

export interface BatchPayload {
  name: string;
  status: BatchStatus;
  phases: {
    phase: BatchPhase;
    start_date: string | null;
    end_date: string | null;
  }[];
}

// ============================================================
// Summary (hub) — GET /onboarding/summary
// ============================================================
export interface CalendarItem extends BatchPhaseSchedule {
  /** null kalau tanggal tahap belum lengkap (batch draft). */
  status: PhaseScheduleStatus | null;
}

export interface OnboardingSummary {
  batch: {
    id: number;
    name: string;
    status: BatchStatus;
    calendar_year: string | null;
  };
  totals: {
    participants: number;
    internal: number;
    eksternal: number;
    internal_origin_entities: number;
    external_origins: number;
  };
  calendar: CalendarItem[];
  phase_progress: { phase: ScheduledPhase; label: string; filled: number }[];
  by_field: {
    value: OnboardingField;
    label: string;
    internal: number;
    eksternal: number;
  }[];
  /** Jumlah CKP per regional lokasi pengangkatan */
  appointment_by_regional: { regional: IdName; count: number }[];
}

// ============================================================
// Peserta (CKP)
// ============================================================
export interface ParticipantListItem {
  id: number;
  nik_sap: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  /** null bila tanggal lahir belum diisi (data impor) */
  umur: number | null;
  current_field: Option<OnboardingField> | null;
  recruitment_source: Option<RecruitmentSource>;
  origin: {
    position_title: string | null;
    entity: string | null;
    regional: string | null;
    recruitment_origin: string | null;
  };
  last_phase: {
    value: ScheduledPhase;
    label: string;
    step: number;
    total: number;
  } | null;
}

export interface ParticipantLocation {
  sequence: PlacementSequence;
  entity: IdName | null;
  regional: IdName | null;
  commodity: string | null;
  /** Tanggal mulai di lokasi ini; hanya diisi untuk sequence 2 ("Dipindah ke") */
  moved_at: string | null;
}

export interface ParticipantProgressPhase {
  phase: ScheduledPhase;
  label: string;
  schedule: { start_date: string | null; end_date: string | null };
  locations: ParticipantLocation[];
}

export interface ParticipantOrigin {
  position_title: IdName | null;
  entity: IdName | null;
  regional: IdName | null;
  commodity: string | null;
  entity_operational_id: number | null;
}

export interface ParticipantDetail {
  id: number;
  batch: IdName | null;
  employee_id: number | null;
  nik_sap: string;
  /** Data impor Excel bisa belum lengkap: NIK KTP, kelahiran, agama, strata, dan alamat boleh kosong */
  nik: string | null;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  umur: number | null;
  agama: Option<Religion> | null;
  strata: Option<Strata> | null;
  jurusan: string | null;
  universitas: string | null;
  previous_field: Option<OnboardingField> | null;
  current_field: Option<OnboardingField> | null;
  recruitment_source: Option<RecruitmentSource>;
  recruitment_origin: string | null;
  /** null untuk eksternal */
  origin: ParticipantOrigin | null;
  ktp_address: string | null;
  domicile_address: string | null;
  phone: string | null;
  /** Selalu 4 tahap; tahap kosong punya locations: [] */
  progress: ParticipantProgressPhase[];
}

export interface ParticipantPayload {
  batch_id: number;
  recruitment_source: RecruitmentSource;
  employee_id?: number | null;
  recruitment_origin?: string | null;
  nik_sap: string;
  nik: string | null;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  /** Wajib saat tambah; boleh null saat edit (data impor yang belum lengkap) */
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  agama: Religion | null;
  strata: Strata | null;
  jurusan?: string | null;
  universitas?: string | null;
  previous_field?: OnboardingField | null;
  current_field?: OnboardingField | null;
  previous_entity_id?: number | null;
  previous_entity_operational_id?: number | null;
  previous_position_title_id?: number | null;
  ktp_address: string | null;
  domicile_address: string | null;
  phone: string | null;
}

export interface ParticipantListParams {
  batch_id?: number;
  search?: string;
  recruitment_source?: RecruitmentSource;
  current_field?: OnboardingField;
  /** regional asal (internal) */
  regional_id?: number;
  page?: number;
  per_page?: number;
}

// ============================================================
// Progress — GET /onboarding/progress
// ============================================================
export interface ProgressCell {
  sequence: PlacementSequence;
  entity: string | null;
  regional: string | null;
  /** Tanggal pindah; hanya untuk sequence 2 */
  moved_at: string | null;
}

export interface ProgressRow {
  id: number;
  nama_lengkap: string;
  recruitment_source: RecruitmentSource;
  cells: Record<ScheduledPhase, ProgressCell[]>;
  step: number;
}

export interface ProgressParams {
  batch_id?: number;
  search?: string;
  last_phase?: ScheduledPhase;
  /** regional lokasi pengangkatan */
  appointment_regional_id?: number;
  page?: number;
  per_page?: number;
}

export interface PlacementInput {
  phase: ScheduledPhase;
  sequence: PlacementSequence;
  entity_id: number | null;
  entity_operational_id: number | null;
  /** Wajib untuk sequence 2, di dalam jadwal tahap */
  moved_at?: string | null;
}

export interface PlacementsPayload {
  placements: PlacementInput[];
}

// ============================================================
// Isi lokasi per tahap — GET/PUT /onboarding/batches/{id}/placements
// ============================================================
export interface PlacementSlot {
  sequence: PlacementSequence;
  entity_id: number | null;
  entity_operational_id: number | null;
  moved_at: string | null;
}

export interface PlacementSheetRow {
  id: number;
  nama_lengkap: string;
  nik_sap: string;
  recruitment_source: RecruitmentSource;
  /** Lokasi tersimpan per tahap; tahap kosong = [] */
  placements: Record<ScheduledPhase, PlacementSlot[]>;
}

export interface PlacementSheet {
  batch: IdName;
  /** Jadwal empat tahap CKP (tanpa CKL) */
  schedules: BatchPhaseSchedule[];
  rows: PlacementSheetRow[];
}

/** Lokasi satu CKP di satu tahap; entity_id null = tahap dikosongkan. */
export interface PhasePlacementChange {
  participant_id: number;
  phase: ScheduledPhase;
  entity_id: number | null;
  entity_operational_id: number | null;
  moved_entity_id: number | null;
  moved_entity_operational_id: number | null;
  moved_at: string | null;
}

export interface PhasePlacementsPayload {
  changes: PhasePlacementChange[];
}

// ============================================================
// Options & lookup
// ============================================================
export interface OnboardingOptions {
  fields: Option<OnboardingField>[];
  religions: Option<Religion>[];
  strata: Option<Strata>[];
  recruitment_sources: Option<RecruitmentSource>[];
  phases: Option<ScheduledPhase>[];
  batch_statuses: Option<BatchStatus>[];
}

/** Unit untuk dropdown lokasi; diambil dari GET /api/units. */
export interface EntityOptionItem {
  id: number;
  name: string;
  regional: IdName | null;
  /** Fasilitas unit; lebih dari satu = pengguna memilih komoditasnya */
  operationals: { id: number; commodity: string }[];
}

export interface EmployeeLookupItem {
  employee_id: number;
  nik_sap: string;
  nama_lengkap: string;
  /** Data SAP bisa belum lengkap */
  jenis_kelamin: Gender | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  position_title: IdName | null;
  entity: IdName | null;
  entity_operational: { id: number; commodity: string | null } | null;
  regional: IdName | null;
}

// ============================================================
// Biaya Onboarding (CKL + Field Learning) — GET/PUT /onboarding/batches/{id}/ckl-costs
// ============================================================
/** Dua kegiatan tahap Corporate Knowledge Learning, lalu Field Learning. */
export type CklActivityKey = "bela_negara_holding" | "sub_holding" | "field_learning";

export interface CklOtherCost {
  name: string;
  amount: number | null;
}

/** Biaya satu kegiatan CKL untuk seluruh peserta batch (bukan per orang). */
export interface CklActivityCost {
  activity: CklActivityKey;
  label: string;
  /** Teks bebas, mis. "Rindam I/Bukit Barisan, Pematangsiantar" */
  location: string | null;
  /** null = belum diisi */
  transport_cost: number | null;
  lodging_cost: number | null;
  activity_cost: number | null;
  other_costs: CklOtherCost[];
  /** Jumlah semua biaya kegiatan ini; yang belum diisi dihitung 0 */
  total: number;
}

export interface CklCostTotals {
  transport: number;
  lodging: number;
  activity: number;
  other: number;
  grand_total: number;
}

export interface BatchCklCost {
  batch: IdName;
  activities: CklActivityCost[];
  totals: CklCostTotals;
}

export interface CklCostPayload {
  activities: {
    activity: CklActivityKey;
    location: string | null;
    transport_cost: number | null;
    lodging_cost: number | null;
    activity_cost: number | null;
    other_costs: CklOtherCost[];
  }[];
}
