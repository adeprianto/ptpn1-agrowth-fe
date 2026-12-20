"use client";

import { useMemo, useState } from "react";
import { Eye, FolderTree, Layers, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  linkColumn,
  rowNumberColumn,
  useServerDataTable,
  type FilterOption,
} from "@/components/shared/data-table";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber } from "@/lib/format";
import { canManageHeadOffice } from "@/types/auth";
import { RumpunModal } from "./RumpunModal";
import { deleteKompetensi, getKompetensiList, getRumpunList } from "../api/kompetensi";
import type { Kompetensi } from "../model/kompetensi";

const col = createDataTableColumnHelper<Kompetensi>();

/**
 * Kolom tabel kompetensi. Id kolom = nama parameter cari/filter/sort di
 * backend, jadi nilainya bisa langsung diteruskan ke API.
 */
function buildColumns(startIndex: number, rumpunOptions: FilterOption[], onDelete?: (row: Kompetensi) => void) {
  return col.columns([
    rowNumberColumn<Kompetensi>(startIndex),
    col.accessor("kode", {
      id: "code",
      header: "Kode",
      meta: {
        sticky: true,
        nowrap: true,
        cellClassName: "font-mono text-xs text-slate-700",
      },
    }),
    linkColumn<Kompetensi>({
      id: "name",
      header: "Kompetensi",
      value: (row) => row.nama,
      subtitle: (row) => row.namaEn,
      href: (row) => `/dashboard/kompetensi/${row.id}`,
      meta: { sticky: true, width: "min-w-64" },
    }),
    col.accessor("rumpun", {
      id: "competency_group_id",
      header: "Rumpun",
      meta: {
        label: "Rumpun",
        filter: { options: rumpunOptions },
        cellClassName: "text-slate-700",
      },
    }),
    actionsColumn<Kompetensi>({
      ariaLabel: (row) => `Aksi untuk ${row.nama}`,
      actions: (row) => [
        { label: "Lihat Detail", icon: Eye, href: `/dashboard/kompetensi/${row.id}` },
        // tanpa onDelete = akun bukan Head Office; backend menolak ubah/hapus lewat head.office
        ...(onDelete
          ? [
              { label: "Ubah", icon: Pencil, href: `/dashboard/kompetensi/${row.id}/edit` },
              { label: "Hapus", icon: Trash2, variant: "danger" as const, onClick: () => onDelete(row) },
            ]
          : []),
      ],
    }),
  ]);
}

/**
 * Halaman Master Kompetensi: ringkasan, pencarian umum (termasuk isi skill &
 * knowledge), lalu tabel kompetensi yang bisa difilter per rumpun.
 */
export function KompetensiList() {
  const [kelolaRumpun, setKelolaRumpun] = useState(false);
  const canManage = canManageHeadOffice(useAuth().user);

  const rumpun = useAsyncData(getRumpunList);

  const { tableState, rows, total, loading, error, refresh, startIndex } =
    useServerDataTable<Kompetensi>({
      fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
        getKompetensiList(
          {
            // kotak cari utama: kode, nama, definisi, skill, atau knowledge
            search,
            rumpunId: filterList(filters.competency_group_id),
            sort,
            direction,
            page,
            perPage,
          },
          signal,
        ).then((res) => ({ rows: res.rows, total: res.meta?.total ?? res.rows.length })),
    });

  const hapus = useDeleteConfirm<Kompetensi>({
    onDelete: (row) => deleteKompetensi(row.id),
    onSuccess: () => {
      refresh();
      // jumlah kompetensi per rumpun ikut berubah
      rumpun.refresh();
    },
    successMessage: (row) => `Kompetensi "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Kompetensi gagal dihapus",
  });

  const daftarRumpun = rumpun.data ?? [];
  const totalKompetensi = daftarRumpun.reduce((jumlah, item) => jumlah + item.jumlahKompetensi, 0);
  const rumpunOptions = useMemo(
    () => (rumpun.data ?? []).map((item) => ({ value: item.id, label: item.nama })),
    [rumpun.data],
  );
  const { ask } = hapus;

  const config = useMemo(
    () =>
      defineTableConfig<Kompetensi>({
        getRowId: (row) => row.id,
        tableClassName: "min-w-240",
        globalSearch: { placeholder: "Cari kode, nama, definisi, skill, atau knowledge...", label: "Cari kompetensi" },
        emptyMessage: "Belum ada kompetensi yang cocok dengan pencarian atau filter.",
        columns: buildColumns(startIndex, rumpunOptions, canManage ? ask : undefined),
      }),
    [startIndex, rumpunOptions, ask, canManage],
  );

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Master Kompetensi" }]} />

      <PageHeader
        title="Master Kompetensi"
        description="Kamus kompetensi teknis PTPN I: rumpun, skill, knowledge, dan uraian level 1–6"
        action={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="lg" icon={FolderTree} onClick={() => setKelolaRumpun(true)}>
                Kelola Rumpun
              </Button>
              <ButtonLink href="/dashboard/kompetensi/create" size="lg" icon={Plus}>
                Tambah Kompetensi
              </ButtonLink>
            </div>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SummaryStatCard
          label="Rumpun Kompetensi"
          value={rumpun.data ? formatNumber(daftarRumpun.length) : "-"}
          icon={Layers}
          loading={rumpun.loading}
        />
        <SummaryStatCard
          label="Total Kompetensi"
          value={rumpun.data ? formatNumber(totalKompetensi) : "-"}
          icon={Target}
          loading={rumpun.loading}
        />
      </div>

      {rumpun.error && <Alert tone="error">Gagal memuat rumpun: {rumpun.error}</Alert>}

      <DataTable
        config={config}
        data={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={{
          none: {
            title: "Belum ada kompetensi",
            description: "Kompetensi dikelompokkan per rumpun dan dipakai untuk memetakan jabatan.",
            action: canManage ? (
              <ButtonLink href="/dashboard/kompetensi/create" size="sm" icon={Plus}>
                Tambah Kompetensi
              </ButtonLink>
            ) : undefined,
          },
        }}
      />

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus ${hapus.target?.nama}?`}
        description="Skill, knowledge, dan uraian levelnya ikut terhapus. Kompetensi yang sudah dipakai jabatan tidak bisa dihapus."
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />

      <RumpunModal
        open={kelolaRumpun}
        rumpun={daftarRumpun}
        loadError={rumpun.error}
        onClose={() => setKelolaRumpun(false)}
        onChanged={() => {
          rumpun.refresh();
          // nama rumpun di tabel ikut berubah
          refresh();
        }}
      />
    </div>
  );
}
