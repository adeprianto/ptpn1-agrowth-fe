import type { BadgeTone } from "@/components/ui";
import type { EntityType } from "@/types/api/entity";
import type {
  EmployeeEntity,
  EmployeeFilterOptions,
  EmployeeResource,
  EmployeeSummary,
  EmployeeTrainingHistory,
} from "@/types/api/employee";
import {
  ENTITY_TIPE_BY_TYPE,
  type EntityTipe,
} from "@/features/organisasi/model/entity";
import {
  toMasterItem,
  type MasterItem,
} from "@/features/organisasi/model/masterData";
import { laporanPsdmHref } from "@/features/laporan-psdm/model/section";

export type { EntityTipe };

/** Satu pegawai dalam bentuk yang dipakai komponen daftar. */
export interface Pegawai {
  id: string;
  nama: string;
  /** Kode SAP pegawai (kolom nik di backend) */
  nik: string;
  penempatanNama: string;
  /** Konteks induk, mis. "Regional 3" untuk Unit, "Head Office" untuk Regional */
  penempatanInduk: string | null;
  penempatanTipe: EntityTipe | null;
  /**
   * Regional tempat pegawai bernaung. Pegawai Head Office tidak punya
   * regional, jadi diisi "Head Office".
   */
  regional: string;
  jabatan: string | null;
  jobGroup: string | null;
  jobFunction: string | null;
  /** 0 (BOD) – 7 (BOC), diformat lewat `levelBodLabel` */
  levelBod: number | null;
  /** Baris operasional unit tempat pegawai bekerja */
  operasionalJenis: MasterItem | null;
  operasionalKomoditas: string | null;
  golonganPhdp: string | null;
  personGrade: string | null;
  status: string | null;
}

export interface PegawaiSummary {
  totalKaryawan: number;
  totalHo: number;
  totalRegional: number;
  totalUnit: number;
}

/** Satu pelatihan yang diikuti: laporan PSDM atau angkatan PLDP. */
export interface RiwayatPelatihan {
  id: string;
  sumber: "psdm" | "pldp";
  kode: string | null;
  nama: string;
  /** Kategori pembiayaan (PSDM) atau angkatan & bidang (PLDP) */
  keterangan: string | null;
  penyelenggara: string | null;
  tanggalMulai: string | null;
  tanggalSelesai: string | null;
  jam: number;
  biaya: number;
  status: EmployeeTrainingHistory["status"];
  /** Detail laporan PSDM / angkatan PLDP */
  href: string;
}

export const SUMBER_RIWAYAT: Record<RiwayatPelatihan["sumber"], { label: string; tone: BadgeTone }> = {
  psdm: { label: "PSDM", tone: "blue" },
  pldp: { label: "PLDP", tone: "violet" },
};

export function toTrainingHistory(row: EmployeeTrainingHistory): RiwayatPelatihan {
  return {
    id: row.id,
    sumber: row.sumber,
    kode: row.kode,
    nama: row.nama ?? "-",
    keterangan: row.keterangan,
    penyelenggara: row.penyelenggara,
    tanggalMulai: row.tanggal_mulai,
    tanggalSelesai: row.tanggal_selesai,
    jam: row.jam,
    biaya: row.biaya,
    status: row.status,
    href:
      row.sumber === "pldp"
        ? `/dashboard/pldp/${row.sumber_id}`
        : laporanPsdmHref(row.sumber_id, row.kategori_kode),
  };
}

/**
 * Halaman yang menampilkan riwayat seorang peserta: detail pegawai, atau
 * detail peserta belum terdaftar. null kalau tidak ada keduanya.
 */
export function pesertaDetailHref(peserta: {
  pegawaiId: string | null;
  belumTerdaftarId?: string | null;
}): string | null {
  if (peserta.pegawaiId) return `/dashboard/pegawai/${peserta.pegawaiId}`;
  if (peserta.belumTerdaftarId) return `/dashboard/peserta-belum-terdaftar/${peserta.belumTerdaftarId}`;
  return null;
}

/** Pegawai lengkap dari GET /employees/{id}. */
export interface PegawaiDetail extends Pegawai {
  tempatLahir: string | null;
  /** ISO date (YYYY-MM-DD) */
  tanggalLahir: string | null;
  usia: number | null;
  jenisKelamin: "Laki-laki" | "Perempuan" | null;
  komoditas: string | null;
  penugasan: string | null;
  ksoNonKso: string | null;
  employeeGroup: string | null;
  employeeSubgroup: string | null;
  pendidikan: string | null;
  jurusan: string | null;
  tanggalPensiun: string | null;
  tanggalAcuanMasaKerja: string | null;
  masaKerjaTahun: number | null;
  pelatihanDiikuti: number;
  totalJamPelatihan: number;
  riwayatPelatihan: RiwayatPelatihan[];
}

/** Isi checklist filter kolom di tabel pegawai. */
export interface PegawaiFilterOptions {
  entities: { id: string; nama: string; tipe: EntityTipe }[];
  regionals: { id: string; nama: string; tipe: EntityTipe }[];
  operasional: { key: string; jenis: MasterItem | null; komoditas: string | null }[];
  jabatan: MasterItem[];
  jobGroups: MasterItem[];
  jobFunctions: MasterItem[];
  levelBod: number[];
  golonganPhdp: string[];
  personGrade: string[];
}

