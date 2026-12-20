"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  type TableConfig,
} from "@/components/shared/data-table";
import { Badge, Card, type BadgeTone } from "@/components/ui";
import { formatDate, formatNumber, orDash } from "@/lib/format";
import { SUMBER_RIWAYAT, type RiwayatPelatihan } from "../model/pegawai";

const col = createDataTableColumnHelper<RiwayatPelatihan>();

const STATUS_TONE: Record<RiwayatPelatihan["status"], BadgeTone> = {
  "Akan Datang": "slate",
  Berjalan: "amber",
  Selesai: "emerald",
};

export function createTrainingHistoryTableConfig(): TableConfig<RiwayatPelatihan> {
  return defineTableConfig<RiwayatPelatihan>({
    getRowId: (row) => row.id,
    density: "compact",
    defaultPageSize: 10,
    showToolbar: false,
    tableClassName: "min-w-180",
    columns: col.columns([
      col.accessor("sumber", {
        header: "Program",
        meta: { nowrap: true, width: "w-24" },
        cell: ({ row }) => {
          const sumber = SUMBER_RIWAYAT[row.original.sumber];
          return <Badge tone={sumber.tone}>{sumber.label}</Badge>;
        },
      }),
      col.accessor("nama", {
        header: "Pelatihan",
        meta: { width: "min-w-64" },
        cell: ({ row }) => (
          <div>
            <Link
              href={row.original.href}
              className="font-medium text-slate-800 hover:text-primary-700 hover:underline"
            >
              {row.original.nama}
            </Link>
            {(row.original.kode || row.original.keterangan) && (
              <p className="text-xs text-slate-500">
                {[row.original.kode, row.original.keterangan].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        ),
      }),
      col.accessor("penyelenggara", {
        header: "Penyelenggara",
        meta: { cellClassName: "text-slate-500" },
        cell: ({ getValue }) => orDash(getValue()),
      }),
      col.accessor("tanggalMulai", {
        header: "Tanggal",
        meta: { nowrap: true, cellClassName: "text-slate-500" },
        cell: ({ getValue }) => formatDate(getValue(), "short"),
      }),
      col.accessor("jam", {
        header: "Durasi",
        sortFn: "basic",
        meta: { nowrap: true, cellClassName: "text-slate-500" },
        cell: ({ getValue }) => `${formatNumber(getValue())} Jam`,
      }),
      col.accessor("status", {
        header: "Status",
        meta: { nowrap: true },
        cell: ({ row }) => (
          <Badge tone={STATUS_TONE[row.original.status]}>{row.original.status}</Badge>
        ),
      }),
    ]),
  });
}

interface RiwayatPelatihanTableProps {
  rows: RiwayatPelatihan[];
}

/** Riwayat pelatihan seseorang: laporan PSDM dan angkatan PLDP yang diikutinya. */
export function RiwayatPelatihanTable({ rows }: RiwayatPelatihanTableProps) {
  const config = useMemo(() => createTrainingHistoryTableConfig(), []);

  return (
    <Card>
      <h2 className="inline-block border-b-2 border-primary-500 pb-1 text-base font-bold text-slate-900">
        Riwayat Pelatihan
      </h2>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Belum ada riwayat pelatihan.</p>
      ) : (
        <div className="mt-4">
          {/* mode client: riwayat ikut terbawa di respons detail */}
          <DataTable config={config} data={rows} />
        </div>
      )}
    </Card>
  );
}
