import { apiGet } from "@/lib/http-client";
import type { RkapPeriod, RkapRealizationReport } from "@/types/api/rkap";

export interface RealisasiRkapQuery {
  tahun?: number;
  bulan?: number;
  /** cumulative = Januari s/d `bulan`; monthly = `bulan` saja */
  periode?: RkapPeriod;
  /** Kosong = konsolidasi PTPN 1 (akun HO); akun lain selalu regionalnya sendiri */
  penanggungId?: string;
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
    },
    signal,
  );

  return data;
}
