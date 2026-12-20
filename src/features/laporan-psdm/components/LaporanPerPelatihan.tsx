"use client";

import { useMemo } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog, type ConfirmImpact } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  NUMBER_CELL_CLASS,
  numberColumn,
  rowNumberColumn,
  useServerDataTable,
} from "@/components/shared/data-table";
import { Alert, Badge, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatDateRange, formatNumber, formatRupiah, orDash } from "@/lib/format";
import { getTraining } from "@/features/program-pelatihan/api/pelatihan";
import { jenisPsdmTone, labelJenisPsdm } from "@/features/program-pelatihan/model/pelatihan";
import { pesertaEntityColumns } from "./pesertaEntityColumns";
import {
  deleteTrainingRealization,
  getEntityKolom,
  getTrainingRealizationList,
  type EntityKolom,
} from "../api/laporan";
import { PESAN_PELATIHAN_NONAKTIF, methodLabel, type Laporan } from "../model/laporan";
import { sectionBreadcrumb, type LaporanSection } from "../model/section";

const col = createDataTableColumnHelper<Laporan>();

function buildColumns(
  startIndex: number,
  onDelete: (row: Laporan) => void,
  /** true kalau pelatihannya non-aktif: Ubah & Hapus dimatikan */
  terkunci: boolean,
  /** Awal URL halaman detail & ubah, mis. "/dashboard/laporan-psdm/agro-wallet" */
  basePath: string,
  entities: EntityKolom[],
  /** admin melihat laporan semua entity, jadi pemiliknya ditampilkan */
  tampilkanPelapor: boolean,
) {
  const columns = col.columns([
    rowNumberColumn<Laporan>(startIndex),
    col.accessor((row) => row.tanggalMulai, {
      id: "periode",
      header: "Periode Pelatihan",
      meta: { sticky: true, nowrap: true, cellClassName: "font-medium text-slate-800" },
      cell: ({ row }) => (
        <div className="space-y-1">
          <p>{formatDateRange(row.original.tanggalMulai, row.original.tanggalAkhir)}</p>
          <p className="flex items-center gap-2 text-xs font-normal text-slate-500">
            {formatNumber(row.original.durasiHari)} hari efektif
            {/* data impor Excel yang tanggal liburnya belum ditandai */}
            {row.original.perluDicek && (
              <Badge tone="amber" className="px-2 py-0.5">
                Perlu dicek
              </Badge>
            )}
          </p>
          {/* laporan entity lain: hanya karyawan akun yang tampil */}
          {!row.original.bisaDiubah && (
            <p className="text-xs font-normal text-slate-500">
              Laporan {row.original.entityPelapor ?? "entity lain"} · biaya & jam hanya karyawan Anda
            </p>
          )}
        </div>
      ),
    }),
    // ikut program: mengubah jenis program langsung terlihat di sini
    col.accessor((row) => (row.jenisPsdm ? labelJenisPsdm(row.jenisPsdm) : ""), {
      id: "jenis",
      header: "Jenis Pengembangan",
      meta: { nowrap: true },
      cell: ({ row, getValue }) =>
        row.original.jenisPsdm ? (
          <Badge tone={jenisPsdmTone(row.original.jenisPsdm)}>{getValue() as string}</Badge>
        ) : (
          "-"
        ),
    }),
    ...(tampilkanPelapor
      ? [
          col.accessor((row) => orDash(row.entityPelapor), {
            id: "entityPelapor",
            header: "Entity Pelapor",
            meta: { cellClassName: "text-slate-700", nowrap: true },
          }),
        ]
      : []),
    col.accessor((row) => methodLabel(row.metode), {
      id: "metode",
      header: "Metode",
      meta: { cellClassName: "text-slate-700" },
    }),
    col.accessor((row) => row.kota ?? "", {
      id: "kota",
      header: "Kota",
      meta: { cellClassName: "text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    ...pesertaEntityColumns<Laporan>({
      entities,
      perEntity: (row) => row.pesertaPerEntity,
      total: (row) => row.jumlahPeserta,
    }),
    numberColumn<Laporan>({
      id: "jam",
      header: "Total Jam",
      value: (row) => row.totalJam,
      suffix: "jam",
    }),
    col.accessor((row) => row.totalBiaya, {
      id: "biaya",
      header: "Total Biaya",
      meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
      cell: ({ row, getValue }) => (
        <div className="space-y-1">
          <p>{formatRupiah(getValue() as number)}</p>
          {/* upload dengan biaya pelatihan terisi sebagian; hilang setelah disimpan lewat form */}
          {row.original.biayaPerluDicek && (
            <Badge tone="amber" className="px-2 py-0.5 font-sans">
              Biaya perlu dicek
            </Badge>
          )}
        </div>
      ),
    }),
    // financing tiap laporan; bisa berbeda dengan jenis pengembangan
    // programnya, mis. pelatihan IHT yang dibiayai Agro Wallet
    col.accessor((row) => row.kategoriBiaya.replace(/^PSDM\s*-\s*/, ""), {
      id: "kategori",
      header: "Kategori Pembiayaan",
      meta: { cellClassName: "text-slate-700", width: "min-w-44" },
    }),
    actionsColumn<Laporan>({
      ariaLabel: (row) => `Aksi laporan ${formatDateRange(row.tanggalMulai, row.tanggalAkhir)}`,
      actions: (row) => [
        // selalu aktif: laporan pelatihan non-aktif pun tetap bisa dilihat
        { label: "Lihat Detail", icon: Eye, href: `${basePath}/${row.id}` },
        // laporan entity lain (karyawan akun ikut): karyawannya diatur dari halaman detail
        ...(row.bisaDiubah
          ? [
              {
                label: "Ubah Laporan",
                icon: Pencil,
                href: `${basePath}/${row.id}/edit`,
                disabled: terkunci,
              },
              {
                label: "Hapus",
                icon: Trash2,
                variant: "danger" as const,
                onClick: () => onDelete(row),
                disabled: terkunci,
              },
            ]
          : []),
      ],
    }),
  ]);

  // backend selalu mengurutkan laporan dari tanggal mulai terbaru,
  // jadi judul kolom tidak dibuat bisa diklik untuk sort
  return columns.map((column) => ({ ...column, enableSorting: false }));
}

/**
 * Daftar laporan realisasi milik satu pelatihan, lengkap dengan ubah & hapus.
 * Halaman kategori sudah disaring lewat jenis pelatihannya, jadi semua
 * laporan pelatihan ini tampil (kecuali halaman yang disaring lewat kategori biaya).
 */
interface LaporanPerPelatihanProps {
  trainingId: string;
  /** Halaman konsolidasi atau satu kategori PSDM */
  section: LaporanSection;
}

export function LaporanPerPelatihan({ trainingId, section }: LaporanPerPelatihanProps) {
  const pelatihan = useAsyncData((signal) => getTraining(trainingId, signal), {
    deps: [trainingId],
  });

  const { tableState, rows, total, loading, error, refresh, startIndex } =
    useServerDataTable<Laporan>({
      deps: [trainingId, section.basePath],
      fetcher: ({ page, perPage }, signal) =>
        getTrainingRealizationList(
          { trainingId, kategoriRkap: section.kategoriRkap, page, perPage },
          signal,
        ).then((res) => ({
          rows: res.rows,
          total: res.meta?.total ?? res.rows.length,
        })),
    });

  // kolom peserta per entity (HO, Reg 1, ...)
  const entities = useAsyncData(getEntityKolom);

  const hapus = useDeleteConfirm<Laporan>({
    onDelete: (row) => deleteTrainingRealization(row.id),
    onSuccess: refresh,
    successMessage: (row) =>
      `Laporan realisasi "${formatDateRange(row.tanggalMulai, row.tanggalAkhir)}" berhasil dihapus`,
    errorMessage: () => "Laporan realisasi gagal dihapus",
  });

  // Selama data pelatihan belum dimuat, anggap terkunci supaya tombol tidak
  // sempat terlihat aktif sesaat.
  const terkunci = pelatihan.data?.aktif !== true;
  // laporan baru hanya dari halaman financing (financing diambil dari halaman);
  // halaman Semua Financing hanya untuk melihat
  const { user } = useAuth();
  const bisaTambah = !terkunci && Boolean(section.kategoriRkap);

  const config = useMemo(
    () =>
      defineTableConfig<Laporan>({
        columns: buildColumns(
          startIndex,
          hapus.ask,
          terkunci,
          section.basePath,
          entities.data ?? [],
          user.isAdmin,
        ),
        getRowId: (row) => row.id,
        tableClassName: "min-w-320",
        showToolbar: false,
        emptyMessage: "Belum ada laporan realisasi untuk pelatihan ini.",
      }),
    [startIndex, hapus.ask, terkunci, section.basePath, entities.data, user.isAdmin],
  );

  // penyelenggara baru ditulis setelah programnya dimuat, supaya "-" tidak terbaca sebagai "tanpa penyelenggara"
  const namaPelatihan =
    pelatihan.data?.nama ?? (pelatihan.error ? "Program tidak dapat dimuat" : "Memuat program...");

  return (
    <div className="space-y-4">
      <Breadcrumb items={[...sectionBreadcrumb(section), { label: namaPelatihan }]} />

      <PageHeader
        title={namaPelatihan}
        description={
          pelatihan.data
            ? `${section.reportTitle} · Penyelenggara: ${orDash(pelatihan.data.penyelenggara)}`
            : section.reportTitle
        }
        action={
          bisaTambah && (
            <ButtonLink
              href={`${section.basePath}/pelatihan/${trainingId}/create`}
              size="lg"
              icon={Plus}
            >
              Tambah Laporan
            </ButtonLink>
          )
        }
      />

      {pelatihan.data && !pelatihan.data.aktif && (
        <Alert tone="warning">{PESAN_PELATIHAN_NONAKTIF}</Alert>
      )}

      {pelatihan.error && (
        <Alert tone="error">Gagal memuat data pelatihan: {pelatihan.error}</Alert>
      )}
      {entities.error && (
        <Alert tone="error">Gagal memuat kolom peserta per entity: {entities.error}</Alert>
      )}

      <DataTable
        config={config}
        data={rows}
        rowCount={total}
        tableState={tableState}
        // tunggu kolom entity juga, supaya kolom tidak bergeser setelah baris tampil
        loading={loading || (entities.loading && !entities.data)}
        error={error}
        onRetry={refresh}
        empty={{
          none: {
            title: "Belum ada laporan realisasi",
            description: terkunci
              ? "Program ini non-aktif, jadi laporan baru tidak bisa ditambahkan."
              : section.kategoriRkap
                ? "Tambahkan laporan setiap kali program ini dilaksanakan."
                : "Laporan baru ditambah dari halaman kategori pembiayaannya.",
            action: bisaTambah && (
              <ButtonLink href={`${section.basePath}/pelatihan/${trainingId}/create`} size="sm" icon={Plus}>
                Tambah Laporan
              </ButtonLink>
            ),
          },
        }}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={
          hapus.target
            ? `Hapus laporan ${formatDateRange(hapus.target.tanggalMulai, hapus.target.tanggalAkhir)}?`
            : "Hapus laporan realisasi?"
        }
        description="Seluruh data peserta dan biaya di laporan ini ikut terhapus."
        impact={hapus.target ? dampakHapusLaporan(hapus.target, pelatihan.data?.nama) : undefined}
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      >
        {hapus.target?.kategoriBiaya && (
          // Backend menghapus baris realisasi RKAP laporan ini. Nilainya biaya
          // pelatihan saja (tanpa perjalanan dinas), yang tidak ada di baris
          // tabel, jadi angkanya sengaja tidak ditulis.
          <p className="text-secondary-700">
            Realisasi RKAP kategori {hapus.target.kategoriBiaya} ikut berkurang sebesar biaya pelatihan laporan ini.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

/** Ringkasan isi laporan yang akan hilang, dari data baris tabel (tanpa request tambahan). */
function dampakHapusLaporan(laporan: Laporan, namaProgram: string | undefined): ConfirmImpact[] {
  return [
    ...(namaProgram ? [{ label: "Program", value: namaProgram }] : []),
    { label: "Peserta", value: formatNumber(laporan.jumlahPeserta) },
    { label: "Total biaya (termasuk perjalanan dinas)", value: formatRupiah(laporan.totalBiaya) },
    ...(laporan.kategoriBiaya ? [{ label: "Kategori pembiayaan", value: laporan.kategoriBiaya }] : []),
  ];
}
