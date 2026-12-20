import { downloadFile } from "@/lib/download-file";
import { apiGet } from "@/lib/http-client";
import type {
  DashboardData,
  DashboardParticipant,
} from "@/types/api/dashboard";

/** GET /api/rkap/dashboard?year= */
export const getDashboard = async (
  tahun: number,
  signal?: AbortSignal,
): Promise<DashboardData> =>
  (await apiGet<DashboardData>("/api/rkap/dashboard", { year: tahun }, signal))
    .data;

export interface DashboardParticipantQuery {
  tahun: number;
  level: number;
  /** Kosong = seluruh entity yang boleh dilihat akun ini */
  entityId?: number;
  search?: string;
  page?: number;
  perPage?: number;
}

const participantParams = (query: DashboardParticipantQuery) => ({
  year: query.tahun,
  level: query.level,
  entity_id: query.entityId,
  search: query.search || undefined,
});

/** GET /api/rkap/dashboard/participants */
export const getDashboardParticipants = async (
  query: DashboardParticipantQuery,
  signal?: AbortSignal,
) => {
  const response = await apiGet<DashboardParticipant[]>(
    "/api/rkap/dashboard/participants",
    { ...participantParams(query), page: query.page, per_page: query.perPage },
    signal,
  );
  return { rows: response.data, total: response.meta?.total ?? 0 };
};

/** GET /api/rkap/dashboard/participants/export — Excel seluruh baris (filter sama) */
export const downloadDashboardParticipants = (query: DashboardParticipantQuery) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(participantParams(query))) {
    if (value !== undefined) params.set(key, String(value));
  }
  return downloadFile(
    `/api/rkap/dashboard/participants/export?${params}`,
    `Peserta BOD-${query.level} ${query.tahun}.xlsx`,
  );
};
