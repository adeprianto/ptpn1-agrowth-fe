import { apiGet } from "@/lib/http-client";
import type {
  EmployeeFilterOptions,
  EmployeeResource,
  EmployeeSortKey,
  EmployeeSummary,
} from "@/types/api/employee";
import {
  toEmployee,
  toEmployeeDetail,
  toEmployeeFilterOptions,
  toEmployeeSummary,
  type Pegawai,
  type PegawaiDetail,
  type PegawaiFilterOptions,
} from "../model/pegawai";

export type PegawaiSortKey = EmployeeSortKey;

/** Filter per kolom; list boleh berisi banyak nilai, teks = pencarian "mengandung". */
export interface PegawaiFilters {
  nik?: string;
  /** Daftar NIK persis (bukan "mengandung"), mis. hasil impor Excel */
  niks?: string[];
  name?: string;
  posisi?: string;
  entityIds?: string[];
  regionalIds?: string[];
  operasional?: string[];
  jobGroupIds?: string[];
  jobFunctionIds?: string[];
  levelBod?: string[];
  golonganPhdp?: string[];
  personGrade?: string[];
}

export interface PegawaiQuery extends PegawaiFilters {
  /** Pencarian nama & NIK sekaligus — dipakai tabel karyawan di detail entity */
  search?: string;
  /** Satu entity saja — dipakai tabel karyawan di detail entity */
  entityId?: string;
  sort?: PegawaiSortKey;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** GET /api/employees */
export async function getEmployeeList(query: PegawaiQuery = {}, signal?: AbortSignal) {
  const { data, meta } = await apiGet<EmployeeResource[]>(
    "/api/employees",
    {
      search: query.search,
      nik: query.nik,
      niks: query.niks,
      name: query.name,
      posisi: query.posisi,
      // Array dikirim apa adanya; http-client merakitnya jadi `entity_id[]=1&entity_id[]=2`,
      // bentuk yang dibaca Laravel sebagai array untuk whereIn.
      entity_id: query.entityIds?.length ? query.entityIds : query.entityId,
      regional_id: query.regionalIds,
      operasional: query.operasional,
      job_group_id: query.jobGroupIds,
      job_function_id: query.jobFunctionIds,
      level_bod: query.levelBod,
      golongan_phdp: query.golonganPhdp,
      person_grade: query.personGrade,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toEmployee), meta };
}

/** GET /api/employees/summary */
export async function getEmployeeSummary(signal?: AbortSignal) {
  const { data } = await apiGet<EmployeeSummary>(
    "/api/employees/summary",
    undefined,
    signal,
  );

  return toEmployeeSummary(data);
}

/** GET /api/employees/filter-options — isi checklist di header kolom */
export async function getEmployeeFilterOptions(
  signal?: AbortSignal,
): Promise<PegawaiFilterOptions> {
  const { data } = await apiGet<EmployeeFilterOptions>(
    "/api/employees/filter-options",
    undefined,
    signal,
  );

  return toEmployeeFilterOptions(data);
}

/** GET /api/employees/{id} — versi lengkap, termasuk riwayat pelatihan */
export async function getEmployeeDetail(
  id: string,
  signal?: AbortSignal,
): Promise<PegawaiDetail> {
  const { data } = await apiGet<EmployeeResource>(
    `/api/employees/${id}`,
    undefined,
    signal,
  );

  return toEmployeeDetail(data);
}

/**
 * GET /api/employees/random-sample — `total` pegawai acak dalam cakupan akun.
 *
 * `perLevel` = jumlah per level BOD, mis. { 1: 10, 4: 40 }; sisa `total` yang
 * belum dibagi diambil acak dari semua level. Level yang kekurangan pegawai
 * ditutup dari level lain, jadi jumlah hasilnya tetap `total` (selama pegawai
 * dalam cakupan akun cukup). Hasil terurut dari level BOD lalu nama.
 *
 * `entityId` mempersempitnya ke satu entity beserta unit di bawahnya — dipakai
 * laporan Program Budaya, yang pesertanya harus dari entity pelapor.
 */
export async function getRandomEmployees(
  total: number,
  perLevel: Record<number, number>,
  entityId?: string,
  signal?: AbortSignal,
): Promise<Pegawai[]> {
  const levels = Object.fromEntries(
    Object.entries(perLevel)
      .filter(([, jumlah]) => jumlah > 0)
      .map(([level, jumlah]) => [`levels[${level}]`, jumlah]),
  );

  const { data } = await apiGet<EmployeeResource[]>(
    "/api/employees/random-sample",
    { total, entity_id: entityId, ...levels },
    signal,
  );

  return data.map(toEmployee);
}
