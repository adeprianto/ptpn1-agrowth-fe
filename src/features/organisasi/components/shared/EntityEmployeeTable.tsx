"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  rowNumberColumn,
  titleColumn,
  toFilterOptions,
  useServerDataTable,
  type TableConfig,
} from "@/components/shared/data-table";
import { Alert, Badge, Card, CardHeader } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  getEmployeeFilterOptions,
  getEmployeeList,
  type PegawaiSortKey,
} from "@/features/pegawai/api/pegawai";
import {
  levelBodLabel,
  statusTone,
  type Pegawai,
  type PegawaiFilterOptions,
} from "@/features/pegawai/model/pegawai";
import { orDash } from "@/lib/format";

const col = createDataTableColumnHelper<Pegawai>();

/** Versi ringkas tabel pegawai untuk halaman detail entity. */
export function createEntityEmployeeTableConfig(
  startIndex: number,
  /** Isi checklist Posisi & Level; null selama belum selesai dimuat */
  options: PegawaiFilterOptions | null = null,
): TableConfig<Pegawai> {
  return defineTableConfig<Pegawai>({
    getRowId: (row) => row.id,
    density: "compact",
    tableClassName: "min-w-160",
    globalSearch: { placeholder: "Cari nama atau NIK (SAP) karyawan...", label: "Cari karyawan" },
    emptyMessage: "Tidak ada karyawan yang cocok dengan pencarian atau filter.",
    columns: col.columns([
      rowNumberColumn<Pegawai>(startIndex),
      titleColumn<Pegawai>({
        // id = nama parameter sort di backend
        id: "name",
        header: "Pegawai",
        value: (row) => row.nama,
        subtitle: (row) => row.nik,
      }),
      col.accessor("jabatan", {
        id: "posisi",
        header: "Posisi",
        meta: { filter: { options: toFilterOptions(options?.jabatan) } },
        cell:({ row }) => (
          <>
            <p className="text-slate-700">{orDash(row.original.jabatan)}</p>
            <p className="text-xs text-slate-500">{orDash(row.original.jobGroup)}</p>
          </>
        ),
      }),
      col.accessor("levelBod", {
        id: "level",
        header: "Level",
        meta: {
          filter: {
            options:
              options?.levelBod.map((level) => ({
                value: String(level),
                label: levelBodLabel(level),
              })) ?? [],
          },
          nowrap: true,
          cellClassName: "text-slate-500",
        },
        cell: ({ getValue }) => levelBodLabel(getValue()),
      }),
      col.accessor("status", {
        id: "status",
        header: "Status",
        enableSorting: false, // backend tidak bisa mengurutkan status
        meta: { nowrap: true },
        cell: ({ row }) => (
          <Badge tone={statusTone(row.original.status)}>
            {orDash(row.original.status)}
          </Badge>
        ),
      }),
      col.display({
        id: "aksi",
        header: "Aksi",
        meta: { align: "right", nowrap: true },
        cell: ({ row }) => (
          <Link
            href={`/dashboard/pegawai/${row.original.id}`}
            className="text-xs font-medium text-slate-500 hover:text-slate-700 hover:underline"
          >
            Lihat
          </Link>
        ),
      }),
    ]),
  });
}

interface EntityEmployeeTableProps {
  /** Entity (HO/Regional/Unit) yang karyawannya ditampilkan */
  entityId: string;
  title?: string;
  subtitle?: string;
}

/** Daftar karyawan pada satu entity — dipakai di halaman detail entity. */
export function EntityEmployeeTable({
  entityId,
  title = "Daftar Karyawan",
  subtitle,
}: EntityEmployeeTableProps) {
  const { tableState, rows, total, loading, error, startIndex } =
    useServerDataTable<Pegawai>({
      deps: [entityId],
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getEmployeeList(
          {
            entityId,
            // kotak cari utama; backend mencari di nama maupun NIK
            search,
            positionTitleIds: filterList(filters.posisi),
            levelBod: filterList(filters.level),
            sort: sort as PegawaiSortKey | undefined,
            direction,
            page,
            perPage,
          },
          signal,
        ).then((res) => ({
          rows: res.rows,
          total: res.meta?.total ?? res.rows.length,
        })),
    });

  const { data: options } = useAsyncData(
    (signal) => getEmployeeFilterOptions(signal, entityId),
    { deps: [entityId] },
  );

  const config = useMemo(
    () => createEntityEmployeeTableConfig(startIndex, options),
    [startIndex, options],
  );

  return (
    <Card>
      <CardHeader title={title} description={subtitle} />

      {error && (
        <Alert tone="error" className="mt-4">
          Gagal memuat daftar karyawan: {error}
        </Alert>
      )}

      <div className="mt-4">
        <DataTable
          config={config}
          data={rows}
          rowCount={total}
          tableState={tableState}
          loading={loading}
        />
      </div>
    </Card>
  );
}
