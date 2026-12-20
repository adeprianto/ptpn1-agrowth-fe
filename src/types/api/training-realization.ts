/**
 * Kontrak kawat laporan realisasi pelatihan — bentuknya persis seperti yang
 * dikirim dan diterima backend (snake_case). Bentuk yang dipakai komponen ada
 * di `src/features/laporan-psdm/model/laporan.ts`.
 */
import type { EntityParticipantCount, EntityType } from "./entity";
import type { ReportSharePayload, ReportShareResource } from "@/lib/akses-laporan";

/**
 * app/Enums/LearningCostType.php — biaya pelatihan diisi per peserta, atau
 * sekali per kegiatan lalu dibagi rata ke peserta.
 */
export type LearningCostType = "per_person" | "per_activity";

/** Satu peserta seperti yang dikirim TrainingRealizationDetailResource. */
export interface TrainingRealizationDetailResource {
  id: number;
  /** null untuk peserta yang belum ada di data karyawan (lihat unregistered_participant) */
  employee_id: number | null;
  unregistered_participant_id?: number | null;
  /** Peserta hasil upload yang belum ada di data karyawan */
  unregistered_participant?: {
    id: number;
    sap: string | null;
    name: string | null;
    level_bod: string | null;
    position: string | null;
    entity: { id: number; type: EntityType; name: string } | null;
    status: "incomplete" | "complete" | "resolved";
  } | null;
  employee: {
    id: number;
    nik: string;
    name: string;
    jabatan: { id: number; name: string } | null;
    entity: {
      id: number;
      type: EntityType;
      name: string;
      parent: { id: number; type: EntityType; name: string } | null;
    } | null;
  } | null;
  /** Total jam selama pelatihan (jam/hari x jumlah hari) */
  experiental_learning_hours: number;
  social_learning_hours: number;
  formal_learning_hours: number;
  duration_learning_hours: number;
  learning_cost: number;
  transport_cost: number;
  perdiem_cost: number;
  /** Biaya penginapan */
  accomodation_cost: number;
  /** Subtotal perjalanan dinas (transport + penginapan + per diem), dihitung backend */
  travel_expense_cost: number;
  total_cost: number;
}

/** app/Http/Resources/TrainingRealizationResource.php */
export interface TrainingRealizationResource {
  id: number;
  training_id: number | null;
  training: { id: number; name: string; vendor: { id: number; name: string } | null } | null;
  /** "offline" | "online" | "hybrid"; null pada data lama hasil impor Excel */
  learning_method: string | null;
  learning_city: string | null;
  learning_location: string | null;
  year: number;
  month: number;
  start_date: string;
  end_date: string;
  /** Tanggal libur "YYYY-MM-DD" di antara start_date & end_date, terurut; selalu array */
  holiday_dates: string[];
  calendar_days: number | null;
  /** Hari kalender dikurangi libur, dihitung backend */
  effective_days: number | null;
  /** Hari efektif yang tersimpan; pada data impor Excel nilainya dari file */
  duration_days: number;
  /** true = data impor yang liburnya belum ditandai ("Perlu dicek") */
  duration_days_mismatch: boolean;
  learning_hours_per_day: number;
  /**
   * Jenis pengembangan SDM programnya; backend menyamakannya setiap kali
   * jenis program diubah, jadi laporan lama ikut berubah.
   */
  hr_development_type: string | null;
  /** Nama financing laporan (teks), sama dengan `rkap_category.name` */
  financing_category: string;
  /** Financing laporan (kategori RKAP); wajib, ditentukan halaman tempat laporan dibuat */
  rkap_category_id: number;
  rkap_category?: { id: number; code: string; name: string } | null;
  /** null pada data lama hasil impor Excel */
  learning_cost_type: LearningCostType | null;
  /** true = biaya pelatihan dari upload hanya terisi sebagian ("Biaya perlu dicek") */
  cost_needs_review: boolean;
  /** Entity Pelapor: pemilik laporan, satu-satunya yang boleh mengubahnya */
  entity_id: number;
  /**
   * false = laporan entity lain yang terlihat karena karyawan akun ikut:
   * hanya lihat, peserta & total sudah dibatasi ke karyawan akun
   */
  can_edit: boolean;
  /** Hanya di detail, untuk akun bukan pemilik: boleh menambah/mengeluarkan karyawannya sendiri */
  can_manage_own_participants?: boolean;
  /** Hanya di detail, untuk pemilik: entity lain yang diberi akses */
  shares?: ReportShareResource[];
  entity?: { id: number; code: string; name: string } | null;
  /** Head Office / Regional yang menanggung biaya; null pada data lama hasil impor Excel */
  cost_allocation_entity_id: number | null;
  cost_allocation: CostAllocationEntity | null;
  total_participants: number;
  total_duration_learning_hours: number;
  total_cost: number;
  /** Hanya ikut di GET /training-realizations/{id} */
  details?: TrainingRealizationDetailResource[];
  /** Peserta per HO / Regional; hanya ikut di GET /training-realizations */
  participants_per_entity?: EntityParticipantCount[];
  updated_at: string | null;
}

