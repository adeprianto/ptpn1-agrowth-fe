/**
 * Pemanggil API modul Onboarding (CKP). Semua lewat route handler
 * `src/app/api/onboarding/**` yang meneruskan ke backend `/api/v1/onboarding/...`.
 * Backend hanya mengizinkan akun Head Office (selain itu 403).
 */
import type { SelectOption } from "@/components/ui";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type { PositionTitleResource } from "@/types/api/master-data";
import type { RegionalResource } from "@/types/api/regional";
import type { ApiResponse } from "@/types/api/response";
import type { UnitListResource } from "@/types/api/unit";
import type {
  BatchCklCost,
  BatchDetail,
  BatchListItem,
  BatchPayload,
  CklCostPayload,
  EmployeeLookupItem,
  EntityOptionItem,
  IdName,
  OnboardingOptions,
  OnboardingSummary,
  ParticipantDetail,
  ParticipantListItem,
  ParticipantListParams,
  ParticipantPayload,
  PhasePlacementsPayload,
  PlacementSheet,
  PlacementsPayload,
  ProgressParams,
  ProgressRow,
} from "../types/onboarding";

// ---------- opsi & ringkasan ----------

/** GET /api/onboarding/options */
export const getOnboardingOptions = (signal?: AbortSignal): Promise<ApiResponse<OnboardingOptions>> =>
  apiGet<OnboardingOptions>("/api/onboarding/options", undefined, signal);

/** GET /api/onboarding/summary — tanpa batchId: batch berjalan, kalau tidak ada yang terbaru */
export const getOnboardingSummary = (batchId?: number, signal?: AbortSignal): Promise<ApiResponse<OnboardingSummary>> =>
  apiGet<OnboardingSummary>("/api/onboarding/summary", { batch_id: batchId }, signal);

// ---------- batch ----------

/** GET /api/onboarding/batches — tidak dipaginasi, terbaru dulu */
export const getBatches = (signal?: AbortSignal): Promise<ApiResponse<BatchListItem[]>> =>
  apiGet<BatchListItem[]>("/api/onboarding/batches", undefined, signal);

/** GET /api/onboarding/batches/{id} */
export const getBatch = (id: number, signal?: AbortSignal): Promise<ApiResponse<BatchDetail>> =>
  apiGet<BatchDetail>(`/api/onboarding/batches/${id}`, undefined, signal);

/** POST /api/onboarding/batches */
export const createBatch = (payload: BatchPayload): Promise<ApiResponse<BatchDetail>> =>
  apiPost<BatchDetail>("/api/onboarding/batches", payload);

/** PUT /api/onboarding/batches/{id} */
export const updateBatch = (id: number, payload: BatchPayload): Promise<ApiResponse<BatchDetail>> =>
  apiPut<BatchDetail>(`/api/onboarding/batches/${id}`, payload);

/** DELETE /api/onboarding/batches/{id} — ditolak (422) kalau batch masih berisi CKP */
export const deleteBatch = (id: number): Promise<ApiResponse<null>> =>
  apiDelete<null>(`/api/onboarding/batches/${id}`);

/** GET /api/onboarding/batches/{id}/ckl-costs */
export const getBatchCklCost = (batchId: number, signal?: AbortSignal): Promise<ApiResponse<BatchCklCost>> =>
  apiGet<BatchCklCost>(`/api/onboarding/batches/${batchId}/ckl-costs`, undefined, signal);

/** PUT /api/onboarding/batches/{id}/ckl-costs — replace penuh kedua kegiatan */
export const saveBatchCklCost = (batchId: number, payload: CklCostPayload): Promise<ApiResponse<BatchCklCost>> =>
  apiPut<BatchCklCost>(`/api/onboarding/batches/${batchId}/ckl-costs`, payload);

/** GET /api/onboarding/batches/{id}/placements — lembar "Isi lokasi per tahap" */
export const getPlacementSheet = (batchId: number, signal?: AbortSignal): Promise<ApiResponse<PlacementSheet>> =>
  apiGet<PlacementSheet>(`/api/onboarding/batches/${batchId}/placements`, undefined, signal);

/** PUT /api/onboarding/batches/{id}/placements — semua perubahan disimpan atau tidak sama sekali */
export const savePhasePlacements = (batchId: number, payload: PhasePlacementsPayload): Promise<ApiResponse<PlacementSheet>> =>
  apiPut<PlacementSheet>(`/api/onboarding/batches/${batchId}/placements`, payload);

