"use client";

import { Plus } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  filterList,
  filterText,
  useServerDataTable,
} from "@/components/shared/data-table";
import { ButtonLink } from "@/components/ui";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { PenyelenggaraTable } from "./PenyelenggaraTable";
import { deleteVendor, getVendorList } from "../api/vendor";
import type { Penyelenggara, PenyelenggaraTipe } from "../model/penyelenggara";

export default function PenyelenggaraPelatihanList() {
  const { tableState, rows, total, loading, error, refresh, startIndex } =
    useServerDataTable<Penyelenggara>({
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getVendorList(
          {
            // id kolom di tabel = nama parameter sort/filter di backend
            // kotak cari utama: nama, kota, atau email
            search,
            nama: filterText(filters.name),
            kota: filterText(filters.city),
            telepon: filterText(filters.phone),
            tipe: filterList(filters.classification) as
              | PenyelenggaraTipe[]
              | undefined,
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

  // Gagal menghapus (mis. 409 karena masih dipakai program pembelajaran) tidak
  // menyegarkan tabel — alasannya muncul sebagai toast gagal.
  const hapus = useDeleteConfirm<Penyelenggara>({
    onDelete: (row) => deleteVendor(row.id),
    onSuccess: refresh,
    successMessage: (row) => `Penyelenggara "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Penyelenggara gagal dihapus",
  });

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Penyelenggara" },
        ]}
      />

      <PageHeader
        title="Penyelenggara"
        description="Seluruh data penyelenggara pelatihan PTPN 1 di semua regional dan unit"
        action={
          <ButtonLink href="/dashboard/penyelenggara-pelatihan/create" size="lg" icon={Plus}>
            Tambah Penyelenggara
          </ButtonLink>
        }
      />

      <PenyelenggaraTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        startIndex={startIndex}
        onDelete={hapus.ask}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus ${hapus.target?.nama}?`}
        description="Penyelenggara yang masih dipakai program pembelajaran tidak bisa dihapus."
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}
