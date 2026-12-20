import type { ReportSharePayload, ReportShareResource } from "@/lib/akses-laporan";
import type { EntityType } from "./entity";
import type { UnregisteredParticipantStatus } from "./unregistered-participant";

/**
 * Kontrak kawat modul PLDP (program pengembangan berjenjang) — bentuknya
 * persis seperti yang dikirim backend (snake_case). Bentuk yang dipakai
 * komponen ada di `src/features/pldp/model/pldp.ts`.
 */

/** app/Http/Resources/DevelopmentProgramResource.php — GET /development-programs */
export interface DevelopmentProgramResource {
  id: number;
  /** mis. "PLANTATION LEADERSHIP DEVELOPMENT PROGRAM I (PLDP I)" */
  name: string;
  /** mis. "PLDP I" */
  code: string | null;
  /** true = angkatannya dibagi per bidang (PLDP III & IV): bidang wajib diisi */
  has_sectors: boolean;
  batches_count: number;
  participants_count: number;
  total_cost: number;
}

/** Entity peserta beserta induknya (induk dipakai untuk menampilkan regional). */
export interface ProgramBatchParticipantEntity {
  id: number;
  type: EntityType;
  name: string;
  parent: { id: number; type: EntityType; name: string } | null;
}

/** app/Http/Resources/ProgramBatchParticipantResource.php */
export interface ProgramBatchParticipantResource {
  id: number;
  program_batch_id: number;
  /** No SAP peserta */
  employee_nik: string;
  employee_id: number | null;
  unregistered_participant_id: number | null;
  /** null kalau NIK peserta tidak ada di data karyawan; datanya di `unregistered_participant` */
  employee: {
    id: number;
    nik: string;
    name: string;
    jabatan: { id: number; name: string; level_bod: number | null } | null;
    entity: ProgramBatchParticipantEntity | null;
  } | null;
  unregistered_participant: {
    id: number;
    sap: string | null;
    name: string | null;
    position: string | null;
    /** BOD, BOD-1..BOD-6, BOC */
    level_bod: string | null;
    entity_id: number | null;
    entity: ProgramBatchParticipantEntity | null;
    status: UnregisteredParticipantStatus;
  } | null;
}

/**
 * Satu peserta di body simpan angkatan. Nama, jabatan, level, dan entity
 * hanya dipakai kalau no SAP belum ada di data karyawan; nama wajib untuk
 * no SAP yang belum pernah tercatat.
 */
export interface ProgramBatchParticipantPayload {
  sap: string;
  name?: string | null;
  position?: string | null;
  level_bod?: string | null;
  entity_id?: number | null;
}

/** app/Http/Resources/ProgramBatchResource.php */
export interface ProgramBatchResource {
  id: number;
  development_program_id: number;
  program: { id: number; name: string; code: string | null; has_sectors: boolean };
  batch_number: number | null;
  /** null = angkatan umum (tanpa pembagian bidang) */
  sector: ProgramBatchSector | null;
  vendor_id: number | null;
  /** Entity Pelapor: pemilik angkatan, satu-satunya yang boleh mengubahnya */
  entity_id: number;
  /**
   * false = angkatan entity lain yang terlihat karena karyawan akun ikut:
   * hanya lihat, peserta & total sudah dibatasi ke karyawan akun
   */
  can_edit: boolean;
  /** Hanya di detail, untuk akun bukan pemilik: boleh menambah/mengeluarkan karyawannya sendiri */
  can_manage_own_participants?: boolean;
  /** Hanya di detail, untuk pemilik: entity lain yang diberi akses */
  shares?: ReportShareResource[];
  entity?: { id: number; code: string; name: string } | null;
  /** Hanya ikut di GET /program-batches/{id} */
  vendor?: { id: number; name: string } | null;
  /** Versi angkatan; dikirim balik saat simpan form, backend menolak 409 bila sudah diubah orang lain */
  updated_at: string | null;
  pre_learning_start: string | null;
  pre_learning_end: string | null;
  offline_class_start: string | null;
  offline_class_end: string | null;
  project_assignment_start: string | null;
  project_assignment_end: string | null;
  /** Tanggal libur "YYYY-MM-DD" di dalam ketiga tahap, terurut; selalu array */
  holiday_dates: string[];
  /** Hari kalender tiap tahap dikurangi liburnya; null = tahap belum dijadwalkan */
  effective_days: {
    pre_learning: number | null;
    offline_class: number | null;
    project_assignment: number | null;
  };
  /**
   * Durasi tiap tahap: jam/hari per jenis pembelajaran (hanya jenis yang
   * berlaku di tahap itu) dan total jam per peserta (jam/hari x hari efektif).
   * `total` null = tahap belum dijadwalkan atau durasinya belum diisi.
   */
  learning_hours: {
    pre_learning: { per_day: { formal: number | null }; total: number | null };
    offline_class: {
      per_day: { experiential: number | null; social: number | null; formal: number | null };
      total: number | null;
    };
    project_assignment: { per_day: { experiential: number | null }; total: number | null };
  };
  /** Total jam per peserta di ketiga tahap */
  total_learning_hours: number;
  /** Awal tahap pertama s/d akhir tahap terakhir */
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  /** Biaya per peserta; null kalau belum diisi */
  cost_amount: number | null;
  /** Biaya layanan opsional, selalu sekali per angkatan */
  service_fee: number | null;
  participants_count: number;
  /** biaya per peserta x jumlah peserta + biaya layanan */
  total_cost: number;
  /** Hanya ikut di GET /program-batches/{id} */
  participants?: ProgramBatchParticipantResource[];
}

