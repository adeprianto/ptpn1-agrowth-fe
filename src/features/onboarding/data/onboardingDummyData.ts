import type {
  BatchStatus,
  CklCostPayload,
  Gender,
  OnboardingField,
  OnboardingPhase,
  PlacementSequence,
  RecruitmentSource,
  BatchPhase,
  Religion,
  Strata,
} from "../types/onboarding";
import { ENTITIES } from "./onboardingMasterDummy";

export interface DummyBatchRow {
  id: number;
  name: string;
  status: BatchStatus;
  phases: {
    phase: BatchPhase;
    start_date: string | null;
    end_date: string | null;
  }[];
}

export interface DummyPlacementRow {
  phase: OnboardingPhase;
  sequence: PlacementSequence;
  entity_id: number | null;
  entity_operational_id: number | null;
  /** Tanggal pindah; hanya untuk sequence 2 */
  moved_at: string | null;
}

export interface DummyParticipantRow {
  id: number;
  batch_id: number;
  employee_id: number | null;
  nik_sap: string;
  nik: string;
  nama_lengkap: string;
  jenis_kelamin: Gender;
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: Religion;
  strata: Strata;
  jurusan: string | null;
  universitas: string | null;
  previous_field: OnboardingField | null;
  current_field: OnboardingField | null;
  previous_position_title_id: number | null;
  recruitment_source: RecruitmentSource;
  recruitment_origin: string | null;
  ktp_address: string;
  domicile_address: string;
  phone: string;
  placements: DummyPlacementRow[];
}

const p = (
  phase: OnboardingPhase,
  entityId: number | null,
  sequence: PlacementSequence = 1,
): DummyPlacementRow => ({
  phase,
  sequence,
  moved_at: null,
  entity_id: entityId,
  entity_operational_id:
    entityId === null
      ? null
      : (ENTITIES.find((e) => e.id === entityId)?.operationals[0]?.id ?? null),
});

export const BATCH_ROWS: DummyBatchRow[] = [
  {
    id: 1,
    name: "CKP 2025-2026 Batch 1",
    status: "berjalan",
    phases: [
      {
        phase: "corporate_knowledge_learning",
        start_date: "2025-12-01",
        end_date: "2025-12-30",
      },
      {
        phase: "field_learning",
        start_date: "2026-01-05",
        end_date: "2026-02-27",
      },
      {
        phase: "project_assignment",
        start_date: "2026-03-02",
        end_date: "2026-05-29",
      },
      { phase: "ojt", start_date: "2026-06-01", end_date: "2026-08-28" },
      {
        phase: "appointment",
        start_date: "2026-09-01",
        end_date: "2026-09-30",
      },
      {
        phase: "realization",
        start_date: "2026-10-01",
        end_date: "2026-12-31",
      },
    ],
  },
  {
    id: 2,
    name: "CKP 2026-2027 Batch 1",
    status: "draft",
    phases: [
      {
        phase: "corporate_knowledge_learning",
        start_date: "2026-11-16",
        end_date: "2026-11-27",
      },
      {
        phase: "field_learning",
        start_date: "2026-12-01",
        end_date: "2027-01-29",
      },
      {
        phase: "project_assignment",
        start_date: "2027-02-01",
        end_date: "2027-04-30",
      },
      { phase: "ojt", start_date: null, end_date: null },
      { phase: "appointment", start_date: null, end_date: null },
      { phase: "realization", start_date: null, end_date: null },
    ],
  },
  {
    id: 3,
    name: "CKP 2024-2025 Batch 1",
    status: "selesai",
    phases: [
      {
        phase: "corporate_knowledge_learning",
        start_date: "2024-08-05",
        end_date: "2024-08-30",
      },
      {
        phase: "field_learning",
        start_date: "2024-09-02",
        end_date: "2024-10-31",
      },
      {
        phase: "project_assignment",
        start_date: "2024-11-04",
        end_date: "2025-01-31",
      },
      { phase: "ojt", start_date: "2025-02-03", end_date: "2025-04-30" },
      {
        phase: "appointment",
        start_date: "2025-05-02",
        end_date: "2025-05-30",
      },
      {
        phase: "realization",
        start_date: "2025-06-02",
        end_date: "2025-08-29",
      },
    ],
  },
];

