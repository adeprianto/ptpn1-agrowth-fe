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
import { formatNumber } from "@/lib/format";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import type {
  TrainingCompetencyType,
  TrainingHrDevelopmentType,
  TrainingLearningSector,
} from "@/types/api/training";
import type { FilterOption } from "@/components/shared/data-table";
import { getKategoriBiayaOptions } from "@/features/laporan-psdm/api/laporan";
import { PelatihanTable } from "./PelatihanTable";
import {
  deleteTraining,
  getTrainingList,
  getTrainingTags,
} from "../api/pelatihan";
import type { Pelatihan } from "../model/pelatihan";

// identitas tetap selama pilihan kategori belum dimuat, supaya kolom tabel tidak dibangun ulang
const NO_OPTIONS: FilterOption[] = [];

export default function PelatihanList() {
  const { tableState, rows, total, loading, error, refresh, startIndex } =
    useServerDataTable<Pelatihan>({
      fetcher: ({ filters, sort, direction, page, perPage }, signal) =>
        getTrainingList(
          {
            // id kolom di tabel = nama parameter cari/filter/sort di backend
            nama: filterText(filters.name),
            penyelenggara: filterText(filters.vendor),
            tag: filterText(filters.tags),
            tags: filterList(filters.tags),
            jenisPsdm: filterList(filters.hr_development_type) as
              | TrainingHrDevelopmentType[]
              | undefined,
            jenisKompetensi: filterList(filters.competency_type) as
              | TrainingCompetencyType[]
              | undefined,
            bidang: filterList(filters.learning_sector) as
              | TrainingLearningSector[]
              | undefined,
            status: filterList(filters.status),
            kategoriPembiayaan: filterList(filters.rkap_category_id),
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

  // Isi checklist kolom Tag. Cukup diambil sekali: tag baru dari form pasti
  // ikut terbawa karena halaman ini dimuat ulang sepulang dari form.
  const tags = useAsyncData(getTrainingTags);
  // isi checklist kolom Kategori Pembiayaan
  const kategori = useAsyncData(getKategoriBiayaOptions);

  // Gagal menghapus (mis. 409 karena pelatihan sudah punya data realisasi)
  // tidak menyegarkan tabel — alasannya muncul sebagai toast gagal.
  const hapus = useDeleteConfirm<Pelatihan>({
    onDelete: (row) => deleteTraining(row.id),
    onSuccess: () => {
      refresh();
      // tag milik pelatihan itu ikut terhapus, jadi pilihannya ikut disegarkan
      tags.refresh();
    },
    successMessage: (row) => `Pelatihan "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Pelatihan gagal dihapus",
  });

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Program Pelatihan" },
        ]}
      />

      <PageHeader
        title="Program Pelatihan"
        description="Seluruh data program pelatihan PTPN 1 di semua regional dan unit"
        action={
          <ButtonLink href="/dashboard/program-pelatihan/create" size="lg" icon={Plus}>
            Program Pelatihan
          </ButtonLink>
        }
      />

      <PelatihanTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        startIndex={startIndex}
        tagOptions={tags.data ?? []}
        kategoriOptions={kategori.data ?? NO_OPTIONS}
        onDelete={hapus.ask}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus ${hapus.target?.nama}?`}
        description={
          hapus.target && hapus.target.jumlahRealisasi > 0
            ? "Program ini sudah punya laporan realisasi, jadi penghapusannya akan ditolak. Hapus laporannya dulu."
            : "Program yang sudah punya laporan realisasi tidak bisa dihapus."
        }
        impact={
          hapus.target
            ? [{ label: "Laporan realisasi", value: formatNumber(hapus.target.jumlahRealisasi) }]
            : undefined
        }
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}
