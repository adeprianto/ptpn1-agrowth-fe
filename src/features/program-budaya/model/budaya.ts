/**
 * Model Program Budaya.
 *
 * Satu program (Culture Booster, Go-Digi, ...) punya banyak kegiatan. Satu
 * kegiatan dilaporkan oleh banyak entity (Head Office / Regional): tiap
 * laporan membawa jumlah peserta, jam formal learning, dan biayanya sendiri,
 * lalu daftar karyawan pesertanya.
 *
 * Jumlah peserta adalah angka yang diinput, bukan hitungan daftar peserta —
 * daftarnya boleh diisi belakangan (dipilih manual atau diacak per level BOD).
 */
import {
  Coffee,
  Dumbbell,
  HandHeart,
  HeartPulse,
  Lightbulb,
  MonitorSmartphone,
  PiggyBank,
  Rocket,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { BadgeTone } from "@/components/ui";
import type { Pegawai } from "@/features/pegawai/model/pegawai";
import {
  CULTURE_CATEGORY_LABEL,
  type CultureActivityEntityPayload,
  type CultureActivityEntityResource,
  type CultureActivityParticipantResource,
  type CultureActivityPayload,
  type CultureActivityResource,
  type CultureCategory,
  type CultureProgramGroup,
  type CultureProgramResource,
} from "@/types/api/budaya";
import type { EntityType } from "@/types/api/entity";

export type KelompokProgram = CultureProgramGroup;
export type KategoriKegiatan = CultureCategory;

export const KATEGORI_LABEL = CULTURE_CATEGORY_LABEL;

/** Pilihan kategori untuk dropdown form dan checklist filter tabel. */
export const KATEGORI_OPTIONS = (
  Object.keys(KATEGORI_LABEL) as KategoriKegiatan[]
).map((value) => ({
  value,
  label: KATEGORI_LABEL[value],
}));

const KATEGORI_TONE: Record<KategoriKegiatan, BadgeTone> = {
  culture_mandatory: "emerald",
  culture_participatory: "blue",
  ewp_mandatory: "violet",
  ewp_participatory: "amber",
};

export function kategoriTone(kategori: KategoriKegiatan | null): BadgeTone {
  return kategori ? KATEGORI_TONE[kategori] : "slate";
}

/** Urutan dan judul kelompok program di halaman hub. */
export const KELOMPOK_PROGRAM: {
  value: KelompokProgram;
  label: string;
  desc: string;
}[] = [
  {
    value: "utama",
    label: "Program Utama",
    desc: "Lima program utama budaya perusahaan.",
  },
  {
    value: "well_being",
    label: "(EWP) Employee Well Being Program",
    desc: "Kegiatan kesejahteraan karyawan: fisik, psikologis, dan finansial.",
  },
  {
    value: "participatory",
    label: "Participatory",
    desc: "Kegiatan budaya lain di luar program utama dan well-being.",
  },
];

/* -------------------------------------------------------------------------- */
/* Program                                                                     */
/* -------------------------------------------------------------------------- */

export interface ProgramBudaya {
  id: string;
  nama: string;
  kelompok: KelompokProgram;
  kelompokLabel: string;
  /** Kegiatan yang boleh dilihat akun ini */
  jumlahKegiatan: number;
}

interface TampilanProgram {
  icon: LucideIcon;
  colorClass: string;
  tone: BadgeTone;
  desc: string;
}

/**
 * Ikon, warna, dan keterangan kartu tiap program, dicocokkan lewat nama
 * (nama program dipakai sebagai kunci juga di backend). Program baru yang
 * belum terdaftar di sini memakai tampilan kelompoknya.
 */
const TAMPILAN_PROGRAM: Record<string, TampilanProgram> = {
  "Culture Booster": {
    icon: Rocket,
    colorClass: "bg-primary-100 text-primary-700",
    tone: "emerald",
    desc: "Kegiatan Culture Booster beserta laporan tiap entity.",
  },
  "Go-Digi": {
    icon: MonitorSmartphone,
    colorClass: "bg-tertiary-100 text-tertiary-700",
    tone: "blue",
    desc: "Kegiatan Go-Digi beserta laporan tiap entity.",
  },
  Sadari: {
    icon: ShieldCheck,
    colorClass: "bg-primary-100 text-primary-700",
    tone: "violet",
    desc: "Kegiatan Sadari beserta laporan tiap entity.",
  },
  Ngopi: {
    icon: Coffee,
    colorClass: "bg-secondary-100 text-secondary-700",
    tone: "amber",
    desc: "Kegiatan Ngopi beserta laporan tiap entity.",
  },
  ICON: {
    icon: Lightbulb,
    colorClass: "bg-secondary-100 text-secondary-700",
    tone: "rose",
    desc: "Kegiatan ICON beserta laporan tiap entity.",
  },
  "Well-being Fisik": {
    icon: Dumbbell,
    colorClass: "bg-primary-100 text-primary-700",
    tone: "emerald",
    desc: "Kegiatan bertema olahraga dan kesehatan fisik.",
  },
  "Well-being Psikologis": {
    icon: HeartPulse,
    colorClass: "bg-secondary-100 text-secondary-700",
    tone: "rose",
    desc: "Kegiatan bertema kesehatan mental dan psikologis.",
  },
  "Well-being Financial": {
    icon: PiggyBank,
    colorClass: "bg-secondary-100 text-secondary-700",
    tone: "amber",
    desc: "Kegiatan bertema pengelolaan keuangan.",
  },
  Participatory: {
    icon: HandHeart,
    colorClass: "bg-tertiary-100 text-tertiary-700",
    tone: "blue",
    desc: "Kegiatan budaya lain di luar program utama dan well-being.",
  },
};

const TAMPILAN_BAWAAN: TampilanProgram = {
  icon: Sparkles,
  colorClass: "bg-slate-200 text-slate-700",
  tone: "slate",
  desc: "Kegiatan program budaya beserta laporan tiap entity.",
};

export function tampilanProgram(nama: string): TampilanProgram {
  return TAMPILAN_PROGRAM[nama] ?? TAMPILAN_BAWAAN;
}

export function toProgram(resource: CultureProgramResource): ProgramBudaya {
  return {
    id: String(resource.id),
    nama: resource.name,
    kelompok: resource.program_group.value,
    kelompokLabel: resource.program_group.label,
    jumlahKegiatan: resource.activities_count ?? 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Kegiatan, laporan entity, peserta                                           */
/* -------------------------------------------------------------------------- */

export interface PesertaBudaya {
  pegawaiId: string;
  nik: string;
  nama: string;
  /** 1–6; null = jabatan tanpa level BOD */
  levelBod: number | null;
  penempatan: string;
}

export interface LaporanEntity {
  id: string;
  entityId: string;
  entityNama: string;
  entityTipe: EntityType | null;
  linkDokumentasi: string | null;
  /** Jumlah peserta yang diinput; null = belum diisi */
  jumlahPeserta: number | null;
  jamPerHari: number | null;
  /** Jam formal learning per peserta */
  jamFormal: number | null;
  biayaPelatihan: number;
  biayaTransport: number;
  biayaAkomodasi: number;
  biayaPerdiem: number;
  /** transport + akomodasi + perdiem */
  biayaPerjalanan: number;
  totalBiaya: number;
  /** Karyawan yang sudah terdaftar sebagai peserta */
  peserta: PesertaBudaya[];
}

export interface KegiatanBudaya {
  id: string;
  programId: string;
  programNama: string;
  nama: string;
  deskripsi: string | null;
  kategori: KategoriKegiatan | null;
  kategoriLabel: string;
  penyelenggaraId: string | null;
  penyelenggara: string | null;
  mulai: string | null;
  selesai: string | null;
  /** Tanggal libur di antara mulai & selesai, terurut */
  tanggalLibur: string[];
  /** Hari kalender dikurangi libur; null = tanggalnya belum lengkap */
  hariEfektif: number | null;
  /** Nama entity yang sudah melaporkan kegiatan ini */
  entityPelapor: string[];
  /** Jumlah peserta seluruh laporan entity */
  jumlahPeserta: number;
  totalBiaya: number;
}

export interface KegiatanBudayaDetail extends KegiatanBudaya {
  laporan: LaporanEntity[];
}

function toPeserta(
  resource: CultureActivityParticipantResource,
): PesertaBudaya | null {
  const employee = resource.employee;
  if (!employee) return null;

  return {
    pegawaiId: String(employee.id),
    nik: employee.nik,
    nama: employee.name,
    levelBod: resource.level_bod,
    penempatan: employee.entity ?? "-",
  };
}

/** Karyawan yang baru dicentang / diacak -> peserta. */
export function participantFromEmployee(pegawai: Pegawai): PesertaBudaya {
  return {
    pegawaiId: pegawai.id,
    nik: pegawai.nik,
    nama: pegawai.nama,
    levelBod: pegawai.levelBod,
    penempatan: pegawai.penempatanNama,
  };
}

export function toLaporanEntity(
  resource: CultureActivityEntityResource,
): LaporanEntity {
  return {
    id: String(resource.id),
    entityId: String(resource.entity?.id ?? ""),
    entityNama: resource.entity?.name ?? "-",
    entityTipe: resource.entity?.type ?? null,
    linkDokumentasi: resource.documentation_url,
    jumlahPeserta: resource.total_participants,
    jamPerHari: resource.learning_hours_per_day,
    jamFormal: resource.formal_learning_hours,
    biayaPelatihan: resource.learning_cost,
    biayaTransport: resource.transport_cost,
    biayaAkomodasi: resource.accomodation_cost,
    biayaPerdiem: resource.perdiem_cost,
    biayaPerjalanan: resource.travel_expense_cost,
    totalBiaya: resource.total_cost,
    peserta: (resource.participants ?? [])
      .map(toPeserta)
      .filter((peserta): peserta is PesertaBudaya => peserta !== null),
  };
}

export function toKegiatan(resource: CultureActivityResource): KegiatanBudaya {
  const laporan = resource.entities ?? [];

  return {
    id: String(resource.id),
    programId: String(resource.program?.id ?? ""),
    programNama: resource.program?.name ?? "-",
    nama: resource.name,
    deskripsi: resource.description,
    kategori: resource.category.value,
    kategoriLabel: resource.category.label ?? "-",
    penyelenggaraId: resource.vendor ? String(resource.vendor.id) : null,
    penyelenggara: resource.vendor?.name ?? null,
    mulai: resource.start_date,
    selesai: resource.end_date,
    tanggalLibur: resource.holiday_dates ?? [],
    hariEfektif: resource.effective_days,
    entityPelapor: laporan.map((item) => item.entity?.name ?? "-"),
    jumlahPeserta: resource.totals?.participants ?? 0,
    totalBiaya: resource.totals?.total_cost ?? 0,
  };
}

export function toKegiatanDetail(
  resource: CultureActivityResource,
): KegiatanBudayaDetail {
  return {
    ...toKegiatan(resource),
    laporan: (resource.entities ?? []).map(toLaporanEntity),
  };
}

/** Jam belajar seluruh peserta terdaftar di satu laporan. */
export function totalJamLaporan(laporan: LaporanEntity): number {
  return (laporan.jamFormal ?? 0) * laporan.peserta.length;
}

/* -------------------------------------------------------------------------- */
/* Form kegiatan                                                               */
/* -------------------------------------------------------------------------- */

/** Isian form kegiatan; tanggal berformat "YYYY-MM-DD" atau kosong. */
export interface KegiatanFormValues {
  programId: string;
  kategori: KategoriKegiatan | "";
  nama: string;
  /** "" = tanpa penyelenggara */
  penyelenggaraId: string;
  deskripsi: string;
  mulai: string;
  selesai: string;
  tanggalLibur: string[];
}

export const emptyKegiatanForm: KegiatanFormValues = {
  programId: "",
  kategori: "",
  nama: "",
  penyelenggaraId: "",
  deskripsi: "",
  mulai: "",
  selesai: "",
  tanggalLibur: [],
};

export function toKegiatanFormValues(data: KegiatanBudaya): KegiatanFormValues {
  return {
    programId: data.programId,
    kategori: data.kategori ?? "",
    nama: data.nama,
    penyelenggaraId: data.penyelenggaraId ?? "",
    deskripsi: data.deskripsi ?? "",
    mulai: data.mulai ?? "",
    selesai: data.selesai ?? "",
    tanggalLibur: data.tanggalLibur,
  };
}

const orNull = (value: string) => value.trim() || null;
const numberOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value);

/**
 * Isian form -> body POST/PUT /api/culture-activities.
 *
 * @param hariEfektif lama kegiatan (hari kalender dikurangi libur), dikirim
 *   supaya `duration_days` di backend selalu mengikuti tanggal terbaru.
 */
export function toKegiatanPayload(
  form: KegiatanFormValues,
  hariEfektif: number,
): CultureActivityPayload {
  return {
    culture_program_id: Number(form.programId),
    vendor_id: form.penyelenggaraId ? Number(form.penyelenggaraId) : null,
    name: form.nama.trim(),
    description: orNull(form.deskripsi),
    category: form.kategori as KategoriKegiatan,
    start_date: form.mulai,
    end_date: form.selesai,
    holiday_dates: form.tanggalLibur,
    duration_days: hariEfektif,
  };
}

/* -------------------------------------------------------------------------- */
/* Form laporan entity                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Isian form laporan entity. Angka disimpan sebagai teks supaya kotak kosong
 * bisa dibedakan dari angka 0.
 */
export interface LaporanEntityFormValues {
  entityId: string;
  linkDokumentasi: string;
  jumlahPeserta: string;
  jamPerHari: string;
  jamFormal: string;
  biayaPelatihan: string;
  biayaTransport: string;
  biayaAkomodasi: string;
  biayaPerdiem: string;
}

export const emptyLaporanEntityForm: LaporanEntityFormValues = {
  entityId: "",
  linkDokumentasi: "",
  jumlahPeserta: "",
  jamPerHari: "",
  jamFormal: "",
  biayaPelatihan: "",
  biayaTransport: "",
  biayaAkomodasi: "",
  biayaPerdiem: "",
};

const text = (value: number | null) => (value === null ? "" : String(value));
/** Biaya 0 ditampilkan sebagai kotak kosong, bukan "0". */
const biayaText = (value: number) => (value === 0 ? "" : String(value));

export function toLaporanEntityFormValues(
  data: LaporanEntity,
): LaporanEntityFormValues {
  return {
    entityId: data.entityId,
    linkDokumentasi: data.linkDokumentasi ?? "",
    jumlahPeserta: text(data.jumlahPeserta),
    jamPerHari: text(data.jamPerHari),
    jamFormal: text(data.jamFormal),
    biayaPelatihan: biayaText(data.biayaPelatihan),
    biayaTransport: biayaText(data.biayaTransport),
    biayaAkomodasi: biayaText(data.biayaAkomodasi),
    biayaPerdiem: biayaText(data.biayaPerdiem),
  };
}

/** Rumus sama dengan CultureActivityEntities di backend. */
export function hitungBiayaLaporan(form: LaporanEntityFormValues) {
  const perjalanan =
    Number(form.biayaTransport || 0) +
    Number(form.biayaAkomodasi || 0) +
    Number(form.biayaPerdiem || 0);

  return { perjalanan, total: Number(form.biayaPelatihan || 0) + perjalanan };
}

/**
 * Isian form -> body POST/PUT laporan entity.
 *
 * @param baru laporan baru? `entity_id` hanya dikirim saat membuat; entity
 *   laporan yang sudah ada tidak bisa diganti.
 */
export function toLaporanEntityPayload(
  form: LaporanEntityFormValues,
  baru: boolean,
): CultureActivityEntityPayload {
  return {
    ...(baru ? { entity_id: Number(form.entityId) } : {}),
    documentation_url: orNull(form.linkDokumentasi),
    total_participants: numberOrNull(form.jumlahPeserta),
    learning_hours_per_day: numberOrNull(form.jamPerHari),
    formal_learning_hours: numberOrNull(form.jamFormal),
    learning_cost: Number(form.biayaPelatihan || 0),
    transport_cost: Number(form.biayaTransport || 0),
    accomodation_cost: Number(form.biayaAkomodasi || 0),
    perdiem_cost: Number(form.biayaPerdiem || 0),
  };
}
