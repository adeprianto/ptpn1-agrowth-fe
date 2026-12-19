"use client";

import {
  CalendarCheck,
  Clock,
  Plus,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  filterList,
  filterText,
  useServerDataTable,
} from "@/components/shared/data-table";
import { Alert, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber, formatRupiah } from "@/lib/format";
import { KegiatanBudayaTable } from "./KegiatanBudayaTable";
import {
  deleteKegiatan,
  getKegiatanList,
  getProgramBudayaList,
  getRingkasanBudaya,
} from "../api/budaya";
import {
  breadcrumbProgramBudaya,
  DAFTAR_PROGRAM_PATH,
  type KategoriKegiatan,
  type KegiatanBudaya,
} from "../model/budaya";
import { canManageHeadOffice } from "@/types/auth";

/**
 * Daftar kegiatan satu program budaya (program dipilih di halaman hub):
 * ringkasan angka program itu, lalu tabel kegiatannya. Laporan tiap entity
 * dibuka dari nama kegiatan.
 */
export function KegiatanBudayaList({ programId }: { programId: string }) {
  // aktivitas dibuat Head Office; Regional / Unit hanya mengisi laporannya
  const canManageHo = canManageHeadOffice(useAuth().user);
  const programs = useAsyncData(getProgramBudayaList);
  // Dihitung backend dari laporan entity dalam cakupan akun, supaya karyawan
  // yang ikut beberapa kegiatan tidak terhitung dua kali.
  const ringkasanData = useAsyncData(
    (signal) => getRingkasanBudaya(programId, signal),
    {
      deps: [programId],
    },
  );

  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<KegiatanBudaya>({
      deps: [programId],
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getKegiatanList(
          {
            programId,
            // kotak cari utama dan kotak cari kolom sama-sama mencari nama
            nama: search ?? filterText(filters.name),
            kategori: filterList(filters.category) as
              | KategoriKegiatan[]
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

  const hapus = useDeleteConfirm<KegiatanBudaya>({
    onDelete: (row) => deleteKegiatan(row.id),
    onSuccess: () => {
      refresh();
      ringkasanData.refresh();
    },
    successMessage: (row) => `Kegiatan "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Kegiatan gagal dihapus",
  });

  const program = programs.data?.find((item) => item.id === programId);
  const tidakDitemukan = programs.data !== null && !program;
  const ringkasan = ringkasanData.data;

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          ...breadcrumbProgramBudaya(canManageHo),
          { label: program?.nama ?? "Kegiatan" },
        ]}
      />

      <PageHeader
        title={program?.nama ?? "Program Budaya"}
        description={
          program
            ? `${program.kelompokLabel} · ${program.tahun} · aktivitas, laporan tiap entity, peserta, dan biayanya`
            : undefined
        }
        action={
          program &&
          canManageHo && (
            <ButtonLink
              href={`${DAFTAR_PROGRAM_PATH}/${programId}/create`}
              size="lg"
              icon={Plus}
            >
              Tambah Kegiatan
            </ButtonLink>
          )
        }
      />

      {programs.error && (
        <Alert tone="error">Gagal memuat program: {programs.error}</Alert>
      )}

      {tidakDitemukan ? (
        <Alert tone="warning" title="Program tidak ditemukan">
          Program budaya ini tidak ada atau sudah dihapus.{" "}
          <ButtonLink href={DAFTAR_PROGRAM_PATH} variant="ghost" size="sm">
            Kembali ke daftar program
          </ButtonLink>
        </Alert>
      ) : (
        <>
          {/* lima kartu baru muat sebaris di layar sangat lebar */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            <SummaryStatCard
              loading={ringkasanData.loading}
              label="Kegiatan Dilaporkan"
              value={ringkasan ? formatNumber(ringkasan.jumlahKegiatan) : "-"}
              icon={CalendarCheck}
            />
            <SummaryStatCard
              loading={ringkasanData.loading}
              label="Total Peserta"
              value={
                ringkasan
                  ? `${formatNumber(ringkasan.jumlahPeserta)} Peserta`
                  : "-"
              }
              icon={Users}
            />
            <SummaryStatCard
              loading={ringkasanData.loading}
              label="Karyawan Terlibat"
              value={
                ringkasan
                  ? `${formatNumber(ringkasan.jumlahKaryawan)} Orang`
                  : "-"
              }
              icon={UserCheck}
            />
            <SummaryStatCard
              loading={ringkasanData.loading}
              label="Jam Formal Learning"
              value={
                ringkasan ? `${formatNumber(ringkasan.totalJam)} Jam` : "-"
              }
              icon={Clock}
            />
            <SummaryStatCard
              loading={ringkasanData.loading}
              label="Total Biaya"
              value={ringkasan ? formatRupiah(ringkasan.totalBiaya) : "-"}
              icon={Wallet}
            />
          </div>

          <KegiatanBudayaTable
            rows={rows}
            rowCount={total}
            tableState={tableState}
            loading={loading}
            error={error}
            onRetry={refresh}
            startIndex={startIndex}
            canEdit={canManageHo}
            onDelete={canManageHo ? hapus.ask : undefined}
          />
        </>
      )}

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus kegiatan "${hapus.target?.nama}"?`}
        description="Kegiatan beserta seluruh laporan entity dan data pesertanya akan dihapus permanen."
        impact={
          hapus.target
            ? [
                {
                  label: "Laporan entity",
                  value: formatNumber(hapus.target.entityPelapor.length),
                },
                {
                  label: "Total biaya",
                  value: formatRupiah(hapus.target.totalBiaya),
                },
              ]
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
