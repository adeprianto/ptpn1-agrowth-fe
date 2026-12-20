"use client";

import {
  Clock,
  FileText,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  filterList,
  filterText,
  useServerDataTable,
  type FilterOption,
} from "@/components/shared/data-table";
import { Alert, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber, formatRupiah } from "@/lib/format";
import {
  getTrainingList,
  getTrainingTags,
  getTrainingVendorOptions,
} from "@/features/program-pelatihan/api/pelatihan";
import type {
  BidangPelatihan,
  JenisKompetensi,
  JenisPsdm,
  Pelatihan,
} from "@/features/program-pelatihan/model/pelatihan";
import { PelatihanLaporanTable } from "./PelatihanLaporanTable";
import { TambahLaporanButton } from "./TambahLaporanButton";
import { UploadLaporanPsdm } from "./UploadLaporanPsdm";
import {
  getEntityKolom,
  getTrainingRealizationSummary,
  type EntityKolom,
} from "../api/laporan";
import {
  LAPORAN_PSDM_SEMUA,
  PSDM_HUB,
  sectionBreadcrumb,
  type LaporanSection,
} from "../model/section";

// identitas tetap selama kolom entity belum dimuat, supaya kolom tabel tidak dibangun ulang
const EMPTY_ENTITIES: EntityKolom[] = [];
const EMPTY_OPTIONS: FilterOption[] = [];

/**
 * Daftar pelatihan Laporan Realisasi PSDM — halaman konsolidasi (semua
 * financing, hanya lihat) atau satu financing, ditentukan `section` (lihat
 * model/section.ts). Di halaman financing, tabel hanya memuat program yang
 * punya laporan ber-financing itu, dan angka ringkasan, jumlah laporan, serta
 * peserta per entity hanya dari laporan itu.
 *
 * Alurnya: tombol "Tambah Laporan" (pilih program apa pun -> form baru), atau
 * menu aksi di kolom paling kanan -> "Tambah Laporan" / "Lihat / Ubah Laporan"
 * (daftar laporan pelatihan itu, tempat edit & hapus).
 */
