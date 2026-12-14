"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  numberColumn,
  titleColumn,
  toFilterOptions,
  useServerDataTable,
  type TableConfig,
} from "@/components/shared/data-table";
import { Alert, Badge, Card, CardHeader } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getRegionalUnits } from "../../api/regional";
import { getBusinessTypes, getOperationalCategories } from "../../api/masterData";
import { withDistinctLabels, type MasterItem } from "../../model/masterData";
import { commodityLabel, type Unit } from "../../model/unit";
import { getUnitTypeDisplay } from "../unit/jenisUnit";

const col = createDataTableColumnHelper<Unit>();

interface RegionalUnitFilterOptions {
  jenis: MasterItem[];
  komoditas: MasterItem[];
}

/** Isi checklist Jenis & Komoditas (sumber sama dengan halaman Unit). */
async function getRegionalUnitFilterOptions(
  signal: AbortSignal,
): Promise<RegionalUnitFilterOptions> {
  const [categories, businessTypes] = await Promise.all([
    getOperationalCategories(signal),
    getBusinessTypes(signal),
  ]);

  return {
    // kategori operasional ditampilkan dengan label UI-nya (Kebun / Pabrik)
    jenis: categories.map((item) => ({ ...item, nama: getUnitTypeDisplay(item).label })),
    komoditas: withDistinctLabels(businessTypes),
  };
}

/**
 * Versi ringkas tabel unit untuk halaman detail regional. Id kolom = nama
 * parameter sort/filter di backend (RegionalController@units).
 */
export function createRegionalUnitTableConfig(
  options: RegionalUnitFilterOptions | null = null,
): TableConfig<Unit> {
  return defineTableConfig<Unit>({
    getRowId: (row) => row.id,
    density: "compact",
    defaultPageSize: 6,
    showToolbar: false,
    tableClassName: "min-w-130",
    emptyMessage: "Tidak ada unit yang cocok dengan filter.",
    columns: col.columns([
      titleColumn<Unit>({
        id: "name",
        header: "Nama Unit",
        value: (row) => row.nama,
        subtitle: (row) => row.kode,
      }),
      col.display({
        id: "operational_category_id",
        header: "Jenis",
        meta: { label: "Jenis", filter: { options: toFilterOptions(options?.jenis) } },
        cell: ({ row }) =>
          row.original.jenis.length === 0 ? (
            <span className="text-slate-300">-</span>
          ) : (
            <div className="flex flex-wrap gap-1">
              {row.original.jenis.map((item) => {
                const display = getUnitTypeDisplay(item);
                return (
                  <Badge key={item.id} tone={display.tone}>
                    {display.label}
                  </Badge>
                );
              })}
            </div>
          ),
      }),
      numberColumn<Unit>({
        id: "jumlah_karyawan",
        header: "Karyawan",
        value: (row) => row.jumlahKaryawan,
      }),
      col.accessor(commodityLabel, {
        id: "business_type_id",
        header: "Komoditas",
        // satu unit bisa punya beberapa komoditas, jadi backend tidak mengurutkannya
        enableSorting: false,
        meta: {
          label: "Komoditas",
          filter: { options: toFilterOptions(options?.komoditas) },
          cellClassName: "text-slate-600",
        },
      }),
      col.display({
        id: "aksi",
        header: "Aksi",
        meta: { align: "right", nowrap: true },
        cell: ({ row }) => (
          <Link
            href={`/dashboard/organisasi/unit/${row.original.id}`}
            className="text-xs font-medium text-slate-500 hover:text-slate-700 hover:underline"
          >
            Lihat
          </Link>
        ),
      }),
    ]),
  });
}

interface RegionalUnitStructureTableProps {
  regionalId: string;
}

export function RegionalUnitStructureTable({
  regionalId,
}: RegionalUnitStructureTableProps) {
  const { data: options } = useAsyncData(getRegionalUnitFilterOptions);
  const config = useMemo(() => createRegionalUnitTableConfig(options), [options]);

  const { tableState, rows, total, loading, error } = useServerDataTable<Unit>({
    defaultPageSize: 6,
    deps: [regionalId],
    fetcher: ({ filters, sort, direction, page, perPage }, signal) =>
      getRegionalUnits(
        regionalId,
        {
          jenisIds: filterList(filters.operational_category_id),
          komoditasIds: filterList(filters.business_type_id),
          sort,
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

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Struktur Unit"
        description="Unit kerja (kebun/pabrik) di bawah region ini."
      />

      {error && (
        <Alert tone="error" className="mt-4">
          Gagal memuat unit: {error}
        </Alert>
      )}

      <div className="mt-4 flex-1">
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
