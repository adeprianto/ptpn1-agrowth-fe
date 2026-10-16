"use client";

import type { RowData } from "@tanstack/react-table";
import {
  createDataTableColumnHelper,
  NUMBER_CELL_CLASS,
  type DataTableColumnDef,
} from "@/components/shared/data-table";
import { formatNumber } from "@/lib/format";
import type { PesertaPerEntity } from "@/features/organisasi/model/entity";
import type { EntityKolom } from "../api/laporan";

/** Angka peserta; entity tanpa peserta ditulis "-" supaya mudah dibaca. */
function angkaAtauStrip(value: number) {
  return value > 0 ? formatNumber(value) : "-";
}

const NUMBER_META = { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS } as const;

/**
 * Kolom "Total Peserta" lalu satu kolom per Head Office / Regional (HO, Reg 1,
 * ...). Angkanya dihitung backend per entity; karyawan Unit masuk ke Regional
 * induknya. Tidak bisa diurutkan karena backend tidak mengurutkan angka ini.
 */
export function pesertaEntityColumns<TRow extends RowData>({
  entities,
  perEntity,
  total = (row) => Object.values(perEntity(row)).reduce((jumlah, n) => jumlah + n, 0),
}: {
  entities: EntityKolom[];
  perEntity: (row: TRow) => PesertaPerEntity;
  /** Bawaan: jumlah seluruh kolom entity */
  total?: (row: TRow) => number;
}): DataTableColumnDef<TRow>[] {
  const col = createDataTableColumnHelper<TRow>();

  return [
    col.accessor((row) => total(row), {
      id: "peserta_total",
      header: "Total Peserta",
      enableSorting: false,
      meta: NUMBER_META,
      cell: ({ getValue }) => angkaAtauStrip(getValue() as number),
    }),
    ...entities.map((entity) =>
      col.accessor((row) => perEntity(row)[entity.id] ?? 0, {
        id: `peserta_entity_${entity.id}`,
        header: entity.label,
        enableSorting: false,
        meta: NUMBER_META,
        cell: ({ getValue }) => angkaAtauStrip(getValue() as number),
      }),
    ),
  ];
}
