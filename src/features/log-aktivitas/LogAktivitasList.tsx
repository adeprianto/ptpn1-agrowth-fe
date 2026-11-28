"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  Eye,
  History,
  Users,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  rowNumberColumn,
  useServerDataTable,
  type FilterOption,
} from "@/components/shared/data-table";
import { Badge, Field, Input, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber, orDash } from "@/lib/format";
import {
  ACTION_LABEL,
  getActivityLogs,
  getActivityLogSummary,
  getEntityFilterOptions,
  isFailed,
  MODULE_LABEL,
  moduleLabel,
  type ActivityAction,
  type ActivityLog,
} from "./api";
import { LogAktivitasDetailModal } from "./LogAktivitasDetailModal";

const col = createDataTableColumnHelper<ActivityLog>();

const ACTION_OPTIONS: FilterOption[] = (
  Object.keys(ACTION_LABEL) as ActivityAction[]
).map((action) => ({
  value: action,
  label: ACTION_LABEL[action].label,
}));

const MODULE_OPTIONS: FilterOption[] = Object.entries(MODULE_LABEL).map(
  ([value, label]) => ({ value, label }),
);

const STATUS_OPTIONS: FilterOption[] = [
  { value: "success", label: "Berhasil" },
  { value: "failed", label: "Gagal" },
];

const PERIODS = {
  today: "Hari ini",
  yesterday: "Kemarin",
  last7: "7 hari terakhir",
  last30: "30 hari terakhir",
  this_month: "Bulan ini",
  last_month: "Bulan lalu",
  all: "Semua waktu",
  custom: "Rentang kustom",
} as const;

type Period = keyof typeof PERIODS;

const PERIOD_OPTIONS = Object.entries(PERIODS).map(([value, label]) => ({
  value,
  label,
}));

/** Tanggal lokal (WIB di browser) sebagai YYYY-MM-DD; toISOString() memakai UTC. */
const isoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Rentang tanggal (inklusif) untuk periode yang dipilih; "Semua waktu" = tanpa batas. */
function periodRange(
  period: Period,
  custom: { from: string; to: string },
): { dateFrom?: string; dateTo?: string } {
  const now = new Date();
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  // new Date() menormalkan hari/bulan di luar rentang (mis. hari 0 = akhir bulan sebelumnya)
  const day = (offset: number) => isoDate(new Date(y, m, d + offset));

  switch (period) {
    case "today":
      return { dateFrom: day(0), dateTo: day(0) };
    case "yesterday":
      return { dateFrom: day(-1), dateTo: day(-1) };
    case "last7":
      return { dateFrom: day(-6), dateTo: day(0) };
    case "last30":
      return { dateFrom: day(-29), dateTo: day(0) };
    case "this_month":
      return { dateFrom: isoDate(new Date(y, m, 1)), dateTo: day(0) };
    case "last_month":
      return {
        dateFrom: isoDate(new Date(y, m - 1, 1)),
        dateTo: isoDate(new Date(y, m, 0)),
      };
    case "custom":
      return {
        dateFrom: custom.from || undefined,
        dateTo: custom.to || undefined,
      };
    case "all":
      return {};
  }
}

const waktu = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "medium",
});

interface ColumnOptions {
  startIndex: number;
  entityOptions: FilterOption[];
  onDetail: (log: ActivityLog) => void;
}

