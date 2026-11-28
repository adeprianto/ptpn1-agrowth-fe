"use client";

import { useMemo } from "react";
import { Plus } from "lucide-react";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
} from "@/components/shared/data-table";
import { ButtonLink, CardHeader } from "@/components/ui";
import { onboardingRoutes } from "../../routes";
import type { BatchListItem } from "../../types/onboarding";
import { formatRupiah } from "@/lib/format";
import { formatDateRange } from "../../utils/phase";
import { BatchStatusBadge } from "../shared/PhaseStatusBadge";

const col = createDataTableColumnHelper<BatchListItem>();

function createBatchTableConfig(selectedId: number | null, onSelect: (id: number) => void) {
  return defineTableConfig<BatchListItem>({
    getRowId: (row) => String(row.id),
    density: "compact",
    tableClassName: "min-w-220",
    showToolbar: false,
    showPagination: false,
    emptyMessage: "Belum ada batch onboarding.",
    columns: col.columns([
      col.accessor("name", {
        header: "Batch",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onSelect(row.original.id)}
            className="text-left font-medium text-slate-800 hover:text-primary-700"
          >
            {row.original.name}
            {row.original.id === selectedId && (
              <span className="ml-2 text-xs font-normal text-primary-700">Sedang ditampilkan</span>
            )}
          </button>
        ),
      }),
      col.accessor("calendar_year", {
        header: "Tahun kalender",
        meta: { nowrap: true, cellClassName: "tabular-nums text-slate-700" },
        cell: ({ getValue }) => getValue() ?? "-",
      }),
      col.accessor((row) => row.start_date ?? "", {
        id: "range",
        header: "Rentang",
        meta: { nowrap: true, cellClassName: "tabular-nums text-slate-600" },
        cell: ({ row }) => formatDateRange(row.original.start_date, row.original.end_date),
      }),
      col.accessor("participants_count", {
        header: "Jumlah CKP",
        meta: { align: "right", nowrap: true, cellClassName: "tabular-nums text-slate-800" },
      }),
      col.accessor((row) => row.ckl_cost_total ?? -1, {
        id: "ckl_cost_total",
        header: "Total biaya onboarding",
        meta: { align: "right", nowrap: true, cellClassName: "tabular-nums text-slate-800" },
        cell: ({ row }) =>
          row.original.ckl_cost_total === null ? (
            <span className="text-slate-500">-</span>
          ) : (
            formatRupiah(row.original.ckl_cost_total)
          ),
      }),
      col.accessor((row) => row.current_phase?.label ?? "", {
        id: "current_phase",
        header: "Tahap berjalan",
        meta: { nowrap: true, cellClassName: "text-slate-700" },
        cell: ({ getValue }) => getValue() || <span className="text-slate-500">-</span>,
      }),
      col.accessor((row) => row.status.value, {
        id: "status",
        header: "Status",
        meta: { nowrap: true },
        cell: ({ row }) => <BatchStatusBadge status={row.original.status.value} />,
      }),
      col.display({
        id: "aksi",
        header: "Aksi",
        meta: { align: "right", nowrap: true },
        cell: ({ row }) => (
          <ButtonLink href={onboardingRoutes.batchForm(row.original.id)} variant="outline" size="sm">
            Kelola
          </ButtonLink>
        ),
      }),
    ]),
  });
}

interface BatchTableProps {
  batches: BatchListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

/** Semua batch onboarding; klik nama batch untuk menampilkannya di hub. */
export function BatchTable({ batches, selectedId, onSelect }: BatchTableProps) {
  const config = useMemo(() => createBatchTableConfig(selectedId, onSelect), [selectedId, onSelect]);

  return (
    <section className="space-y-3">
      <CardHeader
        title="Daftar batch"
        description={`${batches.length} batch · klik nama batch untuk menampilkannya di halaman ini`}
        action={
          <ButtonLink href={onboardingRoutes.batchForm("baru")} variant="outline" icon={Plus}>
            Batch baru
          </ButtonLink>
        }
      />
      <DataTable config={config} data={batches} />
    </section>
  );
}
