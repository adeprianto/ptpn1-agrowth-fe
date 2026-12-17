"use client";

import { Plus } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  filterList,
  filterText,
  useServerDataTable,
  type FilterOption,
} from "@/components/shared/data-table";
import { Alert, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import type {
  TrainingCompetencyType,
  TrainingHrDevelopmentType,
  TrainingLearningSector,
} from "@/types/api/training";
import { PelatihanTable } from "./PelatihanTable";
import { UploadProgramPelatihan } from "./UploadProgramPelatihan";
import {
  deleteTraining,
  getTrainingList,
  getTrainingTags,
  getTrainingVendorOptions,
} from "../api/pelatihan";
import type { Pelatihan } from "../model/pelatihan";

// identitas tetap selama pilihan belum dimuat, supaya kolom tabel tidak dibangun ulang
const EMPTY_OPTIONS: FilterOption[] = [];
const EMPTY_TAGS: string[] = [];

export default function PelatihanList() {
  const { tableState, rows, total, loading, error, refresh, startIndex } =
    useServerDataTable<Pelatihan>({
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getTrainingList(
          {
            // id kolom di tabel = nama parameter cari/filter/sort di backend
            // kotak cari utama: kode, nama, atau tag
            search,
            penyelenggara: filterText(filters.vendor),
            penyelenggaraIds: filterList(filters.vendor),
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
  // isi checklist kolom Penyelenggara: penyelenggara yang dipakai program mana pun
  const vendors = useAsyncData((signal) => getTrainingVendorOptions({}, signal));

  // Gagal menghapus (mis. 409 karena pelatihan sudah punya data realisasi)
  // tidak menyegarkan tabel: alasannya muncul sebagai toast gagal.
  const hapus = useDeleteConfirm<Pelatihan>({
    onDelete: (row) => deleteTraining(row.id),
    onSuccess: () => {
      refresh();
      // tag milik pelatihan itu ikut terhapus, jadi pilihannya ikut disegarkan
      tags.refresh();
      vendors.refresh();
    },
    successMessage: (row) => `Program "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Program gagal dihapus",
  });

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Program Pembelajaran" },
        ]}
      />

      <PageHeader
        title="Program Pembelajaran"
        description="Daftar program yang dipilih saat membuat laporan realisasi. Tambah satu program lewat form, atau tambah dan perbarui banyak program sekaligus dari Excel."
        action={
          <div className="flex flex-wrap gap-2">
            {/* program baru & perubahan program dari Excel */}
            <UploadProgramPelatihan
              onSaved={() => {
                refresh();
                tags.refresh();
                vendors.refresh();
              }}
            />
            <ButtonLink href="/dashboard/program-pelatihan/create" size="lg" icon={Plus}>
              Tambah Program
            </ButtonLink>
          </div>
        }
      />

      {(tags.error || vendors.error) && (
        <Alert tone="error">
          Pilihan filter {tags.error ? "Tag" : "Penyelenggara"} gagal dimuat: {tags.error ?? vendors.error}
        </Alert>
      )}

      <PelatihanTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        startIndex={startIndex}
        tagOptions={tags.data ?? EMPTY_TAGS}
        vendorOptions={vendors.data ?? EMPTY_OPTIONS}
        onDelete={hapus.ask}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus ${hapus.target?.nama}?`}
        // program yang sudah punya laporan realisasi tidak bisa sampai ke sini: aksinya mati di tabel
        description="Program dan tag-nya dihapus permanen. Program yang sudah dipakai laporan realisasi tidak bisa dihapus."
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}