/** Satu peserta di body POST/PUT. Total jam & total biaya dihitung backend. */
export interface TrainingRealizationDetailPayload {
  employee_id: number;
  experiental_learning_hours: number;
  social_learning_hours: number;
  formal_learning_hours: number;
  learning_cost: number;
  transport_cost: number;
  perdiem_cost: number;
  /** Biaya penginapan */
  accomodation_cost: number;
}

/**
 * app/Http/Requests/TrainingRealization/StoreTrainingRealizationRequest.php
 *
 * Laporan dan seluruh pesertanya dikirim sekaligus. Saat diubah, daftar
 * peserta lama di backend diganti penuh dengan `details` ini.
 */
export interface TrainingRealizationPayload {
  /**
   * Kode financing halaman tempat laporan dibuat, mis. "PSDM-BODBOC"; wajib
   * saat menambah. Saat mengubah diabaikan backend (financing tetap).
   * PSDM-PLDP & PSDM-DINAS ditolak.
   */
  rkap_category?: string;
  training_id: number;
  learning_method: string;
  learning_city: string | null;
  learning_location: string | null;
  year: number;
  month: number;
  start_date: string;
  end_date: string;
  /** Hari efektif (duration_days) dihitung backend dari tanggal & libur ini */
  holiday_dates: string[];
  learning_hours_per_day: number;
  /** Cara biaya pelatihan diisi; `details.*.learning_cost` tetap per orang */
  learning_cost_type: LearningCostType;
  /** Entity Pelapor; hanya dipakai backend untuk admin (non-admin dikunci ke entity akunnya) */
  entity_id?: number;
  /** Wajib entity bertipe HEAD_OFFICE atau REGIONAL */
  cost_allocation_entity_id: number;
  details: TrainingRealizationDetailPayload[];
  /** Entity lain yang diberi akses; tidak dikirim = akses lama tetap */
  shares?: ReportSharePayload[];
  /** Hanya saat mengubah: updated_at laporan saat form dimuat; backend menolak 409 bila sudah diubah orang lain */
  updated_at?: string | null;
}

/** Satu pilihan Alokasi Biaya — GET /training-realizations/cost-allocations */
export interface CostAllocationEntity {
  id: number;
  type: EntityType;
  code: string;
  name: string;
}

/** GET /training-realizations/summary */
export interface TrainingRealizationSummary {
  total_cost: number;
  total_learning_hours: number;
  /** Keikutsertaan: karyawan yang ikut beberapa pelatihan terhitung berkali-kali */
  total_participants: number;
  /** Karyawan unik: tiap karyawan dihitung sekali */
  unique_employees: number;
  /** Rincian per kategori RKAP; hanya ikut kalau diminta (`with_categories`) */
  categories?: TrainingRealizationCategorySummary[];
  /** Rincian per jenis pengembangan SDM pelatihan; ikut bersama `categories` */
  development_types?: TrainingRealizationCategorySummary[];
}

export interface TrainingRealizationCategorySummary {
  /** Kode kategori RKAP (mis. "PSDM-AGROWALLET") atau jenis pengembangan SDM (mis. "iht") */
  code: string;
  reports: number;
  total_cost: number;
  total_participants: number;
}
