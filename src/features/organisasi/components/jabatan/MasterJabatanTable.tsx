"use client";

import { useMemo } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
  type DataTableState,
  type FilterOption,
  type TableConfig,
} from "@/components/shared/data-table";
import { Badge, ButtonLink } from "@/components/ui";
import type { MasterItem } from "@/features/organisasi/model/masterData";
import {
  BOD_LEVELS,
  bodLevelLabel,
  FILTER_NONE,
  type Jabatan,
} from "@/features/organisasi/model/positionTitle";

const col = createDataTableColumnHelper<Jabatan>();

/** Opsi "belum diisi" di tiap daftar centang, untuk merapikan data yang kosong. */
const NONE_OPTION: FilterOption = { value: FILTER_NONE, label: "Belum diisi" };

const LEVEL_OPTIONS: FilterOption[] = [
  ...BOD_LEVELS.map((level) => ({ value: String(level), label: bodLevelLabel(level) })),
  NONE_OPTION,
];

const toOptions = (items: MasterItem[]): FilterOption[] => [
  ...items.map((item) => ({ value: item.id, label: item.nama })),
  NONE_OPTION,
];

const Empty = () => <span className="text-slate-300">-</span>;

/** Nama job group/function, dengan padanan nama SAP-nya di bawah */
const MasterName = ({ item }: { item: MasterItem | null }) =>
  item ? (
    <div>
      <div>{item.nama}</div>
      {item.namaSap && <div className="text-xs text-slate-400">SAP: {item.namaSap}</div>}
    </div>
  ) : (
    <Empty />
  );

interface MasterJabatanTableOptions {
  jobGroups: MasterItem[];
  jobFunctions: MasterItem[];
  startIndex?: number;
  onDelete: (row: Jabatan) => void;
}

/**
 * Konfigurasi tabel master jabatan (mode server).
 *
 * Id kolom sama dengan nama parameter sort/filter di backend
 * (`code`, `name`, `name_sap`, `level_bod`, `job_group_id`, `job_function_id`).
 */
export function createMasterPositionTableConfig({
  jobGroups,
  jobFunctions,
  startIndex = 1,
  onDelete,
}: MasterJabatanTableOptions): TableConfig<Jabatan> {
  return defineTableConfig<Jabatan>({
    getRowId: (row) => row.id,
    tableClassName: "min-w-240",
    globalSearch: {
      placeholder: "Cari kode, nama, atau nama SAP jabatan...",
      label: "Cari jabatan",
    },
    emptyMessage: "Tidak ada jabatan yang cocok dengan pencarian atau filter.",
    columns: col.columns([
      rowNumberColumn<Jabatan>(startIndex),
      col.accessor("kode", {
        id: "code",
        header: "Code",
        meta: {
          sticky: true,
          nowrap: true,
          search: { placeholder: "Cari kode..." },
          cellClassName: "font-mono text-xs text-slate-500",
        },
      }),
      col.accessor("nama", {
        id: "name",
        header: "Nama",
        meta: {
          sticky: true,
          search: { placeholder: "Cari nama jabatan..." },
          cellClassName: "font-medium text-slate-800",
        },
      }),
      col.accessor((row) => row.namaSap ?? "", {
        id: "name_sap",
        header: "Nama SAP",
        meta: {
          search: { placeholder: "Cari nama SAP..." },
          cellClassName: "text-slate-600",
        },
        cell: ({ row }) => row.original.namaSap ?? <Empty />,
      }),
      col.accessor((row) => (row.level === null ? "" : String(row.level)), {
        id: "level_bod",
        header: "Level",
        meta: { filter: { options: LEVEL_OPTIONS }, nowrap: true },
        cell: ({ row }) =>
          row.original.levelLabel ? (
            <Badge tone="emerald">{row.original.levelLabel}</Badge>
          ) : (
            <Empty />
          ),
      }),
      col.accessor((row) => row.jobGroup?.nama ?? "", {
        id: "job_group_id",
        header: "Job Group",
        meta: { label: "Job Group", filter: { options: toOptions(jobGroups) } },
        cell: ({ row }) => <MasterName item={row.original.jobGroup} />,
      }),
      col.accessor((row) => row.jobFunction?.nama ?? "", {
        id: "job_function_id",
        header: "Job Function",
        meta: { label: "Job Function", filter: { options: toOptions(jobFunctions) } },
        cell: ({ row }) => <MasterName item={row.original.jobFunction} />,
      }),
      actionsColumn<Jabatan>({
        ariaLabel: (row) => `Aksi untuk ${row.nama}`,
        actions: (row) => [
          {
            label: "Edit",
            icon: Pencil,
            href: `/dashboard/organisasi/jabatan/${row.id}/edit`,
          },
          {
            label: "Hapus",
            icon: Trash2,
            variant: "danger",
            onClick: () => onDelete(row),
          },
        ],
      }),
    ]),
  });
}

interface MasterJabatanTableProps extends MasterJabatanTableOptions {
  rows: Jabatan[];
  rowCount: number;
  tableState: DataTableState;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function MasterJabatanTable({
  rows,
  rowCount,
  tableState,
  loading = false,
  error,
  onRetry,
  jobGroups,
  jobFunctions,
  startIndex,
  onDelete,
}: MasterJabatanTableProps) {
  const config = useMemo(
    () => createMasterPositionTableConfig({ jobGroups, jobFunctions, startIndex, onDelete }),
    [jobGroups, jobFunctions, startIndex, onDelete],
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
      empty={{
        none: {
          title: "Belum ada jabatan",
          description: "Jabatan diimpor dari template master data atau ditambahkan manual.",
          action: (
            <ButtonLink href="/dashboard/organisasi/jabatan/create" size="sm" icon={Plus}>
              Tambah Jabatan
            </ButtonLink>
          ),
        },
      }}
    />
  );
}