export const PARTICIPANT_ROWS: DummyParticipantRow[] = [
  // ---------- Batch 1 ----------
  {
    // Internal, FL dipindah, realisasi BEDA dari pengangkatan
    id: 1,
    batch_id: 1,
    employee_id: 4821,
    nik_sap: "10234567",
    nik: "3201011405010001",
    nama_lengkap: "Budi Santoso",
    jenis_kelamin: "L",
    tempat_lahir: "Bogor",
    tanggal_lahir: "2001-05-14",
    agama: "islam",
    strata: "s1",
    jurusan: "Agroteknologi",
    universitas: "Universitas Brawijaya",
    previous_field: "tanaman",
    current_field: "tanaman",
    previous_position_title_id: 210,
    recruitment_source: "internal",
    recruitment_origin: null,
    ktp_address: "Jl. Pajajaran No. 12, Bogor",
    domicile_address: "Mess Karyawan Malabar, Pangalengan",
    phone: "081234567890",
    placements: [
      p("previous", 31),
      p("field_learning", 58),
      p("field_learning", 61, 2),
      p("project_assignment", 70),
      p("ojt", 58),
      p("appointment", 70),
      p("realization", 58),
    ],
  },
  {
    id: 2,
    batch_id: 1,
    employee_id: 5102,
    nik_sap: "10251102",
    nik: "1271016208000002",
    nama_lengkap: "Siti Rahmawati",
    jenis_kelamin: "P",
    tempat_lahir: "Medan",
    tanggal_lahir: "2000-08-22",
    agama: "islam",
    strata: "s1",
    jurusan: "Agribisnis",
    universitas: "Universitas Sumatera Utara",
    previous_field: "tanaman",
    current_field: "tanaman",
    previous_position_title_id: 211,
    recruitment_source: "internal",
    recruitment_origin: null,
    ktp_address: "Jl. Gatot Subroto No. 45, Medan",
    domicile_address: "Mess Kebun Sawit Seberang, Langkat",
    phone: "082167543210",
    placements: [
      p("previous", 32),
      p("field_learning", 31),
      p("project_assignment", 32),
      p("ojt", 31),
      p("ojt", 32, 2),
      p("appointment", 32),
      p("realization", 32),
    ],
  },
  {
    // Eksternal, PA dipindah
    id: 3,
    batch_id: 1,
    employee_id: null,
    nik_sap: "10280003",
    nik: "3273010303020003",
    nama_lengkap: "Andi Pratama",
    jenis_kelamin: "L",
    tempat_lahir: "Bandung",
    tanggal_lahir: "2002-03-03",
    agama: "kristen",
    strata: "s1",
    jurusan: "Teknik Mesin",
    universitas: "Institut Teknologi Bandung",
    previous_field: null,
    current_field: "teknik",
    previous_position_title_id: null,
    recruitment_source: "eksternal",
    recruitment_origin: "Rekrutmen Kampus ITB",
    ktp_address: "Jl. Dago No. 88, Bandung",
    domicile_address: "Mess Kebun Blawan, Bondowoso",
    phone: "085712345678",
    placements: [
      p("field_learning", 80),
      p("project_assignment", 81),
      p("project_assignment", 80, 2),
      p("ojt", 80),
      p("appointment", 81),
      p("realization", 81),
    ],
  },
  {
    // Eksternal, belum realisasi (4/5)
    id: 4,
    batch_id: 1,
    employee_id: null,
    nik_sap: "10280004",
    nik: "3578014611010004",
    nama_lengkap: "Dewi Lestari",
    jenis_kelamin: "P",
    tempat_lahir: "Surabaya",
    tanggal_lahir: "2001-11-06",
    agama: "islam",
    strata: "s1",
    jurusan: "Akuntansi",
    universitas: "Universitas Airlangga",
    previous_field: null,
    current_field: "keuangan",
    previous_position_title_id: null,
    recruitment_source: "eksternal",
    recruitment_origin: "Job Fair BUMN 2025",
    ktp_address: "Jl. Darmo No. 21, Surabaya",
    domicile_address: "Mess Kebun Rancabali, Ciwidey",
    phone: "081398765432",
    placements: [
      p("field_learning", 62),
      p("project_assignment", 58),
      p("ojt", 62),
      p("appointment", 62),
    ],
  },
  {
    // Internal tanpa pegawai terdaftar (employee_id null), realisasi BEDA
    id: 5,
    batch_id: 1,
    employee_id: null,
    nik_sap: "10265005",
    nik: "1871010907990005",
    nama_lengkap: "Rizky Hidayat",
    jenis_kelamin: "L",
    tempat_lahir: "Bandar Lampung",
    tanggal_lahir: "1999-07-09",
    agama: "islam",
    strata: "d4",
    jurusan: "Teknik Listrik",
    universitas: "Politeknik Negeri Lampung",
    previous_field: "teknik",
    current_field: "teknik",
    previous_position_title_id: 214,
    recruitment_source: "internal",
    recruitment_origin: null,
    ktp_address: "Jl. Teuku Umar No. 7, Bandar Lampung",
    domicile_address: "Mess Kebun Luwu I, Luwu Timur",
    phone: "081377001122",
    placements: [
      p("previous", 90),
      p("field_learning", 90),
      p("project_assignment", 91),
      p("ojt", 90),
      p("appointment", 91),
      p("realization", 95),
    ],
  },
  {
    id: 6,
    batch_id: 1,
    employee_id: null,
    nik_sap: "10280006",
    nik: "7371015504020006",
    nama_lengkap: "Nur Aisyah",
    jenis_kelamin: "P",
    tempat_lahir: "Makassar",
    tanggal_lahir: "2002-04-15",
    agama: "islam",
    strata: "s1",
    jurusan: "Teknologi Pertanian",
    universitas: "Universitas Hasanuddin",
    previous_field: null,
    current_field: "pengolahan",
    previous_position_title_id: null,
    recruitment_source: "eksternal",
    recruitment_origin: "Rekrutmen Kampus UNHAS",
    ktp_address: "Jl. Perintis Kemerdekaan No. 10, Makassar",
    domicile_address: "Mess PKS Luwu, Luwu Timur",
    phone: "085255667788",
    placements: [
      p("field_learning", 95),
      p("project_assignment", 95),
      p("ojt", 95),
      p("appointment", 95),
    ],
  },
  {
    id: 7,
    batch_id: 1,
    employee_id: 6033,
    nik_sap: "10260033",
    nik: "3374010311990007",
    nama_lengkap: "Fajar Nugroho",
    jenis_kelamin: "L",
    tempat_lahir: "Semarang",
    tanggal_lahir: "1999-11-03",
    agama: "katolik",
    strata: "s1",
    jurusan: "Teknik Kimia",
    universitas: "Universitas Diponegoro",
    previous_field: "pengolahan",
    current_field: "pengolahan",
    previous_position_title_id: 212,
    recruitment_source: "internal",
    recruitment_origin: null,
    ktp_address: "Jl. Pandanaran No. 5, Semarang",
    domicile_address: "Mess Kebun Getas, Salatiga",
    phone: "081325556677",
    placements: [
      p("previous", 70),
      p("field_learning", 70),
      p("project_assignment", 71),
      p("ojt", 70),
      p("appointment", 71),
      p("realization", 71),
    ],
  },
  {
    // PA entity_id null (unit tidak cocok saat import), realisasi BEDA
    id: 8,
    batch_id: 1,
    employee_id: null,
    nik_sap: "10280008",
    nik: "3201016712020008",
    nama_lengkap: "Putri Ayu",
    jenis_kelamin: "P",
    tempat_lahir: "Sukabumi",
    tanggal_lahir: "2002-12-27",
    agama: "islam",
    strata: "s1",
    jurusan: "Psikologi",
    universitas: "Universitas Padjadjaran",
    previous_field: null,
    current_field: "sdm_umum",
    previous_position_title_id: null,
    recruitment_source: "eksternal",
    recruitment_origin: "Rekrutmen Terbuka 2025",
    ktp_address: "Jl. Siliwangi No. 3, Sukabumi",
    domicile_address: "Mess Kebun Gedeh, Cianjur",
    phone: "089612340987",
    placements: [
      p("field_learning", 58),
      p("project_assignment", null),
      p("ojt", 61),
      p("appointment", 61),
      p("realization", 62),
    ],
  },

  // ---------- Batch 3 (selesai) ----------
  {
    id: 9,
    batch_id: 3,
    employee_id: 3011,
    nik_sap: "10230011",
    nik: "3509011702980009",
    nama_lengkap: "Hendra Saputra",
    jenis_kelamin: "L",
    tempat_lahir: "Jember",
    tanggal_lahir: "1998-02-17",
    agama: "islam",
    strata: "s1",
    jurusan: "Agronomi",
    universitas: "Universitas Jember",
    previous_field: "tanaman",
    current_field: "tanaman",
    previous_position_title_id: 211,
    recruitment_source: "internal",
    recruitment_origin: null,
    ktp_address: "Jl. Kalimantan No. 37, Jember",
    domicile_address: "Mess Kebun Kertowono, Lumajang",
    phone: "081233344455",
    placements: [
      p("previous", 81),
      p("field_learning", 81),
      p("project_assignment", 80),
      p("ojt", 81),
      p("appointment", 81),
      p("realization", 81),
    ],
  },
  {
    id: 10,
    batch_id: 3,
    employee_id: null,
    nik_sap: "10250010",
    nik: "3509014409990010",
    nama_lengkap: "Maya Sari",
    jenis_kelamin: "P",
    tempat_lahir: "Banyuwangi",
    tanggal_lahir: "1999-09-04",
    agama: "hindu",
    strata: "s2",
    jurusan: "Manajemen Keuangan",
    universitas: "Universitas Jember",
    previous_field: null,
    current_field: "keuangan",
    previous_position_title_id: null,
    recruitment_source: "eksternal",
    recruitment_origin: "Universitas Jember",
    ktp_address: "Jl. Ahmad Yani No. 9, Banyuwangi",
    domicile_address: "Mess Kebun Blawan, Bondowoso",
    phone: "082140506070",
    placements: [
      p("field_learning", 80),
      p("project_assignment", 81),
      p("ojt", 80),
      p("appointment", 81),
      p("realization", 80),
    ],
  },
];

