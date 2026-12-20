/**
 * Model laporan realisasi pengembangan SDM (PSDM).
 *
 * Isi file ini:
 * 1. Daftar pilihan dropdown (metode, kategori biaya, alokasi biaya)
 * 2. Bentuk data yang dipakai komponen (`Laporan`, `Peserta`, `LaporanFormValues`)
 * 3. Hitungan (jumlah hari, total biaya peserta)
 * 4. Pemetaan dari/ke bentuk backend (`toTrainingRealization`, `toTrainingRealizationPayload`, ...)
 *
 * Aturan penting dari backend: jam belajar dan biaya disimpan PER PESERTA.
 * Form mengisi jam/hari dan biaya pelatihan sekali untuk semua peserta,
 * sedangkan biaya perjalanan dinas (transport, per diem, penginapan) diisi
 * per peserta di tabel "Informasi Peserta & Alokasi Biaya Riil".
 *
 * Biaya pelatihan bisa diisi per peserta, atau sekali per kegiatan yang lalu
 * dibagi rata ke seluruh peserta (lihat `learningCostShare`). Total jam
 * memakai hari efektif: hari kalender dikurangi tanggal libur yang ditandai.
 */
import type { SelectOption } from "@/components/ui";
import type {
  LearningCostType,
  TrainingRealizationDetailResource,
  TrainingRealizationPayload,
  TrainingRealizationResource,
  TrainingRealizationSummary,
} from "@/types/api/training-realization";
import { toPesertaPerEntity, type PesertaPerEntity } from "@/features/organisasi/model/entity";
import { getPlacementRegional, type Pegawai } from "@/features/pegawai/model/pegawai";
import { evenShare } from "@/lib/even-share";
import { toAksesEntitas, toSharesPayload, type AksesEntitas } from "@/lib/akses-laporan";
import { effectiveDays } from "@/lib/holiday-dates";
import { isEqualDeep } from "@/lib/is-equal-deep";

export type JenisBiayaPelatihan = LearningCostType;

export const JENIS_BIAYA_PELATIHAN_LABEL: Record<JenisBiayaPelatihan, string> = {
  per_person: "Per Peserta",
  per_activity: "Per Kegiatan",
};

/* -------------------------------------------------------------------------- */
/* 1. Pilihan dropdown                                                         */
/* -------------------------------------------------------------------------- */

export const METODE_OPTIONS: SelectOption[] = [
  { value: "offline", label: "Tatap Muka / Luring (Offline)" },
  { value: "online", label: "Daring (Online)" },
  { value: "hybrid", label: "Hybrid (Offline & Online)" },
];

// Kategori pembiayaan laporan mengikuti program (diisi backend), pilihan
// Alokasi Biaya dari data entity (getCostAllocationOptions).

/**
 * Label sel biaya per kegiatan di template Excel peserta (Program Budaya).
 * Template menulisnya di kolom A, nominalnya di kolom B; impor mencari label
 * ini untuk tahu bahwa biaya di file adalah per kegiatan.
 */
export const TEMPLATE_PER_KEGIATAN_LABEL = "Biaya Pelatihan per Kegiatan*";

/** Label metode untuk tabel, mis. "offline" -> "Tatap Muka / Luring (Offline)". */
export function methodLabel(metode: string): string {
  // data lama hasil impor Excel tidak mencatat metode
  if (!metode) return "-";
  return METODE_OPTIONS.find((option) => option.value === metode)?.label ?? metode;
}

/** Kota & alamat hanya relevan kalau pelatihannya ada tatap muka. */
export function needsLocation(metode: string): boolean {
  return metode === "offline" || metode === "hybrid";
}

/**
 * Pelatihan non-aktif dikunci: laporannya tidak bisa ditambah, diubah, maupun
 * dihapus (hanya bisa dilihat). Backend menolak dengan aturan yang sama.
 */
export const PESAN_PELATIHAN_NONAKTIF =
  "Pelatihan ini non-aktif, sehingga laporannya hanya dapat dilihat. Laporannya tidak dapat ditambah, diubah, maupun dihapus.";

