/**
 * Model Rekrutmen.
 *
 * Satu program rekrutmen punya beberapa tahapan seleksi berurutan. Yang
 * dicatat per tahapan hanya jumlah peserta (angka, tanpa data orang) dan satu
 * angka total biaya. Tanggal tahapan boleh kosong untuk saat ini. Semua biaya
 * dibebankan ke Head Office.
 */
import type { SelectOption } from "@/components/ui";
import { BULAN_PANJANG } from "@/lib/format";
import type {
  EntityTypeCode,
  RecruitmentOptions,
  RecruitmentParticipantGroup,
  RecruitmentProgramPayload,
  RecruitmentProgramResource,
  RecruitmentStagePayload,
  RecruitmentStageResource,
  RecruitmentSummary,
} from "@/types/api/recruitment";

export const REKRUTMEN_PATH = "/dashboard/rekrutmen";

/* -------------------------------------------------------------------------- */
/* Program & tahapan                                                           */
/* -------------------------------------------------------------------------- */

export interface TahapanRekrutmen {
  id: string;
  urutan: number;
  nama: string;
  /** null = belum ada tanggal */
  mulai: string | null;
  selesai: string | null;
  peserta: number;
  biaya: number;
  /** Persen dari peserta tahap sebelumnya; null untuk tahap pertama */
  persenLolos: number | null;
  /** Peserta lebih banyak dari tahap sebelumnya */
  melebihiSebelumnya: boolean;
}

export interface ProgramRekrutmen {
  id: string;
  nama: string;
  tahun: number;
  keterangan: string | null;
  bidang: string | null;
  bidangLabel: string | null;
  vendorId: string | null;
  vendor: string | null;
  entitasId: string | null;
  entitas: string | null;
  bebanEntity: string | null;
  jumlahTahapan: number;
  totalBiaya: number;
  /** Peserta tahap pertama; null kalau belum ada tahapan */
  pesertaAwal: number | null;
  /** Peserta tahap terakhir; null kalau belum ada tahapan */
  lolosAkhir: number | null;
}

export interface ProgramRekrutmenDetail extends ProgramRekrutmen {
  tahapan: TahapanRekrutmen[];
}

export function toTahapan(
  resource: RecruitmentStageResource,
): TahapanRekrutmen {
  return {
    id: String(resource.id),
    urutan: resource.sort_order,
    nama: resource.name,
    mulai: resource.start_date,
    selesai: resource.end_date,
    peserta: resource.participant_count,
    biaya: resource.cost,
    persenLolos: resource.pass_rate_from_previous,
    melebihiSebelumnya: resource.exceeds_previous,
  };
}

export function toProgram(
  resource: RecruitmentProgramResource,
): ProgramRekrutmen {
  return {
    id: String(resource.id),
    nama: resource.name,
    tahun: resource.year,
    keterangan: resource.description,
    bidang: resource.field,
    bidangLabel: resource.field_label,
    vendorId: resource.vendor?.id != null ? String(resource.vendor.id) : null,
    vendor: resource.vendor?.name ?? null,
    entitasId: resource.entity ? String(resource.entity.id) : null,
    entitas: resource.entity?.name ?? null,
    bebanEntity: resource.budget_entity?.name ?? null,
    jumlahTahapan: resource.total_stages,
    totalBiaya: resource.total_cost,
    pesertaAwal: resource.initial_participants,
    lolosAkhir: resource.final_participants,
  };
}

