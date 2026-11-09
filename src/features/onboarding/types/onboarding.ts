// ============================================================
// Enum (cermin PHP enum di backend, disimpan sebagai string)
// ============================================================
export type OnboardingPhase =
  | "previous"
  | "field_learning"
  | "project_assignment"
  | "ojt"
  | "appointment"
  | "realization";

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
// TODO: lengkapi dari Excel (enum Strata di backend masih TODO)
export type Strata = "d3" | "d4" | "s1" | "s2";
// TODO: lengkapi dari Excel (enum OnboardingField di backend masih TODO)
export type OnboardingField =
  | "tanaman"
  | "teknik"
  | "pengolahan"
  | "keuangan"
  | "sdm_umum";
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

// ============================================================
// Wrapper response (trait ApiResponse)
// ============================================================
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// TODO: cocokkan dengan bentuk asli successPaginated() di ApiResponse.php
export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface PaginatedData<T> {
  data: T[];
  meta: PaginationMeta;
}

export type ApiPaginatedResponse<T> = ApiResponse<PaginatedData<T>>;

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
  /** Total biaya dua kegiatan CKL; null kalau belum ada biaya yang diisi */
  ckl_cost_total: number | null;
}

export interface BatchDetail {
  id: number;
  name: string;
  status: Option<BatchStatus>;
  calendar_year: string | null;
  phases: BatchPhaseSchedule[];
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
  realization_differs_count: number;
  by_field: {
    value: OnboardingField;
    label: string;
    internal: number;
    eksternal: number;
  }[];
  realization_by_regional: { regional: IdName; count: number }[];
}

// ============================================================
// Peserta (CKP)
// ============================================================
export interface ParticipantListItem {
  id: number;
  nik_sap: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  umur: number;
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
  /** Hanya ada di tahap `realization`. */
  differs_from_appointment?: boolean;
}

export interface ParticipantOrigin {
  position_title: IdName | null;
  entity: IdName | null;
  regional: IdName | null;
  commodity: string | null;
}

export interface ParticipantDetail {
  id: number;
  batch: IdName | null;
  employee_id: number | null;
  nik_sap: string;
  nik: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  tempat_lahir: string;
  tanggal_lahir: string;
  umur: number;
  agama: Option<Religion>;
  strata: Option<Strata>;
  jurusan: string | null;
  universitas: string | null;
  previous_field: Option<OnboardingField> | null;
  current_field: Option<OnboardingField> | null;
  recruitment_source: Option<RecruitmentSource>;
  recruitment_origin: string | null;
  /** null untuk eksternal */
  origin: ParticipantOrigin | null;
  ktp_address: string;
  domicile_address: string;
  phone: string;
  /** Selalu 5 tahap; tahap kosong punya locations: [] */
  progress: ParticipantProgressPhase[];
}

export interface ParticipantPayload {
  batch_id: number;
  recruitment_source: RecruitmentSource;
  employee_id?: number | null;
  recruitment_origin?: string | null;
  nik_sap: string;
  nik: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: Religion;
  strata: Strata;
  jurusan?: string | null;
  universitas?: string | null;
  previous_field?: OnboardingField | null;
  current_field?: OnboardingField | null;
  previous_entity_id?: number | null;
  previous_entity_operational_id?: number | null;
  previous_position_title_id?: number | null;
  ktp_address: string;
  domicile_address: string;
  phone: string;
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
  realization_differs: boolean;
}

export interface ProgressParams {
  batch_id?: number;
  search?: string;
  last_phase?: ScheduledPhase;
  realization_regional_id?: number;
  realization_differs?: boolean;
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
  /** Jadwal lima tahap CKP (tanpa CKL) */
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

export interface EmployeeLookupItem {
  employee_id: number;
  nik_sap: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  tempat_lahir: string;
  tanggal_lahir: string;
  position_title: IdName | null;
  entity: IdName | null;
  entity_operational: { id: number; commodity: string | null } | null;
  regional: IdName | null;
}

// ============================================================
// Biaya CKL — GET/PUT /onboarding/batches/{id}/ckl-costs
// ============================================================
/** Dua kegiatan di tahap Corporate Knowledge Learning. */
export type CklActivityKey = "bela_negara_holding" | "sub_holding";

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