/** Laporan hasil upload yang memuat peserta belum terdaftar tidak bisa disimpan lewat form. */
export const PESAN_ADA_PESERTA_BELUM_TERDAFTAR =
  "Laporan ini memuat peserta yang belum terdaftar di data karyawan, sehingga tidak bisa diubah lewat form. Ubah lewat upload ulang Excel, atau lengkapi no SAP pesertanya di halaman Peserta Belum Terdaftar.";

/* -------------------------------------------------------------------------- */
/* 2. Bentuk data untuk komponen                                               */
/* -------------------------------------------------------------------------- */

/** Satu baris di tabel daftar laporan milik sebuah pelatihan. */
export interface Laporan {
  id: string;
  trainingId: string | null;
  metode: string;
  kota: string | null;
  tanggalMulai: string;
  tanggalAkhir: string;
  /** Hari kalender dikurangi libur; pada data impor Excel nilainya dari file */
  durasiHari: number;
  /** Data impor yang tanggal liburnya belum ditandai -> badge "Perlu dicek" */
  perluDicek: boolean;
  /**
   * Biaya pelatihan dari upload hanya terisi sebagian (dipakai nilai terkecil)
   * -> badge "Biaya perlu dicek"; hilang setelah laporan disimpan lewat form
   */
  biayaPerluDicek: boolean;
  jumlahPeserta: number;
  totalJam: number;
  totalBiaya: number;
  /** Nama kategori biaya (kategori RKAP) laporan ini */
  kategoriBiaya: string;
  /** Jenis pengembangan SDM programnya; selalu ikut program, bukan snapshot */
  jenisPsdm: string | null;
  /** Jumlah peserta per HO / Regional */
  pesertaPerEntity: PesertaPerEntity;
  /** Nama Entity Pelapor (pemilik laporan); kolomnya hanya tampil untuk admin */
  entityPelapor: string | null;
  /** false = laporan entity lain, terlihat karena karyawan akun ikut (hanya lihat) */
  bisaDiubah: boolean;
}

/** Satu karyawan peserta beserta biaya perjalanan dinasnya. */
export interface Peserta {
  pegawaiId: string;
  nik: string;
  nama: string;
  regional: string;
  penempatan: string;
  jabatan: string | null;
  biayaTransport: number;
  biayaPerDiem: number;
  biayaPenginapan: number;
  /**
   * Peserta hasil upload yang belum ada di data karyawan. Hanya untuk
   * ditampilkan; form laporan tidak bisa menyimpan peserta seperti ini.
   */
  belumTerdaftar?: boolean;
  /** Id peserta belum terdaftar, untuk tautan ke halaman riwayatnya */
  belumTerdaftarId?: string;
  /** Total jam yang tersimpan di server; hanya ada pada peserta laporan yang diedit */
  jamTersimpan?: JamPeserta;
}

/** Total jam satu peserta selama pelatihan, per jenis pembelajaran. */
export interface JamPeserta {
  experiental_learning_hours: number;
  social_learning_hours: number;
  formal_learning_hours: number;
}

/** Isian yang menentukan jam peserta; dibandingkan dengan `jamAsal` saat simpan. */
type IsianJam = Pick<
  LaporanFormValues,
  "tanggalMulai" | "tanggalAkhir" | "tanggalLibur" | "jamExperiential" | "jamSocial" | "jamFormal"
>;

const isianJam = (form: IsianJam): IsianJam => ({
  tanggalMulai: form.tanggalMulai,
  tanggalAkhir: form.tanggalAkhir,
  tanggalLibur: form.tanggalLibur,
  jamExperiential: form.jamExperiential,
  jamSocial: form.jamSocial,
  jamFormal: form.jamFormal,
});

/** Kolom biaya per peserta yang bisa diubah di tabel. */
export type BiayaPesertaField = "biayaTransport" | "biayaPerDiem" | "biayaPenginapan";

/**
 * Isian form laporan. Angka yang diketik di kotak isian disimpan sebagai
 * teks supaya kotak kosong bisa dibedakan dari angka 0 saat validasi.
 */
