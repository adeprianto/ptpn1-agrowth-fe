"use client";

import { useMemo } from "react";
import { ArrowRight, Eye, Pencil, Trash2 } from "lucide-react";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  linkColumn,
  NUMBER_CELL_CLASS,
  rowNumberColumn,
  type DataTableState,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui";
import { formatNumber, formatRupiah } from "@/lib/format";
import { REKRUTMEN_PATH, type ProgramRekrutmen } from "../model/rekrutmen";

const col = createDataTableColumnHelper<ProgramRekrutmen>();

interface ProgramTableProps {
  rows: ProgramRekrutmen[];
  rowCount: number;
  tableState: DataTableState;
  loading?: boolean;
  startIndex: number;
  onEdit: (row: ProgramRekrutmen) => void;
  onDelete: (row: ProgramRekrutmen) => void;
}

/**
 * Tabel program rekrutmen satu tahun. Id kolom = nama parameter sort di
 * backend.
 */
export function ProgramTable({
  rows,
  rowCount,
  tableState,
  loading = false,
  startIndex,
  onEdit,
  onDelete,
}: ProgramTableProps) {
  const config = useMemo(
    () =>
      defineTableConfig<ProgramRekrutmen>({
        getRowId: (row) => row.id,
        tableClassName: "min-w-300",
        globalSearch: {
          placeholder: "Cari nama program...",
          label: "Cari program",
        },
        emptyMessage: "Tidak ada program yang cocok dengan pencarian.",
        empty: {
          none: {
            title: "Belum ada program rekrutmen",
            description: "Tambahkan program lewat tombol Tambah Program di atas, lalu isi tahapan seleksinya.",
          },
        },
        columns: col.columns([
          rowNumberColumn<ProgramRekrutmen>(startIndex),
          linkColumn<ProgramRekrutmen>({
            id: "name",
            header: "Nama Program",
            value: (row) => row.nama,
            href: (row) => `${REKRUTMEN_PATH}/${row.id}`,
            subtitle: (row) => row.keterangan,
            meta: { sticky: true, width: "min-w-80" },
          }),
          col.accessor((row) => row.bidangLabel ?? "", {
            id: "field",
            header: "Bidang",
            enableSorting: false,
            meta: { nowrap: true, cellClassName: "text-slate-700" },
            cell: ({ row }) =>
              row.original.bidangLabel ?? (
                <Badge tone="amber" variant="outline">
                  Belum diisi
                </Badge>
              ),
          }),
          col.accessor((row) => row.entitas ?? "", {
            id: "entity",
            header: "Entitas Tujuan",
            enableSorting: false,
            meta: { width: "min-w-40", cellClassName: "text-slate-700" },
            cell: ({ row }) =>
              row.original.entitas ?? (
                <Badge tone="amber" variant="outline">
                  Belum diisi
                </Badge>
              ),
          }),
          col.accessor((row) => row.vendor ?? "", {
            id: "vendor",
            header: "Vendor",
            enableSorting: false,
            meta: { width: "min-w-40", cellClassName: "text-slate-700" },
            cell: ({ getValue }) =>
              getValue() || <span className="text-slate-500">-</span>,
          }),
          col.accessor((row) => row.jumlahTahapan, {
            id: "total_stages",
            header: "Tahapan",
            meta: {
              align: "right",
              nowrap: true,
              cellClassName: NUMBER_CELL_CLASS,
            },
            cell: ({ row }) =>
              row.original.jumlahTahapan === 0 ? (
                <Badge tone="amber">Belum ada tahapan</Badge>
              ) : (
                `${formatNumber(row.original.jumlahTahapan)} tahap`
              ),
          }),
          col.accessor((row) => row.pesertaAwal ?? -1, {
            id: "initial_participants",
            header: "Peserta Awal → Lolos Akhir",
            meta: {
              align: "right",
              nowrap: true,
              cellClassName: NUMBER_CELL_CLASS,
            },
            cell: ({ row }) => {
              const { pesertaAwal, lolosAkhir } = row.original;
              if (pesertaAwal === null)
                return <span className="text-slate-500">-</span>;

              return (
                <span className="inline-flex items-center gap-1.5">
                  {formatNumber(pesertaAwal)}
                  <ArrowRight
                    role="img"
                    aria-label="menjadi"
                    className="h-3.5 w-3.5 text-slate-400"
                  />
                  <span className="font-medium text-slate-800">
                    {formatNumber(lolosAkhir)}
                  </span>
                </span>
              );
            },
          }),
          col.accessor((row) => row.totalBiaya, {
            id: "total_cost",
            header: "Total Biaya",
            meta: {
              align: "right",
              nowrap: true,
              cellClassName: "font-medium text-slate-800 tabular-nums",
            },
            cell: ({ getValue }) => formatRupiah(getValue()),
          }),
          actionsColumn<ProgramRekrutmen>({
            ariaLabel: (row) => `Aksi untuk ${row.nama}`,
            actions: (row) => [
              {
                label: "Lihat & Kelola Tahapan",
                icon: Eye,
                href: `${REKRUTMEN_PATH}/${row.id}`,
              },
              {
                label: "Ubah Program",
                icon: Pencil,
                onClick: () => onEdit(row),
              },
              {
                label: "Hapus",
                icon: Trash2,
                variant: "danger" as const,
                onClick: () => onDelete(row),
              },
            ],
          }),
        ]),
      }),
    [startIndex, onEdit, onDelete],
  );

  return (
    <DataTable
      config={config}
      data={rows}
      rowCount={rowCount}
      tableState={tableState}
      loading={loading}
    />
  );
}
