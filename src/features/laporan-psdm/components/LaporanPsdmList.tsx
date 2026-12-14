"use client";

import {
  Clock,
  FilePlus,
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

  const { data: summary, refresh: refreshSummary } = useAsyncData(
    (signal) => getTrainingRealizationSummary(section, signal),
    {
      // objek section dari halaman server bisa berganti identitas; basePath-nya tidak
      deps: [section.basePath],
    },
  );
  // isi checklist filter kolom Tag
  const { data: tags } = useAsyncData(getTrainingTags);
  // isi checklist filter kolom Penyelenggara: hanya yang dipakai program di halaman ini
  const { data: vendorOptions } = useAsyncData(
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
  const { data: entities } = useAsyncData(getEntityKolom);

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
            ? "Program yang sudah punya laporan dengan financing ini. Tambah laporan untuk program mana pun lewat tombol Tambah Laporan, atau upload banyak laporan sekaligus dari Excel"
            : "Laporan realisasi PSDM seluruh financing (hanya lihat). Laporan baru ditambah dari halaman financing-nya di Laporan Realisasi PSDM"
        }
        action={
          // tambah & upload hanya di halaman financing: financing laporan diambil dari halaman
          section.kategoriRkap && (
            <div className="flex flex-wrap gap-2">
              <UploadLaporanPsdm
                kodeKategori={section.kategoriRkap}
                namaKategori={section.title}
                onSaved={() => {
                  refresh();
                  refreshSummary();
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
        />
        <SummaryStatCard
          label="Total Jam Pembelajaran"
          value={summary ? `${formatNumber(summary.totalJam)} Jam` : "-"}
          icon={Clock}
        />
        <SummaryStatCard
          label="Total Keikutsertaan"
          value={
            summary ? `${formatNumber(summary.totalPeserta)} Peserta` : "-"
          }
          icon={Users}
        />
        <SummaryStatCard
          label="Karyawan Terlibat"
          value={summary ? `${formatNumber(summary.totalKaryawan)} Orang` : "-"}
          icon={UserCheck}
        />
      </div>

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
          loading={loading}
          startIndex={startIndex}
          tagOptions={tags ?? []}
          vendorOptions={vendorOptions ?? EMPTY_OPTIONS}
          section={section}
          entities={entities ?? EMPTY_ENTITIES}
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
        <FileText aria-hidden className="mb-4 h-10 w-10 text-slate-300" />

        <span className="mb-3 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          Status Rekapitulasi: Nihil
        </span>

        <h2 className="mb-2 text-xl font-semibold text-slate-900">
          Belum Ada Data {section.title}
        </h2>
        {section.kategoriRkap ? (
          <>
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-slate-600">
              Belum ada laporan dengan financing ini. Tambah laporan untuk
              program pembelajaran mana pun lewat tombol Tambah Laporan, atau
              upload banyak laporan sekaligus dari Excel di atas. Program
              tampil di sini setelah punya laporan.
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <TambahLaporanButton section={section} />
              <ButtonLink href={LAPORAN_PSDM_SEMUA.basePath} size="lg" variant="outline">
                Buka Semua Financing
              </ButtonLink>
            </div>
          </>
        ) : (
          <>
            <p className="mb-6 max-w-2xl text-sm leading-relaxed text-slate-600">
              Laporan realisasi dibuat dari program pembelajaran. Belum ada program
              pembelajaran yang tersedia — tambahkan program pembelajaran terlebih dahulu,
              lalu kembali ke halaman ini untuk melaporkan realisasinya.
            </p>

            <ButtonLink
              href="/dashboard/program-pelatihan/create"
              size="lg"
              icon={FilePlus}
            >
              Tambah Program Pembelajaran
            </ButtonLink>
          </>
        )}
      </div>
    </div>
  );
}