export interface LaporanFormValues {
  tanggalMulai: string;
  tanggalAkhir: string;
  /** Tanggal libur "YYYY-MM-DD" di antara mulai & akhir, terurut */
  tanggalLibur: string[];
  metode: string;
  kota: string;
  alamat: string;
  /** Jam per hari untuk tiap jenis pembelajaran */
  jamExperiential: string;
  jamSocial: string;
  jamFormal: string;
  /** Id entity Head Office / Regional yang menanggung biaya; "" = belum dipilih */
  alokasiBiaya: string;
  /** Id Entity Pelapor (hanya dipilih admin); "" = entity akun sendiri */
  entityPelapor: string;
  jenisBiaya: JenisBiayaPelatihan;
  /** Per peserta: biaya SATU peserta. Per kegiatan: biaya seluruh kegiatan. */
  biayaPelatihan: string;
  peserta: Peserta[];
  /** Entity lain yang diberi akses lihat / edit */
  akses: AksesEntitas[];
  /**
   * Isian jam & tanggal saat laporan dibuka untuk diedit. Selama sama, jam
   * tersimpan tiap peserta dikirim apa adanya (lihat `toTrainingRealizationPayload`).
   */
  jamAsal?: IsianJam;
}

export const emptyLaporanForm: LaporanFormValues = {
  tanggalMulai: "",
  tanggalAkhir: "",
  tanggalLibur: [],
  metode: "",
  kota: "",
  alamat: "",
  jamExperiential: "",
  jamSocial: "",
  jamFormal: "",
  alokasiBiaya: "",
  entityPelapor: "",
  jenisBiaya: "per_person",
  biayaPelatihan: "",
  peserta: [],
  akses: [],
};

export interface LaporanSummary {
  totalBiaya: number;
  totalJam: number;
  /** Keikutsertaan: dihitung setiap kali ikut pelatihan */
  totalPeserta: number;
  /** Karyawan unik */
  totalKaryawan: number;
}

/* -------------------------------------------------------------------------- */
/* 3. Hitungan                                                                 */
/* -------------------------------------------------------------------------- */

/** Teks dari kotak isian angka -> number; kosong atau tidak valid dianggap 0. */
export function toNumber(text: string): number {
  const value = Number(text);
  return Number.isFinite(value) ? value : 0;
}

/** Hari efektif pelatihan: hari kalender dikurangi tanggal libur. */
export function countEffectiveDays(
  form: Pick<LaporanFormValues, "tanggalMulai" | "tanggalAkhir" | "tanggalLibur">,
): number {
  return effectiveDays(form.tanggalLibur, form.tanggalMulai, form.tanggalAkhir);
}

/**
 * Biaya pelatihan yang ditanggung peserta ke-`index` (urutan di daftar).
 *
 * Per peserta: nominalnya sendiri. Per kegiatan: nominal dibagi rata ke
 * `jumlahPeserta` dalam rupiah bulat; sisa pembagiannya ditambahkan Rp1 ke
 * peserta-peserta pertama supaya jumlahnya tetap sama dengan nominal.
 */
export function learningCostShare(
  jenis: JenisBiayaPelatihan,
  nominal: number,
  jumlahPeserta: number,
  index: number,
): number {
  return jenis === "per_person" ? nominal : evenShare(nominal, jumlahPeserta, index);
}

/** Total biaya pelatihan seluruh peserta (sebelum biaya perjalanan dinas). */
export function totalLearningCost(jenis: JenisBiayaPelatihan, nominal: number, jumlahPeserta: number): number {
  return jenis === "per_person" ? nominal * jumlahPeserta : jumlahPeserta === 0 ? 0 : nominal;
}

/** Transport + per diem + penginapan untuk satu peserta. */
export function totalTransportCost(peserta: Peserta): number {
  return peserta.biayaTransport + peserta.biayaPerDiem + peserta.biayaPenginapan;
}

/** Biaya pelatihan + total biaya transport untuk satu peserta. */
export function participantTotalCost(peserta: Peserta, biayaPelatihan: number): number {
  return biayaPelatihan + totalTransportCost(peserta);
}

/* -------------------------------------------------------------------------- */
/* 4. Pemetaan dari/ke backend                                                 */
/* -------------------------------------------------------------------------- */

