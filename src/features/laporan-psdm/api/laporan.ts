import type { SelectOption } from "@/components/ui";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/http-client";
import type {
  CostAllocationEntity,
  TrainingRealizationResource,
  TrainingRealizationCategorySummary,
  TrainingRealizationSummary,
} from "@/types/api/training-realization";
import {
  toTrainingRealization,
  toTrainingRealizationFormValues,
  toTrainingRealizationPayload,
  toTrainingRealizationSummary,
  type JenisBiayaPelatihan,
  type LaporanFormValues,
  type Peserta,
} from "../model/laporan";
import type { LaporanSection } from "../model/section";

export interface LaporanQuery {
  /** Hanya laporan milik pelatihan ini */
  trainingId?: string;
  /** Hanya laporan berkategori RKAP ini (kode, mis. "PSDM-AGROWALLET") */
  kategoriRkap?: string;
  page?: number;
  perPage?: number;
}

/** GET /api/training-realizations: daftar laporan, terbaru lebih dulu */
export async function getTrainingRealizationList(query: LaporanQuery = {}, signal?: AbortSignal) {
  const { data, meta } = await apiGet<TrainingRealizationResource[]>(
    "/api/training-realizations",
    {
      training_id: query.trainingId,
      rkap_category: query.kategoriRkap,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toTrainingRealization), meta };
}

/**
 * GET /api/training-realizations/summary: angka di kartu ringkasan,
 * hanya untuk jenis pengembangan SDM dan kategori RKAP milik halaman `section`.
 */
export async function getTrainingRealizationSummary(section: LaporanSection, signal?: AbortSignal) {
  const { data } = await apiGet<TrainingRealizationSummary>(
    "/api/training-realizations/summary",
    {
      hr_development_type: section.jenisPsdm.only,
      exclude_hr_development_type: section.jenisPsdm.except,
      rkap_category: section.kategoriRkap,
    },
    signal,
  );

  return toTrainingRealizationSummary(data);
}

/** Angka satu kartu di hub PSDM. */
export interface RingkasanKategori {
  jumlahLaporan: number;
  totalBiaya: number;
  totalPeserta: number;
}

const RINGKASAN_KOSONG: RingkasanKategori = { jumlahLaporan: 0, totalBiaya: 0, totalPeserta: 0 };

function jumlahkan(rows: TrainingRealizationCategorySummary[]): RingkasanKategori {
  return rows.reduce(
    (hasil, row) => ({
      jumlahLaporan: hasil.jumlahLaporan + row.reports,
      totalBiaya: hasil.totalBiaya + row.total_cost,
      totalPeserta: hasil.totalPeserta + row.total_participants,
    }),
    RINGKASAN_KOSONG,
  );
}

/**
 * GET /api/training-realizations/summary?with_categories=1: angka seluruh
 * kartu hub PSDM sekaligus. `untuk(section)` merangkum angka satu halaman
 * dengan saringan yang sama dengan halamannya (kategori pembiayaan).
 */
export async function getRingkasanPerKategori(semua: LaporanSection, signal?: AbortSignal) {
  const { data } = await apiGet<TrainingRealizationSummary>(
    "/api/training-realizations/summary",
    {
      exclude_hr_development_type: semua.jenisPsdm.except,
      with_categories: 1,
    },
    signal,
  );

  const perKategoriBiaya = data.categories ?? [];

  const untuk = (section: LaporanSection): RingkasanKategori => {
    const { kategoriRkap } = section;
    if (kategoriRkap) return jumlahkan(perKategoriBiaya.filter((row) => row.code === kategoriRkap));

    // konsolidasi: biaya & peserta dari total keseluruhan, termasuk laporan yang belum berkategori
    return {
      ...jumlahkan(perKategoriBiaya),
      totalBiaya: data.total_cost,
      totalPeserta: data.total_participants,
    };
  };

  return { untuk };
}

/**
 * GET /api/training-realizations/{id}: dipakai form ubah dan halaman detail.
 * Selain isian form, `trainingId` ikut dikembalikan untuk memuat rincian pelatihannya.
 */
