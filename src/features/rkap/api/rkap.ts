import { apiGet } from "@/lib/http-client";
import { downloadFile } from "@/lib/download-file";
import type {
  RkapBudgetFilter,
  RkapPeriod,
  RkapRealizationReport,
} from "@/types/api/rkap";

export interface RealisasiRkapQuery {
  tahun?: number;
  bulan?: number;
  /** cumulative = Januari s/d `bulan`; monthly = `bulan` saja */
  periode?: RkapPeriod;
  /** Kosong = konsolidasi PTPN 1 (akun HO); akun lain selalu regionalnya sendiri */
  penanggungId?: string;
  /** Memfilter realisasi (vendor LPP) dan anggaran dengan aturan yang sama */
  jenisAnggaran?: RkapBudgetFilter;
}

/**
 * GET /api/rkap/realization-report — realisasi biaya, keikutsertaan,
 * karyawan unik, dan jam pembelajaran per kategori RKAP.
 *
 * Bentuk backend dipakai apa adanya: angkanya sudah siap tampil, dan aturan
 * hitungnya (karyawan unik tidak dijumlahkan antarbaris) lebih aman dijaga
 * di satu tempat.
 */
export async function getRealisasiRkap(
  query: RealisasiRkapQuery,
  signal?: AbortSignal,
): Promise<RkapRealizationReport> {
  const { data } = await apiGet<RkapRealizationReport>(
    "/api/rkap/realization-report",
    {
      year: query.tahun,
      month: query.bulan,
      period: query.periode,
      budget_entity_id: query.penanggungId || undefined,
      budget_type: query.jenisAnggaran,
    },
    signal,
  );

  return data;
}

/**
 * GET /api/rkap/lm-report — file Excel Laporan LM setahun. Admin wajib
 * memilih HO / Regional; akun lain selalu mendapat entity-nya sendiri.
 */
export const downloadLaporanLm = (tahun: number, penanggungId: string, namaEntitas: string): Promise<void> =>
  downloadFile(
    `/api/rkap/lm-report?year=${tahun}${penanggungId ? `&budget_entity_id=${penanggungId}` : ""}`,
    // nama dari backend tidak terbaca lewat link unduh sementara
    `Laporan LM ${namaEntitas} ${tahun}.xlsx`,
  );