/**
 * app/Enums/ProgramBatchSector.php — daftar nilai yang sah beserta labelnya
 * ditetapkan di sini, dan dipakai form maupun filter tabel.
 */
export type ProgramBatchSector =
  | "tanaman"
  | "tanaman_karet"
  | "tanaman_kelapa_sawit"
  | "teknik_pengolahan"
  | "teknik_pengolahan_karet"
  | "teknik_pengolahan_kelapa_sawit"
  | "keuangan_akuntansi"
  | "pendukung_bisnis";

export const PROGRAM_BATCH_SECTOR_LABEL: Record<ProgramBatchSector, string> = {
  tanaman: "Tanaman",
  tanaman_karet: "Tanaman Karet",
  tanaman_kelapa_sawit: "Tanaman Kelapa Sawit",
  teknik_pengolahan: "Teknik & Pengolahan",
  teknik_pengolahan_karet: "Teknik & Pengolahan Karet",
  teknik_pengolahan_kelapa_sawit: "Teknik & Pengolahan Kelapa Sawit",
  keuangan_akuntansi: "Keuangan & Akuntansi",
  pendukung_bisnis: "Pendukung Bisnis",
};

/**
 * app/Http/Requests/ProgramBatch/StoreProgramBatchRequest.php
 *
 * `participants` dikirim utuh sebagai daftar akhir — backend menyamakan
 * peserta angkatan dengan daftar ini, bukan menambahkannya.
 */
export interface ProgramBatchPayload {
  development_program_id: number;
  batch_number: number;
  sector: ProgramBatchSector | null;
  /** Penyelenggara; boleh kosong */
  vendor_id: number | null;
  /** Entity Pelapor; hanya dipakai backend untuk admin */
  entity_id?: number;
  location: string | null;
  pre_learning_start: string | null;
  pre_learning_end: string | null;
  /** Durasi jam/hari; wajib kalau tahapnya dijadwalkan */
  pre_learning_formal_hours: number | null;
  offline_class_start: string | null;
  offline_class_end: string | null;
  offline_class_experiential_hours: number | null;
  offline_class_social_hours: number | null;
  offline_class_formal_hours: number | null;
  project_assignment_start: string | null;
  project_assignment_end: string | null;
  project_assignment_experiential_hours: number | null;
  /** Harus berada di dalam salah satu tahap; tiap tahap minimal 1 hari efektif */
  holiday_dates: string[];
  /** Biaya per peserta */
  cost_amount: number | null;
  service_fee: number | null;
  participants: ProgramBatchParticipantPayload[];
  /** Entity lain yang diberi akses; tidak dikirim = akses lama tetap */
  shares?: ReportSharePayload[];
}

/** GET /program-batches/summary — angka kartu ringkasan */
export interface ProgramBatchSummary {
  batches_count: number;
  /** Keikutsertaan: peserta yang ikut beberapa angkatan terhitung berkali-kali */
  participants_count: number;
  /** Peserta unik per NIK */
  unique_participants_count: number;
  total_cost: number;
}

/** GET /program-batches/next-number */
export interface ProgramBatchNextNumber {
  /** null = program/bidang ini belum punya angkatan */
  last_batch_number: number | null;
  next_batch_number: number;
}

/** GET /program-batches/options */
export interface ProgramBatchOptions {
  locations: string[];
  years: number[];
}
