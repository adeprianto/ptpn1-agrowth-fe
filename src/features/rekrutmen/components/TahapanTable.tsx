"use client";

import { useMemo, type ReactNode } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  NUMBER_CELL_CLASS,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import { formatPersen, type TahapanRekrutmen } from "../model/rekrutmen";

const col = createDataTableColumnHelper<TahapanRekrutmen>();

interface TahapanTableProps {
  tahapan: TahapanRekrutmen[];
  /** true selama urutan disimpan, supaya tombol naik/turun tidak diklik beruntun */
  busy?: boolean;
  onMove: (index: number, arah: -1 | 1) => void;
  onEdit: (row: TahapanRekrutmen) => void;
  onDelete: (row: TahapanRekrutmen) => void;
}

function TombolUrut({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 pointer-coarse:h-11 pointer-coarse:w-11 hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

/**
 * Tahapan seleksi satu program, sesuai urutannya. Urutan diubah lewat
 * tombol naik/turun; kolom tidak bisa diurutkan supaya urutan tahap tetap.
 */
export function TahapanTable({ tahapan, busy = false, onMove, onEdit, onDelete }: TahapanTableProps) {
  const jumlah = tahapan.length;

  const config = useMemo(
    () =>
      defineTableConfig<TahapanRekrutmen>({
        getRowId: (row) => row.id,
        tableClassName: "min-w-240",
        density: "compact",
        showToolbar: false,
        showPagination: false,
        defaultPageSize: 100,
        emptyMessage: "Belum ada tahapan. Klik Tambah Tahapan untuk mulai mengisi.",
        columns: col.columns([
          col.display({
            id: "urutan",
            header: "Urutan",
            enableSorting: false,
            meta: { width: "w-28", nowrap: true },
            cell: ({ row }) => {
              const index = row.index;
              const nama = row.original.nama;
              return (
                <div className="flex items-center gap-2">
                  <span className="w-5 text-right font-medium tabular-nums text-slate-700">
                    {row.original.urutan}
                  </span>
                  <div className="flex pointer-coarse:gap-1">
                    <TombolUrut
                      label={`Naikkan ${nama}`}
                      disabled={busy || index === 0}
                      onClick={() => onMove(index, -1)}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </TombolUrut>
                    <TombolUrut
                      label={`Turunkan ${nama}`}
                      disabled={busy || index === jumlah - 1}
                      onClick={() => onMove(index, 1)}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </TombolUrut>
                  </div>
                </div>
              );
            },
          }),
          col.accessor((row) => row.nama, {
            id: "nama",
            header: "Nama Tahapan",
            enableSorting: false,
            meta: { width: "min-w-56", cellClassName: "font-medium text-slate-800" },
          }),
          col.accessor((row) => row.mulai ?? "", {
            id: "tanggal",
            header: "Tanggal",
            enableSorting: false,
            meta: { nowrap: true, cellClassName: "text-slate-700" },
            cell: ({ row }) =>
              row.original.mulai ? (
                formatDateRange(row.original.mulai, row.original.selesai)
              ) : (
                <Badge tone="amber" variant="outline">
                  Belum ada tanggal
                </Badge>
              ),
          }),
          col.accessor((row) => row.peserta, {
            id: "peserta",
            header: "Peserta",
            enableSorting: false,
            meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
            cell: ({ row }) =>
              row.original.melebihiSebelumnya ? (
                <span
                  className="inline-flex items-center gap-1.5 font-medium text-secondary-700"
                  title="Lebih banyak dari tahap sebelumnya"
                >
                  <AlertTriangle role="img" aria-label="Lebih banyak dari tahap sebelumnya" className="h-4 w-4" />
                  {formatNumber(row.original.peserta)} orang
                </span>
              ) : (
                `${formatNumber(row.original.peserta)} orang`
              ),
          }),
          col.accessor((row) => row.persenLolos, {
            id: "persen",
            header: "% dari Tahap Sebelumnya",
            enableSorting: false,
            meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
            cell: ({ getValue }) =>
              getValue() === null ? <span className="text-slate-500">-</span> : formatPersen(getValue()),
          }),
          col.accessor((row) => row.biaya, {
            id: "biaya",
            header: "Biaya",
            enableSorting: false,
            meta: { align: "right", nowrap: true, cellClassName: "font-medium text-slate-800 tabular-nums" },
            cell: ({ getValue }) => formatRupiah(getValue()),
          }),
          actionsColumn<TahapanRekrutmen>({
            ariaLabel: (row) => `Aksi untuk ${row.nama}`,
            actions: (row) => [
              { label: "Ubah Tahapan", icon: Pencil, onClick: () => onEdit(row), disabled: busy },
              {
                label: "Hapus",
                icon: Trash2,
                variant: "danger" as const,
                onClick: () => onDelete(row),
                disabled: busy,
              },
            ],
          }),
        ]),
      }),
    [busy, jumlah, onMove, onEdit, onDelete],
  );

  return <DataTable config={config} data={tahapan} />;
}