// ---------- Batch 1, tambahan supaya tabel & grafik terlihat penuh ----------
// Ditulis ringkas lewat `ckp()`; isian yang tidak penting untuk tampilan
// (alamat, NIK KTP) dibentuk dari nomor urut.

interface CkpSeed {
  id: number;
  nama: string;
  jk: Gender;
  lahir: [tempat: string, tanggal: string];
  pendidikan: [Strata, jurusan: string, universitas: string];
  bidang: OnboardingField;
  /** internal: [entity asal, jabatan sebelumnya, bidang sebelumnya]; eksternal: asal rekrutmen */
  asal: [number, number, OnboardingField] | string;
  agama?: Religion;
  employeeId?: number | null;
  /** urutan entity per tahap; null = belum diisi. [awal, dipindah ke] untuk FL/PA/OJT */
  tahap: {
    fl?: [number, number?];
    pa?: [number, number?];
    ojt?: [number, number?];
    angkat?: number;
    realisasi?: number;
  };
}

function ckp(seed: CkpSeed): DummyParticipantRow {
  const internal = typeof seed.asal !== "string";
  const n = String(seed.id).padStart(4, "0");
  const t = seed.tahap;
  const placements: DummyPlacementRow[] = [];
  if (internal) placements.push(p("previous", (seed.asal as [number, number, OnboardingField])[0]));
  if (t.fl) {
    placements.push(p("field_learning", t.fl[0]));
    if (t.fl[1]) placements.push(p("field_learning", t.fl[1], 2));
  }
  if (t.pa) {
    placements.push(p("project_assignment", t.pa[0]));
    if (t.pa[1]) placements.push(p("project_assignment", t.pa[1], 2));
  }
  if (t.ojt) {
    placements.push(p("ojt", t.ojt[0]));
    if (t.ojt[1]) placements.push(p("ojt", t.ojt[1], 2));
  }
  if (t.angkat) placements.push(p("appointment", t.angkat));
  if (t.realisasi) placements.push(p("realization", t.realisasi));

  return {
    id: seed.id,
    batch_id: 1,
    employee_id: internal ? (seed.employeeId ?? null) : null,
    nik_sap: `1026${n}`,
    nik: `32010${seed.lahir[1].replace(/-/g, "").slice(2)}${n}`.slice(0, 16),
    nama_lengkap: seed.nama,
    jenis_kelamin: seed.jk,
    tempat_lahir: seed.lahir[0],
    tanggal_lahir: seed.lahir[1],
    agama: seed.agama ?? "islam",
    strata: seed.pendidikan[0],
    jurusan: seed.pendidikan[1],
    universitas: seed.pendidikan[2],
    previous_field: internal ? (seed.asal as [number, number, OnboardingField])[2] : null,
    current_field: seed.bidang,
    previous_position_title_id: internal ? (seed.asal as [number, number, OnboardingField])[1] : null,
    recruitment_source: internal ? "internal" : "eksternal",
    recruitment_origin: internal ? null : (seed.asal as string),
    ktp_address: `Jl. Contoh No. ${seed.id}, ${seed.lahir[0]}`,
    domicile_address: `Mess Karyawan, ${seed.lahir[0]}`,
    phone: `0812${n}${n}`.slice(0, 12),
    placements,
  };
}

