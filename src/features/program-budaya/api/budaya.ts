import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type {
  CultureActivityEntityResource,
  CultureActivityResource,
  CultureActivitySummary,
  CultureProgramResource,
} from "@/types/api/budaya";
import type { EntityResource, EntityType } from "@/types/api/entity";
import {
  toKegiatan,
  toKegiatanDetail,
  toKegiatanPayload,
  toLaporanEntity,
  toLaporanEntityPayload,
  toProgram,
  toProgramPayload,
  toKonsolidasiBudaya,
  type FilterKonsolidasiBudaya,
  type KategoriKegiatan,
  type KonsolidasiBudaya,
  type KegiatanBudayaDetail,
  type KegiatanFormValues,
  type LaporanEntity,
  type LaporanEntityFormValues,
  type ProgramBudaya,
  type ProgramFormValues,
} from "../model/budaya";
import {
  buatKonsolidasiDummy,
  jedaDummy,
} from "../model/konsolidasiBudayaDummy";

/** GET /api/culture-programs: program semua tahun, tahun terbaru dulu lalu urut id */
export async function getProgramBudayaList(
  signal?: AbortSignal,
): Promise<ProgramBudaya[]> {
  const { data } = await apiGet<CultureProgramResource[]>(
    "/api/culture-programs",
    undefined,
    signal,
  );

  return data.map(toProgram);
}

/** POST /api/culture-programs: hanya akun Head Office */
export async function createProgram(
  form: ProgramFormValues,
): Promise<ProgramBudaya> {
  const { data } = await apiPost<CultureProgramResource>(
    "/api/culture-programs",
    toProgramPayload(form),
  );

  return toProgram(data);
}

/** PUT /api/culture-programs/{id}: hanya akun Head Office */
export async function updateProgram(
  id: string,
  form: ProgramFormValues,
): Promise<ProgramBudaya> {
  const { data } = await apiPut<CultureProgramResource>(
    `/api/culture-programs/${id}`,
    toProgramPayload(form),
  );

  return toProgram(data);
}

/** DELETE /api/culture-programs/{id}: ditolak (409) bila program sudah punya kegiatan */
export async function deleteProgram(id: string) {
  await apiDelete(`/api/culture-programs/${id}`);
}

