/**
 * Pemanggil API Anggaran RKAP dan periode pengisiannya, lewat route handler
 * `src/app/api/rkap/**` yang meneruskan ke backend `/api/v1/rkap/...`
 * (docs/PLAN-ANGGARAN-RKAP.md §4.3). Hak akses dicek backend: Unit 403,
 * Regional hanya regionalnya sendiri, konsolidasi + periode Head Office saja.
 */
import { downloadFile } from "@/lib/download-file";
import {
  apiDelete,
  apiGet,
  apiPost,
  apiPostFormWithProgress,
  apiPut,
  type UploadCallbacks,
} from "@/lib/http-client";
import type {
  RkapBudgetExtensionPayload,
  RkapBudgetPayload,
  RkapBudgetPeriod,
  RkapBudgetPeriodPayload,
  RkapBudgetSheet,
  RkapBudgetSummary,
  RkapBudgetUploadPreview,
  RkapTargetPayload,
  RkapTargetSheet,
} from "@/types/api/rkap-budget";

export interface AnggaranRkapQuery {
  tahun: number;
  /** Kosong untuk admin = Head Office; akun Regional selalu regionalnya sendiri */
  entityId?: number | null;
}

/** GET /api/rkap/budgets?year=&entity_id= */
export const getAnggaranRkap = async (
  query: AnggaranRkapQuery,
  signal?: AbortSignal,
): Promise<RkapBudgetSheet> =>
  (
    await apiGet<RkapBudgetSheet>(
      "/api/rkap/budgets",
      { year: query.tahun, entity_id: query.entityId ?? undefined },
      signal,
    )
  ).data;

/** PUT /api/rkap/budgets */
export const simpanAnggaranRkap = async (
  payload: RkapBudgetPayload,
): Promise<RkapBudgetSheet> =>
  (await apiPut<RkapBudgetSheet>("/api/rkap/budgets", payload)).data;

/** GET /api/rkap/budgets/summary?year= */
export const getKonsolidasi = async (
  tahun: number,
  signal?: AbortSignal,
): Promise<RkapBudgetSummary> =>
  (
    await apiGet<RkapBudgetSummary>(
      "/api/rkap/budgets/summary",
      { year: tahun },
      signal,
    )
  ).data;

/** GET /api/rkap/budget-periods/{year} */
export const getPeriode = async (
  tahun: number,
  signal?: AbortSignal,
): Promise<RkapBudgetPeriod> =>
  (
    await apiGet<RkapBudgetPeriod>(
      `/api/rkap/budget-periods/${tahun}`,
      undefined,
      signal,
    )
  ).data;

/** PUT /api/rkap/budget-periods/{year} */
export const simpanPeriode = async (
  tahun: number,
  payload: RkapBudgetPeriodPayload,
): Promise<RkapBudgetPeriod> =>
  (await apiPut<RkapBudgetPeriod>(`/api/rkap/budget-periods/${tahun}`, payload))
    .data;

/** PUT /api/rkap/budget-periods/{year}/extensions/{entity} — membuat atau mengganti */
export const simpanPerpanjangan = async (
  tahun: number,
  entityId: number,
  payload: RkapBudgetExtensionPayload,
): Promise<RkapBudgetPeriod> =>
  (
    await apiPut<RkapBudgetPeriod>(
      `/api/rkap/budget-periods/${tahun}/extensions/${entityId}`,
      payload,
    )
  ).data;

/** DELETE /api/rkap/budget-periods/{year}/extensions/{entity} */
export const hapusPerpanjangan = async (
  tahun: number,
  entityId: number,
): Promise<RkapBudgetPeriod> =>
  (
    await apiDelete<RkapBudgetPeriod>(
      `/api/rkap/budget-periods/${tahun}/extensions/${entityId}`,
    )
  ).data;

/** GET /api/rkap/budgets/upload/template — berisi angka tersimpan entity + tahun itu */
export const downloadTemplateAnggaran = (tahun: number, entityId: number): Promise<void> =>
  downloadFile(
    `/api/rkap/budgets/upload/template?year=${tahun}&entity_id=${entityId}`,
    // nama cadangan; nama dari backend tidak terbaca lewat link unduh sementara
    `template-anggaran-rkap-${entityId}-${tahun}.xlsx`,
  );

/** POST /api/rkap/budgets/upload/preview — baca + validasi file, tanpa menyimpan */
export async function previewUploadAnggaran(
  file: File,
  tahun: number,
  entityId: number,
  callbacks?: UploadCallbacks,
): Promise<RkapBudgetUploadPreview> {
  const form = new FormData();
  form.append("file", file);
  form.append("year", String(tahun));
  form.append("entity_id", String(entityId));

  // XHR supaya progres unggah file terbaca
  const { data } = await apiPostFormWithProgress<RkapBudgetUploadPreview>(
    "/api/rkap/budgets/upload/preview",
    form,
    callbacks,
  );

  return data;
}

/** POST /api/rkap/budgets/upload/commit — simpan hasil pratinjau; balikannya lembar terbaru */
export const commitUploadAnggaran = async (token: string): Promise<RkapBudgetSheet> =>
  (
    await apiPost<RkapBudgetSheet>("/api/rkap/budgets/upload/commit", {
      upload_token: token,
    })
  ).data;

/** GET /api/rkap/targets?year=&entity_id= */
export const getTargetRkap = async (
  query: AnggaranRkapQuery,
  signal?: AbortSignal,
): Promise<RkapTargetSheet> =>
  (
    await apiGet<RkapTargetSheet>(
      "/api/rkap/targets",
      { year: query.tahun, entity_id: query.entityId ?? undefined },
      signal,
    )
  ).data;

/** PUT /api/rkap/targets */
export const simpanTargetRkap = async (
  payload: RkapTargetPayload,
): Promise<RkapTargetSheet> =>
  (await apiPut<RkapTargetSheet>("/api/rkap/targets", payload)).data;
