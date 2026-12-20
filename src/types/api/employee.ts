import type { EntityType } from "./entity";
import type { MasterRef } from "./master-data";
import type { UnregisteredParticipantRelink } from "./unregistered-participant";

/** Penempatan pegawai: entity tempat bertugas + induknya. */
export interface EmployeeEntity {
  id: number;
  type: EntityType;
  code: string;
  name: string;
  parent: { id: number; type: EntityType; code: string; name: string } | null;
}

/** Satu baris GET /employees/reference: acuan ringkas untuk template peserta Excel. */
export interface EmployeeReferenceRow {
  nik: string;
  nama: string;
  entity_type: EntityType | null;
  entity_name: string | null;
  parent_name: string | null;
  jabatan: string | null;
  level_bod: number | null;
}

/** Baris operasional unit tempat pegawai bekerja (jenis + komoditas). */
export interface EmployeeEntityOperational {
  id: number;
  code: string;
  jenis: MasterRef | null;
  komoditas: MasterRef | null;
}

/** Jabatan pegawai (PositionTitle) seperti yang dikirim EmployeeResource. */
export interface EmployeeJabatan {
  id: number;
  code: string;
  name: string;
  /** 1-6, ditampilkan sebagai "BOD-{n}" */
  level_bod: number | null;
  job_group: MasterRef | null;
  job_function: MasterRef | null;
}

/**
 * Satu baris riwayat pelatihan (app/Services/TrainingHistory.php): laporan
 * PSDM atau angkatan PLDP. Ada di GET /employees/{id} dan
 * GET /unregistered-participants/{id}.
 */
export interface EmployeeTrainingHistory {
  /** mis. "psdm-12", "pldp-40" */
  id: string;
  sumber: "psdm" | "pldp";
  /** id laporan PSDM / id angkatan PLDP */
  sumber_id: number;
  kode: string | null;
  /** Nama program pelatihan / program PLDP */
  nama: string | null;
  /** Kategori pembiayaan (PSDM) atau "Angkatan 5 · Tanaman" (PLDP) */
  keterangan: string | null;
  /** Kode kategori RKAP laporan PSDM, untuk tautan ke halaman kategorinya */
  kategori_kode: string | null;
  penyelenggara: string | null;
  tanggal_mulai: string | null;
  tanggal_selesai: string | null;
  jam: number;
  biaya: number;
  status: "Akan Datang" | "Berjalan" | "Selesai";
}

/** Ringkasan + riwayat pelatihan satu orang. */
export interface TrainingHistoryResource {
  total_diikuti: number;
  total_jam: number;
  total_biaya: number;
  riwayat: EmployeeTrainingHistory[];
}

/** app/Http/Resources/EmployeeResource.php */
export interface EmployeeResource {
  id: number;
  nik: string;
  name: string;
  nama_lengkap: string | null;
  gelar_depan: string | null;
  gelar_belakang: string | null;
  tempat_lahir: string | null;
  /** ISO date (YYYY-MM-DD) */
  tanggal_lahir: string | null;
  usia: number | null;
  jenis_kelamin: "L" | "P" | null;
  jabatan: EmployeeJabatan | null;
  entity: EmployeeEntity | null;
  entity_operational?: EmployeeEntityOperational | null;
  komoditas?: MasterRef | null;
  status: string | null;
  penugasan: string | null;
  kso_non_kso: string | null;
  employee_group: string | null;
  employee_subgroup: string | null;
  person_grade: string | null;
  golongan_phdp: string | null;
  pendidikan: string | null;
  jurusan: string | null;
  mbt: string | null;
  tanggal_pensiun: string | null;
  tanggal_acuan_masa_kerja: string | null;
  masa_kerja_tahun: number | null;
  /** Hanya ada di GET /employees/{id} */
  pelatihan?: TrainingHistoryResource;
}

/** EmployeeController@summary */
export interface EmployeeSummary {
  total_karyawan: number;
  total_head_office: number;
  total_regional: number;
  total_unit: number;
}

/**
 * EmployeeController@filterOptions — isi checklist filter kolom.
 * Sudah di-scope backend, jadi akun Regional/Unit hanya dapat pilihan miliknya.
 */
export interface EmployeeFilterOptions {
  entities: (MasterRef & { type: EntityType })[];
  /** Regional tempat pegawai bernaung; Head Office ikut masuk di sini */
  regionals: (MasterRef & { type: EntityType })[];
  operasional: {
    /** Kunci gabungan jenis+komoditas yang dikirim balik sebagai nilai filter */
    key: string;
    jenis: MasterRef | null;
    komoditas: MasterRef | null;
  }[];
  position_titles: MasterRef[];
  job_groups: MasterRef[];
  job_functions: MasterRef[];
  level_bod: number[];
  golongan_phdp: string[];
  person_grade: string[];
}

/** Kolom yang bisa di-sort di tabel pegawai (sama dengan whitelist backend). */
export type EmployeeSortKey =
  | "nik"
  | "name"
  | "regional"
  | "entity"
  | "operasional"
  | "posisi"
  | "job_group"
  | "job_function"
  | "level"
  | "golongan_phdp"
  | "person_grade";

/** EmployeeController@formOptions — isi form tambah pegawai (sudah di-scope akun). */
export interface EmployeeFormOptions {
  entities: Array<{
    id: number;
    type: EntityType;
    code: string;
    name: string;
    parent: { id: number; code: string; name: string } | null;
    /** Komoditas/fasilitas entity; dipilih kalau lebih dari satu */
    operationals: Array<{ id: number; label: string }>;
  }>;
  /** Nilai yang sudah dipakai data SAP, per kolom */
  choices: Record<
    | "status"
    | "kso_non_kso"
    | "employee_group"
    | "employee_subgroup"
    | "person_grade"
    | "golongan_phdp"
    | "pendidikan",
    string[]
  >;
}

/** Body POST /employees; yang wajib hanya nik, name, entity_id, position_title_id */
export interface EmployeePayload {
  nik: string;
  name: string;
  jenis_kelamin: "L" | "P" | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  pendidikan: string | null;
  jurusan: string | null;
  entity_id: number;
  entity_operational_id: number | null;
  position_title_id: number;
  status: string | null;
  tanggal_acuan_masa_kerja: string | null;
  kso_non_kso: string | null;
  employee_group: string | null;
  employee_subgroup: string | null;
  person_grade: string | null;
  golongan_phdp: string | null;
  /** Peserta belum terdaftar yang didaftarkan; no SAP-nya diganti NIK ini */
  unregistered_participant_id: number | null;
}

/** Respons POST /employees */
export interface EmployeeStoreResult {
  employee: EmployeeResource;
  /** null = tidak ada peserta belum terdaftar dengan no SAP = NIK ini */
  relink: UnregisteredParticipantRelink | null;
}
