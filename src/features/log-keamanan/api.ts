import type { BadgeTone } from "@/components/ui";
import { apiGet } from "@/lib/http-client";

/** Satu baris log keamanan, bentuk AuthLogResource backend. */
export interface AuthLog {
  id: number;
  event: AuthLogEvent;
  email: string | null;
  user_id: number | null;
  entity: { id: number; code: string; name: string } | null;
  ip_address: string | null;
  user_agent: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
}

// Kejadian keamanan saja; login/logout dan kejadian akun pindah ke Log Aktivitas.
export type AuthLogEvent = "login_failed" | "lockout" | "access_denied";

export const EVENT_LABEL: Record<AuthLogEvent, { label: string; tone: BadgeTone }> = {
  login_failed: { label: "Login gagal", tone: "amber" },
  lockout: { label: "Diblokir sementara", tone: "rose" },
  access_denied: { label: "Akses ditolak", tone: "rose" },
};

export interface AuthLogQuery {
  search?: string;
  events?: string[];
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  perPage?: number;
}

/** GET /api/auth-logs — terbaru di atas */
export async function getAuthLogs(query: AuthLogQuery, signal?: AbortSignal) {
  const { data, meta } = await apiGet<AuthLog[]>(
    "/api/auth-logs",
    {
      search: query.search,
      event: query.events,
      date_from: query.dateFrom,
      date_to: query.dateTo,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data, total: meta?.total ?? data.length };
}