function buildColumns({ startIndex, entityOptions, onDetail }: ColumnOptions) {
  // filter entity baru muncul setelah daftar entity termuat
  const entityFilter = entityOptions.length
    ? { filter: { options: entityOptions } }
    : {};

  return col.columns([
    rowNumberColumn<ActivityLog>(startIndex),
    col.accessor((row) => row.created_at, {
      id: "created_at",
      header: "Waktu",
      enableSorting: false,
      meta: { nowrap: true, cellClassName: "text-slate-700 tabular-nums" },
      cell: ({ getValue }) => waktu.format(new Date(getValue() as string)),
    }),
    col.accessor((row) => row.action, {
      id: "action",
      header: "Aksi",
      enableSorting: false,
      meta: { filter: { options: ACTION_OPTIONS }, nowrap: true },
      cell: ({ row }) => {
        const action = ACTION_LABEL[row.original.action];
        // aksi yang gagal tidak memakai warna "berhasil" (mis. hijau Dibuat)
        const tone = isFailed(row.original) ? "slate" : action?.tone;
        return (
          <Badge tone={tone ?? "slate"}>
            {action?.label ?? row.original.action}
          </Badge>
        );
      },
    }),
    col.accessor((row) => (isFailed(row) ? "failed" : "success"), {
      id: "status",
      header: "Hasil",
      enableSorting: false,
      meta: { filter: { options: STATUS_OPTIONS }, nowrap: true },
      cell: ({ row }) =>
        isFailed(row.original) ? (
          <Badge tone="rose" variant="outline">
            Gagal
          </Badge>
        ) : (
          <span className="text-slate-600">Berhasil</span>
        ),
    }),
    col.accessor((row) => row.module, {
      id: "module",
      header: "Modul",
      enableSorting: false,
      meta: {
        filter: { options: MODULE_OPTIONS },
        nowrap: true,
        cellClassName: "text-slate-700",
      },
      cell: ({ getValue }) => moduleLabel(getValue() as string),
    }),
    col.accessor((row) => row.description, {
      id: "description",
      header: "Keterangan",
      enableSorting: false,
      meta: { width: "min-w-72", cellClassName: "text-slate-800" },
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p>{row.original.description}</p>
          {row.original.has_changes && (
            <p className="text-xs text-tertiary-700">ada rincian perubahan</p>
          )}
        </div>
      ),
    }),
    col.accessor((row) => row.email ?? "", {
      id: "entity",
      header: "Akun",
      enableSorting: false,
      meta: { ...entityFilter, cellClassName: "text-slate-800" },
      cell: ({ row }) => (
        <div>
          <p>
            {row.original.via === "artisan" && !row.original.email
              ? "Admin server (Artisan)"
              : orDash(row.original.email)}
          </p>
          {row.original.entity && (
            <p className="text-xs text-slate-500">{row.original.entity.name}</p>
          )}
        </div>
      ),
    }),
    col.accessor((row) => row.target_entity?.name ?? "", {
      id: "target_entity",
      header: "Data milik",
      enableSorting: false,
      meta: { ...entityFilter, nowrap: true, cellClassName: "text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.ip_address ?? "", {
      id: "ip_address",
      header: "Alamat IP",
      enableSorting: false,
      meta: { nowrap: true, cellClassName: "font-mono text-xs text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    actionsColumn<ActivityLog>({
      ariaLabel: (row) => `Aksi untuk log ${row.id}`,
      actions: (row) => [
        { label: "Lihat Detail", icon: Eye, onClick: () => onDetail(row) },
      ],
    }),
  ]);
}

/**
 * Log aktivitas (baca saja, khusus Head Office): tambah, ubah, hapus,
 * unggah, dan percobaan yang ditolak di semua modul.
 */
export function LogAktivitasList() {
  return (
    <KhususHeadOffice modul="log aktivitas">
      <LogAktivitasTable />
    </KhususHeadOffice>
  );
}

function LogAktivitasTable() {
  const [period, setPeriod] = useState<Period>("last7");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [selected, setSelected] = useState<ActivityLog | null>(null);

  const { dateFrom, dateTo } = periodRange(period, {
    from: customFrom,
    to: customTo,
  });

  const { data: entityOptions } = useAsyncData(getEntityFilterOptions);

  const { data: summary } = useAsyncData(
    (signal) => getActivityLogSummary({ dateFrom, dateTo }, signal),
    { deps: [dateFrom, dateTo] },
  );

  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<ActivityLog>({
      defaultPageSize: 50,
      deps: [dateFrom, dateTo],
      fetcher: ({ filters, search, page, perPage }, signal) =>
        getActivityLogs(
          {
            search,
            actions: filterList(filters.action),
            statuses: filterList(filters.status),
            modules: filterList(filters.module),
            entityIds: filterList(filters.entity),
            targetEntityIds: filterList(filters.target_entity),
            dateFrom,
            dateTo,
            page,
            perPage,
          },
          signal,
        ),
    });

  const count = (value: number | undefined) =>
    value === undefined ? "-" : formatNumber(value);

  const config = useMemo(
    () =>
      defineTableConfig<ActivityLog>({
        columns: buildColumns({
          startIndex,
          entityOptions: entityOptions ?? [],
          onDetail: setSelected,
        }),
        getRowId: (row) => String(row.id),
        tableClassName: "min-w-275",
        globalSearch: {
          placeholder: "Cari nama data, keterangan, email, atau IP...",
          label: "Cari log",
        },
        emptyMessage: "Tidak ada log yang cocok dengan pencarian atau filter.",
      }),
    [startIndex, entityOptions],
  );

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Log Aktivitas" },
        ]}
      />

      <PageHeader
        title="Log Aktivitas"
        description="Riwayat login, logout, kejadian akun, serta tambah, ubah, hapus, dan unggah data di semua modul, termasuk yang gagal karena validasi. Akun dipakai bersama per entity, jadi log mengenali akunnya, bukan orangnya. Log disimpan 24 bulan."
      />

      <div className="flex flex-wrap items-end gap-4">
        <Field label="Periode" htmlFor="activity-period">
          <Select
            id="activity-period"
            value={period}
            options={PERIOD_OPTIONS}
            onChange={(e) => setPeriod(e.target.value as Period)}
          />
        </Field>
        {period === "custom" && (
          <>
            <Field label="Dari tanggal" htmlFor="activity-date-from">
              <Input
                id="activity-date-from"
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </Field>
            <Field label="Sampai tanggal" htmlFor="activity-date-to">
              <Input
                id="activity-date-to"
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </Field>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label="Total aktivitas"
          value={count(summary?.total)}
          icon={Activity}
          hint={PERIODS[period]}
        />
        <SummaryStatCard
          label="Aktivitas hari ini"
          value={count(summary?.today)}
          icon={CalendarClock}
          hint="Selalu dihitung untuk hari ini"
        />
        <SummaryStatCard
          label="Pengguna aktif"
          value={count(summary?.active_users)}
          icon={Users}
          hint="Akun berbeda yang beraktivitas"
        />
        <SummaryStatCard
          label="Aktivitas gagal"
          value={count(summary?.failed)}
          icon={AlertTriangle}
          hint="Ditolak validasi atau bentrok data"
        />
      </div>

      <DataTable
        config={config}
        data={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={{
          none: {
            icon: History,
            title: "Belum ada log",
            description: "Perubahan data di semua modul akan tercatat di sini.",
          },
        }}
      />

      {selected && (
        <LogAktivitasDetailModal
          log={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
