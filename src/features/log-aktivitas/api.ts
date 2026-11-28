import { BadgeTone } from "@/components/ui";
import type { FilterOption } from "@/components/shared/data-table";
import { apiGet } from "@/lib/http-client";
import { EntityResource, EntityType } from "@/types/api/entity";

export interface ActivityLogEntity {
  id: number;
  code: string;
  name: string;
}

export type ActivityAction =
  | "created"
  | "updated"
  | "deleted"
  | "uploaded"
  | "synced"
  | "reordered"
  | "imported"
  | "login"
  | "logout"
  | "password_changed"
  | "account_created"
  | "password_reset"
  | "access_changed";

export interface ActivityLog {
  id: number;
  request_id: string | null;
  module: string;
  action: ActivityAction;
  subject_type: string | null;
  subject_id: number | null;
  subject_label: string | null;
  description: string;
  has_changes: boolean;
  user_id: number | null;
  email: string | null;
  /** `artisan` = dilakukan admin server, tanpa akun pelaksana */
  via: string | null;
  entity: ActivityLogEntity | null;
  target_entity: ActivityLogEntity | null;
  http_method: string | null;
  route: string | null;
  status_code: number | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface ActivityChange {
  from: unknown;
  to: unknown;
  label?: string;
  type?: "money" | "date" | "number" | "text";
}

export interface ActivityLogDetail extends ActivityLog {
  changes: Record<string, ActivityChange> | null;
  meta: Record<string, unknown> | null;
}

export const ACTION_LABEL: Record<
  ActivityAction,
  { label: string; tone: BadgeTone }
> = {
  created: { label: "Dibuat", tone: "emerald" },
  updated: { label: "Diubah", tone: "blue" },
  deleted: { label: "Dihapus", tone: "rose" },
  uploaded: { label: "Unggah", tone: "violet" },
  synced: { label: "Sinkron", tone: "blue" },
  reordered: { label: "Urutan diubah", tone: "slate" },
  imported: { label: "Import", tone: "violet" },
  login: { label: "Login", tone: "slate" },
  logout: { label: "Logout", tone: "slate" },
  password_changed: { label: "Ganti password", tone: "amber" },
  account_created: { label: "Akun dibuat", tone: "amber" },
  password_reset: { label: "Reset password", tone: "amber" },
  access_changed: { label: "Akses diubah", tone: "amber" },
};

export const MODULE_LABEL: Record<string, string> = {
  akun: "Akun & login",
  organisasi: "Organisasi & master",
  pegawai: "Pegawai",
  kompetensi: "Kompetensi",
  penyelenggara: "Penyelenggara",
  program: "Program Pelatihan",
  psdm: "Laporan PSDM",
  pldp: "PLDP",
  budaya: "Program Budaya",
  assessment: "Assessment",
  rekrutmen: "Rekrutmen",
  onboarding: "Onboarding",
  evaluasi: "Evaluasi",
  peserta_belum_terdaftar: "Peserta belum terdaftar",
  rkap: "RKAP",
};

export const moduleLabel = (module: string) => MODULE_LABEL[module] ?? module;

export interface ActivityLogQuery {
  search?: string;
  modules?: string[];
  actions?: string[];
  entityIds?: string[];
  targetEntityIds?: string[];
  /** `success` / `failed`; keduanya atau kosong = semua */
  statuses?: string[];
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  perPage?: number;
}

export async function getActivityLogs(
  query: ActivityLogQuery,
  signal?: AbortSignal,
) {
  const { data, meta } = await apiGet<ActivityLog[]>(
    "/api/activity-logs",
    {
      search: query.search,
      module: query.modules,
      action: query.actions,
      entity_id: query.entityIds,
      target_entity_id: query.targetEntityIds,
      status: query.statuses,
      date_from: query.dateFrom,
      date_to: query.dateTo,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data, total: meta?.total ?? data.length };
}

export async function getActivityLog(id: number, signal?: AbortSignal) {
  const { data } = await apiGet<ActivityLogDetail>(
    `/api/activity-logs/${id}`,
    undefined,
    signal,
  );
  return data;
}

/** Aksi gagal = ditolak validasi (422) atau bentrok data (409). */
export const isFailed = (log: Pick<ActivityLog, "status_code">) =>
  (log.status_code ?? 0) >= 400;

export interface ActivityLogSummary {
  total: number;
  today: number;
  active_users: number;
  failed: number;
}

/** Kartu ringkasan; mengikuti periode tanggal saja, "today" selalu hari ini. */
export async function getActivityLogSummary(
  period: { dateFrom?: string; dateTo?: string },
  signal?: AbortSignal,
) {
  const { data } = await apiGet<ActivityLogSummary>(
    "/api/activity-logs/summary",
    { date_from: period.dateFrom, date_to: period.dateTo },
    signal,
  );
  return data;
}

const ENTITY_GROUP: Record<EntityType, string> = {
  HEAD_OFFICE: "Head Office",
  REGIONAL: "Regional",
  UNIT: "Unit",
};

export async function getEntityFilterOptions(
  signal?: AbortSignal,
): Promise<FilterOption[]> {
  const entities: EntityResource[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const { data, meta } = await apiGet<EntityResource[]>(
      "/api/entities",
      { per_page: 100, page },
      signal,
    );
    entities.push(...data);
    lastPage = meta?.last_page ?? 1;
    page += 1;
  } while (page <= lastPage);

  return entities.map((entity) => ({
    value: String(entity.id),
    label: entity.name,
    group: ENTITY_GROUP[entity.type],
  }));
}
