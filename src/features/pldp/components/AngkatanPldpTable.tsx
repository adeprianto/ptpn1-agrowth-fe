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
  numberColumn,
  rowNumberColumn,
  toValueOptions,
  type DataTableState,
  type TableConfig,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { formatDateRange, formatRupiah } from "@/lib/format";
import type { ProgramBatchOptions } from "@/types/api/development-program";
import { BIDANG_OPTIONS, programTone, punyaBiaya, type AngkatanPldp } from "../model/pldp";

const col = createDataTableColumnHelper<AngkatanPldp>();

interface AngkatanPldpTableOptions {
  startIndex?: number;
  /** Isi checklist kolom Bidang, Lokasi, dan Periode */
  options?: ProgramBatchOptions | null;
  onDelete?: (row: AngkatanPldp) => void;
  /** Admin melihat angkatan semua entity, jadi pemiliknya ditampilkan */
  tampilkanPelapor?: boolean;
}

/**
 * Konfigurasi tabel angkatan PLDP. Id kolom dipetakan ke parameter backend
 * di PldpList (mis. kolom `start_date` difilter per tahun).
 */
export function createAngkatanTableConfig({
  startIndex = 1,
  options,
  onDelete,
  tampilkanPelapor = false,
}: AngkatanPldpTableOptions = {}): TableConfig<AngkatanPldp> {
  return defineTableConfig<AngkatanPldp>({
    getRowId: (row) => row.id,
    tableClassName: "min-w-300",
    globalSearch: { placeholder: "Cari angkatan berdasarkan NIK atau nama peserta...", label: "Cari peserta" },
    emptyMessage: "Belum ada angkatan yang cocok dengan pencarian atau filter.",
    columns: col.columns([
      rowNumberColumn<AngkatanPldp>(startIndex),
      col.accessor((row) => row.programKode, {
        id: "program",
        header: "Program",
        meta: { sticky: true, nowrap: true },
        cell: ({ row }) => (
          <Badge tone={programTone(row.original.programId)}>{row.original.programKode}</Badge>
        ),
      }),
      linkColumn<AngkatanPldp>({
        id: "batch_number",
        header: "Angkatan",
        value: (row) => row.label,
        href: (row) => `/dashboard/pldp/${row.id}`,
        search: { placeholder: "Nomor..." },
        meta: { sticky: true, nowrap: true, width: "min-w-36" },
      }),
      col.accessor((row) => row.bidangLabel, {
        id: "sector",
        header: "Bidang",
        meta: {
          label: "Bidang",
          filter: { options: BIDANG_OPTIONS },
          cellClassName: "text-slate-700",
        },
        // PLDP I & II tidak dibagi per bidang
        cell: ({ row }) =>
          row.original.bidang ? row.original.bidangLabel : <span className="text-slate-500">-</span>,
      }),
      col.accessor((row) => row.lokasi ?? "", {
        id: "location",
        header: "Lokasi",
        meta: {
          label: "Lokasi",
          filter: { options: toValueOptions(options?.locations) },
          nowrap: true,
          cellClassName: "text-slate-700",
        },
        cell: ({ getValue }) => (getValue() as string) || "-",
      }),
      ...(tampilkanPelapor
        ? [
            col.accessor((row) => row.entityPelapor ?? "-", {
              id: "entity_id",
              header: "Entity Pelapor",
              meta: { nowrap: true, cellClassName: "text-slate-700" },
            }),
          ]
        : []),
      col.accessor((row) => row.mulai ?? "", {
        id: "start_date",
        header: "Periode Program",
        meta: {
          // checklist-nya berisi tahun angkatan
          label: "Periode Program",
          filter: { options: toValueOptions(options?.years.map(String)) },
          nowrap: true,
          cellClassName: "text-slate-700",
        },
        cell: ({ row }) => formatDateRange(row.original.mulai, row.original.selesai),
      }),
      col.accessor((row) => row.kelasMulai ?? "", {
        id: "offline_class",
        header: "Kelas Tatap Muka",
        meta: { nowrap: true, cellClassName: "text-slate-700" },
        cell: ({ row }) => formatDateRange(row.original.kelasMulai, row.original.kelasSelesai),
      }),
      numberColumn<AngkatanPldp>({
        id: "participants_count",
        header: "Peserta",
        value: (row) => row.jumlahPeserta,
        suffix: "orang",
      }),
      col.accessor((row) => row.nominalBiaya ?? 0, {
        id: "cost_amount",
        header: "Biaya",
        meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
        cell: ({ row }) => {
          const { nominalBiaya, biayaLayanan } = row.original;
          if (nominalBiaya === null && biayaLayanan === null) return "-";

          return (
            <>
              <p>
                {nominalBiaya === null ? "-" : formatRupiah(nominalBiaya)}
                {nominalBiaya !== null && <span className="text-xs text-slate-500"> / peserta</span>}
              </p>
              {biayaLayanan !== null && (
                <p className="text-xs text-slate-500">+ layanan {formatRupiah(biayaLayanan)}</p>
              )}
            </>
          );
        },
      }),
      col.accessor((row) => row.totalBiaya, {
        id: "total_cost",
        header: "Total Biaya",
        meta: { align: "right", nowrap: true, cellClassName: "font-medium text-slate-800 tabular-nums" },
        cell: ({ row }) => (
          <>
            <p>{punyaBiaya(row.original) ? formatRupiah(row.original.totalBiaya) : "-"}</p>
            {/* angkatan entity lain: jumlah peserta utuh, biaya hanya karyawan akun */}
            {!row.original.bisaDiubah && (
              <p className="text-xs font-normal text-slate-500">
                Angkatan {row.original.entityPelapor ?? "entity lain"} · biaya karyawan Anda saja
              </p>
            )}
          </>
        ),
      }),
      actionsColumn<AngkatanPldp>({
        ariaLabel: (row) => `Aksi untuk ${row.programKode} ${row.label}`,
        actions: (row) => [
          { label: "Lihat Detail", icon: Eye, href: `/dashboard/pldp/${row.id}` },
          // angkatan entity lain (karyawan akun ikut) hanya bisa dilihat
          ...(row.bisaDiubah ? [{ label: "Ubah", icon: Pencil, href: `/dashboard/pldp/${row.id}/edit` }] : []),
          ...(onDelete && row.bisaDiubah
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

interface AngkatanPldpTableProps extends AngkatanPldpTableOptions {
  rows: AngkatanPldp[];
  rowCount: number;
  tableState: DataTableState;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function AngkatanPldpTable({
  rows,
  rowCount,
  tableState,
  loading = false,
  error,
  onRetry,
  startIndex,
  options,
  onDelete,
}: AngkatanPldpTableProps) {
  const { user } = useAuth();
  const config = useMemo(
    () => createAngkatanTableConfig({ startIndex, options, onDelete, tampilkanPelapor: user.isAdmin }),
    [startIndex, options, onDelete, user.isAdmin],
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