export function toTrainingRealization(resource: TrainingRealizationResource): Laporan {
  return {
    id: String(resource.id),
    trainingId: resource.training_id === null ? null : String(resource.training_id),
    metode: resource.learning_method ?? "",
    kota: resource.learning_city,
    tanggalMulai: resource.start_date,
    tanggalAkhir: resource.end_date,
    durasiHari: resource.duration_days,
    perluDicek: resource.duration_days_mismatch,
    biayaPerluDicek: resource.cost_needs_review,
    jumlahPeserta: resource.total_participants,
    totalJam: resource.total_duration_learning_hours,
    totalBiaya: resource.total_cost,
    kategoriBiaya: resource.financing_category,
    jenisPsdm: resource.hr_development_type,
    pesertaPerEntity: toPesertaPerEntity(resource.participants_per_entity),
    entityPelapor: resource.entity?.name ?? null,
    bisaDiubah: resource.can_edit,
  };
}

export function toTrainingRealizationSummary(resource: TrainingRealizationSummary): LaporanSummary {
  return {
    totalBiaya: resource.total_cost,
    totalJam: resource.total_learning_hours,
    totalPeserta: resource.total_participants,
    totalKaryawan: resource.unique_employees,
  };
}

/** Karyawan yang baru dicentang -> peserta dengan biaya perjalanan dinas 0. */
export function participantFromEmployee(pegawai: Pegawai): Peserta {
  return {
    pegawaiId: pegawai.id,
    nik: pegawai.nik,
    nama: pegawai.nama,
    regional: pegawai.regional,
    penempatan: pegawai.penempatanNama,
    jabatan: pegawai.jabatan,
    biayaTransport: 0,
    biayaPerDiem: 0,
    biayaPenginapan: 0,
  };
}

function toParticipant(detail: TrainingRealizationDetailResource): Peserta {
  const employee = detail.employee;
  const unregistered = detail.unregistered_participant;

  if (detail.employee_id === null && unregistered) {
    return {
      pegawaiId: `belum-terdaftar-${unregistered.id}`,
      nik: unregistered.sap ?? "-",
      nama: unregistered.name ?? "(nama belum diisi)",
      regional: "-",
      penempatan: unregistered.entity?.name ?? "-",
      jabatan: unregistered.position,
      biayaTransport: detail.transport_cost,
      biayaPerDiem: detail.perdiem_cost,
      biayaPenginapan: detail.accomodation_cost,
      belumTerdaftar: true,
      belumTerdaftarId: String(unregistered.id),
    };
  }

  return {
    pegawaiId: String(detail.employee_id),
    nik: employee?.nik ?? "-",
    nama: employee?.name ?? "-",
    regional: getPlacementRegional(employee?.entity),
    penempatan: employee?.entity?.name ?? "-",
    jabatan: employee?.jabatan?.name ?? null,
    biayaTransport: detail.transport_cost,
    biayaPerDiem: detail.perdiem_cost,
    biayaPenginapan: detail.accomodation_cost,
    jamTersimpan: {
      experiental_learning_hours: detail.experiental_learning_hours,
      social_learning_hours: detail.social_learning_hours,
      formal_learning_hours: detail.formal_learning_hours,
    },
  };
}

/**
 * Isi form dari laporan yang sedang diedit.
 *
 * Backend menyimpan TOTAL jam per peserta (jam/hari x hari efektif) dan biaya
 * pelatihan per peserta. Karena semua peserta memakai nilai yang sama, nilai
 * form cukup dibaca dari peserta pertama lalu jamnya dibagi `duration_days`.
 * Biaya per kegiatan dikembalikan dari jumlah biaya pelatihan semua peserta.
 *
 * `jenisBiayaPaksa` dipakai halaman yang mengunci jenis biaya (Program Budaya:
 * selalu per kegiatan); laporan lama yang tersimpan per peserta ikut dibaca
 * sebagai total biaya seluruh peserta.
 */
