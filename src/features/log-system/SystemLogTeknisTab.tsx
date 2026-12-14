import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  rowNumberColumn,
  useServerDataTable,
} from "@/components/shared/data-table";
import {
  CATEGORY_LABEL,
  CATEGORY_OPTIONS,
  formatRoute,
  getSystemLogs,
  getSystemLogSummary,
  SOURCE_LABEL,
  SOURCE_OPTIONS,
  type SystemLog,
} from "./api";
import { SystemLogDetailModal } from "./SystemLogDetailModal";
import { Badge } from "@/components/ui";
import { formatNumber, orDash } from "@/lib/format";
import {
  CalendarClock,
  Database,
  Eye,
  MonitorX,
  ServerCrash,
  Siren,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";

const col = createDataTableColumnHelper<SystemLog>();

const waktu = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "medium",
});

function buildColumns(startIndex: number, onDetail: (log: SystemLog) => void) {
  return col.columns([
    rowNumberColumn<SystemLog>(startIndex),
    col.accessor((row) => row.last_seen_at, {
      id: "last_seen_at",
      header: "Terakhir terlihat",
      enableSorting: false,
      meta: { nowrap: true, cellClassName: "text-slate-700 tabular-nums" },
      cell: ({ row }) => (
        <div>
          <p>{waktu.format(new Date(row.original.last_seen_at))}</p>
          {row.original.occurrences > 1 && (
            <p className="text-xs text-slate-500">
              pertama {waktu.format(new Date(row.original.created_at))}
            </p>
          )}
        </div>
      ),
    }),
    col.accessor((row) => row.category, {
      id: "category",
      header: "Kategori",
      enableSorting: false,
      meta: { filter: { options: CATEGORY_OPTIONS }, nowrap: true },
      cell: ({ row }) => {
        const category = CATEGORY_LABEL[row.original.category];
        return (
          <div className="flex flex-col items-start gap-1">
            <Badge tone={category?.tone ?? "slate"}>
              {category?.label ?? row.original.category}
            </Badge>
            {row.original.level === "critical" && (
              <Badge tone="rose" variant="outline">
                Kritis
              </Badge>
            )}
          </div>
        );
      },
    }),
    col.accessor((row) => row.source, {
      id: "source",
      header: "Sumber",
      enableSorting: false,
      meta: {
        filter: { options: SOURCE_OPTIONS },
        nowrap: true,
        cellClassName: "text-slate-700",
      },
      cell: ({ getValue }) =>
        SOURCE_LABEL[getValue() as SystemLog["source"]] ??
        (getValue() as string),
    }),
    col.accessor((row) => row.message, {
      id: "message",
      header: "Pesan",
      enableSorting: false,
      meta: { width: "min-w-80", cellClassName: "text-slate-800" },
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="line-clamp-2 wrap-break-word" title={row.original.message}>
            {row.original.message}
          </p>
          {row.original.exception_class && (
            <p className="font-mono text-xs break-all text-slate-500">
              {row.original.exception_class}
            </p>
          )}
        </div>
      ),
    }),
    col.accessor((row) => row.occurrences, {
      id: "occurrences",
      header: "Kejadian",
      enableSorting: false,
      meta: {
        align: "right",
        nowrap: true,
        cellClassName: "tabular-nums text-slate-800",
      },
      cell: ({ getValue }) => `${formatNumber(getValue() as number)}×`,
    }),
    col.accessor((row) => row.route ?? "", {
      id: "route",
      header: "Route",
      enableSorting: false,
      meta: { width: "min-w-56", cellClassName: "text-slate-700" },
      cell: ({ row }) => (
        <div>
          <p className="font-mono text-xs break-all">
            {formatRoute(row.original)}
          </p>
          {row.original.status_code !== null && (
            <p className="text-xs text-slate-500">
              status {row.original.status_code}
            </p>
          )}
        </div>
      ),
    }),
    col.accessor((row) => row.email ?? "", {
      id: "email",
      header: "Akun",
      enableSorting: false,
      meta: { cellClassName: "text-slate-800" },
      cell: ({ row }) => (
        <div>
          <p>{orDash(row.original.email)}</p>
          {row.original.entity && (
            <p className="text-xs text-slate-500">{row.original.entity.name}</p>
          )}
        </div>
      ),
    }),
    actionsColumn<SystemLog>({
      ariaLabel: (row) => `Aksi untuk log sistem ${row.id}`,
      actions: (row) => [
        { label: "Lihat Detail", icon: Eye, onClick: () => onDetail(row) },
      ],
    }),
  ]);
}

interface SystemLogTeknisTabProps {
  dateFrom?: string;
  dateTo?: string;
  periodLabel: string;
}

export function SystemLogTeknisTab({
  dateFrom,
  dateTo,
  periodLabel,
}: SystemLogTeknisTabProps) {
  const [selected, setSelected] = useState<SystemLog | null>(null);

  const { data: summary } = useAsyncData(
    (signal) => getSystemLogSummary({ dateFrom, dateTo }, signal),
    {
      deps: [dateFrom, dateTo],
    },
  );

  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<SystemLog>({
      defaultPageSize: 50,
      deps: [dateFrom, dateTo],
      fetcher: ({ filters, search, page, perPage }, signal) =>
        getSystemLogs(
          {
            search,
            categories: filterList(filters.category),
            sources: filterList(filters.source),
            dateFrom,
            dateTo,
            page,
            perPage,
          },
          signal,
        ),
    });

  const config = useMemo(
    () =>
      defineTableConfig<SystemLog>({
        columns: buildColumns(startIndex, setSelected),
        getRowId: (row) => String(row.id),
        tableClassName: "min-w-275",
        globalSearch: {
          placeholder: "Cari pesan, kelas exception, route, atau email...",
          label: "Cari log",
        },
        emptyMessage: "Tidak ada log yang cocok dengan pencarian atau filter.",
      }),
    [startIndex],
  );

  const count = (value: number | undefined) =>
    value === undefined ? "-" : formatNumber(value);
  const frontend = summary
    ? summary.by_category.frontend_server + summary.by_category.frontend_client
    : undefined;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Error server (500), database, timeout, dan error frontend. Error yang
        sama dalam 10 menit digabung menjadi satu baris. Log teknis disimpan 90
        hari.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label="Total kejadian"
          value={count(summary?.total)}
          icon={Siren}
          hint={periodLabel}
        />
        <SummaryStatCard
          label="Kejadian hari ini"
          value={count(summary?.today)}
          icon={CalendarClock}
          hint="Selalu dihitung untuk hari ini"
        />
        <SummaryStatCard
          label="Database"
          value={count(summary?.by_category.database)}
          icon={Database}
          hint="Query gagal, deadlock, kolom tidak ada"
        />
        <SummaryStatCard
          label="Frontend"
          value={count(frontend)}
          icon={MonitorX}
          hint="Error server Next.js dan halaman crash di browser"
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
            icon: ServerCrash,
            title: "Belum ada error",
            description:
              "Error teknis di backend dan frontend akan tercatat di sini.",
          },
        }}
      />
      {selected && (
        <SystemLogDetailModal
          log={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