/**
 * Regional penempatan seorang pegawai, diturunkan dari hierarki entity
 * (Head Office -> Regional -> Unit):
 *
 * - pegawai Unit     -> regionalnya adalah entity induk
 * - pegawai Regional -> entity-nya sendiri sudah regional
 * - pegawai HO       -> tidak bernaung di regional mana pun
 */
export function getPlacementRegional(
  entity:
    | (Pick<EmployeeEntity, "type" | "name"> & { parent: { name: string } | null })
    | null
    | undefined,
): string {
  if (!entity) return "-";
  if (entity.type === "HEAD_OFFICE") return "Head Office";
  if (entity.type === "REGIONAL") return entity.name;

  return entity.parent?.name ?? "-";
}

export function toEmployee(resource: EmployeeResource): Pegawai {
  return {
    id: String(resource.id),
    nama: resource.nama_lengkap || resource.name,
    nik: resource.nik,
    penempatanNama: resource.entity?.name ?? "-",
    penempatanInduk: resource.entity?.parent?.name ?? null,
    penempatanTipe: resource.entity
      ? ENTITY_TIPE_BY_TYPE[resource.entity.type]
      : null,
    regional: getPlacementRegional(resource.entity),
    jabatan: resource.jabatan?.name ?? null,
    jobGroup: resource.jabatan?.job_group?.name ?? null,
    jobFunction: resource.jabatan?.job_function?.name ?? null,
    levelBod: resource.jabatan?.level_bod ?? null,
    operasionalJenis: resource.entity_operational?.jenis
      ? toMasterItem(resource.entity_operational.jenis)
      : null,
    operasionalKomoditas: resource.entity_operational?.komoditas?.name ?? null,
    golonganPhdp: resource.golongan_phdp || null,
    personGrade: resource.person_grade || null,
    status: resource.status,
  };
}


export function toEmployeeDetail(resource: EmployeeResource): PegawaiDetail {
  return {
    ...toEmployee(resource),
    tempatLahir: resource.tempat_lahir,
    tanggalLahir: resource.tanggal_lahir,
    usia: resource.usia,
    jenisKelamin:
      resource.jenis_kelamin === "L"
        ? "Laki-laki"
        : resource.jenis_kelamin === "P"
          ? "Perempuan"
          : null,
    komoditas: resource.komoditas?.name ?? null,
    penugasan: resource.penugasan,
    ksoNonKso: resource.kso_non_kso,
    employeeGroup: resource.employee_group,
    employeeSubgroup: resource.employee_subgroup,
    pendidikan: resource.pendidikan,
    jurusan: resource.jurusan,
    tanggalPensiun: resource.tanggal_pensiun,
    tanggalAcuanMasaKerja: resource.tanggal_acuan_masa_kerja,
    masaKerjaTahun: resource.masa_kerja_tahun,
    pelatihanDiikuti: resource.pelatihan?.total_diikuti ?? 0,
    totalJamPelatihan: resource.pelatihan?.total_jam ?? 0,
    riwayatPelatihan: resource.pelatihan?.riwayat.map(toTrainingHistory) ?? [],
  };
}

export function toEmployeeSummary(resource: EmployeeSummary): PegawaiSummary {
  return {
    totalKaryawan: resource.total_karyawan,
    totalHo: resource.total_head_office,
    totalRegional: resource.total_regional,
    totalUnit: resource.total_unit,
  };
}

const toEntityOption = (entity: { id: number; name: string; type: EntityType }) => ({
  id: String(entity.id),
  nama: entity.name,
  tipe: ENTITY_TIPE_BY_TYPE[entity.type],
});

export function toEmployeeFilterOptions(
  resource: EmployeeFilterOptions,
): PegawaiFilterOptions {
  return {
    entities: resource.entities.map(toEntityOption),
    regionals: resource.regionals.map(toEntityOption),
    operasional: resource.operasional.map((row) => ({
      key: row.key,
      jenis: row.jenis ? toMasterItem(row.jenis) : null,
      komoditas: row.komoditas?.name ?? null,
    })),
    jabatan: resource.position_titles.map(toMasterItem),
    jobGroups: resource.job_groups.map(toMasterItem),
    jobFunctions: resource.job_functions.map(toMasterItem),
    levelBod: resource.level_bod,
    golonganPhdp: resource.golongan_phdp,
    personGrade: resource.person_grade,
  };
}

/**
 * Label level jabatan (enum BodLevel di backend): 0 = "BOD" (direksi),
 * 1-6 = "BOD-n", 7 = "BOC" (komisaris), "-" kalau jabatannya tidak punya level.
 */
export function levelBodLabel(level: number | null): string {
  if (level === null) return "-";
  if (level === 0) return "BOD";
  if (level === 7) return "BOC";
  return `BOD-${level}`;
}

/**
 * Warna badge status pegawai. Status dari SAP tidak cuma Aktif/Non-aktif —
 * ada Penugasan KSO, MBT, CDT, dan lain-lain, jadi selain dua nilai yang
 * dikenali semuanya diberi warna "perlu perhatian".
 */
export function statusTone(status: string | null): BadgeTone {
  const normalized = status?.toLowerCase().trim() ?? "";

  if (normalized === "") return "slate";
  if (normalized === "aktif" || normalized === "active") return "emerald";
  if (normalized === "inactive" || normalized === "non-aktif") return "rose";
  return "amber";
}

/** Label "Kebun · Teh" untuk baris operasional seorang pegawai. */
export function operationalLabel(
  jenis: { label: string } | null,
  komoditas: string | null,
): string {
  return [jenis?.label, komoditas].filter(Boolean).join(" · ") || "-";
}
