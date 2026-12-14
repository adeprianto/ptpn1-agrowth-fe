/**
 * API modul Rekrutmen. Semua lewat route handler `src/app/api/recruitments/**`
 * yang meneruskan ke backend `/api/v1/recruitments/...`.
 * Backend hanya mengizinkan akun Head Office (selain itu 403).
 */
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import {
  toOpsiProgram,
  toProgram,
  toProgramDetail,
  toProgramPayload,
  toRingkasan,
  toTahapanPayload,
  type OpsiProgram,
  type ProgramFormValues,
  type ProgramRekrutmen,
  type ProgramRekrutmenDetail,
  type RingkasanRekrutmen,
  type TahapanFormValues,
} from "../model/rekrutmen";
import type {
  RecruitmentOptions,
  RecruitmentProgramResource,
  RecruitmentStageMutationResponse,
  RecruitmentSummary,
} from "@/types/api/recruitment";

const BASE = "/api/recruitments";

export interface ProgramQuery {
  tahun: number;
  search?: string;
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** Hasil perubahan tahapan: program terbaru + peringatan yang tidak menolak simpan. */
export interface HasilTahapan {
  program: ProgramRekrutmenDetail;
  peringatan: string[];
}

const toHasilTahapan = (res: RecruitmentStageMutationResponse): HasilTahapan => ({
  program: toProgramDetail(res.program),
  peringatan: res.warnings,
});

/** GET /recruitments?year=&search=&sort=&direction=&page=&per_page= */
export async function getProgramList(query: ProgramQuery, signal?: AbortSignal) {
  const res = await apiGet<RecruitmentProgramResource[]>(
    BASE,
    {
      year: query.tahun,
      search: query.search,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return {
    rows: res.data.map(toProgram),
    meta: res.meta ?? {
      current_page: 1,
      per_page: res.data.length,
      total: res.data.length,
      last_page: 1,
      from: null,
      to: null,
    },
  };
}

/** GET /recruitments/summary?year= */
export async function getRingkasan(tahun: number, signal?: AbortSignal): Promise<RingkasanRekrutmen> {
  const res = await apiGet<RecruitmentSummary>(`${BASE}/summary`, { year: tahun }, signal);
  return toRingkasan(res.data);
}

/** GET /recruitments/years — tahun yang punya program, terbaru dulu */
export async function getTahunTersedia(signal?: AbortSignal): Promise<number[]> {
  const res = await apiGet<number[]>(`${BASE}/years`, undefined, signal);
  return res.data;
}

/** GET /recruitments/options — pilihan bidang & entitas tujuan di form program */
export async function getOpsiProgram(signal?: AbortSignal): Promise<OpsiProgram> {
  const res = await apiGet<RecruitmentOptions>(`${BASE}/options`, undefined, signal);
  return toOpsiProgram(res.data);
}

/** GET /recruitments/{id} — lengkap dengan tahapan */
export async function getProgram(id: string, signal?: AbortSignal): Promise<ProgramRekrutmenDetail> {
  const res = await apiGet<RecruitmentProgramResource>(`${BASE}/${id}`, undefined, signal);
  return toProgramDetail(res.data);
}

/** POST /recruitments */
export async function createProgram(form: ProgramFormValues): Promise<ProgramRekrutmen> {
  const res = await apiPost<RecruitmentProgramResource>(BASE, toProgramPayload(form));
  return toProgram(res.data);
}

/** PUT /recruitments/{id} */
export async function updateProgram(id: string, form: ProgramFormValues): Promise<ProgramRekrutmen> {
  const res = await apiPut<RecruitmentProgramResource>(`${BASE}/${id}`, toProgramPayload(form));
  return toProgram(res.data);
}

/** DELETE /recruitments/{id} — tahapan ikut terhapus */
export async function deleteProgram(id: string) {
  await apiDelete<null>(`${BASE}/${id}`);
}

/** POST /recruitments/{id}/stages — masuk sebagai tahapan terakhir */
export async function createTahapan(programId: string, form: TahapanFormValues): Promise<HasilTahapan> {
  const res = await apiPost<RecruitmentStageMutationResponse>(
    `${BASE}/${programId}/stages`,
    toTahapanPayload(form),
  );
  return toHasilTahapan(res.data);
}

/** PUT /recruitments/{id}/stages/{stage} */
export async function updateTahapan(
  programId: string,
  tahapanId: string,
  form: TahapanFormValues,
): Promise<HasilTahapan> {
  const res = await apiPut<RecruitmentStageMutationResponse>(
    `${BASE}/${programId}/stages/${tahapanId}`,
    toTahapanPayload(form),
  );
  return toHasilTahapan(res.data);
}

/** DELETE /recruitments/{id}/stages/{stage} — urutan dirapikan ulang 1..n */
export async function deleteTahapan(programId: string, tahapanId: string): Promise<HasilTahapan> {
  const res = await apiDelete<RecruitmentStageMutationResponse>(`${BASE}/${programId}/stages/${tahapanId}`);
  return toHasilTahapan(res.data);
}

/** PUT /recruitments/{id}/stages/reorder — body `{ stage_ids }`, harus lengkap */
export async function reorderTahapan(programId: string, tahapanIds: string[]): Promise<HasilTahapan> {
  const res = await apiPut<RecruitmentStageMutationResponse>(`${BASE}/${programId}/stages/reorder`, {
    stage_ids: tahapanIds.map(Number),
  });
  return toHasilTahapan(res.data);
}
