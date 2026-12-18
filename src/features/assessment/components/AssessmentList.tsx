"use client";

import { useState } from "react";
import { CalendarCheck, Plus, Users, Wallet } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import { filterList, useServerDataTable } from "@/components/shared/data-table";
import { Alert, ButtonLink, Card, CardHeader, Field, Select, Skeleton } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber, formatRupiah } from "@/lib/format";
import { AssessmentTable } from "./AssessmentTable";
import { BiayaBulananChart } from "./BiayaBulananChart";
import { KhususHeadOffice } from "./KhususHeadOffice";
import {
  deleteKegiatan,
  getKegiatanList,
  getRingkasan,
  getTahunTersedia,
  getVendorTerpakai,
} from "../api/assessment";
import { ASSESSMENT_PATH, type KegiatanAssessment } from "../model/assessment";

const TAHUN_INI = new Date().getFullYear();

/**
 * Halaman utama Assessment: ringkasan biaya satu tahun, grafik biaya per
 * bulan, lalu tabel kegiatannya.
 */
export function AssessmentList() {
  return (
    <KhususHeadOffice>
      <AssessmentListContent />
    </KhususHeadOffice>
  );
}

function AssessmentListContent() {
  const [tahun, setTahun] = useState(TAHUN_INI);

  const tahunData = useAsyncData(getTahunTersedia);
  const ringkasanData = useAsyncData((signal) => getRingkasan(tahun, signal), { deps: [tahun] });
  const vendorData = useAsyncData((signal) => getVendorTerpakai(tahun, signal), { deps: [tahun] });

  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<KegiatanAssessment>({
      deps: [tahun],
      defaultSorting: [{ id: "start_date", desc: true }],
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getKegiatanList(
          {
            tahun,
            bulan: filterList(filters.start_date),
            vendorId: filterList(filters.vendor),
            search,
            sort,
            direction,
            page,
            perPage,
          },
          signal,
        ).then((res) => ({ rows: res.rows, total: res.meta?.total ?? res.rows.length })),
    });

  const hapus = useDeleteConfirm<KegiatanAssessment>({
    onDelete: (row) => deleteKegiatan(row.id),
    onSuccess: () => {
      refresh();
      ringkasanData.refresh();
      vendorData.refresh();
      tahunData.refresh();
    },
    successMessage: (row) => `Kegiatan "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Kegiatan gagal dihapus",
  });

  // tahun berjalan selalu bisa dipilih walau belum ada kegiatannya
  const tahunOptions = [...new Set([TAHUN_INI, ...(tahunData.data ?? [])])]
    .sort((a, b) => b - a)
    .map((value) => ({ value: String(value), label: String(value) }));

  const ringkasan = ringkasanData.data;
  const rataRata =
    ringkasan && ringkasan.jumlahPeserta > 0 ? ringkasan.totalBiaya / ringkasan.jumlahPeserta : null;
  const adaBiaya = ringkasan?.perBulan.some((row) => row.biaya > 0) ?? false;

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Assessment" }]} />

      <PageHeader
        title="Assessment"
        description="Kegiatan assessment karyawan dan biayanya per peserta. Seluruh biaya dibebankan ke Head Office."
        action={
          <ButtonLink href={`${ASSESSMENT_PATH}/create`} size="lg" icon={Plus}>
            Tambah Kegiatan
          </ButtonLink>
        }
      />

      <Field label="Tahun" htmlFor="assessment-tahun" className="max-w-40">
        <Select
          id="assessment-tahun"
          value={String(tahun)}
          options={tahunOptions}
          onChange={(event) => setTahun(Number(event.target.value))}
        />
      </Field>

      {ringkasanData.error && <Alert tone="error">Gagal memuat ringkasan: {ringkasanData.error}</Alert>}
      {tahunData.error && <Alert tone="error">Gagal memuat daftar tahun: {tahunData.error}</Alert>}
      {vendorData.error && <Alert tone="error">Gagal memuat pilihan vendor: {vendorData.error}</Alert>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryStatCard
          label="Kegiatan"
          value={ringkasan ? formatNumber(ringkasan.jumlahKegiatan) : "-"}
          icon={CalendarCheck}
          loading={ringkasanData.loading}
        />
        <SummaryStatCard
          label="Peserta"
          value={ringkasan ? `${formatNumber(ringkasan.jumlahPeserta)} Orang` : "-"}
          icon={Users}
          loading={ringkasanData.loading}
          hint="Dihitung setiap kali ikut kegiatan"
        />
        <SummaryStatCard
          label="Total Biaya Assessment"
          value={ringkasan ? formatRupiah(ringkasan.totalBiaya) : "-"}
          icon={Wallet}
          loading={ringkasanData.loading}
          hint={rataRata !== null ? `Rata-rata ${formatRupiah(rataRata)} per peserta` : undefined}
        />
      </div>

      {/* ruang grafik dipesan selama memuat supaya tabel di bawahnya tidak terdorong */}
      {ringkasanData.loading && <Skeleton className="h-76 rounded-2xl" />}
      {ringkasan && adaBiaya && (
        <Card>
          <CardHeader title={`Biaya per Bulan ${tahun}`} description="Bulan dihitung dari tanggal mulai kegiatan" />
          <div className="mt-4">
            <BiayaBulananChart data={ringkasan.perBulan} />
          </div>
        </Card>
      )}

      {error && <Alert tone="error">Gagal memuat data kegiatan: {error}</Alert>}

      <AssessmentTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        startIndex={startIndex}
        vendorOptions={vendorData.data ?? []}
        onDelete={hapus.ask}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus kegiatan "${hapus.target?.nama}"?`}
        description="Kegiatan beserta seluruh peserta dan biayanya akan dihapus permanen."
        impact={
          hapus.target
            ? [
                { label: "Peserta", value: formatNumber(hapus.target.jumlahPeserta) },
                { label: "Total biaya", value: formatRupiah(hapus.target.totalBiaya) },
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
