import type { EntityType } from "./entity";
import type { RkapGroup } from "./rkap";

/** GET /api/rkap/dashboard — baris mentah, disusun jadi chart di frontend */
export interface DashboardData {
  year: number;
  years: number[];
  /** Bulan yang sudah berjalan di tahun ini (12 untuk tahun lalu) */
  months_elapsed: number;
  /** false untuk akun Unit: anggaran tidak dikirim */
  budgets_visible: boolean;
  entities: {
    id: number;
    code: string;
    name: string;
    type: Extract<EntityType, "HEAD_OFFICE" | "REGIONAL">;
  }[];
  categories: { id: number; code: string; name: string; group: RkapGroup }[];
  /** kode bidang -> label, mis. { tanaman: "Tanaman" } */
  sectors: Record<string, string>;
  /** Realisasi per entity beban anggaran */
  costs: { entity_id: number; category_id: number; month: number; amount: number }[];
  /** Biaya yang sama, dihitung ke alokasi laporan (PSDM: Alokasi Biaya, kosong = HO; PLDP: HO) */
  costs_by_allocation: {
    entity_id: number;
    category_id: number;
    month: number;
    amount: number;
  }[];
  budgets: { entity_id: number; category_id: number; month: number; amount: number }[];
  targets: {
    entity_id: number;
    level: number;
    participants: number;
    hours_per_person: number;
  }[];
  /** Jam per entity asal karyawan; sector null = bukan program PSDM */
  hours: {
    entity_id: number;
    level: number | null;
    month: number;
    sector: string | null;
    hours: number;
  }[];
  /** Orang unik, dicatat di bulan keikutsertaan pertamanya */
  participants: {
    entity_id: number;
    level: number | null;
    month: number;
    count: number;
  }[];
  /** Jumlah karyawan saat ini per entity asal × level BOD 1-6 */
  headcount: { entity_id: number; level: number; count: number }[];
}

/** GET /api/rkap/dashboard/participants — satu baris per orang */
export interface DashboardParticipant {
  /** "e{employee_id}" atau "u{unregistered_participant_id}" */
  key: string;
  employee_id: number | null;
  unregistered_participant_id: number | null;
  name: string;
  nik: string | null;
  position: string | null;
  /** Entity karyawan (unit, regional, atau HO) */
  unit: string | null;
  /** HO / Regional asal */
  regional: string | null;
  trainings: number;
  hours: number;
  activities: { name: string; category: string; date: string; hours: number }[];
}
