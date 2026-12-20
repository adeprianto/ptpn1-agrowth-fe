import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type {
  DevelopmentProgramResource,
  ProgramBatchNextNumber,
  ProgramBatchOptions,
  ProgramBatchResource,
  ProgramBatchSummary,
} from "@/types/api/development-program";
import {
  toAngkatan,
  toAngkatanDetail,
  toAngkatanPayload,
  toProgram,
  type AngkatanFormValues,
  type BidangPldp,
  type AngkatanPldpDetail,
  type PesertaPldp,
  type ProgramPldp,
} from "../model/pldp";

export interface AngkatanQuery {
  /** Kosong = semua program */
  programId?: string;
  /** NIK atau nama peserta */
  peserta?: string;
  angkatan?: string;
  bidang?: BidangPldp[];
  lokasi?: string[];
  tahun?: string[];
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** GET /api/development-programs */
export async function getProgramList(signal?: AbortSignal): Promise<ProgramPldp[]> {
  const { data } = await apiGet<DevelopmentProgramResource[]>(
    "/api/development-programs",
    undefined,
    signal,
  );

  return data.map(toProgram);
}

/** GET /api/program-batches */
export async function getAngkatanList(query: AngkatanQuery = {}, signal?: AbortSignal) {
  const { data, meta } = await apiGet<ProgramBatchResource[]>(
    "/api/program-batches",
    {
      development_program_id: query.programId,
      participant: query.peserta,
      batch_number: query.angkatan,
      sector: query.bidang,
      location: query.lokasi,
      year: query.tahun,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toAngkatan), meta };
}

export interface RingkasanPldp {
  jumlahAngkatan: number;
  /** Keikutsertaan: dihitung setiap kali ikut angkatan */
  jumlahPeserta: number;
  /** Karyawan unik per NIK */
  jumlahKaryawan: number;
  totalBiaya: number;
}

/** GET /api/program-batches/summary — kosongkan `programId` untuk seluruh program */
export async function getRingkasanPldp(programId?: string, signal?: AbortSignal): Promise<RingkasanPldp> {
  const { data } = await apiGet<ProgramBatchSummary>(
    "/api/program-batches/summary",
    { development_program_id: programId },
    signal,
  );

  return {
    jumlahAngkatan: data.batches_count,
    jumlahPeserta: data.participants_count,
    jumlahKaryawan: data.unique_participants_count,
    totalBiaya: data.total_cost,
  };
}

/**
 * GET /api/program-batches/next-number — nomor angkatan berikutnya. Program
 * yang dibagi per bidang bernomor sendiri per bidang, jadi `bidang` ikut dikirim.
 */
export async function getNomorAngkatanBerikutnya(
  programId: string,
  bidang: BidangPldp | null,
  signal?: AbortSignal,
): Promise<{ terakhir: number | null; berikutnya: number }> {
  const { data } = await apiGet<ProgramBatchNextNumber>(
    "/api/program-batches/next-number",
    { development_program_id: programId, sector: bidang ?? undefined },
    signal,
  );

  return { terakhir: data.last_batch_number, berikutnya: data.next_batch_number };
}

/** GET /api/program-batches/options — isi daftar centang filter kolom */
export async function getAngkatanOptions(signal?: AbortSignal): Promise<ProgramBatchOptions> {
  const { data } = await apiGet<ProgramBatchOptions>(
    "/api/program-batches/options",
    undefined,
    signal,
  );

  return data;
}

/**
 * POST /api/program-batches — angkatan + seluruh pesertanya.
 * `punyaBidang`: program terpilih dibagi per bidang (lihat toAngkatanPayload).
 */
export async function createAngkatan(
  form: AngkatanFormValues,
  punyaBidang: boolean,
): Promise<AngkatanPldpDetail> {
  const { data } = await apiPost<ProgramBatchResource>(
    "/api/program-batches",
    toAngkatanPayload(form, punyaBidang),
  );
  return toAngkatanDetail(data);
}

/**
 * PUT /api/program-batches/{id} — daftar peserta di backend diganti penuh.
 * `versi` = updated_at saat form dimuat: 409 kalau angkatan sudah diubah orang lain.
 */
export async function updateAngkatan(
  id: string,
  form: AngkatanFormValues,
  punyaBidang: boolean,
  versi: string | null,
): Promise<AngkatanPldpDetail> {
  const { data } = await apiPut<ProgramBatchResource>(
    `/api/program-batches/${id}`,
    { ...toAngkatanPayload(form, punyaBidang), updated_at: versi },
  );
  return toAngkatanDetail(data);
}

/**
 * PUT /api/program-batches/{id}/own-participants: entity dengan akses edit
 * menyimpan karyawannya di angkatan entity lain; peserta entity lain tetap.
 */
export async function updatePesertaSendiri(id: string, peserta: PesertaPldp[]) {
  await apiPut(`/api/program-batches/${id}/own-participants`, {
    participants: peserta.map((item) => ({ sap: item.nik })),
  });
}

/** DELETE /api/program-batches/{id} — pesertanya ikut terhapus */
export async function deleteAngkatan(id: string) {
  await apiDelete(`/api/program-batches/${id}`);
}

/** GET /api/program-batches/{id} */
export async function getAngkatan(id: string, signal?: AbortSignal): Promise<AngkatanPldpDetail> {
  const { data } = await apiGet<ProgramBatchResource>(
    `/api/program-batches/${id}`,
    undefined,
    signal,
  );

  return toAngkatanDetail(data);
}
