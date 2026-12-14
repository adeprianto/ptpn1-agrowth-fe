/**
 * API modul Assessment. Semua lewat route handler `src/app/api/assessments/**`
 * yang meneruskan ke backend `/api/v1/assessments/...`. Backend hanya
 * mengizinkan akun Head Office (selain itu 403).
 */
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type {
  AssessmentActivityResource,
  AssessmentOptions,
  AssessmentSummary,
} from "@/types/api/assessment";
import {
  biayaEfektif,
  FeedbackFormValues,
  PesertaAssessment,
  toFeedbackPayload,
  toKegiatan,
  toKegiatanDetail,
  toKegiatanPayload,
  toPesertaPayload,
  toRingkasan,
  type BarisPeserta,
  type BiayaAssessment,
  type KegiatanAssessment,
  type KegiatanAssessmentDetail,
  type KegiatanFormValues,
  type RingkasanAssessment,
} from "../model/assessment";

const BASE = "/api/assessments";

export interface KegiatanQuery {
  tahun: number;
  bulan?: string[];
  vendorId?: string[];
  search?: string;
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** GET /api/assessments?year=&month[]=&vendor_id[]=&search=&sort=&direction=&page=&per_page= */
export async function getKegiatanList(
  query: KegiatanQuery,
  signal?: AbortSignal,
) {
  const { data, meta } = await apiGet<AssessmentActivityResource[]>(
    BASE,
    {
      year: query.tahun,
      month: query.bulan,
      vendor_id: query.vendorId,
      search: query.search,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toKegiatan), meta };
}

/** GET /api/assessments/summary?year= */
export async function getRingkasan(
  tahun: number,
  signal?: AbortSignal,
): Promise<RingkasanAssessment> {
  const { data } = await apiGet<AssessmentSummary>(
    `${BASE}/summary`,
    { year: tahun },
    signal,
  );
  return toRingkasan(data);
}

/** GET /api/assessments/options — tahun yang punya kegiatan, terbaru dulu */
export async function getTahunTersedia(
  signal?: AbortSignal,
): Promise<number[]> {
  const { data } = await apiGet<AssessmentOptions>(
    `${BASE}/options`,
    undefined,
    signal,
  );
  return data.years;
}

/** GET /api/assessments/options?year= — vendor yang dipakai kegiatan pada satu tahun (filter kolom vendor) */
export async function getVendorTerpakai(tahun: number, signal?: AbortSignal) {
  const { data } = await apiGet<AssessmentOptions>(
    `${BASE}/options`,
    { year: tahun },
    signal,
  );
  return data.vendors.map((vendor) => ({
    value: String(vendor.id),
    label: vendor.name,
  }));
}

/** GET /api/assessments/{id} — lengkap dengan peserta */
export async function getKegiatan(
  id: string,
  signal?: AbortSignal,
): Promise<KegiatanAssessmentDetail> {
  const { data } = await apiGet<AssessmentActivityResource>(
    `${BASE}/${id}`,
    undefined,
    signal,
  );
  return toKegiatanDetail(data);
}

/** Daftar peserta + aturan biaya -> isi `participants` di body request. */
function pesertaPayload(baris: BarisPeserta[], biaya: BiayaAssessment) {
  const biayaAkhir = biayaEfektif(baris, biaya);
  return baris.map((item, index) => toPesertaPayload(item, biayaAkhir[index]));
}

/**
 * POST /api/assessments — kegiatan sekaligus pesertanya dalam satu request,
 * jadi kalau ada peserta yang ditolak, kegiatannya pun tidak dibuat.
 */
export async function createKegiatan(
  form: KegiatanFormValues,
  baris: BarisPeserta[],
): Promise<KegiatanAssessmentDetail> {
  const { data } = await apiPost<AssessmentActivityResource>(BASE, {
    ...toKegiatanPayload(form),
    participants: pesertaPayload(baris, {
      jenis: form.jenisBiaya,
      nominal: form.biayaNominal,
    }),
  });
  return toKegiatanDetail(data);
}

/** PUT /api/assessments/{id} */
export async function updateKegiatan(
  id: string,
  form: KegiatanFormValues,
): Promise<KegiatanAssessment> {
  const { data } = await apiPut<AssessmentActivityResource>(
    `${BASE}/${id}`,
    toKegiatanPayload(form),
  );
  return toKegiatan(data);
}

/** DELETE /api/assessments/{id} — peserta ikut terhapus */
export async function deleteKegiatan(id: string) {
  await apiDelete<null>(`${BASE}/${id}`);
}

/** PUT /api/assessments/{id}/participants — ganti seluruh daftar peserta */
export async function syncPeserta(
  id: string,
  baris: BarisPeserta[],
  biaya: BiayaAssessment,
): Promise<KegiatanAssessmentDetail> {
  const { data } = await apiPut<AssessmentActivityResource>(
    `${BASE}/${id}/participants`,
    {
      participants: pesertaPayload(baris, biaya),
    },
  );
  return toKegiatanDetail(data);
}

/** POST /api/assessments/{id}/feedbacks */
export async function createFeedback(
  kegiatanId: string,
  form: FeedbackFormValues,
  peserta: PesertaAssessment[],
  tersimpan: Map<string, number>,
): Promise<KegiatanAssessmentDetail> {
  const { data } = await apiPost<AssessmentActivityResource>(
    `${BASE}/${kegiatanId}/feedbacks`,
    toFeedbackPayload(form, peserta, tersimpan),
  );
  return toKegiatanDetail(data);
}

/** PUT /api/assessments/{id}/feedbacks/{feedbackId} — ganti seluruh peserta feedback */
export async function updateFeedback(
  kegiatanId: string,
  feedbackId: string,
  form: FeedbackFormValues,
  peserta: PesertaAssessment[],
  tersimpan: Map<string, number>,
): Promise<KegiatanAssessmentDetail> {
  const { data } = await apiPut<AssessmentActivityResource>(
    `${BASE}/${kegiatanId}/feedbacks/${feedbackId}`,
    toFeedbackPayload(form, peserta, tersimpan),
  );
  return toKegiatanDetail(data);
}

/** DELETE /api/assessments/{id}/feedbacks/{feedbackId} — pesertanya kembali "belum dapat feedback" */
export async function deleteFeedback(
  kegiatanId: string,
  feedbackId: string,
): Promise<KegiatanAssessmentDetail> {
  const { data } = await apiDelete<AssessmentActivityResource>(
    `${BASE}/${kegiatanId}/feedbacks/${feedbackId}`,
  );
  return toKegiatanDetail(data);
}
