/**
 * Model Assessment.
 *
 * Satu kegiatan assessment = satu vendor, dengan banyak peserta. Yang dicatat
 * hanya biaya assessment per orang, bukan hasil penilaiannya; assessment tidak
 * punya biaya perjalanan dinas. Semua biaya dibebankan ke Head Office.
 *
 * Peserta tidak wajib ada di data karyawan: peserta terdaftar dipilih dari
 * karyawan (datanya disalin saat itu), peserta belum terdaftar diisi manual.
 */
import { evenShare } from "@/lib/even-share";
import { BULAN_PANJANG } from "@/lib/format";
import type { SelectOption } from "@/components/ui";
import { levelBodLabel, type Pegawai } from "@/features/pegawai/model/pegawai";
import type {
  AssessmentActivityPayload,
  AssessmentActivityResource,
  AssessmentFeedbackPayload,
  AssessmentFeedbackResource,
  AssessmentParticipantPayload,
  AssessmentParticipantResource,
  AssessmentSummary,
} from "@/types/api/assessment";

export const ASSESSMENT_PATH = "/dashboard/assessment";

/* -------------------------------------------------------------------------- */
/* Kegiatan & peserta                                                          */
/* -------------------------------------------------------------------------- */

export interface PesertaAssessment {
  id: string;
  /** null = belum terdaftar di data karyawan */
  pegawaiId: string | null;
  nik: string | null;
  nama: string;
  jabatan: string | null;
  levelBod: number | null;
  entityId: string | null;
  entityNama: string | null;
  regional: string | null;
  biaya: number;
  feedback: { id: string; tanggal: string; biaya: number } | null;
}

export interface FeedbackAssessment {
  id: string;
  tanggal: string;
  catatan: string | null;
  jumlahPeserta: number;
  totalBiaya: number;
  peserta: { pesertaId: string; biaya: number }[];
}

export interface KegiatanAssessment {
  id: string;
  nama: string;
  deskripsi: string | null;
  mulai: string;
  selesai: string;
  tahun: number;
  bulan: number;
  vendorId: string | null;
  vendor: string | null;
  bebanEntity: string | null;
  jumlahPeserta: number;
  biayaAssessment: number;
  biayaFeedback: number;
  /** biayaAssessment + biayaFeedback; ini yang masuk realisasi RKAP */
  totalBiaya: number;
}

export interface KegiatanAssessmentDetail extends KegiatanAssessment {
  peserta: PesertaAssessment[];
  feedbacks: FeedbackAssessment[];
}

export function toPeserta(
  resource: AssessmentParticipantResource,
): PesertaAssessment {
  return {
    id: String(resource.id),
    pegawaiId:
      resource.employee_id === null ? null : String(resource.employee_id),
    nik: resource.nik_sap,
    nama: resource.name,
    jabatan: resource.position_title_name,
    levelBod: resource.level_bod?.value ?? null,
    entityId: resource.entity ? String(resource.entity.id) : null,
    entityNama: resource.entity?.name ?? null,
    regional: resource.regional_name,
    biaya: resource.assessment_cost,
    feedback: resource.feedback
      ? {
          id: String(resource.feedback.id),
          tanggal: resource.feedback.feedback_date,
          biaya: resource.feedback.feedback_cost,
        }
      : null,
  };
}

export function toFeedback(
  resource: AssessmentFeedbackResource,
): FeedbackAssessment {
  return {
    id: String(resource.id),
    tanggal: resource.feedback_date,
    catatan: resource.notes,
    jumlahPeserta: resource.total_participants,
    totalBiaya: resource.total_cost,
    peserta: (resource.participants ?? []).map((row) => ({
      pesertaId: String(row.assessment_participant_id),
      biaya: row.feedback_cost,
    })),
  };
}

export function toKegiatan(
  resource: AssessmentActivityResource,
): KegiatanAssessment {
  return {
    id: String(resource.id),
    nama: resource.name,
    deskripsi: resource.description,
    mulai: resource.start_date,
    selesai: resource.end_date,
    tahun: resource.year,
    bulan: resource.month,
    vendorId: resource.vendor?.id != null ? String(resource.vendor.id) : null,
    vendor: resource.vendor?.name ?? null,
    bebanEntity: resource.budget_entity?.name ?? null,
    jumlahPeserta: resource.total_participants,
    biayaAssessment: resource.assessment_cost,
    biayaFeedback: resource.feedback_cost,
    totalBiaya: resource.total_cost,
  };
}