export async function getTrainingRealizationDetail(
  id: string,
  signal?: AbortSignal,
  /** Isi form dengan jenis biaya ini, mis. Program Budaya selalu per kegiatan */
  jenisBiaya?: JenisBiayaPelatihan,
): Promise<{
  trainingId: string;
  form: LaporanFormValues;
  alokasiBiayaNama: string | null;
  /** Pemilik laporan */
  entityPelaporNama: string | null;
  /** Nama financing laporan (hanya admin yang bisa menggantinya lewat form) */
  kategoriBiayaNama: string;
  /** Kode financing laporan, mis. PSDM-IHT */
  kategoriBiayaKode: string | null;
  /** false = laporan entity lain, terlihat karena karyawan akun ikut (hanya lihat) */
  bisaDiubah: boolean;
  /** Bukan pemilik tetapi boleh menambah/mengeluarkan karyawannya sendiri */
  bisaAturKaryawan: boolean;
  /** Biaya pelatihan dari upload terisi sebagian -> "Biaya perlu dicek" */
  biayaPerluDicek: boolean;
  /** updated_at saat dimuat; dikirim balik saat menyimpan perubahan */
  versi: string | null;
}> {
  const { data } = await apiGet<TrainingRealizationResource>(
    `/api/training-realizations/${id}`,
    undefined,
    signal,
  );

  return {
    trainingId: String(data.training_id),
    form: toTrainingRealizationFormValues(data, jenisBiaya),
    // form hanya menyimpan id entity; nama ini untuk halaman detail
    alokasiBiayaNama: data.cost_allocation?.name ?? null,
    entityPelaporNama: data.entity?.name ?? null,
    kategoriBiayaNama: data.rkap_category?.name ?? data.financing_category,
    kategoriBiayaKode: data.rkap_category?.code ?? null,
    bisaDiubah: data.can_edit,
    bisaAturKaryawan: data.can_manage_own_participants ?? false,
    biayaPerluDicek: data.cost_needs_review,
    versi: data.updated_at,
  };
}

/**
 * GET /api/training-realizations/cost-allocations: pilihan Alokasi Biaya:
 * Head Office lalu seluruh Regional (tidak dibatasi cakupan akun).
 */
export async function getCostAllocationOptions(signal?: AbortSignal): Promise<SelectOption[]> {
  const { data } = await apiGet<CostAllocationEntity[]>(
    "/api/training-realizations/cost-allocations",
    undefined,
    signal,
  );

  return data.map((entity) => ({ value: String(entity.id), label: entity.name }));
}

/** Satu kolom "peserta per entity" di tabel laporan PSDM. */
export interface EntityKolom {
  id: string;
  /** Judul kolom yang dipendekkan, mis. "HO", "Reg 1" */
  label: string;
}

/**
 * Kolom peserta per entity: Head Office lalu seluruh Regional, sama dengan
 * pilihan Alokasi Biaya, jadi memakai endpoint yang sama.
 */
export async function getEntityKolom(signal?: AbortSignal): Promise<EntityKolom[]> {
  const { data } = await apiGet<CostAllocationEntity[]>(
    "/api/training-realizations/cost-allocations",
    undefined,
    signal,
  );

  return data.map((entity) => ({
    id: String(entity.id),
    label: entity.type === "HEAD_OFFICE" ? "HO" : entity.name.replace(/^Regional\s*/i, "Reg "),
  }));
}

/**
 * POST /api/training-realizations: laporan + seluruh peserta sekaligus.
 * `kodeFinancing` = financing halaman tempat laporan dibuat, mis. "PSDM-BODBOC".
 */
export async function createTrainingRealization(
  trainingId: string,
  form: LaporanFormValues,
  kodeFinancing: string,
) {
  await apiPost("/api/training-realizations", {
    ...toTrainingRealizationPayload(trainingId, form),
    rkap_category: kodeFinancing,
  });
}

/**
 * PUT /api/training-realizations/{id}: peserta lama diganti daftar yang baru.
 * `kodeFinancing` hanya dipakai backend untuk admin; kosong = financing tetap.
 * `versi` = updated_at saat form dimuat: 409 kalau laporan sudah diubah orang lain.
 */
export async function updateTrainingRealization(
  id: string,
  trainingId: string,
  form: LaporanFormValues,
  versi: string | null,
  kodeFinancing?: string,
) {
  await apiPut(`/api/training-realizations/${id}`, {
    ...toTrainingRealizationPayload(trainingId, form),
    ...(kodeFinancing && { rkap_category: kodeFinancing }),
    updated_at: versi,
  });
}

/**
 * PUT /api/training-realizations/{id}/own-participants: entity peserta
 * menyimpan karyawannya di laporan entity lain; hanya biaya perjalanan dinas
 * yang dikirim, jam dan biaya pelatihan mengikuti laporan.
 */
export async function updateOwnParticipants(id: string, peserta: Peserta[]) {
  await apiPut(`/api/training-realizations/${id}/own-participants`, {
    participants: peserta.map((item) => ({
      employee_id: item.belumTerdaftar ? null : Number(item.pegawaiId),
      unregistered_participant_id: item.belumTerdaftarId ? Number(item.belumTerdaftarId) : null,
      transport_cost: item.biayaTransport,
      perdiem_cost: item.biayaPerDiem,
      accomodation_cost: item.biayaPenginapan,
    })),
  });
}

/** DELETE /api/training-realizations/{id}: pesertanya ikut terhapus */
export async function deleteTrainingRealization(id: string) {
  await apiDelete(`/api/training-realizations/${id}`);
}