export default function LaporanPsdmList({ section }: { section: LaporanSection }) {
  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<Pelatihan>({
      deps: [section.basePath],
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getTrainingList(
          {
            // id kolom di tabel = nama parameter cari/filter di backend
            // kotak cari utama: kode, nama, atau tag
            search,
            nama: filterText(filters.name),
            penyelenggara: filterText(filters.vendor),
            penyelenggaraIds: filterList(filters.vendor),
            tag: filterText(filters.tags),
            tags: filterList(filters.tags),
            // tanpa centang filter: batasi ke jenis milik halaman ini
            jenisPsdm:
              (filterList(filters.hr_development_type) as
                | JenisPsdm[]
                | undefined) ?? section.jenisPsdm.only,
            kecualiJenisPsdm: section.jenisPsdm.except,
            jenisKompetensi: filterList(filters.competency_type) as
              | JenisKompetensi[]
              | undefined,
            bidang: filterList(filters.learning_sector) as
              | BidangPelatihan[]
              | undefined,
            // halaman kategori: hanya pelatihan yang punya laporan berkategori pembiayaan ini
            kategoriRealisasi: section.kategoriRkap,
            // konsolidasi juga hanya memuat program yang punya laporan milik akun ini
            adaRealisasi: true,
            pesertaPerEntity: true,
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

  const summaryQuery = useAsyncData(
    (signal) => getTrainingRealizationSummary(section, signal),
    {
      // objek section dari halaman server bisa berganti identitas; basePath-nya tidak
      deps: [section.basePath],
    },
  );
  const summary = summaryQuery.data;
  const summaryLoading = summaryQuery.loading && !summary;
  // isi checklist filter kolom Tag
  const tagsQuery = useAsyncData(getTrainingTags);
  // isi checklist filter kolom Penyelenggara: hanya yang dipakai program di halaman ini
  const vendorQuery = useAsyncData(
    (signal) =>
      getTrainingVendorOptions(
        {
          kategoriRealisasi: section.kategoriRkap,
          adaRealisasi: true,
          jenisPsdm: section.jenisPsdm.only,
          kecualiJenisPsdm: section.jenisPsdm.except,
        },
        signal,
      ),
    { deps: [section.basePath] },
  );
  // kolom peserta per entity (HO, Reg 1, ...)
  const entitiesQuery = useAsyncData(getEntityKolom);
  const filterError = [
    tagsQuery.error && "tag",
    vendorQuery.error && "penyelenggara",
    entitiesQuery.error && "kolom peserta per entity",
  ].filter(Boolean);

  // Tampilan kosong hanya kalau memang belum ada pelatihan sama sekali,
  // bukan karena hasil pencarian kosong.
  const belumAdaPelatihan =
    !loading && !error && total === 0 && !tableState.isDirty;

  return (
    <div className="space-y-4">
      <Breadcrumb items={sectionBreadcrumb(section)} />

      <PageHeader
        title={section.title}
        description={
          section.kategoriRkap
            ? "Program yang sudah punya laporan dengan kategori pembiayaan ini."
            : "Laporan realisasi PSDM dari semua kategori pembiayaan, hanya untuk dilihat. Laporan baru ditambah dari halaman kategorinya."
        }
        action={
          // tambah & unggah hanya di halaman kategori: kategori pembiayaan laporan diambil dari halaman
          section.kategoriRkap && (
            <div className="flex flex-wrap gap-2">
              <UploadLaporanPsdm
                kodeKategori={section.kategoriRkap}
                namaKategori={section.title}
                onSaved={() => {
                  refresh();
                  summaryQuery.refresh();
                }}
              />
              <TambahLaporanButton section={section} />
            </div>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label="Total Realisasi Biaya"
          value={summary ? formatRupiah(summary.totalBiaya) : "-"}
          icon={Wallet}
          loading={summaryLoading}
        />
        <SummaryStatCard
          label="Total Jam Pembelajaran"
          value={summary ? `${formatNumber(summary.totalJam)} Jam` : "-"}
          icon={Clock}
          loading={summaryLoading}
        />
        <SummaryStatCard
          label="Total Keikutsertaan"
          value={
            summary ? `${formatNumber(summary.totalPeserta)} Peserta` : "-"
          }
          icon={Users}
          loading={summaryLoading}
        />
        <SummaryStatCard
          label="Karyawan Terlibat"
          value={summary ? `${formatNumber(summary.totalKaryawan)} Orang` : "-"}
          icon={UserCheck}
          loading={summaryLoading}
        />
      </div>

      {summaryQuery.error && (
        <Alert tone="error">Gagal memuat ringkasan: {summaryQuery.error}</Alert>
      )}
      {filterError.length > 0 && (
        <Alert tone="error">
          Gagal memuat {filterError.join(", ")}. Tabel tetap bisa dicari, tetapi isian itu kosong.
        </Alert>
      )}
      {error && (
        <Alert tone="error">Gagal memuat data pelatihan: {error}</Alert>
      )}

      {belumAdaPelatihan ? (
        <BelumAdaPelatihan section={section} />
      ) : (
        <PelatihanLaporanTable
          rows={rows}
          rowCount={total}
          tableState={tableState}
          // tunggu kolom entity juga, supaya kolom tidak bergeser setelah baris tampil
          loading={loading || (entitiesQuery.loading && !entitiesQuery.data)}
          startIndex={startIndex}
          tagOptions={tagsQuery.data ?? []}
          vendorOptions={vendorQuery.data ?? EMPTY_OPTIONS}
          section={section}
          entities={entitiesQuery.data ?? EMPTY_ENTITIES}
        />
      )}
    </div>
  );
}

/** Tampilan saat belum ada satu pun program pembelajaran yang bisa dilaporkan. */
function BelumAdaPelatihan({ section }: { section: LaporanSection }) {
  return (
    <div className="mx-auto w-full rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 sm:px-10">
      <div className="flex flex-col items-center text-center">
        <FileText aria-hidden className="mb-4 h-10 w-10 text-slate-400" />

        <h2 className="mb-2 text-xl font-semibold text-slate-900">
          Belum ada laporan {section.title}
        </h2>
        {section.kategoriRkap ? (
          <>
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-slate-600">
              Program tampil di sini setelah punya laporan dengan kategori pembiayaan ini.
              Tambah laporan untuk program pembelajaran mana pun, atau unggah banyak laporan
              sekaligus dari Excel.
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <TambahLaporanButton section={section} />
              <ButtonLink href={LAPORAN_PSDM_SEMUA.basePath} size="lg" variant="outline">
                Buka Semua Kategori
              </ButtonLink>
            </div>
          </>
        ) : (
          <>
            {/* tabel ini hanya memuat program yang sudah punya laporan, jadi kosong = belum ada laporan */}
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-slate-600">
              Belum ada laporan realisasi PSDM yang bisa dilihat akun ini. Laporan ditambah
              dari halaman kategori pembiayaannya.
            </p>

            <ButtonLink href={PSDM_HUB.href} size="lg">
              Pilih Kategori Pembiayaan
            </ButtonLink>
          </>
        )}
      </div>
    </div>
  );
}