PARTICIPANT_ROWS.push(
  ckp({ id: 11, nama: "Yoga Prasetyo", jk: "L", lahir: ["Yogyakarta", "2000-03-18"], pendidikan: ["s1", "Agronomi", "Universitas Gadjah Mada"], bidang: "tanaman", asal: [31, 210, "tanaman"], tahap: { fl: [31], pa: [32], ojt: [31], angkat: 32, realisasi: 32 } }),
  ckp({ id: 12, nama: "Ratna Dewi", jk: "P", lahir: ["Malang", "2001-01-25"], pendidikan: ["s1", "Akuntansi", "Universitas Brawijaya"], bidang: "keuangan", asal: "Job Fair BUMN 2025", tahap: { fl: [80], pa: [81], ojt: [80], angkat: 80 } }),
  ckp({ id: 13, nama: "Muhammad Iqbal", jk: "L", lahir: ["Makassar", "1999-12-02"], pendidikan: ["s1", "Teknik Mesin", "Universitas Hasanuddin"], bidang: "teknik", asal: [95, 214, "teknik"], tahap: { fl: [95, 91], pa: [95], ojt: [95, 91], angkat: 95, realisasi: 95 } }),
  ckp({ id: 14, nama: "Intan Permata", jk: "P", lahir: ["Bandung", "2001-06-11"], pendidikan: ["s1", "Teknologi Pangan", "Institut Pertanian Bogor"], bidang: "pengolahan", asal: "Rekrutmen Kampus IPB", agama: "kristen", tahap: { fl: [58], pa: [62], ojt: [58], angkat: 62 } }),
  ckp({ id: 15, nama: "Galih Ramadhan", jk: "L", lahir: ["Semarang", "2000-10-07"], pendidikan: ["s1", "Agroteknologi", "Universitas Diponegoro"], bidang: "tanaman", asal: [70, 211, "tanaman"], employeeId: null, tahap: { fl: [70], pa: [71, 70], ojt: [71], angkat: 71, realisasi: 70 } }),
  ckp({ id: 16, nama: "Annisa Fitri", jk: "P", lahir: ["Padang", "2000-04-29"], pendidikan: ["s1", "Psikologi", "Universitas Andalas"], bidang: "sdm_umum", asal: "Rekrutmen Terbuka 2025", tahap: { fl: [31], pa: [32], ojt: [31], angkat: 31, realisasi: 31 } }),
  ckp({ id: 17, nama: "Dimas Saputra", jk: "L", lahir: ["Jember", "1999-08-15"], pendidikan: ["d4", "Teknik Kimia", "Politeknik Negeri Malang"], bidang: "pengolahan", asal: [81, 212, "pengolahan"], tahap: { fl: [81], pa: [80], ojt: [81], angkat: 81 } }),
  ckp({ id: 18, nama: "Wulan Sari", jk: "P", lahir: ["Lampung", "2001-02-20"], pendidikan: ["s1", "Agribisnis", "Universitas Lampung"], bidang: "tanaman", asal: "Rekrutmen Kampus UNILA", tahap: { fl: [90], pa: [91], ojt: [90], angkat: 91, realisasi: 91 } }),
  ckp({ id: 19, nama: "Teguh Santoso", jk: "L", lahir: ["Surabaya", "1998-11-30"], pendidikan: ["s1", "Teknik Elektro", "Institut Teknologi Sepuluh Nopember"], bidang: "teknik", asal: [80, 214, "teknik"], tahap: { fl: [80], pa: [81], ojt: [80], angkat: 80, realisasi: 81 } }),
  ckp({ id: 20, nama: "Larasati Putri", jk: "P", lahir: ["Solo", "2000-09-09"], pendidikan: ["s2", "Manajemen", "Universitas Sebelas Maret"], bidang: "keuangan", asal: "Job Fair BUMN 2025", agama: "katolik", tahap: { fl: [62], pa: [58], ojt: [62], angkat: 58 } }),
  ckp({ id: 21, nama: "Rahmat Hidayat", jk: "L", lahir: ["Medan", "1999-05-05"], pendidikan: ["s1", "Agroteknologi", "Universitas Sumatera Utara"], bidang: "tanaman", asal: [32, 210, "tanaman"], tahap: { fl: [32], pa: [31], ojt: [32, 31], angkat: 32, realisasi: 32 } }),
  ckp({ id: 22, nama: "Sri Wahyuni", jk: "P", lahir: ["Bogor", "2001-12-14"], pendidikan: ["d3", "Administrasi Bisnis", "Politeknik Negeri Jakarta"], bidang: "sdm_umum", asal: [58, 213, "sdm_umum"], tahap: { fl: [58], pa: [61], ojt: [58] } }),
  ckp({ id: 23, nama: "Bayu Firmansyah", jk: "L", lahir: ["Palopo", "2000-07-21"], pendidikan: ["s1", "Teknik Industri", "Universitas Hasanuddin"], bidang: "teknik", asal: "Rekrutmen Kampus UNHAS", tahap: { fl: [95], pa: [95], ojt: [95], angkat: 95 } }),
  ckp({ id: 24, nama: "Citra Kirana", jk: "P", lahir: ["Pekanbaru", "2001-03-03"], pendidikan: ["s1", "Kehutanan", "Universitas Riau"], bidang: "tanaman", asal: "Rekrutmen Terbuka 2025", tahap: { fl: [91], pa: [90, 91], ojt: [91], angkat: 90, realisasi: 91 } }),
);

