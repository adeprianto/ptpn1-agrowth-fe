"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, Pencil, UserCheck, UserPlus } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  numberColumn,
  rowNumberColumn,
  useServerDataTable,
  type ColumnFilterValue,
  type FilterOption,
} from "@/components/shared/data-table";
import { Alert, Badge } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber, orDash } from "@/lib/format";
import { getEntityKolom } from "@/features/laporan-psdm/api/laporan";
import { PesertaBelumTerdaftarModal } from "./PesertaBelumTerdaftarModal";
import { getPesertaBelumTerdaftarList, getPesertaBelumTerdaftarSummary } from "../api/peserta";
import {
  daftarkanPegawaiHref,
  LEVEL_BOD_OPTIONS,
  PESERTA_BELUM_TERDAFTAR_HREF,
  STATUS_OPTIONS,
  STATUS_PESERTA,
  type PesertaBelumTerdaftar,
  type StatusPeserta,
} from "../model/peserta";

const col = createDataTableColumnHelper<PesertaBelumTerdaftar>();

/** Id kolom = nama parameter cari/filter/sort di backend. */
function buildColumns(
  startIndex: number,
  entityOptions: FilterOption[],
  onEdit: (row: PesertaBelumTerdaftar) => void,
  onView: (row: PesertaBelumTerdaftar) => void,
  onRegister: (row: PesertaBelumTerdaftar) => void,
) {
  return col.columns([
    rowNumberColumn<PesertaBelumTerdaftar>(startIndex),
    // no SAP dan nama dicari lewat kotak cari utama, jadi kolomnya tanpa kotak cari sendiri
    col.accessor((row) => row.sap ?? "", {
      id: "sap",
      header: "No SAP",
      meta: { sticky: true, nowrap: true, cellClassName: "font-mono text-xs text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.nama ?? "", {
      id: "name",
      header: "Nama",
      meta: { sticky: true, width: "min-w-56" },
      cell: ({ row }) => (
        <Link
          href={`${PESERTA_BELUM_TERDAFTAR_HREF}/${row.original.id}`}
          className="rounded-sm font-medium text-primary-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
        >
          {row.original.nama ?? (
            <>
              <span className="font-normal italic text-slate-500">Nama belum diisi</span>
              {/* tanpa ini, tiap peserta tanpa nama terdengar sebagai tautan yang sama */}
              <span className="sr-only"> (no SAP {row.original.sap ?? "kosong"})</span>
            </>
          )}
        </Link>
      ),
    }),
    col.accessor((row) => row.levelBod ?? "", {
      id: "level_bod",
      header: "Level BOD",
      meta: { filter: { options: LEVEL_BOD_OPTIONS }, nowrap: true, cellClassName: "text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.jabatan ?? "", {
      id: "position",
      header: "Jabatan",
      meta: { cellClassName: "text-slate-700", width: "min-w-44" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.entityNama ?? "", {
      id: "entity_id",
      header: "Entity",
      enableSorting: false,
      meta: { filter: { options: entityOptions }, nowrap: true, cellClassName: "text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.status, {
      id: "status",
      header: "Status",
      enableSorting: false,
      meta: { filter: { options: STATUS_OPTIONS }, nowrap: true },
      cell: ({ row }) => {
        const { status, belumDiisi, karyawan, sap } = row.original;

        return (
          <div className="space-y-1">
            <Badge tone={STATUS_PESERTA[status].tone}>{STATUS_PESERTA[status].label}</Badge>
            {status === "incomplete" && (
              <p className="text-xs text-slate-500">Belum diisi: {belumDiisi.join(", ")}</p>
            )}
            {/* no SAP dan nama sudah ada di baris ini; tampilkan karyawannya hanya kalau berbeda */}
            {karyawan && karyawan.nik !== sap && (
              <p className="text-xs text-slate-500">
                {karyawan.nik} · {karyawan.nama}
              </p>
            )}
          </div>
        );
      },
    }),
    {
      ...numberColumn<PesertaBelumTerdaftar>({
        id: "reports_count",
        header: "Laporan PSDM",
        value: (row) => row.jumlahLaporan,
        suffix: "laporan",
      }),
      enableSorting: false,
    },
    {
      ...numberColumn<PesertaBelumTerdaftar>({
        id: "program_batches_count",
        header: "PLDP",
        value: (row) => row.jumlahAngkatanPldp,
        suffix: "angkatan",
      }),
      enableSorting: false,
    },
    actionsColumn<PesertaBelumTerdaftar>({
      ariaLabel: (row) => `Aksi untuk ${row.nama ?? row.sap ?? "peserta"}`,
      actions: (row) => [
        { label: "Buka Detail", icon: Eye, onClick: () => onView(row) },
        // peserta yang sudah terhubung tidak diubah lagi di sini
        ...(row.status === "resolved"
          ? []
          : [
              { label: "Lengkapi Data", icon: Pencil, onClick: () => onEdit(row) },
              { label: "Daftarkan sebagai Pegawai", icon: UserPlus, onClick: () => onRegister(row) },
            ]),
      ],
    }),
  ]);
}

/**
 * Halaman "Peserta Belum Terdaftar": peserta laporan PSDM / angkatan PLDP yang
 * belum ada di data karyawan. Lengkapi no SAP-nya (kalau pegawainya sudah ada
 * di data SAP), atau daftarkan lewat form Tambah Pegawai (kalau belum ada);
 * begitu cocok, laporan-laporannya otomatis dipindahkan ke karyawan itu.
 */
export function PesertaBelumTerdaftarList() {
  const [editing, setEditing] = useState<PesertaBelumTerdaftar | null>(null);
  const router = useRouter();

  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<PesertaBelumTerdaftar>({
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getPesertaBelumTerdaftarList(
          {
            // kotak cari utama: nama, no SAP, atau jabatan
            search,
            levelBod: filterList(filters.level_bod),
            entityIds: filterList(filters.entity_id),
            status: filterList(filters.status) as StatusPeserta[] | undefined,
            sort,
            direction,
            page,
            perPage,
          },
          signal,
        ).then((res) => ({ rows: res.rows, total: res.meta?.total ?? res.rows.length })),
    });

  const summaryQuery = useAsyncData(getPesertaBelumTerdaftarSummary);
  const entitiesQuery = useAsyncData(getEntityKolom);
  const summary = summaryQuery.data;
  const summaryLoading = summaryQuery.loading && !summary;

  // kartu ringkasan sekaligus pintasan filter Status di tabel
  const statusFilter = tableState.columnFilters.find((filter) => filter.id === "status")
    ?.value as ColumnFilterValue | undefined;
  const activeStatus = statusFilter?.values?.length === 1 ? statusFilter.values[0] : null;
  function toggleStatus(status: StatusPeserta) {
    tableState.setColumnFilters((previous) => [
      ...previous.filter((filter) => filter.id !== "status"),
      ...(activeStatus === status ? [] : [{ id: "status", value: { values: [status] } }]),
    ]);
  }

  const config = useMemo(
    () =>
      defineTableConfig<PesertaBelumTerdaftar>({
        columns: buildColumns(
          startIndex,
          (entitiesQuery.data ?? []).map((entity) => ({ value: entity.id, label: entity.label })),
          setEditing,
          (row) => router.push(`${PESERTA_BELUM_TERDAFTAR_HREF}/${row.id}`),
          (row) => router.push(daftarkanPegawaiHref(row.id)),
        ),
        getRowId: (row) => row.id,
        tableClassName: "min-w-300",
        globalSearch: { placeholder: "Cari nama, no SAP, atau jabatan...", label: "Cari peserta" },
        emptyMessage: "Tidak ada peserta yang cocok dengan pencarian atau filter.",
      }),
    [startIndex, entitiesQuery.data, router],
  );

  const cards: { status: StatusPeserta; label: string; hint?: string; icon: typeof AlertCircle }[] = [
    { status: "incomplete", label: "Belum Lengkap", hint: "Ada isian wajib yang kosong", icon: AlertCircle },
    { status: "complete", label: "Lengkap", hint: "Belum ada di data karyawan", icon: CheckCircle2 },
    { status: "resolved", label: "Terhubung", hint: "Sudah tercatat atas nama karyawan", icon: UserCheck },
  ];

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Peserta Belum Terdaftar" }]} />

      <PageHeader
        title="Peserta Belum Terdaftar"
        description="Peserta laporan PSDM dan angkatan PLDP yang belum ada di data karyawan."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {cards.map((card) => (
          <SummaryStatCard
            key={card.status}
            label={card.label}
            value={formatNumber(summary?.[card.status])}
            icon={card.icon}
            hint={card.hint}
            loading={summaryLoading}
            highlighted={activeStatus === card.status}
            onClick={() => toggleStatus(card.status)}
          />
        ))}
      </div>

      {summaryQuery.error && (
        <Alert tone="error">Gagal memuat ringkasan peserta: {summaryQuery.error}</Alert>
      )}
      {entitiesQuery.error && (
        <Alert tone="error">
          Gagal memuat daftar entity untuk filter kolom: {entitiesQuery.error}. Pencarian tetap bisa dipakai.
        </Alert>
      )}

      <DataTable
        config={config}
        data={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={{
          // kosong di sini kabar baik: tidak ada yang perlu ditindaklanjuti
          none: {
            icon: CheckCircle2,
            title: "Tidak ada peserta yang perlu dilengkapi",
            description: "Semua peserta laporan PSDM dan angkatan PLDP sudah ada di data karyawan.",
          },
        }}
      />

      <PesertaBelumTerdaftarModal
        pesertaId={editing?.id ?? null}
        onClose={() => setEditing(null)}
        onSaved={() => {
          refresh();
          summaryQuery.refresh();
        }}
      />
    </div>
  );
}
