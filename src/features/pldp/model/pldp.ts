/**
 * Model PLDP (Plantation Leadership Development Program).
 *
 * Satu program (PLDP I–IV) punya banyak angkatan; satu angkatan berjalan
 * dalam tiga tahap (pre-learning, kelas tatap muka, project assignment) dan
 * punya banyak peserta. Peserta selalu punya NIK (no SAP), tetapi tidak semua
 * ada di data karyawan — mis. alumni angkatan lama. Peserta seperti itu
 * disimpan sebagai peserta belum terdaftar (sama dengan laporan PSDM) beserta
 * nama, jabatan, level BOD, dan entity-nya, lalu dilengkapi di halaman
 * Peserta Belum Terdaftar.
 *
 * Biaya angkatan = biaya per peserta x jumlah peserta + biaya layanan
 * opsional yang selalu sekali per angkatan. (Biaya per kegiatan dicatat di
 * laporan PSDM, bukan di PLDP.)
 *
 * Program yang dibagi per bidang (PLDP III & IV, `punyaBidang`) mewajibkan
 * bidang di setiap angkatannya; program lain tidak punya isian bidang.
 */
import type { BadgeTone } from "@/components/ui";
import { toAksesEntitas, toSharesPayload, type AksesEntitas } from "@/lib/akses-laporan";
import {
  getPlacementRegional,
  levelBodLabel,
  type Pegawai,
} from "@/features/pegawai/model/pegawai";
import {
  PROGRAM_BATCH_SECTOR_LABEL,
  type DevelopmentProgramResource,
  type ProgramBatchParticipantPayload,
  type ProgramBatchParticipantResource,
  type ProgramBatchPayload,
  type ProgramBatchResource,
  type ProgramBatchSector,
} from "@/types/api/development-program";

export type BidangPldp = ProgramBatchSector;

export const BIDANG_LABEL = PROGRAM_BATCH_SECTOR_LABEL;

/** Pilihan bidang untuk dropdown form dan checklist filter tabel. */
export const BIDANG_OPTIONS = (Object.keys(BIDANG_LABEL) as BidangPldp[]).map((value) => ({
  value,
  label: BIDANG_LABEL[value],
}));

export interface ProgramPldp {
  id: string;
  nama: string;
  /** mis. "PLDP I"; jatuh ke nama lengkap kalau kodenya kosong */
  kode: string;
  /** true = angkatannya dibagi per bidang (PLDP III & IV), bidang wajib diisi */
  punyaBidang: boolean;
  jumlahAngkatan: number;
  jumlahPeserta: number;
  totalBiaya: number;
}

/** Jenis pembelajaran untuk durasi pelatihan, sama dengan laporan PSDM. */
export type JenisPembelajaran = "experiential" | "social" | "formal";

export const JENIS_PEMBELAJARAN: Record<JenisPembelajaran, { label: string; hint: string }> = {
  experiential: {
    label: "Experiential Learning",
    hint: "On the job, praktek langsung, action learning.",
  },
  social: { label: "Social Learning", hint: "Mentoring, diskusi kelompok, peer review." },
  formal: { label: "Formal Learning", hint: "Presentasi materi, workshop kurikulum, tes." },
};

export interface DurasiTahap {
  jenis: JenisPembelajaran;
  /** null = belum diisi (data lama) */
  jamPerHari: number | null;
}

export interface TahapPldp {
  label: string;
  mulai: string | null;
  selesai: string | null;
  /** Hari kalender dikurangi libur di tahap ini; null = belum dijadwalkan */
  hariEfektif: number | null;
  /** Hanya jenis pembelajaran yang berlaku di tahap ini */
  durasi: DurasiTahap[];
  /** Jam/hari x hari efektif per peserta; null = belum dijadwalkan / durasi belum diisi */
  totalJam: number | null;
}

