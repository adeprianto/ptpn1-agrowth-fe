import type { Gender, IdName, OnboardingOptions } from "../types/onboarding";
import { PHASE_LABELS, SCHEDULED_PHASES } from "../utils/phase";

export const REGIONALS: IdName[] = [
  { id: 2, name: "Regional 1" },
  { id: 3, name: "Regional 2" },
  { id: 4, name: "Regional 3" },
  { id: 5, name: "Regional 5" },
  { id: 6, name: "Regional 7" },
  { id: 7, name: "Regional 8" },
];

export interface DummyEntityOperational {
  id: number;
  commodity: string;
}

export interface DummyEntity {
  id: number;
  name: string;
  regional_id: number;
  operationals: DummyEntityOperational[];
}

export const ENTITIES: DummyEntity[] = [
  {
    id: 31,
    name: "Bandar Klippa",
    regional_id: 2,
    operationals: [{ id: 90, commodity: "Sawit" }],
  },
  {
    id: 32,
    name: "Sawit Seberang",
    regional_id: 2,
    operationals: [{ id: 91, commodity: "Sawit" }],
  },
  {
    id: 58,
    name: "Malabar",
    regional_id: 3,
    operationals: [{ id: 120, commodity: "Teh" }],
  },
  {
    id: 61,
    name: "Gedeh",
    regional_id: 3,
    operationals: [{ id: 125, commodity: "Teh" }],
  },
  {
    id: 62,
    name: "Rancabali",
    regional_id: 3,
    operationals: [{ id: 126, commodity: "Teh" }],
  },
  {
    id: 70,
    name: "Kaligua",
    regional_id: 4,
    operationals: [{ id: 131, commodity: "Teh" }],
  },
  {
    id: 71,
    name: "Getas",
    regional_id: 4,
    operationals: [
      { id: 132, commodity: "Karet" },
      { id: 133, commodity: "Kopi" },
    ],
  },
  {
    id: 80,
    name: "Blawan",
    regional_id: 5,
    operationals: [{ id: 140, commodity: "Kopi" }],
  },
  {
    id: 81,
    name: "Kertowono",
    regional_id: 5,
    operationals: [{ id: 141, commodity: "Teh" }],
  },
  {
    id: 90,
    name: "Kedaton",
    regional_id: 6,
    operationals: [{ id: 150, commodity: "Karet" }],
  },
  {
    id: 91,
    name: "Bekri",
    regional_id: 6,
    operationals: [{ id: 151, commodity: "Sawit" }],
  },
  {
    id: 95,
    name: "Luwu I",
    regional_id: 7,
    operationals: [{ id: 160, commodity: "Sawit" }],
  },
];

export const POSITION_TITLES: IdName[] = [
  { id: 210, name: "Asisten Afdeling" },
  { id: 211, name: "Asisten Tanaman" },
  { id: 212, name: "Asisten Pengolahan" },
  { id: 213, name: "Staf SDM" },
  { id: 214, name: "Asisten Teknik" },
];

export interface DummyEmployee {
  id: number;
  nik_sap: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  tempat_lahir: string;
  tanggal_lahir: string;
  position_title_id: number | null;
  entity_id: number | null;
  entity_operational_id: number | null;
}

export const EMPLOYEES: DummyEmployee[] = [
  {
    id: 4821,
    nik_sap: "10234567",
    nama_lengkap: "Budi Santoso",
    jenis_kelamin: "L",
    tempat_lahir: "Bogor",
    tanggal_lahir: "2001-05-14",
    position_title_id: 210,
    entity_id: 31,
    entity_operational_id: 90,
  },
  {
    id: 5102,
    nik_sap: "10251102",
    nama_lengkap: "Siti Rahmawati",
    jenis_kelamin: "P",
    tempat_lahir: "Medan",
    tanggal_lahir: "2000-08-22",
    position_title_id: 211,
    entity_id: 32,
    entity_operational_id: 91,
  },
  {
    id: 6033,
    nik_sap: "10260033",
    nama_lengkap: "Fajar Nugroho",
    jenis_kelamin: "L",
    tempat_lahir: "Semarang",
    tanggal_lahir: "1999-11-03",
    position_title_id: 212,
    entity_id: 70,
    entity_operational_id: 131,
  },
  {
    id: 3011,
    nik_sap: "10230011",
    nama_lengkap: "Hendra Saputra",
    jenis_kelamin: "L",
    tempat_lahir: "Jember",
    tanggal_lahir: "1998-02-17",
    position_title_id: 211,
    entity_id: 81,
    entity_operational_id: 141,
  },
  {
    id: 7120,
    nik_sap: "10271120",
    nama_lengkap: "Agus Wijaya",
    jenis_kelamin: "L",
    tempat_lahir: "Bandung",
    tanggal_lahir: "2000-01-09",
    position_title_id: 213,
    entity_id: 58,
    entity_operational_id: 120,
  },
  {
    id: 7255,
    nik_sap: "10272255",
    nama_lengkap: "Lina Marlina",
    jenis_kelamin: "P",
    tempat_lahir: "Palembang",
    tanggal_lahir: "2001-07-30",
    position_title_id: 214,
    entity_id: 91,
    entity_operational_id: 151,
  },
];

export const ONBOARDING_OPTIONS: OnboardingOptions = {
  // TODO: nilai bidang & strata menunggu daftar resmi dari Excel
  fields: [
    { value: "tanaman", label: "Tanaman" },
    { value: "teknik", label: "Teknik" },
    { value: "pengolahan", label: "Pengolahan" },
    { value: "keuangan", label: "Keuangan & Akuntansi" },
    { value: "sdm_umum", label: "SDM & Umum" },
  ],
  religions: [
    { value: "islam", label: "Islam" },
    { value: "kristen", label: "Kristen" },
    { value: "katolik", label: "Katolik" },
    { value: "hindu", label: "Hindu" },
    { value: "buddha", label: "Buddha" },
    { value: "konghucu", label: "Konghucu" },
  ],
  strata: [
    { value: "d3", label: "D3" },
    { value: "d4", label: "D4" },
    { value: "s1", label: "S1" },
    { value: "s2", label: "S2" },
  ],
  recruitment_sources: [
    { value: "internal", label: "Internal" },
    { value: "eksternal", label: "Eksternal" },
  ],
  phases: SCHEDULED_PHASES.map((phase) => ({
    value: phase,
    label: PHASE_LABELS[phase],
  })),
  batch_statuses: [
    { value: "draft", label: "Draft" },
    { value: "berjalan", label: "Berjalan" },
    { value: "selesai", label: "Selesai" },
  ],
};