// ---------- Biaya CKL per batch (total untuk seluruh peserta, bukan per orang) ----------
export interface DummyCklCostRow {
  batch_id: number;
  activities: CklCostPayload["activities"];
}

export const CKL_COST_ROWS: DummyCklCostRow[] = [
  {
    batch_id: 1,
    activities: [
      {
        activity: "bela_negara_holding",
        location: "Rindam Jaya, Jakarta Timur",
        transport_cost: 154_000_000,
        lodging_cost: 66_000_000,
        activity_cost: 210_000_000,
        other_costs: [
          { name: "Seragam & atribut", amount: 16_500_000 },
          { name: "Asuransi kegiatan", amount: 4_400_000 },
        ],
      },
      {
        activity: "sub_holding",
        location: "Kantor Pusat PTPN I, Jakarta Selatan",
        transport_cost: 48_400_000,
        lodging_cost: 92_400_000,
        activity_cost: 75_000_000,
        other_costs: [{ name: "Konsumsi tambahan", amount: 8_800_000 }],
      },
    ],
  },
  {
    // Draft: lokasi sudah ditentukan, biaya baru sebagian
    batch_id: 2,
    activities: [
      {
        activity: "bela_negara_holding",
        location: "Rindam Jaya, Jakarta Timur",
        transport_cost: null,
        lodging_cost: null,
        activity_cost: 220_000_000,
        other_costs: [],
      },
      {
        activity: "sub_holding",
        location: null,
        transport_cost: null,
        lodging_cost: null,
        activity_cost: null,
        other_costs: [],
      },
    ],
  },
  {
    batch_id: 3,
    activities: [
      {
        activity: "bela_negara_holding",
        location: "Rindam I/Bukit Barisan, Pematangsiantar",
        transport_cost: 132_000_000,
        lodging_cost: 0,
        activity_cost: 186_000_000,
        other_costs: [{ name: "Seragam & atribut", amount: 15_000_000 }],
      },
      {
        activity: "sub_holding",
        location: "Kantor Pusat PTPN I, Jakarta Selatan",
        transport_cost: 41_000_000,
        lodging_cost: 80_500_000,
        activity_cost: 68_000_000,
        other_costs: [],
      },
    ],
  },
];

// Lokasi kedua ("Dipindah ke") di data contoh diberi tanggal pindah di tengah
// jadwal tahapnya, supaya tampilannya sama dengan data hasil input.
function midpoint(start: string, end: string): string {
  const a = Date.parse(`${start}T00:00:00Z`);
  const b = Date.parse(`${end}T00:00:00Z`);
  return new Date(a + Math.round((b - a) / 2 / 86_400_000) * 86_400_000).toISOString().slice(0, 10);
}

for (const row of PARTICIPANT_ROWS) {
  const batch = BATCH_ROWS.find((b) => b.id === row.batch_id);
  for (const pl of row.placements) {
    if (pl.sequence !== 2 || pl.moved_at) continue;
    const schedule = batch?.phases.find((ph) => ph.phase === pl.phase);
    if (schedule?.start_date && schedule.end_date) pl.moved_at = midpoint(schedule.start_date, schedule.end_date);
  }
}