export interface AngkatanPldp {
  id: string;
  programId: string;
  programKode: string;
  programNama: string;
  nomor: number | null;
  /** mis. "Angkatan 12" */
  label: string;
  /** null = program tanpa pembagian bidang (PLDP I & II) */
  bidang: BidangPldp | null;
  /** Label bidang, atau "-" kalau tanpa bidang */
  bidangLabel: string;
  lokasi: string | null;
  /** null = tanpa penyelenggara */
  penyelenggaraId: string | null;
  penyelenggara: string | null;
  /** Pemilik angkatan */
  entityPelaporId: string;
  entityPelapor: string | null;
  /** false = angkatan entity lain, terlihat karena karyawan akun ikut (hanya lihat) */
  bisaDiubah: boolean;
  mulai: string | null;
  selesai: string | null;
  tahap: TahapPldp[];
  /** Total jam per peserta di ketiga tahap */
  totalJam: number;
  /** Tanggal libur di dalam ketiga tahap, terurut */
  tanggalLibur: string[];
  kelasMulai: string | null;
  kelasSelesai: string | null;
  /** Biaya per peserta; null = belum diisi */
  nominalBiaya: number | null;
  biayaLayanan: number | null;
  jumlahPeserta: number;
  totalBiaya: number;
}

/** Data peserta yang belum ada di data karyawan; ikut dikirim saat angkatan disimpan. */
export interface DataBelumTerdaftar {
  /** null = belum tersimpan (baru ditambahkan di form ini) */
  id: string | null;
  nama: string | null;
  jabatan: string | null;
  /** BOD, BOD-1..BOD-6, BOC */
  levelBod: string | null;
  entityId: number | null;
}

export interface PesertaPldp {
  /** No SAP */
  nik: string;
  /** null kalau NIK-nya tidak ada di data karyawan */
  pegawaiId: string | null;
  /** Diisi untuk peserta yang belum ada di data karyawan */
  belumTerdaftar: DataBelumTerdaftar | null;
  nama: string | null;
  jabatan: string | null;
  levelBod: string;
  regional: string;
  unit: string;
}

/** Nama, level BOD, dan entity sudah diisi? (sama dengan status "Lengkap" di backend) */
export function dataLengkap(data: DataBelumTerdaftar): boolean {
  return Boolean(data.nama && data.levelBod && data.entityId !== null);
}

export interface AngkatanPldpDetail extends AngkatanPldp {
  peserta: PesertaPldp[];
  /** Hanya untuk pemilik: entity lain yang diberi akses */
  akses: AksesEntitas[];
  /** Bukan pemilik tetapi boleh menambah/mengeluarkan karyawannya sendiri */
  bisaAturKaryawan: boolean;
  /** updated_at saat dimuat; dikirim balik saat menyimpan perubahan */
  versi: string | null;
}

/** Warna badge per program, berurutan sesuai id program. */
const PROGRAM_TONES: BadgeTone[] = ["emerald", "blue", "violet", "amber", "rose", "slate"];

export function programTone(programId: string): BadgeTone {
  return PROGRAM_TONES[(Number(programId) - 1) % PROGRAM_TONES.length] ?? "slate";
}

/** Ada biaya yang tercatat sama sekali? Kalau tidak, total ditampilkan "-". */
export function punyaBiaya(angkatan: Pick<AngkatanPldp, "nominalBiaya" | "biayaLayanan">): boolean {
  return angkatan.nominalBiaya !== null || angkatan.biayaLayanan !== null;
}

/** Rumus sama dengan ProgramBatches::totalCost() di backend. */
export function hitungTotalBiaya(
  biayaPerPeserta: number,
  biayaLayanan: number,
  jumlahPeserta: number,
): number {
  return biayaPerPeserta * jumlahPeserta + biayaLayanan;
}

export function toProgram(resource: DevelopmentProgramResource): ProgramPldp {
  return {
    id: String(resource.id),
    nama: resource.name,
    kode: resource.code ?? resource.name,
    punyaBidang: resource.has_sectors,
    jumlahAngkatan: resource.batches_count,
    jumlahPeserta: resource.participants_count,
    totalBiaya: resource.total_cost,
  };
}

/** `per_day` dari backend -> daftar durasi, urutannya mengikuti backend. */
function toDurasi(perDay: Partial<Record<JenisPembelajaran, number | null>>): DurasiTahap[] {
  return (Object.keys(perDay) as JenisPembelajaran[]).map((jenis) => ({
    jenis,
    jamPerHari: perDay[jenis] ?? null,
  }));
}