export function toKegiatanDetail(
  resource: AssessmentActivityResource,
): KegiatanAssessmentDetail {
  return {
    ...toKegiatan(resource),
    peserta: (resource.participants ?? []).map(toPeserta),
    feedbacks: (resource.feedbacks ?? []).map(toFeedback),
  };
}

/* -------------------------------------------------------------------------- */
/* Ringkasan                                                                   */
/* -------------------------------------------------------------------------- */

export interface RingkasanAssessment {
  jumlahKegiatan: number;
  jumlahPeserta: number;
  totalBiaya: number;
  perBulan: {
    bulan: number;
    label: string;
    kegiatan: number;
    peserta: number;
    biaya: number;
  }[];
}

export function toRingkasan(summary: AssessmentSummary): RingkasanAssessment {
  return {
    jumlahKegiatan: summary.total_activities,
    jumlahPeserta: summary.total_participants,
    totalBiaya: summary.total_cost,
    perBulan: summary.monthly.map((row) => ({
      bulan: row.month,
      label: BULAN_PANJANG[row.month - 1].slice(0, 3),
      kegiatan: row.activities,
      peserta: row.participants,
      biaya: row.total_cost,
    })),
  };
}

/** Pilihan bulan untuk filter kolom tanggal. */
export const BULAN_OPTIONS = BULAN_PANJANG.map((label, index) => ({
  value: String(index + 1),
  label,
}));

/** Level jabatan 0 (BOD) – 7 (BOC), sama dengan enum BodLevel di backend. */
export const LEVEL_BOD_OPTIONS: SelectOption[] = [0, 1, 2, 3, 4, 5, 6, 7].map(
  (level) => ({
    value: String(level),
    label: levelBodLabel(level),
  }),
);

/* -------------------------------------------------------------------------- */
/* Form kegiatan                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Cara mengisi biaya assessment:
 * - per_peserta  : satu nominal untuk tiap peserta; peserta tertentu boleh diberi biaya lain di tabel
 * - per_kegiatan : satu nominal untuk seluruh kegiatan, dibagi rata ke peserta
 * Backend selalu menyimpan biaya per orang; pembagian dihitung di sini.
 */
export type JenisBiayaAssessment = "per_peserta" | "per_kegiatan";

export const JENIS_BIAYA_ASSESSMENT_OPTIONS: {
  value: JenisBiayaAssessment;
  label: string;
}[] = [
  { value: "per_peserta", label: "Per Peserta" },
  { value: "per_kegiatan", label: "Per Kegiatan (dibagi rata)" },
];

export interface BiayaAssessment {
  jenis: JenisBiayaAssessment;
  /** Teks angka murni dari CurrencyInput; "" = belum diisi */
  nominal: string;
}

export const BIAYA_KOSONG: BiayaAssessment = {
  jenis: "per_peserta",
  nominal: "",
};

export interface KegiatanFormValues {
  nama: string;
  /** "" = belum dipilih */
  vendorId: string;
  /** Nama vendor terpilih, hanya untuk tampilan (tidak dikirim ke backend) */
  vendorNama: string;
  deskripsi: string;
  mulai: string;
  selesai: string;
  /** Hanya dipakai form tambah: biaya diisi bersama peserta di halaman yang sama */
  jenisBiaya: JenisBiayaAssessment;
  biayaNominal: string;
}

export const emptyKegiatanForm: KegiatanFormValues = {
  nama: "",
  vendorId: "",
  vendorNama: "",
  deskripsi: "",
  mulai: "",
  selesai: "",
  jenisBiaya: BIAYA_KOSONG.jenis,
  biayaNominal: BIAYA_KOSONG.nominal,
};

export function toKegiatanFormValues(
  data: KegiatanAssessment,
): KegiatanFormValues {
  return {
    nama: data.nama,
    vendorId: data.vendorId ?? "",
    vendorNama: data.vendor ?? "",
    deskripsi: data.deskripsi ?? "",
    mulai: data.mulai,
    selesai: data.selesai,
    jenisBiaya: BIAYA_KOSONG.jenis,
    biayaNominal: BIAYA_KOSONG.nominal,
  };
}

export function toKegiatanPayload(
  form: KegiatanFormValues,
): AssessmentActivityPayload {
  return {
    name: form.nama.trim(),
    vendor_id: form.vendorId ? Number(form.vendorId) : null,
    description: form.deskripsi.trim() || null,
    start_date: form.mulai,
    end_date: form.selesai,
  };
}