export function toProgramDetail(
  resource: RecruitmentProgramResource,
): ProgramRekrutmenDetail {
  return {
    ...toProgram(resource),
    tahapan: [...(resource.stages ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(toTahapan),
  };
}

/** 42.5 -> "42,5%" */
export function formatPersen(value: number | null): string {
  return value === null
    ? "-"
    : `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
}

/* -------------------------------------------------------------------------- */
/* Ringkasan                                                                   */
/* -------------------------------------------------------------------------- */

export interface RingkasanRekrutmen {
  jumlahProgram: number;
  totalBiaya: number;
  pesertaAwal: number;
  lolosAkhir: number;
  perBulan: { bulan: number; label: string; tahapan: number; biaya: number }[];
  tanpaTanggal: { tahapan: number; biaya: number };
  perBidang: KelompokPeserta[];
  perEntitas: KelompokPeserta[];
}

export interface KelompokPeserta {
  key: string | null;
  label: string;
  program: number;
  pesertaAwal: number;
  lolosAkhir: number;
}

const toKelompok = (group: RecruitmentParticipantGroup): KelompokPeserta => ({
  key: group.key === null ? null : String(group.key),
  label: group.label,
  program: group.programs,
  pesertaAwal: group.initial_participants,
  lolosAkhir: group.final_participants,
});

export function toRingkasan(summary: RecruitmentSummary): RingkasanRekrutmen {
  return {
    jumlahProgram: summary.total_programs,
    totalBiaya: summary.total_cost,
    pesertaAwal: summary.total_initial_participants,
    lolosAkhir: summary.total_final_participants,
    perBulan: summary.monthly.map((row) => ({
      bulan: row.month,
      label: BULAN_PANJANG[row.month - 1].slice(0, 3),
      tahapan: row.stages,
      biaya: row.cost,
    })),
    tanpaTanggal: {
      tahapan: summary.undated.stages,
      biaya: summary.undated.cost,
    },
    perBidang: (summary.by_field ?? []).map(toKelompok),
    perEntitas: (summary.by_entity ?? []).map(toKelompok),
  };
}

/* -------------------------------------------------------------------------- */
/* Form program                                                                */
/* -------------------------------------------------------------------------- */

export interface ProgramFormValues {
  nama: string;
  tahun: string;
  keterangan: string;
  bidang: string;
  vendorId: string;
  vendorNama: string;
  entitasId: string;
  entitasNama: string;
}

export function emptyProgramForm(tahun: number): ProgramFormValues {
  return {
    nama: "",
    tahun: String(tahun),
    keterangan: "",
    bidang: "",
    vendorId: "",
    vendorNama: "",
    entitasId: "",
    entitasNama: "",
  };
}

export function toProgramFormValues(data: ProgramRekrutmen): ProgramFormValues {
  return {
    nama: data.nama,
    tahun: String(data.tahun),
    keterangan: data.keterangan ?? "",
    bidang: data.bidang ?? "",
    vendorId: data.vendorId ?? "",
    vendorNama: data.vendor ?? "",
    entitasId: data.entitasId ?? "",
    entitasNama: data.entitas ?? "",
  };
}

export function toProgramPayload(
  form: ProgramFormValues,
): RecruitmentProgramPayload {
  return {
    name: form.nama.trim(),
    year: Number(form.tahun),
    description: form.keterangan.trim() || null,
    field: form.bidang,
    entity_id: Number(form.entitasId),
    vendor_id: form.vendorId ? Number(form.vendorId) : null,
  };
}

const TIPE_ENTITAS: Record<EntityTypeCode, string> = {
  HEAD_OFFICE: "Head Office",
  REGIONAL: "Regional",
  UNIT: "Unit",
};

export interface OpsiProgram {
  bidang: SelectOption[];
  entitas: SelectOption[];
}

export function toOpsiProgram(Options: RecruitmentOptions): OpsiProgram {
  return {
    bidang: Options.fields.map((field) => ({
      value: field.value,
      label: field.label,
    })),
    entitas: Options.entities.map((entity) => ({
      value: String(entity.id),
      label:
        entity.type === "HEAD_OFFICE"
          ? entity.name
          : `${entity.name} (${TIPE_ENTITAS[entity.type]})`,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* Form tahapan                                                                */
/* -------------------------------------------------------------------------- */

export interface TahapanFormValues {
  nama: string;
  mulai: string;
  selesai: string;
  /** Angka murni; "" = belum diisi */
  peserta: string;
  /** Angka murni (isi CurrencyInput); "" = belum diisi */
  biaya: string;
}

export const emptyTahapanForm: TahapanFormValues = {
  nama: "",
  mulai: "",
  selesai: "",
  peserta: "",
  biaya: "",
};

export function toTahapanFormValues(data: TahapanRekrutmen): TahapanFormValues {
  return {
    nama: data.nama,
    mulai: data.mulai ?? "",
    selesai: data.selesai ?? "",
    peserta: String(data.peserta),
    biaya: data.biaya === 0 ? "" : String(data.biaya),
  };
}

export function toTahapanPayload(
  form: TahapanFormValues,
): RecruitmentStagePayload {
  return {
    name: form.nama.trim(),
    start_date: form.mulai || null,
    end_date: form.selesai || null,
    participant_count: Number(form.peserta || 0),
    cost: Number(form.biaya || 0),
  };
}