export function toAngkatan(resource: ProgramBatchResource): AngkatanPldp {
  const jam = resource.learning_hours;

  return {
    id: String(resource.id),
    programId: String(resource.development_program_id),
    programKode: resource.program.code ?? resource.program.name,
    programNama: resource.program.name,
    nomor: resource.batch_number,
    label: resource.batch_number === null ? "Angkatan -" : `Angkatan ${resource.batch_number}`,
    bidang: resource.sector,
    bidangLabel: resource.sector ? BIDANG_LABEL[resource.sector] : "-",
    lokasi: resource.location,
    penyelenggaraId: resource.vendor_id === null ? null : String(resource.vendor_id),
    penyelenggara: resource.vendor?.name ?? null,
    entityPelaporId: String(resource.entity_id),
    entityPelapor: resource.entity?.name ?? null,
    bisaDiubah: resource.can_edit,
    mulai: resource.start_date,
    selesai: resource.end_date,
    tahap: [
      {
        label: "Pre-Learning",
        mulai: resource.pre_learning_start,
        selesai: resource.pre_learning_end,
        hariEfektif: resource.effective_days.pre_learning,
        durasi: toDurasi(jam.pre_learning.per_day),
        totalJam: jam.pre_learning.total,
      },
      {
        label: "Kelas Tatap Muka",
        mulai: resource.offline_class_start,
        selesai: resource.offline_class_end,
        hariEfektif: resource.effective_days.offline_class,
        durasi: toDurasi(jam.offline_class.per_day),
        totalJam: jam.offline_class.total,
      },
      {
        label: "Project Assignment",
        mulai: resource.project_assignment_start,
        selesai: resource.project_assignment_end,
        hariEfektif: resource.effective_days.project_assignment,
        durasi: toDurasi(jam.project_assignment.per_day),
        totalJam: jam.project_assignment.total,
      },
    ],
    totalJam: resource.total_learning_hours,
    tanggalLibur: resource.holiday_dates ?? [],
    kelasMulai: resource.offline_class_start,
    kelasSelesai: resource.offline_class_end,
    nominalBiaya: resource.cost_amount,
    biayaLayanan: resource.service_fee,
    jumlahPeserta: resource.participants_count,
    totalBiaya: resource.total_cost,
  };
}

function toPeserta(resource: ProgramBatchParticipantResource): PesertaPldp {
  const employee = resource.employee;
  const belum = resource.unregistered_participant;

  if (!employee && belum) {
    return {
      nik: resource.employee_nik,
      pegawaiId: null,
      belumTerdaftar: {
        id: String(belum.id),
        nama: belum.name,
        jabatan: belum.position,
        levelBod: belum.level_bod,
        entityId: belum.entity_id,
      },
      nama: belum.name,
      jabatan: belum.position,
      levelBod: belum.level_bod ?? "-",
      regional: getPlacementRegional(belum.entity),
      unit: belum.entity?.name ?? "-",
    };
  }

  return {
    nik: resource.employee_nik,
    pegawaiId: employee ? String(employee.id) : null,
    belumTerdaftar: null,
    nama: employee?.name ?? null,
    jabatan: employee?.jabatan?.name ?? null,
    levelBod: levelBodLabel(employee?.jabatan?.level_bod ?? null),
    regional: getPlacementRegional(employee?.entity),
    unit: employee?.entity?.name ?? "-",
  };
}

/** Karyawan yang baru dicentang / diimpor -> peserta. */
export function participantFromEmployee(pegawai: Pegawai): PesertaPldp {
  return {
    nik: pegawai.nik,
    pegawaiId: pegawai.id,
    belumTerdaftar: null,
    nama: pegawai.nama,
    jabatan: pegawai.jabatan,
    levelBod: levelBodLabel(pegawai.levelBod),
    regional: pegawai.regional,
    unit: pegawai.penempatanNama,
  };
}

/**
 * Peserta yang no SAP-nya belum ada di data karyawan (dari Excel atau isian
 * manual). `entityNama` hanya untuk tampilan; pilihan entity-nya Head Office
 * atau Regional, jadi sekaligus menjadi regionalnya.
 */