export function toTrainingRealizationFormValues(
  resource: TrainingRealizationResource,
  jenisBiayaPaksa?: JenisBiayaPelatihan,
): LaporanFormValues {
  const details = resource.details ?? [];
  const pertama = details[0];
  const hari = resource.duration_days || 1;
  const perDay = (totalJam: number | undefined) =>
    pertama ? String(Math.round((totalJam ?? 0) / hari)) : "";
  // data lama hasil impor Excel tidak mencatat jenisnya: dianggap per peserta
  const jenisBiaya = jenisBiayaPaksa ?? resource.learning_cost_type ?? "per_person";
  const biayaPelatihan =
    jenisBiaya === "per_activity"
      ? details.reduce((jumlah, detail) => jumlah + detail.learning_cost, 0)
      : pertama?.learning_cost;

  const values: LaporanFormValues = {
    tanggalMulai: resource.start_date,
    tanggalAkhir: resource.end_date,
    tanggalLibur: resource.holiday_dates ?? [],
    // metode & alokasi bisa kosong pada data lama hasil impor Excel
    metode: resource.learning_method ?? "",
    kota: resource.learning_city ?? "",
    alamat: resource.learning_location ?? "",
    jamExperiential: perDay(pertama?.experiental_learning_hours),
    jamSocial: perDay(pertama?.social_learning_hours),
    jamFormal: perDay(pertama?.formal_learning_hours),
    alokasiBiaya:
      resource.cost_allocation_entity_id === null ? "" : String(resource.cost_allocation_entity_id),
    entityPelapor: String(resource.entity_id),
    jenisBiaya,
    biayaPelatihan: biayaPelatihan === undefined ? "" : String(biayaPelatihan),
    peserta: details.map(toParticipant),
    akses: toAksesEntitas(resource.shares),
  };

  return { ...values, jamAsal: isianJam(values) };
}

/** Isian form -> body POST/PUT /api/training-realizations. */
export function toTrainingRealizationPayload(
  trainingId: string,
  form: LaporanFormValues,
): TrainingRealizationPayload {
  // jam dikalikan hari efektif; backend menghitung ulang angka yang sama untuk duration_days
  const hari = countEffectiveDays(form);
  const jamExperiential = toNumber(form.jamExperiential);
  const jamSocial = toNumber(form.jamSocial);
  const jamFormal = toNumber(form.jamFormal);
  const biayaPelatihan = toNumber(form.biayaPelatihan);
  const jumlahPeserta = form.peserta.length;
  const adaLokasi = needsLocation(form.metode);
  // tahun & bulan laporan mengikuti tanggal mulai, mis. "2026-03-16" -> 2026, 3
  const [tahun, bulan] = form.tanggalMulai.split("-").map(Number);
  // Jam/hari di form dibulatkan dari peserta pertama, sedangkan hasil upload
  // bisa berbeda per peserta atau tidak habis dibagi hari. Selama jam & tanggal
  // tidak diubah, jam tersimpan dipakai supaya simpan ulang tidak mengubahnya.
  const jamTetap = form.jamAsal !== undefined && isEqualDeep(form.jamAsal, isianJam(form));
  const jamDariForm: JamPeserta = {
    experiental_learning_hours: jamExperiential * hari,
    social_learning_hours: jamSocial * hari,
    formal_learning_hours: jamFormal * hari,
  };

  return {
    training_id: Number(trainingId),
    learning_method: form.metode,
    // pelatihan online tidak punya lokasi, jadi isian lama ikut dikosongkan
    learning_city: adaLokasi ? form.kota.trim() || null : null,
    learning_location: adaLokasi ? form.alamat.trim() || null : null,
    year: tahun,
    month: bulan,
    start_date: form.tanggalMulai,
    end_date: form.tanggalAkhir,
    holiday_dates: form.tanggalLibur,
    learning_hours_per_day: jamExperiential + jamSocial + jamFormal,
    learning_cost_type: form.jenisBiaya,
    // sudah dipastikan terisi oleh validasi form sebelum sampai ke sini
    cost_allocation_entity_id: Number(form.alokasiBiaya),
    // diabaikan backend untuk non-admin
    entity_id: form.entityPelapor ? Number(form.entityPelapor) : undefined,
    details: form.peserta.map((peserta, index) => ({
      employee_id: Number(peserta.pegawaiId),
      // yang disimpan backend adalah total jam selama pelatihan
      ...(jamTetap && peserta.jamTersimpan ? peserta.jamTersimpan : jamDariForm),
      learning_cost: learningCostShare(form.jenisBiaya, biayaPelatihan, jumlahPeserta, index),
      transport_cost: peserta.biayaTransport,
      perdiem_cost: peserta.biayaPerDiem,
      accomodation_cost: peserta.biayaPenginapan,
    })),
    shares: toSharesPayload(form.akses),
  };
}
