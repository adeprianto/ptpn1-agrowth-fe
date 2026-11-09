import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type {
  PositionTitleResource,
  PositionTitleSummaryResource,
} from "@/types/api/master-data";
import {
  toJabatan,
  toJabatanSummary,
  toPositionTitlePayload,
  type Jabatan,
  type JabatanInput,
} from "../model/positionTitle";

/** Pintasan dari kartu ringkasan */
export type JabatanStatusFilter = "unused" | "incomplete";

export interface JabatanQuery {
  /** Pencarian gabungan kode + nama + nama SAP */
  search?: string;
  /** Kotak cari per kolom */
  kode?: string;
  nama?: string;
  namaSap?: string;
  /** Daftar centang — "none" berarti belum diisi */
  level?: string[];
  jobGroupIds?: string[];
  jobFunctionIds?: string[];
  status?: JabatanStatusFilter;
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** GET /api/position-titles */
export async function getPositionTitles(query: JabatanQuery = {}, signal?: AbortSignal) {
  const { data, meta } = await apiGet<PositionTitleResource[]>(
    "/api/position-titles",
    {
      search: query.search,
      code: query.kode,
      name: query.nama,
      name_sap: query.namaSap,
      level_bod: query.level,
      job_group_id: query.jobGroupIds,
      job_function_id: query.jobFunctionIds,
      status: query.status,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toJabatan), meta };
}

/** GET /api/position-titles/summary — angka kartu ringkasan */
export async function getPositionTitleSummary(signal?: AbortSignal) {
  const { data } = await apiGet<PositionTitleSummaryResource>(
    "/api/position-titles/summary",
    undefined,
    signal,
  );
  return toJabatanSummary(data);
}

/** GET /api/position-titles/{id} */
export async function getPositionTitle(id: string, signal?: AbortSignal): Promise<Jabatan> {
  const { data } = await apiGet<PositionTitleResource>(
    `/api/position-titles/${id}`,
    undefined,
    signal,
  );
  return toJabatan(data);
}

/** POST /api/position-titles */
export async function createPositionTitle(input: JabatanInput) {
  const { data } = await apiPost<PositionTitleResource>(
    "/api/position-titles",
    toPositionTitlePayload(input),
  );
  return toJabatan(data);
}

/** PUT /api/position-titles/{id} */
export async function updatePositionTitle(id: string, input: JabatanInput) {
  const { data } = await apiPut<PositionTitleResource>(
    `/api/position-titles/${id}`,
    toPositionTitlePayload(input),
  );
  return toJabatan(data);
}

/** DELETE /api/position-titles/{id} — 409 kalau masih dipegang pegawai */
export async function deletePositionTitle(id: string) {
  await apiDelete(`/api/position-titles/${id}`);
}