export function participantBelumTerdaftar(
  sap: string,
  data: Omit<DataBelumTerdaftar, "id">,
  entityNama: string | null,
): PesertaPldp {
  return {
    nik: sap,
    pegawaiId: null,
    belumTerdaftar: { id: null, ...data },
    nama: data.nama,
    jabatan: data.jabatan,
    levelBod: data.levelBod ?? "-",
    regional: entityNama ?? "-",
    unit: entityNama ?? "-",
  };
}

function toParticipantPayload(peserta: PesertaPldp): ProgramBatchParticipantPayload {
  const data = peserta.belumTerdaftar;
  if (!data) return { sap: peserta.nik };

  return {
    sap: peserta.nik,
    name: data.nama,
    position: data.jabatan,
    level_bod: data.levelBod,
    entity_id: data.entityId,
  };
}

export function toAngkatanDetail(resource: ProgramBatchResource): AngkatanPldpDetail {
  return {
    ...toAngkatan(resource),
    peserta: (resource.participants ?? []).map(toPeserta),
    akses: toAksesEntitas(resource.shares),
    bisaAturKaryawan: resource.can_manage_own_participants ?? false,
    versi: resource.updated_at ?? null,
  };
}

/* -------------------------------------------------------------------------- */
/* Form tambah/ubah angkatan                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Isian form angkatan. Angka disimpan sebagai teks supaya kotak kosong bisa
 * dibedakan dari angka 0; tanggal berformat "YYYY-MM-DD" atau kosong.
 */
export interface AngkatanFormValues {
  programId: string;
  nomor: string;
  /** "" = belum dipilih; hanya diisi untuk program yang dibagi per bidang */
  bidang: BidangPldp | "";
  /** id vendor; "" = tanpa penyelenggara (boleh) */
  penyelenggaraId: string;
  /** Id Entity Pelapor (hanya dipilih admin); "" = entity akun sendiri */
  entityPelapor: string;
  lokasi: string;
  preMulai: string;
  preSelesai: string;
  kelasMulai: string;
  kelasSelesai: string;
  projectMulai: string;
  projectSelesai: string;
  /** Durasi jam/hari: Pre-Learning hanya formal */
  preFormal: string;
  /** Kelas Tatap Muka: ketiga jenis pembelajaran */
  kelasExperiential: string;
  kelasSocial: string;
  kelasFormal: string;
  /** Project Assignment hanya experiential */
  projectExperiential: string;
  /** Tanggal libur di dalam ketiga tahap, terurut */
  tanggalLibur: string[];
  /** Biaya per peserta */
  nominalBiaya: string;
  /** Biaya layanan tidak selalu ada; kotaknya hanya muncul kalau dicentang */
  adaBiayaLayanan: boolean;
  biayaLayanan: string;
  peserta: PesertaPldp[];
  /** Entity lain yang diberi akses lihat / edit */
  akses: AksesEntitas[];
}

export const emptyAngkatanForm: AngkatanFormValues = {
  programId: "",
  nomor: "",
  bidang: "",
  penyelenggaraId: "",
  entityPelapor: "",
  lokasi: "",
  preMulai: "",
  preSelesai: "",
  kelasMulai: "",
  kelasSelesai: "",
  projectMulai: "",
  projectSelesai: "",
  preFormal: "",
  kelasExperiential: "",
  kelasSocial: "",
  kelasFormal: "",
  projectExperiential: "",
  tanggalLibur: [],
  nominalBiaya: "",
  adaBiayaLayanan: false,
  biayaLayanan: "",
  peserta: [],
  akses: [],
};

