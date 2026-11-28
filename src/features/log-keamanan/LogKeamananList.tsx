"use client";

import { useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  rowNumberColumn,
  useServerDataTable,
} from "@/components/shared/data-table";
import { Badge, Field, Input } from "@/components/ui";
import { orDash } from "@/lib/format";
import { EVENT_LABEL, getAuthLogs, type AuthLog, type AuthLogEvent } from "./api";

const col = createDataTableColumnHelper<AuthLog>();

const EVENT_OPTIONS = (Object.keys(EVENT_LABEL) as AuthLogEvent[]).map((event) => ({
  value: event,
  label: EVENT_LABEL[event].label,
}));

const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "medium" });

/** Keterangan tambahan dari `meta`, mis. "lewat artisan · UNIT101 → HO". */
function keterangan(log: AuthLog): string {
  const meta = log.meta ?? {};
  const parts: string[] = [];
  if (meta.via === "artisan") parts.push("lewat Artisan");
  if (meta.from !== undefined || meta.to !== undefined) parts.push(`${meta.from ?? "-"} → ${meta.to ?? "-"}`);
  if (meta.remember === true) parts.push("ingat saya");
  if (meta.scope === "ip") parts.push("batas per jaringan");
  if (meta.scope === "account" || meta.scope === "account_ip") parts.push("batas per akun");
  return parts.join(" · ");
}

function buildColumns(startIndex: number) {
  return col.columns([
    rowNumberColumn<AuthLog>(startIndex),
    col.accessor((row) => row.created_at, {
      id: "created_at",
      header: "Waktu",
      enableSorting: false,
      meta: { nowrap: true, cellClassName: "text-slate-700 tabular-nums" },
      cell: ({ getValue }) => waktu.format(new Date(getValue() as string)),
    }),
    col.accessor((row) => row.event, {
      id: "event",
      header: "Kejadian",
      enableSorting: false,
      meta: { filter: { options: EVENT_OPTIONS }, nowrap: true },
      cell: ({ row }) => {
        const event = EVENT_LABEL[row.original.event];
        const info = keterangan(row.original);

        return (
          <div className="space-y-1">
            <Badge tone={event?.tone ?? "slate"}>{event?.label ?? row.original.event}</Badge>
            {info && <p className="text-xs text-slate-500">{info}</p>}
          </div>
        );
      },
    }),
    col.accessor((row) => row.email ?? "", {
      id: "email",
      header: "Akun / email dicoba",
      enableSorting: false,
      meta: { cellClassName: "text-slate-800" },
      cell: ({ row }) => (
        <div>
          <p>{orDash(row.original.email)}</p>
          {row.original.email && row.original.user_id === null && (
            <p className="text-xs text-slate-500">email tidak terdaftar</p>
          )}
        </div>
      ),
    }),
    col.accessor((row) => row.entity?.name ?? "", {
      id: "entity",
      header: "Entity",
      enableSorting: false,
      meta: { nowrap: true, cellClassName: "text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.ip_address ?? "", {
      id: "ip_address",
      header: "Alamat IP",
      enableSorting: false,
      meta: { nowrap: true, cellClassName: "font-mono text-xs text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.user_agent ?? "", {
      id: "user_agent",
      header: "Perangkat",
      enableSorting: false,
      meta: { width: "min-w-64", cellClassName: "text-xs text-slate-500" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
  ]);
}

/**
 * Log keamanan (baca saja, khusus Head Office): login, logout, percobaan
 * gagal, pemblokiran sementara, dan perubahan akun lewat Artisan.
 */
export function LogKeamananList() {
  return (
    <KhususHeadOffice modul="log keamanan">
      <LogKeamananTable />
    </KhususHeadOffice>
  );
}

function LogKeamananTable() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const { tableState, rows, total, loading, error, startIndex, refresh } = useServerDataTable<AuthLog>({
    defaultPageSize: 50,
    deps: [dateFrom, dateTo],
    fetcher: ({ filters, search, page, perPage }, signal) =>
      getAuthLogs(
        {
          search,
          events: filterList(filters.event),
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          page,
          perPage,
        },
        signal,
      ),
  });

  const config = useMemo(
    () =>
      defineTableConfig<AuthLog>({
        columns: buildColumns(startIndex),
        getRowId: (row) => String(row.id),
        tableClassName: "min-w-250",
        globalSearch: { placeholder: "Cari email atau alamat IP...", label: "Cari log" },
        emptyMessage: "Tidak ada log yang cocok dengan pencarian atau filter.",
      }),
    [startIndex],
  );

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Log Keamanan" }]} />

      <PageHeader
        title="Log Keamanan"
        description="Riwayat login, logout, percobaan login gagal, pemblokiran sementara, dan perubahan akun. Akun dipakai bersama per entity, jadi log mengenali akunnya, bukan orangnya. Log disimpan 12 bulan."
      />

      <div className="flex flex-wrap gap-4">
        <Field label="Dari tanggal" htmlFor="log-date-from">
          <Input id="log-date-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} />
        </Field>
        <Field label="Sampai tanggal" htmlFor="log-date-to">
          <Input id="log-date-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} />
        </Field>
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
            icon: ShieldCheck,
            title: "Belum ada log",
            description: "Kejadian login dan perubahan akun akan tercatat di sini.",
          },
        }}
      />
    </div>
  );
}
