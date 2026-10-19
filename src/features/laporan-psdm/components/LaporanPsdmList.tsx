"use client";

import {
  Clock,
  FilePlus,
  Hourglass,
  Trash2,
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
} from "@/components/shared/data-table";
import { Alert, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber, formatRupiah } from "@/lib/format";
import {
  getTrainingList,
  getTrainingTags,
} from "@/features/program-pelatihan/api/pelatihan";
import type {
  BidangPelatihan,
  JenisKompetensi,
  JenisPsdm,
  Pelatihan,
} from "@/features/program-pelatihan/model/pelatihan";
import { PelatihanLaporanTable } from "./PelatihanLaporanTable";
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

/**
 * Daftar pelatihan Laporan Realisasi PSDM — halaman konsolidasi (semua
 * kategori) atau satu kategori RKAP, ditentukan `section` (lihat
 * model/section.ts). Di halaman kategori, angka ringkasan, jumlah laporan, dan
 * peserta per entity hanya dari laporan berkategori itu.
 *
 * Alurnya: pilih pelatihan di tabel -> menu aksi di kolom paling kanan ->
 * "Tambah Laporan" (form baru) atau "Lihat / Ubah Laporan" (daftar laporan
 * pelatihan itu, tempat edit & hapus).
 */
export default function LaporanPsdmList({ section }: { section: LaporanSection }) {
  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<Pelatihan>({
      deps: [section.basePath],
      fetcher: ({ filters, sort, direction, page, perPage }, signal) =>
        getTrainingList(
          {
            // id kolom di tabel = nama parameter cari/filter di backend
            nama: filterText(filters.name),
            penyelenggara: filterText(filters.vendor),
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
            ? "Pilih pelatihan, lalu tambahkan atau ubah laporan realisasi kategori ini lewat menu aksi, atau upload banyak laporan sekaligus dari Excel"
            : "Laporan realisasi PSDM seluruh kategori. Pilih pelatihan, lalu tambahkan atau ubah laporannya lewat menu aksi"
        }
        action={
          // upload per kategori pembiayaan: kategori diambil dari halaman, bukan dari file
          section.kategoriRkap && (
            <UploadLaporanPsdm
              kodeKategori={section.kategoriRkap}
              namaKategori={section.title}
              onSaved={() => {
                refresh();
                refreshSummary();
              }}
            />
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
          section={section}
          entities={entities ?? EMPTY_ENTITIES}
        />
      )}
    </div>
  );
}

/** Tampilan saat belum ada satu pun program pelatihan yang bisa dilaporkan. */
function BelumAdaPelatihan({ section }: { section: LaporanSection }) {
  return (
    <div className="relative mx-auto w-full overflow-hidden rounded-lg border border-slate-300 bg-white p-5 shadow-sm sm:p-10">
      {/* Latar belakang gradien kiri & kanan */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-64 bg-linear-to-r from-green-50/70 to-transparent"></div>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-64 bg-linear-to-l from-green-50/70 to-transparent"></div>

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Ilustrasi ikon */}
        <div className="relative mb-6 flex h-36 w-36 items-center justify-center rounded-3xl bg-gray-50/50">
          <div className="absolute inset-2 rounded-full border-2 border-dashed border-gray-200"></div>
          <div className="relative flex h-24 w-20 flex-col items-center justify-center rounded-xl border border-gray-100 bg-white shadow-sm">
            <div className="mb-2 h-1 w-8 rounded-full bg-gray-200"></div>
            <div className="mb-2 h-1 w-12 rounded-full bg-gray-200"></div>
            <div className="mb-2 h-1 w-10 rounded-full bg-gray-200"></div>
            <div className="mt-2 flex w-full justify-around px-2">
              <div className="h-4 w-2 rounded-sm bg-gray-200"></div>
              <div className="h-6 w-2 rounded-sm bg-gray-200"></div>
              <div className="h-5 w-2 rounded-sm bg-green-400"></div>
            </div>

            <div className="absolute -left-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full border border-gray-100 bg-white text-gray-500 shadow-sm">
              <Hourglass size={14} />
            </div>
            <div className="absolute -bottom-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#004d40] text-white shadow-sm">
              <Trash2 size={18} />
            </div>
          </div>
        </div>

        <span className="mb-6 rounded-full bg-gray-200 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gray-600">
          Status Rekapitulasi: Nihil
        </span>

        <h2 className="mb-4 text-3xl font-bold text-[#003d2b]">
          Belum Ada Data {section.title}
        </h2>
        {section.kategoriRkap ? (
          <>
            <p className="mb-10 max-w-3xl text-sm leading-relaxed text-gray-600">
              Belum ada program pelatihan berkategori pembiayaan ini. Program
              tampil di sini setelah kategori pembiayaannya diatur ke kategori
              ini di form Program Pelatihan; laporannya lalu bisa ditambah
              lewat form atau upload Excel di atas.
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/dashboard/program-pelatihan/create" size="lg" icon={FilePlus}>
                Tambah Program Pelatihan
              </ButtonLink>
              <ButtonLink href={LAPORAN_PSDM_SEMUA.basePath} size="lg" variant="outline">
                Buka Semua Kategori
              </ButtonLink>
            </div>
          </>
        ) : (
          <>
            <p className="mb-10 max-w-3xl text-sm leading-relaxed text-gray-600">
              Laporan realisasi dibuat dari program pelatihan. Belum ada program
              pelatihan yang tersedia — tambahkan program pelatihan terlebih dahulu,
              lalu kembali ke halaman ini untuk melaporkan realisasinya.
            </p>

            <ButtonLink
              href="/dashboard/program-pelatihan/create"
              size="lg"
              icon={FilePlus}
            >
              Tambah Program Pelatihan
            </ButtonLink>
          </>
        )}
      </div>
    </div>
  );
}