// ---------- peserta (CKP) ----------

/** GET /api/onboarding/participants (dipaginasi; total di `meta`) */
export const getParticipants = (params: ParticipantListParams = {}, signal?: AbortSignal) =>
  apiGet<ParticipantListItem[]>("/api/onboarding/participants", { ...params }, signal);

/** GET /api/onboarding/participants/{id} */
export const getParticipant = (id: number, signal?: AbortSignal): Promise<ApiResponse<ParticipantDetail>> =>
  apiGet<ParticipantDetail>(`/api/onboarding/participants/${id}`, undefined, signal);

/** POST /api/onboarding/participants */
export const createParticipant = (payload: ParticipantPayload): Promise<ApiResponse<ParticipantDetail>> =>
  apiPost<ParticipantDetail>("/api/onboarding/participants", payload);

/** PUT /api/onboarding/participants/{id} — lokasi tahap CKP tidak ikut berubah */
export const updateParticipant = (id: number, payload: ParticipantPayload): Promise<ApiResponse<ParticipantDetail>> =>
  apiPut<ParticipantDetail>(`/api/onboarding/participants/${id}`, payload);

/** DELETE /api/onboarding/participants/{id} — permanen, lokasi semua tahap ikut terhapus */
export const deleteParticipant = (id: number): Promise<ApiResponse<null>> =>
  apiDelete<null>(`/api/onboarding/participants/${id}`);

/** PUT /api/onboarding/participants/{id}/placements — ganti lokasi semua tahap CKP */
export const saveParticipantPlacements = (id: number, payload: PlacementsPayload): Promise<ApiResponse<ParticipantDetail>> =>
  apiPut<ParticipantDetail>(`/api/onboarding/participants/${id}/placements`, payload);

/** GET /api/onboarding/progress (dipaginasi; total di `meta`) */
export const getProgress = (params: ProgressParams = {}, signal?: AbortSignal) =>
  apiGet<ProgressRow[]>("/api/onboarding/progress", { ...params }, signal);

/** GET /api/onboarding/employee-lookup — kurang dari 2 huruf selalu kosong */
export const lookupEmployees = (search: string, signal?: AbortSignal): Promise<ApiResponse<EmployeeLookupItem[]>> =>
  apiGet<EmployeeLookupItem[]>("/api/onboarding/employee-lookup", { search }, signal);

// ---------- opsi dropdown dari API Organisasi ----------

/** Semua unit beserta regional dan komoditas tiap fasilitasnya (GET /api/units). */
export async function getEntityOptions(signal?: AbortSignal): Promise<ApiResponse<EntityOptionItem[]>> {
  const res = await apiGet<UnitListResource[]>("/api/units", { per_page: 1000, sort: "name" }, signal);

  const data = res.data.map((unit): EntityOptionItem => {
    const commodityName = (id: number | null) => unit.komoditas.find((k) => k.id === id)?.name;
    const categoryName = (id: number | null) => unit.jenis.find((j) => j.id === id)?.name;

    return {
      id: unit.id,
      name: unit.name,
      regional: unit.regional ? { id: unit.regional.id, name: unit.regional.name } : null,
      operationals: unit.operasional.map((op) => ({
        id: op.id,
        commodity: commodityName(op.business_type_id) ?? categoryName(op.operational_category_id) ?? op.code,
      })),
    };
  });

  return { success: res.success, message: res.message, data };
}

/** GET /api/regionals — untuk filter regional */
export async function getRegionalOptions(signal?: AbortSignal): Promise<ApiResponse<IdName[]>> {
  const res = await apiGet<RegionalResource[]>("/api/regionals", { per_page: 100 }, signal);
  return { success: res.success, message: res.message, data: res.data.map((r) => ({ id: r.id, name: r.name })) };
}

/** Cari jabatan untuk dropdown (GET /api/position-titles?search=); jumlahnya ribuan, jadi dicari ke server. */
export async function searchPositionTitles(search: string, signal?: AbortSignal): Promise<SelectOption[]> {
  const res = await apiGet<PositionTitleResource[]>("/api/position-titles", { search: search.trim(), per_page: 20 }, signal);
  return res.data.map((t) => ({ value: String(t.id), label: t.name }));
}
