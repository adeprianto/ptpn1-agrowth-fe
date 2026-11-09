"use client";

import { useCallback, useState } from "react";
import { ClipboardList, ListTree, Plus, UserX } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  filterList,
  filterText,
  useServerDataTable,
  type ColumnFilterValue,
} from "@/components/shared/data-table";
import { ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber } from "@/lib/format";
import { getJobFunctions, getJobGroups } from "../../api/masterData";
import {
  deletePositionTitle,
  getPositionTitles,
  getPositionTitleSummary,
  type JabatanStatusFilter,
} from "../../api/positionTitle";
import type { Jabatan } from "../../model/positionTitle";
import { JabatanLevelCard } from "./JabatanLevelCard";
import { MasterJabatanTable } from "./MasterJabatanTable";

const LEVEL_COLUMN = "level_bod";

export function ListMasterJabatan() {
  // Pintasan dari kartu ringkasan; bukan filter kolom, jadi disimpan terpisah
  const [status, setStatus] = useState<JabatanStatusFilter | null>(null);

  const { tableState, rows, total, loading, error, refresh, startIndex } =
    useServerDataTable<Jabatan>({
      defaultSorting: [{ id: "name", desc: false }],
      deps: [status],
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getPositionTitles(
          {
            // id kolom di tabel = nama parameter sort/filter di backend
            search,
            kode: filterText(filters.code),
            nama: filterText(filters.name),
            namaSap: filterText(filters.name_sap),
            level: filterList(filters.level_bod),
            jobGroupIds: filterList(filters.job_group_id),
            jobFunctionIds: filterList(filters.job_function_id),
            status: status ?? undefined,
            sort,
            direction,
            page,
            perPage,
          },
          signal,
        ).then((res) => ({ rows: res.rows, total: res.meta?.total ?? res.rows.length })),
    });

  const summary = useAsyncData(getPositionTitleSummary);
  const { data: jobGroups } = useAsyncData(getJobGroups);
  const { data: jobFunctions } = useAsyncData(getJobFunctions);

  const refreshSummary = summary.refresh;
  const refreshAll = useCallback(() => {
    refresh();
    refreshSummary();
  }, [refresh, refreshSummary]);

  // Gagal menghapus (409: masih dipegang pegawai) tidak menyegarkan tabel —
  // alasannya dari backend muncul sebagai toast gagal.
  const hapus = useDeleteConfirm<Jabatan>({
    onDelete: (row) => deletePositionTitle(row.id),
    onSuccess: refreshAll,
    successMessage: (row) => `Jabatan "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Jabatan gagal dihapus",
  });

  // Level yang sedang difilter, untuk menandai batangnya di kartu sebaran
  const levelFilter = tableState.columnFilters.find((f) => f.id === LEVEL_COLUMN)
    ?.value as ColumnFilterValue | undefined;
  // level 0 (BOD) sah, jadi jangan pakai `|| null`
  const onlyLevel = levelFilter?.values?.length === 1 ? Number(levelFilter.values[0]) : NaN;
  const activeLevel = Number.isInteger(onlyLevel) ? onlyLevel : null;

  function toggleLevel(level: number) {
    tableState.setColumnFilters((prev) => {
      const others = prev.filter((f) => f.id !== LEVEL_COLUMN);
      return activeLevel === level
        ? others
        : [...others, { id: LEVEL_COLUMN, value: { values: [String(level)] } }];
    });
  }

  const toggleStatus = (next: JabatanStatusFilter) => {
    setStatus((current) => (current === next ? null : next));
    tableState.setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const data = summary.data;
  const value = (n: number | undefined) => (n === undefined ? "-" : formatNumber(n));
  const percent = (part: number, whole: number) =>
    whole === 0 ? "0%" : `${Math.round((part / whole) * 100)}%`;

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Organisasi", href: "/dashboard/organisasi" },
          { label: "Master Jabatan" },
        ]}
      />

      <PageHeader
        title="Master Jabatan"
        description="Daftar jabatan beserta level BOD, job group, dan job function-nya"
        action={
          <ButtonLink href="/dashboard/organisasi/jabatan/create" size="lg" icon={Plus}>
            Tambah Jabatan
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label="Total Jabatan"
          value={value(data?.total)}
          icon={ListTree}
          hint={
            data
              ? `${formatNumber(data.dipakai)} (${percent(data.dipakai, data.total)}) dipegang pegawai`
              : undefined
          }
        />
        <SummaryStatCard
          label="Jabatan Tanpa Pegawai"
          value={value(data?.kosong)}
          icon={UserX}
          hint={status === "unused" ? "Klik lagi untuk melepas filter" : "Tidak ada pegawai yang memegang"}
          highlighted={status === "unused"}
          onClick={() => toggleStatus("unused")}
        />
        <SummaryStatCard
          label="Data Belum Lengkap"
          value={value(data?.belumLengkap)}
          icon={ClipboardList}
          hint={
            status === "incomplete"
              ? "Klik lagi untuk melepas filter"
              : data
                ? `${formatNumber(data.tanpaJobGroup)} tanpa group · ${formatNumber(data.tanpaJobFunction)} tanpa function`
                : undefined
          }
          highlighted={status === "incomplete"}
          onClick={() => toggleStatus("incomplete")}
        />
        <JabatanLevelCard
          perLevel={data?.perLevel}
          activeLevel={activeLevel}
          onSelect={toggleLevel}
        />
      </div>

      <MasterJabatanTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        startIndex={startIndex}
        jobGroups={jobGroups ?? EMPTY}
        jobFunctions={jobFunctions ?? EMPTY}
        onDelete={hapus.ask}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus ${hapus.target?.nama}?`}
        description="Jabatan yang masih dipegang pegawai tidak bisa dihapus. Kebutuhan kompetensi jabatan ini ikut terhapus."
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}

// referensi tetap supaya konfigurasi tabel tidak dibuat ulang tiap render
const EMPTY: never[] = [];