/* -------------------------------------------------------------------------- */
/* Editor peserta                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Satu baris di editor peserta. Biaya assessment disimpan sebagai teks angka
 * murni (isi CurrencyInput) supaya kotak kosong bisa dibedakan dari 0.
 */
export interface BarisPeserta {
  /** Kunci baris di layar; peserta baru belum punya `id` */
  key: string;
  /** Id peserta tersimpan; null = baris baru */
  id: string | null;
  pegawaiId: string | null;
  nik: string | null;
  nama: string;
  jabatan: string | null;
  levelBod: number | null;
  entityId: string | null;
  entityNama: string | null;
  regional: string | null;
  biayaAssessment: string;
}

let urutanBaris = 0;
const kunciBaru = () => `baru-${++urutanBaris}`;

const biayaText = (value: number) => (value === 0 ? "" : String(value));
const angka = (value: string) => Number(value || 0);

export function barisDariPeserta(peserta: PesertaAssessment): BarisPeserta {
  return {
    key: peserta.id,
    id: peserta.id,
    pegawaiId: peserta.pegawaiId,
    nik: peserta.nik,
    nama: peserta.nama,
    jabatan: peserta.jabatan,
    levelBod: peserta.levelBod,
    entityId: peserta.entityId,
    entityNama: peserta.entityNama,
    regional: peserta.regional,
    biayaAssessment: biayaText(peserta.biaya),
  };
}

/** Karyawan yang dicentang di tabel karyawan -> baris baru (snapshot). */
export function barisDariPegawai(pegawai: Pegawai): BarisPeserta {
  return {
    key: `pegawai-${pegawai.id}`,
    id: null,
    pegawaiId: pegawai.id,
    nik: pegawai.nik,
    nama: pegawai.nama,
    jabatan: pegawai.jabatan,
    levelBod: pegawai.levelBod,
    entityId: null,
    entityNama: pegawai.penempatanNama,
    regional: pegawai.regional,
    biayaAssessment: "",
  };
}

export interface IsianManual {
  nik: string;
  nama: string;
  jabatan: string;
  levelBod: string;
  entityId: string;
  entityNama: string;
}

export const ISIAN_MANUAL_KOSONG: IsianManual = {
  nik: "",
  nama: "",
  jabatan: "",
  levelBod: "",
  entityId: "",
  entityNama: "",
};

/** Isian manual -> baris peserta belum terdaftar. */
export function barisManual(isian: IsianManual): BarisPeserta {
  return {
    key: kunciBaru(),
    id: null,
    pegawaiId: null,
    nik: isian.nik.trim() || null,
    nama: isian.nama.trim(),
    jabatan: isian.jabatan.trim() || null,
    levelBod: isian.levelBod === "" ? null : Number(isian.levelBod),
    entityId: isian.entityId || null,
    entityNama: isian.entityNama || null,
    regional: null,
    biayaAssessment: "",
  };
}

/**
 * Biaya tiap baris, urut sesuai `baris`. Biaya hanya diisi di bagian Biaya
 * Assessment, tidak per baris:
 * - per_peserta : nominal yang sama untuk semua peserta. Selama nominal
 *                 dikosongkan, peserta lama memakai biaya yang tersimpan
 *                 (kegiatan lama bisa punya biaya berbeda per orang).
 * - per_kegiatan: nominal dibagi rata; sisa pembagian (rupiah) diberikan ke
 *                 baris teratas supaya jumlahnya tepat sama dengan nominal
 */
export function biayaEfektif(
  baris: BarisPeserta[],
  biaya: BiayaAssessment,
): number[] {
  return bagiBiaya(
    baris.map((item) => angka(item.biayaAssessment)),
    biaya,
  );
}

export function bagiBiaya(
  tersimpan: number[],
  biaya: BiayaAssessment,
): number[] {
  const nominal = angka(biaya.nominal);

  if (biaya.jenis === "per_peserta") {
    return tersimpan.map((value) => (biaya.nominal === "" ? value : nominal));
  }

  return tersimpan.map((_, index) =>
    evenShare(nominal, tersimpan.length, index),
  );
}

/** Baris editor + biaya akhirnya -> satu peserta di body POST / PUT /{id}/participants. */
export function toPesertaPayload(
  baris: BarisPeserta,
  biayaAkhir: number,
): AssessmentParticipantPayload {
  const biaya = { assessment_cost: biayaAkhir };
  const id = baris.id ? { id: Number(baris.id) } : {};

  // peserta terdaftar: backend mengisi snapshot sendiri dari data karyawan
  if (baris.pegawaiId) {
    return { ...id, employee_id: Number(baris.pegawaiId), ...biaya };
  }

  return {
    ...id,
    employee_id: null,
    nik_sap: baris.nik,
    name: baris.nama,
    position_title_name: baris.jabatan,
    level_bod: baris.levelBod,
    entity_id: baris.entityId ? Number(baris.entityId) : null,
    ...biaya,
  };
}

