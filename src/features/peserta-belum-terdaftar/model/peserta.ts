/**
 * Peserta laporan PSDM dan angkatan PLDP yang belum ada di data karyawan.
 * Datanya dilengkapi di sini; begitu no SAP cocok dengan data karyawan,
 * backend memindahkan semua laporan dan keikutsertaan PLDP-nya ke karyawan itu.
 */
import type { BadgeTone, SelectOption } from "@/components/ui";
import { laporanPsdmHref } from "@/features/laporan-psdm/model/section";
import {
  toTrainingHistory,
  type RiwayatPelatihan,
} from "@/features/pegawai/model/pegawai";
import type {
  UnregisteredParticipantPayload,
  UnregisteredParticipantResource,
  UnregisteredParticipantStatus,
} from "@/types/api/unregistered-participant";

export const PESERTA_BELUM_TERDAFTAR_HREF =
  "/dashboard/peserta-belum-terdaftar";

/** Form Tambah Pegawai yang diisi dari data peserta ini. */
export const daftarkanPegawaiHref = (pesertaId: string) =>
  `/dashboard/pegawai/create?peserta=${pesertaId}`;

export type StatusPeserta = UnregisteredParticipantStatus;

export const STATUS_PESERTA: Record<
  StatusPeserta,
  { label: string; tone: BadgeTone }
> = {
  incomplete: { label: "Belum lengkap", tone: "amber" },
  complete: { label: "Lengkap", tone: "blue" },
  resolved: { label: "Terhubung ke karyawan", tone: "emerald" },
};

export const STATUS_OPTIONS: SelectOption[] = (
  Object.keys(STATUS_PESERTA) as StatusPeserta[]
).map((status) => ({ value: status, label: STATUS_PESERTA[status].label }));

/** Sama dengan UnregisteredParticipants::LEVELS di backend. */
export const LEVEL_BOD_OPTIONS: SelectOption[] = [
  "BOD",
  "BOD-1",
  "BOD-2",
  "BOD-3",
  "BOD-4",
  "BOD-5",
  "BOD-6",
  "BOC",
].map((level) => ({ value: level, label: level }));

const FIELD_LABEL: Record<
  UnregisteredParticipantResource["missing_fields"][number],
  string
> = {
  name: "nama",
  jenis_kelamin: "jenis kelamin",
  level_bod: "level BOD",
  entity_id: "entity",
};

export interface LaporanPeserta {
  id: string;
  kodeProgram: string;
  namaProgram: string;
  tanggalMulai: string | null;
  tanggalAkhir: string | null;
  kategori: string;
  alokasiBiaya: string;
  jam: number;
  biaya: number;
  /** Halaman detail laporan di modul Laporan PSDM */
  href: string;
}

export interface AngkatanPeserta {
  id: string;
  /** mis. "PLDP I · Angkatan 12" */
  label: string;
  tanggalMulai: string | null;
  tanggalAkhir: string | null;
  /** Halaman detail angkatan di modul PLDP */
  href: string;
}

export interface PesertaBelumTerdaftar {
  id: string;
  sap: string | null;
  nama: string | null;
  jenisKelamin: "L" | "P" | null;
  levelBod: string | null;
  jabatan: string | null;
  entityId: string | null;
  entityNama: string | null;
  status: StatusPeserta;
  /** mis. "nama, level BOD" */
  belumDiisi: string[];
  karyawan: { id: string; nik: string; nama: string } | null;
  jumlahLaporan: number;
  laporan: LaporanPeserta[];
  jumlahAngkatanPldp: number;
  angkatanPldp: AngkatanPeserta[];
  /** Hanya di detail: riwayat PSDM + PLDP, sama dengan detail pegawai */
  riwayat: RiwayatPelatihan[];
  totalPelatihan: number;
  totalJamPelatihan: number;
}

/** Isian form ubah; teks kosong = dikosongkan. */
export interface PesertaFormValues {
  sap: string;
  nama: string;
  /** "L" / "P" / "" */
  jenisKelamin: string;
  levelBod: string;
  jabatan: string;
  entityId: string;
}

export function toPesertaBelumTerdaftar(
  resource: UnregisteredParticipantResource,
): PesertaBelumTerdaftar {
  return {
    id: String(resource.id),
    sap: resource.sap,
    nama: resource.name,
    jenisKelamin: resource.jenis_kelamin,
    levelBod: resource.level_bod,
    jabatan: resource.position,
    entityId: resource.entity_id === null ? null : String(resource.entity_id),
    entityNama: resource.entity?.name ?? null,
    status: resource.status,
    belumDiisi: resource.missing_fields.map((field) => FIELD_LABEL[field]),
    karyawan: resource.resolved_employee
      ? {
          id: String(resource.resolved_employee.id),
          nik: resource.resolved_employee.nik,
          nama: resource.resolved_employee.name,
        }
      : null,
    riwayat: resource.pelatihan?.riwayat.map(toTrainingHistory) ?? [],
    totalPelatihan: resource.pelatihan?.total_diikuti ?? 0,
    totalJamPelatihan: resource.pelatihan?.total_jam ?? 0,
    jumlahLaporan: resource.reports_count ?? resource.reports?.length ?? 0,
    laporan: (resource.reports ?? [])
      .filter((report) => report.id !== null)
      .map((report) => ({
        id: String(report.id),
        kodeProgram: report.program_code ?? "-",
        namaProgram: report.program_name ?? "-",
        tanggalMulai: report.start_date,
        tanggalAkhir: report.end_date,
        kategori: report.rkap_category?.name ?? "-",
        alokasiBiaya: report.cost_allocation ?? "-",
        jam: report.duration_learning_hours,
        biaya: report.total_cost,
        href: laporanPsdmHref(report.id as number, report.rkap_category?.code),
      })),
    jumlahAngkatanPldp:
      resource.program_batches_count ?? resource.program_batches?.length ?? 0,
    angkatanPldp: (resource.program_batches ?? []).map((batch) => ({
      id: String(batch.id),
      label: [
        batch.program_code ?? batch.program_name ?? "PLDP",
        batch.batch_number === null
          ? "Angkatan -"
          : `Angkatan ${batch.batch_number}`,
      ].join(" · "),
      tanggalMulai: batch.start_date,
      tanggalAkhir: batch.end_date,
      href: `/dashboard/pldp/${batch.id}`,
    })),
  };
}

export function toPesertaFormValues(
  peserta: PesertaBelumTerdaftar,
): PesertaFormValues {
  return {
    sap: peserta.sap ?? "",
    nama: peserta.nama ?? "",
    jenisKelamin: peserta.jenisKelamin ?? "",
    levelBod: peserta.levelBod ?? "",
    jabatan: peserta.jabatan ?? "",
    entityId: peserta.entityId ?? "",
  };
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

export function toPesertaPayload(
  values: PesertaFormValues,
): UnregisteredParticipantPayload {
  return {
    sap: orNull(values.sap),
    name: orNull(values.nama),
    jenis_kelamin: values.jenisKelamin === "L" || values.jenisKelamin === "P" ? values.jenisKelamin : null,
    level_bod: orNull(values.levelBod),
    position: orNull(values.jabatan),
    entity_id: values.entityId ? Number(values.entityId) : null,
  };
}
