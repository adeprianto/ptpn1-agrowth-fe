import type { EntityType } from "./entity";
import type { VendorType } from "./vendor";

/**
 * Kontrak kawat modul Program Budaya — bentuknya persis seperti yang dikirim
 * backend (snake_case). Bentuk yang dipakai komponen ada di
 * `src/features/program-budaya/model/budaya.ts`.
 *
 * Alurnya: program (master) -> kegiatan -> laporan per entity -> peserta.
 */

/** app/Enums/CultureProgramGroup.php */
export type CultureProgramGroup = "utama" | "well_being" | "participatory";

/** app/Enums/CultureCategory.php */
export type CultureCategory =
  | "culture_mandatory"
  | "culture_participatory"
  | "ewp_mandatory"
  | "ewp_participatory";

/** Label yang sama dengan CultureCategory::label() di backend. */
export const CULTURE_CATEGORY_LABEL: Record<CultureCategory, string> = {
  culture_mandatory: "Culture Mandatory Program",
  culture_participatory: "Culture Participatory Program",
  ewp_mandatory: "EWP Mandatory Program",
  ewp_participatory: "EWP Participatory Program",
};

/** app/Http/Resources/Culture/CultureProgramResource.php */
export interface CultureProgramResource {
  id: number;
  name: string;
  /** Nama program berganti tiap tahun; kelompoknya tetap */
  year: number;
  program_group: { value: CultureProgramGroup; label: string };
  /** Hanya ikut di GET /culture-programs; sudah dibatasi cakupan akun */
  activities_count?: number;
}

/**
 * app/Http/Requests/Culture/CultureProgramRequest.php — hanya akun Head Office.
 * Nama cukup unik di dalam tahun yang sama.
 */
export interface CultureProgramPayload {
  name: string;
  year: number;
  program_group: CultureProgramGroup;
}

/** app/Http/Resources/Culture/CultureActivityParticipantResource.php */
export interface CultureActivityParticipantResource {
  id: number;
  employee?: {
    id: number;
    nik: string;
    name: string;
    /** Nama entity penempatan karyawan saat ini */
    entity: string | null;
  } | null;
  /** Level BOD saat peserta didaftarkan */
  level_bod: number | null;
  learning_hours: number;
}

/** app/Http/Resources/Culture/CultureActivityEntityResource.php — laporan satu entity */
export interface CultureActivityEntityResource {
  id: number;
  culture_activity_id: number;
  entity?: { id: number; code: string; name: string; type: EntityType } | null;
  documentation_url: string | null;
  learning_hours_per_day: number | null;
  /** Jam formal learning per peserta */
  formal_learning_hours: number | null;
  learning_cost: number;
  transport_cost: number;
  accomodation_cost: number;
  perdiem_cost: number;
  /** transport + akomodasi + perdiem */
  travel_expense_cost: number;
  /** biaya pelatihan + perjalanan dinas */
  total_cost: number;
  participants_count?: number;
  /** Hanya ikut di GET /culture-activities/{id} dan setelah simpan peserta */
  participants?: CultureActivityParticipantResource[];
  total_learning_hours?: number;
}

/** app/Http/Resources/Culture/CultureActivityResource.php */
export interface CultureActivityResource {
  id: number;
  name: string;
  description: string | null;
  category: { value: CultureCategory | null; label: string | null };
  program?: CultureProgramResource;
  vendor?: {
    id: number;
    name: string;
    classification: VendorType | null;
    is_lpp: boolean;
  } | null;
  start_date: string | null;
  end_date: string | null;
  /** Tanggal libur "YYYY-MM-DD" di antara mulai & selesai; selalu array */
  holiday_dates: string[];
  duration_days: number | null;
  /** Hari kalender dikurangi libur */
  effective_days: number | null;
  entities?: CultureActivityEntityResource[];
  /** `participants` = karyawan di daftar peserta seluruh laporan */
  totals?: { entities: number; participants: number; total_cost: number };
}

/** app/Http/Requests/Culture/CultureActivityRequest.php */
export interface CultureActivityPayload {
  culture_program_id: number;
  /** Form tidak lagi mengirimnya; opsional supaya penyelenggara data lama tetap */
  vendor_id?: number | null;
  name: string;
  description: string | null;
  category: CultureCategory;
  start_date: string;
  end_date: string;
  holiday_dates: string[];
  duration_days: number;
}

/**
 * app/Http/Requests/Culture/CultureActivityEntityRequest.php
 * `entity_id` hanya dikirim saat membuat laporan (POST).
 */
export interface CultureActivityEntityPayload {
  entity_id?: number;
  documentation_url: string | null;
  learning_hours_per_day: number | null;
  formal_learning_hours: number | null;
  learning_cost: number;
  transport_cost: number;
  accomodation_cost: number;
  perdiem_cost: number;
}

/** GET /culture-activities/summary — dihitung dari laporan entity dalam cakupan akun */
export interface CultureActivitySummary {
  total_activities: number;
  total_cost: number;
  /** Keikutsertaan: karyawan di daftar peserta seluruh laporan */
  total_participants: number;
  total_learning_hours: number;
  unique_employees: number;
}

/** Query GET /culture-activities/consolidation */
export interface CultureConsolidationQuery {
  year: number;
  /** 1–12; `month_to` >= `month_from`. Bulanan = keduanya sama. */
  month_from: number;
  month_to: number;
  program_group?: CultureProgramGroup;
}

/**
 * Angka satu baris konsolidasi, dihitung dari laporan entity yang lolos
 * filter (bulan memakai `start_date` kegiatan).
 */
export interface CultureConsolidationFigures {
  /** Kegiatan unik */
  total_activities: number;
  /** Banyaknya laporan entity */
  total_reports: number;
  /** Keikutsertaan: karyawan di daftar peserta seluruh laporan */
  total_participants: number;
  /** Karyawan unik di baris itu — tidak bisa dijumlahkan antarbaris */
  unique_employees: number;
  total_learning_hours: number;
  total_cost: number;
}

/** GET /culture-activities/consolidation */
export interface CultureConsolidation {
  filters: {
    year: number;
    month_from: number;
    month_to: number;
    program_group: CultureProgramGroup | null;
  };
  totals: CultureConsolidationFigures;
  /** Semua HO + Regional (tanpa laporan tetap muncul dengan 0), plus entity lain yang melapor */
  by_entity: (CultureConsolidationFigures & {
    entity: { id: number; name: string; type: EntityType };
  })[];
  /** Subtotal per kelompok — query terpisah supaya karyawan unik tidak terhitung ganda */
  by_group: (CultureConsolidationFigures & {
    program_group: { value: CultureProgramGroup; label: string };
  })[];
  /** Semua program tahun itu (tersaring kelompok), termasuk yang belum punya laporan */
  by_program: (CultureConsolidationFigures & {
    program: Pick<CultureProgramResource, "id" | "name" | "program_group">;
  })[];
}
