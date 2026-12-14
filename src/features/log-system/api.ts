import type { FilterOption } from "@/components/shared/data-table";
import type { BadgeTone } from "@/components/ui";
import { apiGet } from "@/lib/http-client";

export type SystemLogLevel = "error" | "critical";

export type SystemLogCategory =
  | "database"
  | "timeout"
  | "server"
  | "frontend_server"
  | "frontend_client";

export type SystemLogSource = "http" | "console" | "next_server" | "browser";

export interface SystemLogEntity {
  id: number;
  code: string;
  name: string;
}

export interface SystemLog {
  id: number;
  level: SystemLogLevel;
  category: SystemLogCategory;
  source: SystemLogSource;
  fingerprint: string;
  occurrences: number;
  exception_class: string | null;
  message: string;
  file: string | null;
  line: number | null;
  http_method: string | null;
  route: string | null;
  status_code: number | null;
  user_id: number | null;
  email: string | null;
  entity: SystemLogEntity | null;
  request_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  last_seen_at: string;
}

export interface SystemLogDetail extends SystemLog {
  trace: string[];
  context: Record<string, unknown> | null;
}

export const CATEGORY_LABEL: Record<
  SystemLogCategory,
  { label: string; tone: BadgeTone; description: string }
> = {
  database: {
    label: "Database",
    tone: "rose",
    description: "Query gagal, koneksi putus, deadlock, kolom tidak ada",
  },
  timeout: {
    label: "Timeout",
    tone: "amber",
    description: "Batas waktu eksekusi habis atau koneksi keluar timeout",
  },
  server: {
    label: "Server",
    tone: "violet",
    description: "Exception lain yang menghasilkan respons 500",
  },
  frontend_server: {
    label: "Frontend (server)",
    tone: "blue",
    description: "Error render atau route handler di server Next.js",
  },
  frontend_client: {
    label: "Frontend (browser)",
    tone: "slate",
    description: "Halaman crash di browser pengguna",
  },
};

export const SOURCE_LABEL: Record<SystemLogSource, string> = {
  http: "Request API",
  console: "Artisan",
  next_server: "Server Next.js",
  browser: "Browser",
};

export const LEVEL_LABEL: Record<
  SystemLogLevel,
  { label: string; tone: BadgeTone }
> = {
  error: { label: "Error", tone: "amber" },
  critical: { label: "Kritis", tone: "rose" },
};

export const CATEGORY_OPTIONS: FilterOption[] = (
  Object.keys(CATEGORY_LABEL) as SystemLogCategory[]
).map((category) => ({
  value: category,
  label: CATEGORY_LABEL[category].label,
}));

export const SOURCE_OPTIONS: FilterOption[] = (
  Object.keys(SOURCE_LABEL) as SystemLogSource[]
).map((source) => ({ value: source, label: SOURCE_LABEL[source] }));

export function formatRoute(
  log: Pick<SystemLog, "http_method" | "route">,
): string {
  if (!log.http_method && !log.route) return "-";
  return `${log.http_method ?? ""} ${log.route ?? ""}`.trim();
}

export interface SystemLogQuery {
  search?: string;
  categories?: string[];
  sources?: string[];
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  perPage?: number;
}

export interface SystemLogSummary {
  total: number;
  today: number;
  by_category: Record<SystemLogCategory, number>;
}

/** GET /api/system-logs — kejadian terakhir di atas; periode dibandingkan dengan last_seen_at */
export async function getSystemLogs(
  query: SystemLogQuery,
  signal?: AbortSignal,
) {
  const { data, meta } = await apiGet<SystemLog[]>(
    "/api/system-logs",
    {
      search: query.search,
      category: query.categories,
      source: query.sources,
      date_from: query.dateFrom,
      date_to: query.dateTo,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data, total: meta?.total ?? data.length };
}

/** GET /api/system-logs/{id} — baris daftar + trace + context */
export async function getSystemLog(
  id: number,
  signal?: AbortSignal,
): Promise<SystemLogDetail> {
  const { data } = await apiGet<SystemLogDetail>(
    `/api/system-logs/${id}`,
    undefined,
    signal,
  );
  return data;
}

/** GET /api/system-logs/summary — jumlah occurrences; `today` tidak ikut periode */
export async function getSystemLogSummary(
  period: { dateFrom?: string; dateTo?: string },
  signal?: AbortSignal,
): Promise<SystemLogSummary> {
  const { data } = await apiGet<SystemLogSummary>(
    "/api/system-logs/summary",
    { date_from: period.dateFrom, date_to: period.dateTo },
    signal,
  );
  return data;
}
