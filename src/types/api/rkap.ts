import type { EntityType } from "./entity";

/**
 * Kontrak kawat modul RKAP — bentuknya persis seperti yang dikirim backend
 * (app/Http/Controllers/Api/V1/RkapReportController.php).
 */

export type RkapGroup = "PSDM" | "NON_PSDM";

/**
 * - training_selected: dipilih di dropdown Kategori Biaya laporan PSDM
 * - training_derived : dihitung otomatis dari laporan PSDM (Biaya Perjalanan Dinas)
 * - manual           : dicatat di halamannya sendiri (PLDP, Program Budaya, dst.)
 */
export type RkapInputMode = "training_selected" | "training_derived" | "manual";

/** Angka peserta & jam yang dipakai di beberapa bagian laporan. */
export interface RkapParticipantStats {
  /** Keikutsertaan: karyawan yang ikut beberapa kali terhitung berkali-kali */
  participations: number;
  /** COUNT(DISTINCT employee) — tidak boleh dijumlahkan antarbaris */
  unique_employees: number;
  /** Jam-orang */
  learning_hours: number;
}

export interface RkapCategoryRealization extends RkapParticipantStats {
  id: number;
  code: string;
  name: string;
  group: RkapGroup;
  input_mode: RkapInputMode;
  counts_toward_target: boolean;
  /** null = anggaran tahun ini belum diisi */
  budget: number | null;
  realized: number;
  remaining: number | null;
  /** Jumlah kegiatan/laporan yang tercatat */
  activities: number;
}

export type RkapSourceKey = "psdm" | "pldp" | "program_budaya" | "assessment" | "onboarding" | "rekrutmen";

export interface RkapSourceRealization extends RkapParticipantStats {
  key: RkapSourceKey;
  label: string;
  realized: number;
  activities: number;
}

export interface RkapLevelRealization extends RkapParticipantStats {
  /** null = peserta tanpa level BOD */
  level_bod: number | null;
  label: string;
}

export type RkapPeriod = "cumulative" | "monthly";

/** Jenis anggaran di Realisasi RKAP; "all" = LPP + Non-LPP */
export type RkapBudgetFilter = "all" | "lpp" | "non_lpp";

/** GET /rkap/realization-report */
export interface RkapRealizationReport {
  filters: {
    year: number;
    month: number;
    period: RkapPeriod;
    budget_type: RkapBudgetFilter;
    /** null = konsolidasi PTPN 1 */
    budget_entity_id: number | null;
    budget_entity_name: string | null;
    years: number[];
    /** Pilihan penanggung biaya; akun non-HO hanya mendapat regionalnya sendiri */
    budget_entities: { id: number; type: EntityType; name: string }[];
  };
  totals: RkapParticipantStats & {
    budget: number | null;
    realized: number;
    remaining: number | null;
    activities: number;
  };
  categories: RkapCategoryRealization[];
  sources: RkapSourceRealization[];
  levels: RkapLevelRealization[];
}
