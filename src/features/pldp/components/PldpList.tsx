"use client";

import { useState } from "react";
import { Layers, Plus, UserCheck, Users, Wallet } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  filterList,
  filterText,
  useServerDataTable,
} from "@/components/shared/data-table";
import { Alert, ButtonLink, TabBar } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber, formatRupiah } from "@/lib/format";
import { AngkatanPldpTable } from "./AngkatanPldpTable";
import { UploadAngkatanPldp } from "./UploadAngkatanPldp";
import {
  deleteAngkatan,
  getAngkatanList,
  getAngkatanOptions,
  getProgramList,
  getRingkasanPldp,
} from "../api/pldp";
import type { AngkatanPldp, BidangPldp } from "../model/pldp";

/** Nilai tab "semua program"; tab lain memakai id program. */
const SEMUA = "semua";

/** Jeda mengetik sebelum pencarian peserta dikirim ke backend. */

/**
 * Halaman PLDP: tab per program (PLDP I–IV), ringkasan angka program yang
 * dipilih, lalu tabel angkatannya. Detail angkatan dibuka dari kolom Angkatan.
 */
export default function PldpList() {
  const [programId, setProgramId] = useState(SEMUA);

  const programs = useAsyncData(getProgramList);
  const options = useAsyncData(getAngkatanOptions);
  // Kartu ringkasan dihitung backend supaya karyawan unik tidak terhitung dua
  // kali saat seluruh program digabung.
  const ringkasanData = useAsyncData(
    (signal) =>
      getRingkasanPldp(programId === SEMUA ? undefined : programId, signal),
    { deps: [programId] },
  );

  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<AngkatanPldp>({
      deps: [programId],
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getAngkatanList(
          {
            programId: programId === SEMUA ? undefined : programId,
            // kotak cari utama: NIK atau nama peserta
            peserta: search,
            // id kolom di tabel -> parameter cari/filter di backend
            angkatan: filterText(filters.batch_number),
            bidang: filterList(filters.sector) as BidangPldp[] | undefined,
            lokasi: filterList(filters.location),
            tahun: filterList(filters.start_date),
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

  const hapus = useDeleteConfirm<AngkatanPldp>({
    onDelete: (row) => deleteAngkatan(row.id),
    onSuccess: () => {
      refresh();
      // ringkasan angka per program ikut berubah
      programs.refresh();
      ringkasanData.refresh();
    },
    successMessage: (row) =>
      `${row.label} "${row.programKode}" berhasil dihapus`,
    errorMessage: () => "Angkatan gagal dihapus",
  });

  // Pindah tab selalu mulai dari halaman pertama.
  const { setPagination } = tableState;
  const firstPage = () =>
    setPagination((current) => ({ ...current, pageIndex: 0 }));

  const pilihProgram = (id: string) => {
    setProgramId(id);
    firstPage();
  };

  const daftarProgram = programs.data ?? [];
  const ringkasan = ringkasanData.data;
  const namaProgram =
    daftarProgram.find((program) => program.id === programId)?.nama ??
    "Seluruh program PLDP";

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[{ label: "Dashboard", href: "/dashboard" }, { label: "PLDP" }]}
      />

      <PageHeader
        title="Plantation Leadership Development Program"
        description="Rekap angkatan, jadwal, peserta, dan biaya program PLDP I sampai IV. Tambah satu angkatan lewat form, atau upload banyak angkatan sekaligus dari Excel"
        action={
          <div className="flex flex-wrap gap-2">
            {/* banyak angkatan sekaligus dari Excel */}
            <UploadAngkatanPldp
              onSaved={() => {
                refresh();
                programs.refresh();
                options.refresh();
                ringkasanData.refresh();
              }}
            />
            {/* program dari tab yang sedang dibuka langsung terpilih di form */}
            <ButtonLink
              href={
                programId === SEMUA
                  ? "/dashboard/pldp/create"
                  : `/dashboard/pldp/create?program=${programId}`
              }
              size="lg"
              icon={Plus}
            >
              Tambah Angkatan
            </ButtonLink>
          </div>
        }
      />

      {programs.error && (
        <Alert tone="error">Gagal memuat program: {programs.error}</Alert>
      )}
      {ringkasanData.error && (
        <Alert tone="error">Gagal memuat ringkasan: {ringkasanData.error}</Alert>
      )}
      {options.error && (
        <Alert tone="error">Gagal memuat pilihan filter: {options.error}</Alert>
      )}

      <div className="overflow-x-auto">
        <TabBar
          value={programId}
          onChange={pilihProgram}
          tabs={[
            { value: SEMUA, label: "Semua Program" },
            ...daftarProgram.map((program) => ({
              value: program.id,
              label: program.kode,
            })),
          ]}
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-500">{namaProgram}</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryStatCard
            label="Jumlah Angkatan"
            value={ringkasan ? formatNumber(ringkasan.jumlahAngkatan) : "-"}
            icon={Layers}
            loading={ringkasanData.loading}
          />
          <SummaryStatCard
            label="Total Keikutsertaan"
            value={
              ringkasan
                ? `${formatNumber(ringkasan.jumlahPeserta)} Peserta`
                : "-"
            }
            hint="Dihitung setiap kali ikut angkatan"
            icon={Users}
            loading={ringkasanData.loading}
          />
          <SummaryStatCard
            label="Karyawan Terlibat"
            value={
              ringkasan
                ? `${formatNumber(ringkasan.jumlahKaryawan)} Orang`
                : "-"
            }
            hint="Satu orang dihitung sekali"
            icon={UserCheck}
            loading={ringkasanData.loading}
          />
          <SummaryStatCard
            label="Total Biaya Program"
            value={ringkasan ? formatRupiah(ringkasan.totalBiaya) : "-"}
            icon={Wallet}
            loading={ringkasanData.loading}
          />
        </div>
      </div>

      <AngkatanPldpTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        startIndex={startIndex}
        options={options.data}
        onDelete={hapus.ask}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus ${hapus.target?.programKode} ${hapus.target?.label}?`}
        description="Angkatan beserta data pesertanya akan dihapus permanen. Realisasi RKAP dari angkatan ini ikut dihapus."
        impact={
          hapus.target
            ? [
                {
                  label: "Peserta",
                  value: formatNumber(hapus.target.jumlahPeserta),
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