export interface KegiatanQuery {
  programId?: string;
  /** Cari di nama kegiatan */
  nama?: string;
  kategori?: KategoriKegiatan[];
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/**
 * GET /api/culture-activities: kegiatan yang punya laporan dari entity dalam
 * cakupan akun, ditambah kegiatan yang belum punya laporan sama sekali.
 */
export async function getKegiatanList(
  query: KegiatanQuery = {},
  signal?: AbortSignal,
) {
  const { data, meta } = await apiGet<CultureActivityResource[]>(
    "/api/culture-activities",
    {
      culture_program_id: query.programId,
      search: query.nama,
      category: query.kategori,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toKegiatan), meta };
}

export interface RingkasanBudaya {
  /** Kegiatan yang sudah punya laporan dari entity dalam cakupan akun */
  jumlahKegiatan: number;
  /** Keikutsertaan: karyawan di daftar peserta seluruh laporan */
  jumlahPeserta: number;
  /** Karyawan unik dari daftar peserta */
  jumlahKaryawan: number;
  totalJam: number;
  totalBiaya: number;
}

/** GET /api/culture-activities/summary: kosongkan `programId` untuk seluruh program */
export async function getRingkasanBudaya(
  programId?: string,
  signal?: AbortSignal,
): Promise<RingkasanBudaya> {
  const { data } = await apiGet<CultureActivitySummary>(
    "/api/culture-activities/summary",
    { culture_program_id: programId },
    signal,
  );

  return {
    jumlahKegiatan: data.total_activities,
    jumlahPeserta: data.total_participants,
    jumlahKaryawan: data.unique_employees,
    totalJam: data.total_learning_hours,
    totalBiaya: data.total_cost,
  };
}

/** GET /api/culture-activities/{id}: lengkap dengan laporan entity dan pesertanya */
export async function getKegiatan(
  id: string,
  signal?: AbortSignal,
): Promise<KegiatanBudayaDetail> {
  const { data } = await apiGet<CultureActivityResource>(
    `/api/culture-activities/${id}`,
    undefined,
    signal,
  );

  return toKegiatanDetail(data);
}

/** POST /api/culture-activities */
export async function createKegiatan(
  form: KegiatanFormValues,
  hariEfektif: number,
) {
  const { data } = await apiPost<CultureActivityResource>(
    "/api/culture-activities",
    toKegiatanPayload(form, hariEfektif),
  );

  return toKegiatan(data);
}

/** PUT /api/culture-activities/{id} */
export async function updateKegiatan(
  id: string,
  form: KegiatanFormValues,
  hariEfektif: number,
) {
  const { data } = await apiPut<CultureActivityResource>(
    `/api/culture-activities/${id}`,
    toKegiatanPayload(form, hariEfektif),
  );

  return toKegiatan(data);
}

/** DELETE /api/culture-activities/{id}: laporan entity dan pesertanya ikut terhapus */
export async function deleteKegiatan(id: string) {
  await apiDelete(`/api/culture-activities/${id}`);
}

/* -------------------------------------------------------------------------- */
/* Laporan per entity                                                          */
/* -------------------------------------------------------------------------- */

/** POST /api/culture-activities/{id}/entity-reports */
export async function createLaporanEntity(
  kegiatanId: string,
  form: LaporanEntityFormValues,
  hariEfektif: number | null,
): Promise<LaporanEntity> {
  const { data } = await apiPost<CultureActivityEntityResource>(
    `/api/culture-activities/${kegiatanId}/entity-reports`,
    toLaporanEntityPayload(form, true, hariEfektif),
  );

  return toLaporanEntity(data);
}

/** PUT /api/culture-activities/{id}/entity-reports/{laporanId} */
export async function updateLaporanEntity(
  kegiatanId: string,
  laporanId: string,
  form: LaporanEntityFormValues,
  hariEfektif: number | null,
): Promise<LaporanEntity> {
  const { data } = await apiPut<CultureActivityEntityResource>(
    `/api/culture-activities/${kegiatanId}/entity-reports/${laporanId}`,
    toLaporanEntityPayload(form, false, hariEfektif),
  );

  return toLaporanEntity(data);
}

/** DELETE /api/culture-activities/{id}/entity-reports/{laporanId}: pesertanya ikut terhapus */
export async function deleteLaporanEntity(
  kegiatanId: string,
  laporanId: string,
) {
  await apiDelete(
    `/api/culture-activities/${kegiatanId}/entity-reports/${laporanId}`,
  );
}

/**
 * PUT /api/culture-activities/{id}/entity-reports/{laporanId}/participants
 *
 * Daftar dikirim utuh: backend menyamakan peserta laporan dengan daftar ini.
 * Karyawannya harus dari entity pelapor atau unit di bawahnya; jumlahnya tidak
 * dibatasi.
 */
export async function syncPesertaLaporan(
  kegiatanId: string,
  laporanId: string,
  pegawaiIds: string[],
): Promise<LaporanEntity> {
  const { data } = await apiPut<CultureActivityEntityResource>(
    `/api/culture-activities/${kegiatanId}/entity-reports/${laporanId}/participants`,
    { employee_ids: pegawaiIds.map(Number) },
  );

  return toLaporanEntity(data);
}

export interface EntityPelapor {
  id: string;
  nama: string;
  tipe: EntityType;
}

/**
 * Entity yang boleh dipakai akun ini untuk melapor: Head Office dan Regional
 * dalam cakupannya (GET /api/entities sudah dibatasi backend). Akun Unit
 * mendapat daftar kosong karena laporan budaya hanya di tingkat HO / Regional.
 */
export async function getEntityPelapor(
  signal?: AbortSignal,
): Promise<EntityPelapor[]> {
  const [headOffice, regionals] = await Promise.all([
    apiGet<EntityResource[]>(
      "/api/entities",
      { type: "HEAD_OFFICE", per_page: 100 },
      signal,
    ),
    apiGet<EntityResource[]>(
      "/api/entities",
      { type: "REGIONAL", per_page: 100 },
      signal,
    ),
  ]);

  return [...headOffice.data, ...regionals.data].map((entity) => ({
    id: String(entity.id),
    nama: entity.name,
    tipe: entity.type,
  }));
}

/* -------------------------------------------------------------------------- */
/* Konsolidasi (khusus Head Office / admin)                                    */
/* -------------------------------------------------------------------------- */


/**
 * Rangkuman laporan semua entity untuk Head Office.
 *
 * shortcut: Fase 1 memakai data dummy; Fase 2 ganti ke
 * apiGet("/api/culture-activities/consolidation") lalu hapus konsolidasiBudayaDummy.ts dan DataContohNotice di KonsolidasiBudaya.
 */
export async function getKonsolidasiBudaya(
  filter: FilterKonsolidasiBudaya,
  signal?: AbortSignal,
): Promise<KonsolidasiBudaya> {
  const programs = await getProgramBudayaList(signal);
  await jedaDummy(400, signal);

  return toKonsolidasiBudaya(buatKonsolidasiDummy(filter, programs));
}
