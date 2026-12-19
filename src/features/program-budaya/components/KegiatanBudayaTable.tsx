"use client";

import { useMemo } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  linkColumn,
  NUMBER_CELL_CLASS,
  rowNumberColumn,
  type DataTableState,
  type TableConfig,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import {
  KATEGORI_OPTIONS,
  kategoriTone,
  tampilanProgram,
  type KegiatanBudaya,
} from "../model/budaya";

const col = createDataTableColumnHelper<KegiatanBudaya>();

interface KegiatanBudayaTableOptions {
  startIndex?: number;
  /** Tampilkan "Ubah Kegiatan", hanya untuk akun Head Office */
  canEdit?: boolean;
  /** Diisi hanya untuk akun Head Office */
  onDelete?: (row: KegiatanBudaya) => void;
}

/**
 * Konfigurasi tabel kegiatan budaya. Id kolom = nama parameter cari/filter/
 * sort di backend (dipetakan di KegiatanBudayaList).
 *
 * Kolom Program tetap ditampilkan walau halamannya sudah disaring per
 * program, supaya jelas kegiatan itu tercatat di program mana.
 */
export function createKegiatanTableConfig({
  startIndex = 1,
  canEdit = false,
  onDelete,
}: KegiatanBudayaTableOptions = {}): TableConfig<KegiatanBudaya> {
  return defineTableConfig<KegiatanBudaya>({
    getRowId: (row) => row.id,
    tableClassName: "min-w-300",
    globalSearch: { placeholder: "Cari nama kegiatan...", label: "Cari kegiatan" },
    emptyMessage: "Belum ada kegiatan di program ini, atau tidak ada yang cocok dengan pencarian dan filter.",
    columns: col.columns([
      rowNumberColumn<KegiatanBudaya>(startIndex),
      linkColumn<KegiatanBudaya>({
        id: "name",
        header: "Nama Kegiatan",
        value: (row) => row.nama,
        href: (row) => `/dashboard/program-budaya/${row.id}`,
        subtitle: (row) => row.penyelenggara,
        search: { placeholder: "Cari kegiatan..." },
        meta: { sticky: true, width: "min-w-72" },
      }),
      col.accessor((row) => row.programNama, {
        id: "program",
        header: "Program",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => (
          <Badge tone={tampilanProgram(row.original.programNama, row.original.programKelompok).tone}>
            {row.original.programNama}
          </Badge>
        ),
      }),
      col.accessor((row) => row.kategoriLabel, {
        id: "category",
        header: "Kategori",
        meta: { label: "Kategori", filter: { options: KATEGORI_OPTIONS }, nowrap: true },
        cell: ({ row }) =>
          row.original.kategori ? (
            <Badge tone={kategoriTone(row.original.kategori)} variant="outline">
              {row.original.kategoriLabel}
            </Badge>
          ) : (
            <span className="text-slate-500">-</span>
          ),
      }),
      col.accessor((row) => row.mulai ?? "", {
        id: "start_date",
        header: "Tanggal",
        meta: { nowrap: true, cellClassName: "text-slate-700" },
        cell: ({ row }) => (
          <>
            <p>{formatDateRange(row.original.mulai, row.original.selesai)}</p>
            {row.original.hariEfektif !== null && (
              <p className="text-xs text-slate-500">
                {formatNumber(row.original.hariEfektif)} hari efektif
              </p>
            )}
          </>
        ),
      }),
      col.accessor((row) => row.entityPelapor.length, {
        id: "entities",
        header: "Laporan Entity",
        enableSorting: false,
        meta: { width: "min-w-48", cellClassName: "text-slate-700" },
        cell: ({ row }) => {
          const pelapor = row.original.entityPelapor;
          if (pelapor.length === 0) return <Badge tone="amber">Belum ada laporan</Badge>;

          return (
            <>
              <p>{formatNumber(pelapor.length)} entity</p>
              <p className="text-xs text-slate-500">{pelapor.join(", ")}</p>
            </>
          );
        },
      }),
      // jumlah & biaya dijumlahkan dari laporan entity, jadi tidak bisa diurutkan backend
      col.accessor((row) => row.jumlahPeserta, {
        id: "participants",
        header: "Peserta",
        enableSorting: false,
        meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
        cell: ({ row }) => `${formatNumber(row.original.jumlahPeserta)} orang`,
      }),
      col.accessor((row) => row.totalBiaya, {
        id: "total_cost",
        header: "Total Biaya",
        enableSorting: false,
        meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
        cell: ({ row }) => formatRupiah(row.original.totalBiaya),
      }),
      actionsColumn<KegiatanBudaya>({
        ariaLabel: (row) => `Aksi untuk ${row.nama}`,
        actions: (row) => [
          { label: "Lihat Laporan", icon: Eye, href: `/dashboard/program-budaya/${row.id}` },
          ...(canEdit
            ? [{ label: "Ubah Kegiatan", icon: Pencil, href: `/dashboard/program-budaya/${row.id}/edit` }]
            : []),
          ...(onDelete
            ? [
                {
                  label: "Hapus",
                  icon: Trash2,
                  variant: "danger" as const,
                  onClick: () => onDelete(row),
                },
              ]
            : []),
        ],
      }),
    ]),
  });
}

interface KegiatanBudayaTableProps extends KegiatanBudayaTableOptions {
  rows: KegiatanBudaya[];
  rowCount: number;
  tableState: DataTableState;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function KegiatanBudayaTable({
  rows,
  rowCount,
  tableState,
  loading = false,
  error,
  onRetry,
  startIndex,
  canEdit,
  onDelete,
}: KegiatanBudayaTableProps) {
  const config = useMemo(
    () => createKegiatanTableConfig({ startIndex, canEdit, onDelete }),
    [startIndex, canEdit, onDelete],
  );

  return (
    <DataTable
      config={config}
      data={rows}
      rowCount={rowCount}
      tableState={tableState}
      loading={loading}
      error={error}
      onRetry={onRetry}
    />
  );
}
