/**
 * Peserta laporan PSDM yang belum ada di data karyawan (hasil upload Excel).
 * Datanya dilengkapi di sini; begitu no SAP cocok dengan data karyawan,
 * backend memindahkan semua laporannya ke karyawan itu.
 */
import type { BadgeTone, SelectOption } from "@/components/ui";
import { KATEGORI_PSDM, PSDM_HUB, SLUG_SEMUA_KATEGORI } from "@/features/laporan-psdm/model/section";
import type {
  UnregisteredParticipantPayload,
  UnregisteredParticipantResource,
  UnregisteredParticipantStatus,
} from "@/types/api/unregistered-participant";

export const PESERTA_BELUM_TERDAFTAR_HREF = "/dashboard/peserta-belum-terdaftar";

export type StatusPeserta = UnregisteredParticipantStatus;

export const STATUS_PESERTA: Record<StatusPeserta, { label: string; tone: BadgeTone }> = {
  incomplete: { label: "Belum lengkap", tone: "amber" },
  complete: { label: "Lengkap", tone: "blue" },
  resolved: { label: "Terhubung ke karyawan", tone: "emerald" },
};

export const STATUS_OPTIONS: SelectOption[] = (Object.keys(STATUS_PESERTA) as StatusPeserta[]).map(
  (status) => ({ value: status, label: STATUS_PESERTA[status].label }),
);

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

const FIELD_LABEL: Record<UnregisteredParticipantResource["missing_fields"][number], string> = {
  name: "nama",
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

export interface PesertaBelumTerdaftar {
  id: string;
  sap: string | null;
  nama: string | null;
  levelBod: string | null;
  jabatan: string | null;
  entityId: string | null;
  entityNama: string | null;
  status: StatusPeserta;
  /** mis. "nama, level BOD" */
  belumDiisi: string[];
  karyawan: { nik: string; nama: string } | null;
  jumlahLaporan: number;
  laporan: LaporanPeserta[];
}

/** Isian form ubah; teks kosong = dikosongkan. */
export interface PesertaFormValues {
  sap: string;
  nama: string;
  levelBod: string;
  jabatan: string;
  entityId: string;
}

/** Halaman kategori laporan dari kode kategori RKAP; kategori di luar PSDM ke halaman konsolidasi. */
function laporanHref(id: number, kodeKategori: string | undefined): string {
  const slug = KATEGORI_PSDM.find((kategori) => kategori.kode === kodeKategori)?.slug ?? SLUG_SEMUA_KATEGORI;

  return `${PSDM_HUB.href}/${slug}/${id}`;
}

export function toPesertaBelumTerdaftar(resource: UnregisteredParticipantResource): PesertaBelumTerdaftar {
  return {
    id: String(resource.id),
    sap: resource.sap,
    nama: resource.name,
    levelBod: resource.level_bod,
    jabatan: resource.position,
    entityId: resource.entity_id === null ? null : String(resource.entity_id),
    entityNama: resource.entity?.name ?? null,
    status: resource.status,
    belumDiisi: resource.missing_fields.map((field) => FIELD_LABEL[field]),
    karyawan: resource.resolved_employee
      ? { nik: resource.resolved_employee.nik, nama: resource.resolved_employee.name }
      : null,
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
        href: laporanHref(report.id as number, report.rkap_category?.code),
      })),
  };
}

export function toPesertaFormValues(peserta: PesertaBelumTerdaftar): PesertaFormValues {
  return {
    sap: peserta.sap ?? "",
    nama: peserta.nama ?? "",
    levelBod: peserta.levelBod ?? "",
    jabatan: peserta.jabatan ?? "",
    entityId: peserta.entityId ?? "",
  };
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

export function toPesertaPayload(values: PesertaFormValues): UnregisteredParticipantPayload {
  return {
    sap: orNull(values.sap),
    name: orNull(values.nama),
    level_bod: orNull(values.levelBod),
    position: orNull(values.jabatan),
    entity_id: values.entityId ? Number(values.entityId) : null,
  };
}
