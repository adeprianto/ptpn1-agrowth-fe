import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type { CompetencyGroupResource, CompetencyResource } from "@/types/api/competency";
import {
  toKompetensi,
  toKompetensiDetail,
  toKompetensiPayload,
  toRumpun,
  type KompetensiDetail,
  type KompetensiFormValues,
  type RumpunKompetensi,
} from "../model/kompetensi";

export interface KompetensiQuery {
  /** Kode, nama, definisi, atau salah satu skill/knowledge */
  search?: string;
  /** Kotak cari per kolom */
  kode?: string;
  nama?: string;
  /** Daftar centang rumpun */
  rumpunId?: string[];
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** GET /api/competencies */
export async function getKompetensiList(query: KompetensiQuery = {}, signal?: AbortSignal) {
  const { data, meta } = await apiGet<CompetencyResource[]>(
    "/api/competencies",
    {
      search: query.search,
      code: query.kode,
      name: query.nama,
      competency_group_id: query.rumpunId,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toKompetensi), meta };
}

/** GET /api/competencies/{id} */
export async function getKompetensi(id: string, signal?: AbortSignal): Promise<KompetensiDetail> {
  const { data } = await apiGet<CompetencyResource>(`/api/competencies/${id}`, undefined, signal);
  return toKompetensiDetail(data);
}

/** POST /api/competencies — kompetensi + skill/knowledge/spesialisasi + level 1-6 */
export async function createKompetensi(form: KompetensiFormValues): Promise<KompetensiDetail> {
  const { data } = await apiPost<CompetencyResource>("/api/competencies", toKompetensiPayload(form));
  return toKompetensiDetail(data);
}

/** PUT /api/competencies/{id} */
export async function updateKompetensi(id: string, form: KompetensiFormValues): Promise<KompetensiDetail> {
  const { data } = await apiPut<CompetencyResource>(`/api/competencies/${id}`, toKompetensiPayload(form));
  return toKompetensiDetail(data);
}

/** DELETE /api/competencies/{id} — ditolak (409) kalau masih dipakai jabatan */
export async function deleteKompetensi(id: string) {
  await apiDelete(`/api/competencies/${id}`);
}

/** GET /api/competency-groups — semua rumpun beserta jumlah kompetensinya */
export async function getRumpunList(signal?: AbortSignal): Promise<RumpunKompetensi[]> {
  const { data } = await apiGet<CompetencyGroupResource[]>("/api/competency-groups", undefined, signal);
  return data.map(toRumpun);
}

/** POST /api/competency-groups */
export async function createRumpun(nama: string) {
  await apiPost("/api/competency-groups", { name: nama });
}

/** PUT /api/competency-groups/{id} */
export async function updateRumpun(id: string, nama: string) {
  await apiPut(`/api/competency-groups/${id}`, { name: nama });
}

/** DELETE /api/competency-groups/{id} — ditolak (409) kalau rumpun masih berisi kompetensi */
export async function deleteRumpun(id: string) {
  await apiDelete(`/api/competency-groups/${id}`);
}
