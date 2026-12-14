/**
 * Model Program Budaya.
 *
 * Satu program (Culture Booster, Go-Digi, ...) punya banyak kegiatan. Satu
 * kegiatan dilaporkan oleh banyak entity (Head Office / Regional): tiap
 * laporan membawa jam formal learning dan biayanya sendiri, lalu daftar
 * karyawan pesertanya.
 *
 * Jumlah peserta tidak diinput: jumlahnya adalah banyaknya karyawan di daftar
 * peserta tiap entity (dipilih manual atau diacak per level BOD), tanpa batas.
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
import type { BadgeTone, SegmentedOption } from "@/components/ui";
import type { Pegawai } from "@/features/pegawai/model/pegawai";
import { BULAN_PANJANG } from "@/lib/format";
import {
  CULTURE_CATEGORY_LABEL,
  type CultureActivityEntityPayload,
  type CultureActivityEntityResource,
  type CultureActivityParticipantResource,
  type CultureActivityPayload,
  type CultureActivityResource,
  type CultureCategory,
  type CultureConsolidation,
  type CultureConsolidationFigures,
  type CultureProgramGroup,
  type CultureProgramPayload,
  type CultureProgramResource,
} from "@/types/api/budaya";
import type { EntityType } from "@/types/api/entity";

export type KelompokProgram = CultureProgramGroup;

/* -------------------------------------------------------------------------- */
/* Rute                                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Menu sidebar. Head Office / admin yang membukanya langsung diarahkan ke
 * konsolidasi; akun lain melihat daftar program di sini.
 */
export const PROGRAM_BUDAYA_PATH = "/dashboard/program-budaya";
/** Daftar program (hub) untuk semua akun */
export const DAFTAR_PROGRAM_PATH = `${PROGRAM_BUDAYA_PATH}/program`;
export const KONSOLIDASI_BUDAYA_PATH = `${PROGRAM_BUDAYA_PATH}/konsolidasi`;
export const MASTER_PROGRAM_PATH = `${PROGRAM_BUDAYA_PATH}/master`;

/** Daftar kegiatan satu program */
export const programPath = (programId: string) =>
  `${DAFTAR_PROGRAM_PATH}/${programId}`;

/** Detail kegiatan (laporan per entity) */
export const kegiatanPath = (kegiatanId: string) =>
  `${PROGRAM_BUDAYA_PATH}/${kegiatanId}`;

/**
 * Awal breadcrumb semua halaman Program Budaya. "Program Budaya" menuju menu
 * utama (HO otomatis ke konsolidasi); HO mendapat tambahan "Daftar Program"
 * supaya bisa kembali ke hub.
 */
export function breadcrumbProgramBudaya(
  kelolaHeadOffice: boolean,
): { label: string; href?: string }[] {
  return [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Program Budaya", href: PROGRAM_BUDAYA_PATH },
    ...(kelolaHeadOffice
      ? [{ label: "Daftar Program", href: DAFTAR_PROGRAM_PATH }]
      : []),
  ];
}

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

/**
 * Tiga kelompok program yang selalu ada tiap tahun (namanya yang berganti).
 * Urutan di sini = urutan tampil di hub dan halaman master.
 */
export const KELOMPOK_PROGRAM: {
  value: KelompokProgram;
  label: string;
  /** Label ringkas untuk dropdown dan badge */
  short: string;
  desc: string;
}[] = [
  {
    value: "utama",
    label: "Program Utama",
    short: "Utama",
    desc: "Program utama budaya perusahaan.",
  },
  {
    value: "well_being",
    label: "(EWP) Employee Well Being Program",
    short: "Well-being",
    desc: "Kegiatan kesejahteraan karyawan: fisik, psikologis, dan finansial.",
  },
  {
    value: "participatory",
    label: "Participatory",
    short: "Participatory",
    desc: "Kegiatan budaya lain di luar program utama dan well-being.",
  },
];

export const KELOMPOK_OPTIONS = KELOMPOK_PROGRAM.map((kelompok) => ({
  value: kelompok.value,
  label: kelompok.label,
}));

/* -------------------------------------------------------------------------- */
/* Program                                                                     */
/* -------------------------------------------------------------------------- */

