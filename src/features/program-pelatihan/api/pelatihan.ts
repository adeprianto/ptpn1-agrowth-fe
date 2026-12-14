import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type {
  TrainingCompetencyType,
  TrainingHrDevelopmentType,
  TrainingLearningSector,
  TrainingNextCodeResource,
  TrainingResource,
} from "@/types/api/training";
import {
  toTraining,
  toTrainingPayload,
  type Pelatihan,
  type PelatihanInput,
} from "../model/pelatihan";

export interface PelatihanQuery {
  /** Pencarian gabungan nama pelatihan + tag */
  search?: string;
  /** Kotak cari per kolom */
  kode?: string;
  nama?: string;
  penyelenggara?: string;
  tag?: string;
  /** Daftar centang — boleh lebih dari satu nilai */
  tags?: string[];
  /** Id penyelenggara yang dicentang di filter kolom Penyelenggara */
  penyelenggaraIds?: string[];
  jenisPsdm?: TrainingHrDevelopmentType[];
  /** Buang jenis ini, mis. Laporan PSDM tanpa Program Budaya */
  kecualiJenisPsdm?: TrainingHrDevelopmentType[];
  jenisKompetensi?: TrainingCompetencyType[];
  bidang?: TrainingLearningSector[];
  status?: string[];
  /** Halaman PSDM per financing: hanya program yang punya laporan ber-financing ini (kode), dan jumlah laporan & peserta hanya dari laporan itu */
  kategoriRealisasi?: string;
  /** Hanya program yang punya laporan (milik entity akun); dipakai halaman konsolidasi PSDM */
  adaRealisasi?: boolean;
  /** Sertakan jumlah peserta laporan per HO / Regional */
  pesertaPerEntity?: boolean;
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** GET /api/trainings */
export async function getTrainingList(
  query: PelatihanQuery = {},
  signal?: AbortSignal,
) {
  const { data, meta } = await apiGet<TrainingResource[]>(
    "/api/trainings",
    {
      search: query.search,
      code: query.kode,
      name: query.nama,
      vendor: query.penyelenggara,
      vendor_id: query.penyelenggaraIds,
      tag: query.tag,
      tags: query.tags,
      hr_development_type: query.jenisPsdm,
      exclude_hr_development_type: query.kecualiJenisPsdm,
      competency_type: query.jenisKompetensi,
      learning_sector: query.bidang,
      status: query.status,
      realization_category: query.kategoriRealisasi,
      has_realizations: query.adaRealisasi ? 1 : undefined,
      with_participants_per_entity: query.pesertaPerEntity ? 1 : undefined,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toTraining), meta };
}

/**
 * Opsi dropdown program aktif untuk laporan PSDM, dicari lewat kode / nama /
 * tag. Semua program bisa dipakai di halaman financing mana pun. Label memuat
 * kode program.
 */
export async function searchProgramLaporanOptions(
  query: string,
  signal?: AbortSignal,
): Promise<{ value: string; label: string }[]> {
  const { rows } = await getTrainingList(
    {
      search: query || undefined,
      status: ["1"],
      sort: "name",
      direction: "asc",
      perPage: 50,
    },
    signal,
  );
  return rows.map((row) => ({
    value: row.id,
    label: row.kode ? `${row.kode} — ${row.nama}` : row.nama,
  }));
}

/** GET /api/trainings/tags — isi checklist filter kolom Tag */
export async function getTrainingTags(signal?: AbortSignal): Promise<string[]> {
  const { data } = await apiGet<string[]>("/api/trainings/tags", undefined, signal);
  return data;
}

/**
 * GET /api/trainings/vendors — isi checklist filter kolom Penyelenggara: hanya
 * penyelenggara program yang bisa tampil di halaman itu. Batasan halaman sama
 * dengan `getTrainingList` (financing, ada laporan, jenis pengembangan).
 */
export async function getTrainingVendorOptions(
  query: Pick<PelatihanQuery, "kategoriRealisasi" | "adaRealisasi" | "jenisPsdm" | "kecualiJenisPsdm"> = {},
  signal?: AbortSignal,
): Promise<{ value: string; label: string }[]> {
  const { data } = await apiGet<{ id: number; name: string }[]>(
    "/api/trainings/vendors",
    {
      realization_category: query.kategoriRealisasi,
      has_realizations: query.adaRealisasi ? 1 : undefined,
      hr_development_type: query.jenisPsdm,
      exclude_hr_development_type: query.kecualiJenisPsdm,
    },
    signal,
  );
  return data.map((vendor) => ({ value: String(vendor.id), label: vendor.name }));
}

/**
 * GET /api/trainings/next-code — kode yang akan dipakai program baru, mis.
 * "SERT-HC-294". Hanya pratinjau: backend membuat ulang kodenya saat
 * menyimpan, jadi dua orang yang menyimpan bersamaan tidak bentrok.
 */
export async function getNextTrainingCode(
  jenisPsdm: TrainingHrDevelopmentType,
  jenisKompetensi: TrainingCompetencyType,
  signal?: AbortSignal,
): Promise<string | null> {
  const { data } = await apiGet<TrainingNextCodeResource>(
    "/api/trainings/next-code",
    { hr_development_type: jenisPsdm, competency_type: jenisKompetensi },
    signal,
  );

  return data.code;
}

/** GET /api/trainings/{id} */
export async function getTraining(
  id: string,
  signal?: AbortSignal,
): Promise<Pelatihan> {
  const { data } = await apiGet<TrainingResource>(
    `/api/trainings/${id}`,
    undefined,
    signal,
  );

  return toTraining(data);
}

/** POST /api/trainings */
export async function createTraining(input: PelatihanInput) {
  const { data } = await apiPost<TrainingResource>(
    "/api/trainings",
    toTrainingPayload(input),
  );

  return toTraining(data);
}

/** PUT /api/trainings/{id} */
export async function updateTraining(id: string, input: PelatihanInput) {
  const response = await apiPut<TrainingResource>(
    `/api/trainings/${id}`,
    toTrainingPayload(input),
  );
  // hanya dikirim saat kategori pembelajaran (jenis PSDM) diganti
  const meta = response.meta as { existing_reports?: number } | undefined;

  return {
    pelatihan: toTraining(response.data),
    /** Laporan lama yang tetap memakai kategori pembelajaran sebelumnya; null = tidak diganti */
    laporanLama: meta?.existing_reports ?? null,
  };
}

/** DELETE /api/trainings/{id} */
export async function deleteTraining(id: string) {
  await apiDelete(`/api/trainings/${id}`);
}