/** Isi form dari angkatan yang sedang diubah. */
export function toAngkatanFormValues(data: AngkatanPldpDetail): AngkatanFormValues {
  const [pre, kelas, project] = data.tahap;
  const jam = (tahap: TahapPldp, jenis: JenisPembelajaran) => {
    const nilai = tahap.durasi.find((item) => item.jenis === jenis)?.jamPerHari;
    return nilai === null || nilai === undefined ? "" : String(nilai);
  };

  return {
    programId: data.programId,
    nomor: data.nomor === null ? "" : String(data.nomor),
    bidang: data.bidang ?? "",
    penyelenggaraId: data.penyelenggaraId ?? "",
    entityPelapor: data.entityPelaporId,
    lokasi: data.lokasi ?? "",
    preMulai: pre.mulai ?? "",
    preSelesai: pre.selesai ?? "",
    kelasMulai: kelas.mulai ?? "",
    kelasSelesai: kelas.selesai ?? "",
    projectMulai: project.mulai ?? "",
    projectSelesai: project.selesai ?? "",
    preFormal: jam(pre, "formal"),
    kelasExperiential: jam(kelas, "experiential"),
    kelasSocial: jam(kelas, "social"),
    kelasFormal: jam(kelas, "formal"),
    projectExperiential: jam(project, "experiential"),
    tanggalLibur: data.tanggalLibur,
    nominalBiaya: data.nominalBiaya === null ? "" : String(data.nominalBiaya),
    adaBiayaLayanan: data.biayaLayanan !== null,
    biayaLayanan: data.biayaLayanan === null ? "" : String(data.biayaLayanan),
    peserta: data.peserta,
    akses: data.akses,
  };
}

const orNull = (value: string) => value.trim() || null;
const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));

/**
 * Isian form -> body POST/PUT /api/program-batches.
 *
 * @param punyaBidang program terpilih dibagi per bidang? Kalau tidak, bidang
 *   lama yang mungkin masih tersimpan di form tidak ikut dikirim.
 */
export function toAngkatanPayload(form: AngkatanFormValues, punyaBidang: boolean): ProgramBatchPayload {
  return {
    development_program_id: Number(form.programId),
    batch_number: Number(form.nomor),
    sector: punyaBidang ? form.bidang || null : null,
    vendor_id: numberOrNull(form.penyelenggaraId),
    // diabaikan backend untuk non-admin
    entity_id: numberOrNull(form.entityPelapor) ?? undefined,
    location: orNull(form.lokasi),
    pre_learning_start: orNull(form.preMulai),
    pre_learning_end: orNull(form.preSelesai),
    pre_learning_formal_hours: numberOrNull(form.preFormal),
    offline_class_start: orNull(form.kelasMulai),
    offline_class_end: orNull(form.kelasSelesai),
    offline_class_experiential_hours: numberOrNull(form.kelasExperiential),
    offline_class_social_hours: numberOrNull(form.kelasSocial),
    offline_class_formal_hours: numberOrNull(form.kelasFormal),
    project_assignment_start: orNull(form.projectMulai),
    project_assignment_end: orNull(form.projectSelesai),
    project_assignment_experiential_hours: numberOrNull(form.projectExperiential),
    holiday_dates: form.tanggalLibur,
    cost_amount: numberOrNull(form.nominalBiaya),
    service_fee: form.adaBiayaLayanan ? numberOrNull(form.biayaLayanan) : null,
    participants: form.peserta.map(toParticipantPayload),
    shares: toSharesPayload(form.akses),
  };
}

/* -------------------------------------------------------------------------- */
/* Jadwal                                                                      */
/* -------------------------------------------------------------------------- */

export type StatusTahap = "selesai" | "berjalan" | "akan-datang" | "belum-dijadwalkan";

export const STATUS_TAHAP: Record<StatusTahap, { label: string; tone: BadgeTone }> = {
  selesai: { label: "Selesai", tone: "emerald" },
  berjalan: { label: "Sedang Berjalan", tone: "blue" },
  "akan-datang": { label: "Akan Datang", tone: "amber" },
  "belum-dijadwalkan": { label: "Belum Dijadwalkan", tone: "slate" },
};

/** Status sebuah rentang tanggal dibandingkan hari ini (tanggal ISO "YYYY-MM-DD"). */
export function statusOf(mulai: string | null, selesai: string | null, today: string): StatusTahap {
  if (!mulai) return "belum-dijadwalkan";
  if (today < mulai) return "akan-datang";
  if (selesai && today > selesai) return "selesai";
  return "berjalan";
}