export interface ProgramBudaya {
  id: string;
  nama: string;
  tahun: number;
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
 * Ikon, warna, dan keterangan kartu program-program awal, dicocokkan lewat
 * nama. Nama program berganti tiap tahun, jadi program yang tidak terdaftar
 * di sini memakai tampilan kelompoknya (TAMPILAN_KELOMPOK).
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

const TAMPILAN_KELOMPOK: Record<KelompokProgram, TampilanProgram> = {
  utama: {
    icon: Sparkles,
    colorClass: "bg-primary-100 text-primary-700",
    tone: "emerald",
    desc: "Kegiatan program utama beserta laporan tiap entity.",
  },
  well_being: {
    icon: HeartPulse,
    colorClass: "bg-secondary-100 text-secondary-700",
    tone: "rose",
    desc: "Kegiatan well-being karyawan beserta laporan tiap entity.",
  },
  participatory: {
    icon: HandHeart,
    colorClass: "bg-tertiary-100 text-tertiary-700",
    tone: "blue",
    desc: "Kegiatan participatory beserta laporan tiap entity.",
  },
};

const TAMPILAN_BAWAAN: TampilanProgram = {
  icon: Sparkles,
  colorClass: "bg-slate-200 text-slate-700",
  tone: "slate",
  desc: "Kegiatan program budaya beserta laporan tiap entity.",
};

export function tampilanProgram(
  nama: string,
  kelompok: KelompokProgram | null,
): TampilanProgram {
  return (
    TAMPILAN_PROGRAM[nama] ??
    (kelompok ? TAMPILAN_KELOMPOK[kelompok] : TAMPILAN_BAWAAN)
  );
}

/** Tahun-tahun yang punya program, terbaru dulu. */
export function daftarTahunProgram(programs: ProgramBudaya[]): number[] {
  return [...new Set(programs.map((program) => program.tahun))].sort(
    (a, b) => b - a,
  );
}

/**
 * Tahun yang dibuka pertama kali: tahun berjalan bila sudah ada programnya,
 * kalau belum tahun terbaru yang ada, kalau kosong sama sekali tahun berjalan.
 */
export function tahunAwal(tahunTersedia: number[]): number {
  const sekarang = new Date().getFullYear();
  return tahunTersedia.includes(sekarang)
    ? sekarang
    : (tahunTersedia[0] ?? sekarang);
}

export function toProgram(resource: CultureProgramResource): ProgramBudaya {
  return {
    id: String(resource.id),
    nama: resource.name,
    tahun: resource.year,
    kelompok: resource.program_group.value,
    kelompokLabel: resource.program_group.label,
    jumlahKegiatan: resource.activities_count ?? 0,
  };
}

/** Isian form master program; tahun disimpan sebagai teks seperti input lain. */
export interface ProgramFormValues {
  nama: string;
  tahun: string;
  kelompok: KelompokProgram | "";
}

export function toProgramPayload(
  form: ProgramFormValues,
): CultureProgramPayload {
  return {
    name: form.nama.trim(),
    year: Number(form.tahun),
    program_group: form.kelompok as KelompokProgram,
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
  programKelompok: KelompokProgram | null;
  programTahun: number | null;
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
  /** Karyawan di daftar peserta seluruh laporan entity */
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
    programKelompok: resource.program?.program_group.value ?? null,
    programTahun: resource.program?.year ?? null,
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
  deskripsi: string;
  mulai: string;
  selesai: string;
  tanggalLibur: string[];
}

export const emptyKegiatanForm: KegiatanFormValues = {
  programId: "",
  kategori: "",
  nama: "",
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
 *
 * `vendor_id` sengaja tidak dikirim: form tidak lagi menanyakan penyelenggara,
 * dan kegiatan lama yang sudah punya penyelenggara tidak ikut terhapus.
 */
export function toKegiatanPayload(
  form: KegiatanFormValues,
  hariEfektif: number,
): CultureActivityPayload {
  return {
    culture_program_id: Number(form.programId),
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
 *
 * Jam formal learning tidak diisi user: dihitung dari jam per hari x hari
 * efektif kegiatan saat disimpan (lihat hitungJamFormal).
 *
 * Biaya cukup satu angka (biaya kegiatan); biaya perjalanan dinas tidak
 * dipakai lagi untuk program budaya.
 */
export interface LaporanEntityFormValues {
  entityId: string;
  linkDokumentasi: string;
  jamPerHari: string;
  biayaKegiatan: string;
}

export const emptyLaporanEntityForm: LaporanEntityFormValues = {
  entityId: "",
  linkDokumentasi: "",
  jamPerHari: "",
  biayaKegiatan: "",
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
    jamPerHari: text(data.jamPerHari),
    // laporan lama bisa masih punya biaya perjalanan dinas: semuanya dilebur ke
    // biaya kegiatan supaya totalnya tidak berubah saat disimpan ulang
    biayaKegiatan: biayaText(data.totalBiaya),
  };
}

/**
 * Jam formal learning per peserta = jam per hari x hari efektif kegiatan.
 * null bila jam per hari kosong atau hari efektif belum diketahui.
 */
export function hitungJamFormal(
  jamPerHari: string,
  hariEfektif: number | null,
): number | null {
  if (jamPerHari.trim() === "" || hariEfektif === null) return null;
  return Number(jamPerHari) * hariEfektif;
}

/**
 * Isian form -> body POST/PUT laporan entity.
 *
 * @param baru laporan baru? `entity_id` hanya dikirim saat membuat; entity
 *   laporan yang sudah ada tidak bisa diganti.
 * @param hariEfektif hari efektif kegiatan, pengali jam formal learning.
 */
export function toLaporanEntityPayload(
  form: LaporanEntityFormValues,
  baru: boolean,
  hariEfektif: number | null,
): CultureActivityEntityPayload {
  return {
    ...(baru ? { entity_id: Number(form.entityId) } : {}),
    documentation_url: orNull(form.linkDokumentasi),
    learning_hours_per_day: numberOrNull(form.jamPerHari),
    formal_learning_hours: hitungJamFormal(form.jamPerHari, hariEfektif),
    learning_cost: Number(form.biayaKegiatan || 0),
    // biaya perjalanan dinas tidak dipakai: dikosongkan supaya total = biaya kegiatan
    transport_cost: 0,
    accomodation_cost: 0,
    perdiem_cost: 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Konsolidasi (khusus Head Office / admin)                                    */
/* -------------------------------------------------------------------------- */

export interface FilterKonsolidasiBudaya {
  tahun: number;
  /** 1–12, bulan `start_date` kegiatan */
  bulanDari: number;
  bulanSampai: number;
  /** null = semua kelompok */
  kelompok: KelompokProgram | null;
}

/** Tahun berjalan: Januari s.d. bulan ini; tahun lain: setahun penuh */
export function filterKonsolidasiAwal(tahun: number): FilterKonsolidasiBudaya {
  const sekarang = new Date();
  return {
    tahun,
    bulanDari: 1,
    bulanSampai:
      tahun === sekarang.getFullYear() ? sekarang.getMonth() + 1 : 12,
    kelompok: null,
  };
}

export const BULAN_OPTIONS = BULAN_PANJANG.map((label, index) => ({
  value: String(index + 1),
  label,
}));

export type TampilanKonsolidasiBudaya = "entity" | "program";

export const PILIHAN_TAMPILAN_KONSOLIDASI: SegmentedOption<TampilanKonsolidasiBudaya>[] =
  [
    { value: "entity", label: "Per entity" },
    { value: "program", label: "Per program" },
  ];

export interface AngkaKonsolidasi {
  jumlahKegiatan: number;
  jumlahLaporan: number;
  jumlahPeserta: number;
  /** Karyawan unik di baris itu, tidak bisa dijumlahkan antarbaris */
  jumlahKaryawan: number;
  totalJam: number;
  totalBiaya: number;
}

export interface KonsolidasiBudaya {
  filter: FilterKonsolidasiBudaya;
  total: AngkaKonsolidasi;
  perEntity: (AngkaKonsolidasi & {
    entityId: number;
    entityNama: string;
    entityTipe: EntityType;
  })[];
  perKelompok: (AngkaKonsolidasi & {
    kelompok: KelompokProgram;
    kelompokLabel: string;
  })[];
  perProgram: (AngkaKonsolidasi & {
    programId: number;
    programNama: string;
    kelompok: KelompokProgram;
  })[];
}

function toAngka(figures: CultureConsolidationFigures): AngkaKonsolidasi {
  return {
    jumlahKegiatan: figures.total_activities,
    jumlahLaporan: figures.total_reports,
    jumlahPeserta: figures.total_participants,
    jumlahKaryawan: figures.unique_employees,
    totalJam: figures.total_learning_hours,
    totalBiaya: figures.total_cost,
  };
}

export function toKonsolidasiBudaya(
  resource: CultureConsolidation,
): KonsolidasiBudaya {
  return {
    filter: {
      tahun: resource.filters.year,
      bulanDari: resource.filters.month_from,
      bulanSampai: resource.filters.month_to,
      kelompok: resource.filters.program_group,
    },
    total: toAngka(resource.totals),
    perEntity: resource.by_entity.map((item) => ({
      ...toAngka(item),
      entityId: item.entity.id,
      entityNama: item.entity.name,
      entityTipe: item.entity.type,
    })),
    perKelompok: resource.by_group.map((item) => ({
      ...toAngka(item),
      kelompok: item.program_group.value,
      kelompokLabel: item.program_group.label,
    })),
    perProgram: resource.by_program.map((item) => ({
      ...toAngka(item),
      programId: item.program.id,
      programNama: item.program.name,
      kelompok: item.program.program_group.value,
    })),
  };
}

export const tanpaLaporan = (angka: AngkaKonsolidasi) =>
  angka.jumlahLaporan === 0;

/** "Januari–Maret 2026", atau "Maret 2026" bila satu bulan */
export function labelPeriode(filter: FilterKonsolidasiBudaya): string {
  const dari = BULAN_PANJANG[filter.bulanDari - 1];
  const sampai = BULAN_PANJANG[filter.bulanSampai - 1];
  return filter.bulanDari === filter.bulanSampai
    ? `${dari} ${filter.tahun}`
    : `${dari}–${sampai} ${filter.tahun}`;
}