/**
 * Tambahkan peserta baru (hasil impor Excel) ke daftar. Karyawan yang sudah
 * ada, atau NIK SAP yang sudah dipakai, tidak digandakan.
 */
export function gabungkanPeserta(
  lama: BarisPeserta[],
  baru: BarisPeserta[],
): BarisPeserta[] {
  const pegawai = new Set(lama.map((item) => item.pegawaiId).filter(Boolean));
  const nik = new Set(lama.map((item) => item.nik).filter(Boolean));

  const tambahan = baru.filter((item) => {
    if (
      item.pegawaiId
        ? pegawai.has(item.pegawaiId)
        : item.nik !== null && nik.has(item.nik)
    )
      return false;
    if (item.pegawaiId) pegawai.add(item.pegawaiId);
    if (item.nik) nik.add(item.nik);
    return true;
  });

  return [...lama, ...tambahan];
}

/**
 * Biaya awal halaman Kelola Peserta dari biaya tersimpan: kalau semua
 * peserta sama biayanya, itu jadi biaya per peserta; kalau berbeda-beda,
 * nominal dikosongkan supaya biaya tersimpan tiap peserta tetap dipakai.
 */
export function biayaAwal(data: KegiatanAssessmentDetail): BiayaAssessment {
  const daftar = [...new Set(data.peserta.map((peserta) => peserta.biaya))];
  return {
    jenis: "per_peserta",
    nominal: daftar.length === 1 && daftar[0] > 0 ? String(daftar[0]) : "",
  };
}

export function pesertaBisaFeedback(
  peserta: PesertaAssessment[],
  feedbackId: string | null,
): PesertaAssessment[] {
  return peserta.filter(
    (item) => item.feedback === null || item.feedback.id === feedbackId,
  );
}

export interface FeedbackFormValues {
  tanggal: string;
  catatan: string;
  pesertaIds: string[];
  jenisBiaya: JenisBiayaAssessment;
  biayaNominal: string;
}

export const emptyFeedbackForm: FeedbackFormValues = {
  tanggal: "",
  catatan: "",
  pesertaIds: [],
  jenisBiaya: BIAYA_KOSONG.jenis,
  biayaNominal: BIAYA_KOSONG.nominal,
};

export function toFeedbackFormValues(
  feedback: FeedbackAssessment,
): FeedbackFormValues {
  const daftar = [...new Set(feedback.peserta.map((item) => item.biaya))];
  return {
    tanggal: feedback.tanggal,
    catatan: feedback.catatan ?? "",
    pesertaIds: feedback.peserta.map((item) => item.pesertaId),
    jenisBiaya: "per_peserta",
    biayaNominal: daftar.length === 1 && daftar[0] > 0 ? String(daftar[0]) : "",
  };
}

export function biayaFeedbackTersimpan(
  feedback: FeedbackAssessment | null,
): Map<string, number> {
  return new Map(
    (feedback?.peserta ?? []).map((item) => [item.pesertaId, item.biaya]),
  );
}

export function rincianBiayaFeedback(
  form: FeedbackFormValues,
  peserta: PesertaAssessment[],
  tersimpan: Map<string, number>,
): { pesertaId: string; biaya: number }[] {
  const dipilih = new Set(form.pesertaIds);
  const ids = peserta
    .filter((item) => dipilih.has(item.id))
    .map((item) => item.id);
  const biaya = bagiBiaya(
    ids.map((id) => tersimpan.get(id) ?? 0),
    { jenis: form.jenisBiaya, nominal: form.biayaNominal },
  );

  return ids.map((pesertaId, index) => ({ pesertaId, biaya: biaya[index] }));
}

export function toFeedbackPayload(
  form: FeedbackFormValues,
  peserta: PesertaAssessment[],
  tersimpan: Map<string, number>,
): AssessmentFeedbackPayload {
  return {
    feedback_date: form.tanggal,
    notes: form.catatan.trim() || null,
    participants: rincianBiayaFeedback(form, peserta, tersimpan).map(
      (item) => ({
        assessment_participant_id: Number(item.pesertaId),
        feedback_cost: item.biaya,
      }),
    ),
  };
}
