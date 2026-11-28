"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, History, Link2, Pencil, UserCheck, UserPlus } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  filterText,
  numberColumn,
  rowNumberColumn,
  useServerDataTable,
  type FilterOption,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui";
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
    col.accessor((row) => row.sap ?? "", {
      id: "sap",
      header: "No SAP",
      meta: { sticky: true, search: { placeholder: "Cari no SAP..." }, nowrap: true, cellClassName: "font-mono text-xs text-slate-700" },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.nama ?? "", {
      id: "name",
      header: "Nama",
      meta: { sticky: true, search: { placeholder: "Cari nama..." }, width: "min-w-56", cellClassName: "font-medium text-slate-800" },
      cell: ({ row }) => (
        <Link
          href={`${PESERTA_BELUM_TERDAFTAR_HREF}/${row.original.id}`}
          className="hover:text-primary-700 hover:underline"
        >
          {row.original.nama ?? <span className="font-normal italic text-slate-500">belum diisi</span>}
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
        const status = STATUS_PESERTA[row.original.status];

        return (
          <div className="space-y-1">
            <Badge tone={status.tone}>{status.label}</Badge>
            {row.original.status === "incomplete" && (
              <p className="text-xs text-slate-500">Belum diisi: {row.original.belumDiisi.join(", ")}</p>
            )}
            {row.original.karyawan && (
              <p className="text-xs text-slate-500">
                {row.original.karyawan.nik} · {row.original.karyawan.nama}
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
        {
          label: "Lihat Riwayat",
          icon: History,
          onClick: () => onView(row),
        },
        {
          label: row.status === "resolved" ? "Lihat" : "Lengkapi Data",
          icon: row.status === "resolved" ? Link2 : Pencil,
          onClick: () => onEdit(row),
        },
        // peserta yang belum ada di data karyawan bisa langsung didaftarkan
        ...(row.status === "resolved"
          ? []
          : [{ label: "Daftarkan sebagai Pegawai", icon: UserPlus, onClick: () => onRegister(row) }]),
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
            sap: filterText(filters.sap),
            nama: filterText(filters.name),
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

  const { data: summary, refresh: refreshSummary } = useAsyncData(getPesertaBelumTerdaftarSummary);
  const { data: entities } = useAsyncData(getEntityKolom);

  const config = useMemo(
    () =>
      defineTableConfig<PesertaBelumTerdaftar>({
        columns: buildColumns(
          startIndex,
          (entities ?? []).map((entity) => ({ value: entity.id, label: entity.label })),
          setEditing,
          (row) => router.push(`${PESERTA_BELUM_TERDAFTAR_HREF}/${row.id}`),
          (row) => router.push(daftarkanPegawaiHref(row.id)),
        ),
        getRowId: (row) => row.id,
        tableClassName: "min-w-300",
        globalSearch: { placeholder: "Cari nama, no SAP, atau jabatan...", label: "Cari peserta" },
        emptyMessage: "Tidak ada peserta yang cocok dengan pencarian atau filter.",
      }),
    [startIndex, entities, router],
  );

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Peserta Belum Terdaftar" }]} />

      <PageHeader
        title="Peserta Belum Terdaftar"
        description="Peserta laporan PSDM dan angkatan PLDP yang belum ada di data karyawan. Lengkapi no SAP-nya, atau daftarkan sebagai pegawai baru; begitu terhubung ke data karyawan, laporan dan keikutsertaan PLDP-nya otomatis dipindahkan ke karyawan itu."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryStatCard
          label="Belum Lengkap"
          value={summary ? `${formatNumber(summary.incomplete)} Peserta` : "-"}
          icon={AlertCircle}
          hint="Nama, level BOD, atau entity masih kosong"
          highlighted={Boolean(summary?.incomplete)}
        />
        <SummaryStatCard
          label="Lengkap, Belum di Data Karyawan"
          value={summary ? `${formatNumber(summary.complete)} Peserta` : "-"}
          icon={CheckCircle2}
          hint="Mis. BOC atau no SAP yang belum masuk data SAP"
        />
        <SummaryStatCard
          label="Terhubung ke Karyawan"
          value={summary ? `${formatNumber(summary.resolved)} Peserta` : "-"}
          icon={UserCheck}
        />
      </div>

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
            description: "Semua peserta laporan hasil upload sudah ada di data karyawan.",
          },
        }}
      />

      <PesertaBelumTerdaftarModal
        pesertaId={editing?.id ?? null}
        onClose={() => setEditing(null)}
        onSaved={() => {
          refresh();
          refreshSummary();
        }}
      />
    </div>
  );
}
