import type { SelectOption } from "@/components/ui";
import { apiGet, apiPost } from "@/lib/http-client";
import type { PositionTitleResource } from "@/types/api/master-data";
import type {
  EmployeeFilterOptions,
  EmployeeFormOptions,
  EmployeePayload,
  EmployeeStoreResult,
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
import { toPegawaiFormPilihan, type PegawaiFormPilihan } from "../model/pegawaiForm";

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
  positionTitleIds?: string[];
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
      position_title_id: query.positionTitleIds,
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

/** Jumlah NIK per request, supaya alamat request tidak terlalu panjang (= batas per_page backend). */
const NIK_PER_REQUEST = 100;

/**
 * Pegawai per NIK untuk daftar NIK persis, mis. hasil impor Excel. Otomatis
 * dibatasi cakupan akun; NIK yang tidak ditemukan tidak ada di hasilnya.
 */
export async function getEmployeesByNik(niks: string[]): Promise<Map<string, Pegawai>> {
  const unik = [...new Set(niks)];
  const result = new Map<string, Pegawai>();

  for (let i = 0; i < unik.length; i += NIK_PER_REQUEST) {
    const batch = unik.slice(i, i + NIK_PER_REQUEST);
    const { rows } = await getEmployeeList({ niks: batch, perPage: batch.length });
    for (const pegawai of rows) result.set(pegawai.nik, pegawai);
  }

  return result;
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
  /** Hanya pilihan dari pegawai entity ini (tabel karyawan di detail entity) */
  entityId?: string,
): Promise<PegawaiFilterOptions> {
  const { data } = await apiGet<EmployeeFilterOptions>(
    "/api/employees/filter-options",
    { entity_id: entityId },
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

/** GET /api/employees/form-options — entity & pilihan isian form tambah pegawai */
export async function getEmployeeFormOptions(signal?: AbortSignal): Promise<PegawaiFormPilihan> {
  const { data } = await apiGet<EmployeeFormOptions>("/api/employees/form-options", undefined, signal);

  return toPegawaiFormPilihan(data);
}

/** Opsi jabatan untuk dropdown, dengan level BOD-nya di label. */
function toJabatanOption(title: PositionTitleResource): SelectOption {
  return {
    value: String(title.id),
    label: title.level_bod ? `${title.name} · ${title.level_bod.label}` : title.name,
  };
}

/** Cari jabatan (GET /api/position-titles?search=); jumlahnya ribuan, jadi dicari ke server. */
export async function searchJabatan(search: string, signal?: AbortSignal): Promise<SelectOption[]> {
  const { data } = await apiGet<PositionTitleResource[]>(
    "/api/position-titles",
    { search: search.trim() || undefined, per_page: 20 },
    signal,
  );

  return data.map(toJabatanOption);
}

/**
 * Jabatan master yang namanya persis sama dengan teks jabatan dari laporan
 * (huruf besar/kecil diabaikan), atau null kalau tidak ada yang persis.
 */
export async function findJabatanByName(name: string | null, signal?: AbortSignal): Promise<SelectOption | null> {
  const text = name?.trim().toLowerCase();
  if (!text) return null;

  const { data } = await apiGet<PositionTitleResource[]>("/api/position-titles", { search: name, per_page: 20 }, signal);
  const match = data.find(
    (title) => title.name.trim().toLowerCase() === text || title.name_sap?.trim().toLowerCase() === text,
  );

  return match ? toJabatanOption(match) : null;
}

/**
 * POST /api/employees. Kalau ada peserta belum terdaftar dengan no SAP = NIK
 * ini (atau `unregistered_participant_id` diisi), keikutsertaannya langsung
 * dipindahkan ke pegawai baru; hasilnya di `relink`.
 */
export async function createEmployee(payload: EmployeePayload) {
  const { data, message } = await apiPost<EmployeeStoreResult>("/api/employees", payload);

  return { id: String(data.employee.id), relink: data.relink, message };
}
