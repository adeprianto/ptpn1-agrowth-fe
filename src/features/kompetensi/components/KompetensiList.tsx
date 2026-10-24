"use client";

import { useEffect, useMemo, useState } from "react";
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
  filterText,
  linkColumn,
  rowNumberColumn,
  useServerDataTable,
  type FilterOption,
} from "@/components/shared/data-table";
import { Alert, Button, ButtonLink, SearchInput } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber } from "@/lib/format";
import { RumpunModal } from "./RumpunModal";
import { deleteKompetensi, getKompetensiList, getRumpunList } from "../api/kompetensi";
import type { Kompetensi } from "../model/kompetensi";

/** Jeda mengetik sebelum pencarian dikirim ke backend. */
const SEARCH_DELAY_MS = 400;

const col = createDataTableColumnHelper<Kompetensi>();

/**
 * Kolom tabel kompetensi. Id kolom = nama parameter cari/filter/sort di
 * backend, jadi nilainya bisa langsung diteruskan ke API.
 */
function buildColumns(startIndex: number, rumpunOptions: FilterOption[], onDelete: (row: Kompetensi) => void) {
  return col.columns([
    rowNumberColumn<Kompetensi>(startIndex),
    col.accessor("kode", {
      id: "code",
      header: "Kode",
      meta: {
        search: { placeholder: "Cari kode..." },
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
      search: { placeholder: "Cari nama kompetensi..." },
      meta: { width: "min-w-64" },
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
        { label: "Ubah", icon: Pencil, href: `/dashboard/kompetensi/${row.id}/edit` },
        { label: "Hapus", icon: Trash2, variant: "danger", onClick: () => onDelete(row) },
      ],
    }),
  ]);
}

/**
 * Halaman Master Kompetensi: ringkasan, pencarian umum (termasuk isi skill &
 * knowledge), lalu tabel kompetensi yang bisa difilter per rumpun.
 */
export function KompetensiList() {
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [kelolaRumpun, setKelolaRumpun] = useState(false);

  const rumpun = useAsyncData(getRumpunList);

  const { tableState, rows, total, loading, error, refresh, startIndex } =
    useServerDataTable<Kompetensi>({
      deps: [keyword],
      fetcher: ({ filters, sort, direction, page, perPage }, signal) =>
        getKompetensiList(
          {
            search: keyword || undefined,
            kode: filterText(filters.code),
            nama: filterText(filters.name),
            rumpunId: filterList(filters.competency_group_id),
            sort,
            direction,
            page,
            perPage,
          },
          signal,
        ).then((res) => ({ rows: res.rows, total: res.meta?.total ?? res.rows.length })),
    });

  // Pencarian baru dikirim setelah pengguna berhenti mengetik, mulai dari halaman pertama.
  const { setPagination } = tableState;
  useEffect(() => {
    const next = search.trim();
    if (next === keyword) return;

    const timer = setTimeout(() => {
      setKeyword(next);
      setPagination((current) => ({ ...current, pageIndex: 0 }));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, keyword, setPagination]);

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
        emptyMessage: "Belum ada kompetensi yang cocok dengan pencarian atau filter.",
        columns: buildColumns(startIndex, rumpunOptions, ask),
      }),
    [startIndex, rumpunOptions, ask],
  );

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Master Kompetensi" }]} />

      <PageHeader
        title="Master Kompetensi"
        description="Kamus kompetensi teknis PTPN I: rumpun, skill, knowledge, dan uraian level 1–6"
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="lg" icon={FolderTree} onClick={() => setKelolaRumpun(true)}>
              Kelola Rumpun
            </Button>
            <ButtonLink href="/dashboard/kompetensi/create" size="lg" icon={Plus}>
              Tambah Kompetensi
            </ButtonLink>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SummaryStatCard
          label="Rumpun Kompetensi"
          value={rumpun.data ? formatNumber(daftarRumpun.length) : "-"}
          icon={Layers}
        />
        <SummaryStatCard
          label="Total Kompetensi"
          value={rumpun.data ? formatNumber(totalKompetensi) : "-"}
          icon={Target}
        />
      </div>

      {rumpun.error && <Alert tone="error">Gagal memuat rumpun: {rumpun.error}</Alert>}

      <div className="max-w-md">
        <SearchInput
          value={search}
          onValueChange={setSearch}
          placeholder="Cari kode, nama, definisi, skill, atau knowledge..."
          aria-label="Cari kompetensi"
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
          none: {
            title: "Belum ada kompetensi",
            description: "Kompetensi dikelompokkan per rumpun dan dipakai untuk memetakan jabatan.",
            action: (
              <ButtonLink href="/dashboard/kompetensi/create" size="sm" icon={Plus}>
                Tambah Kompetensi
              </ButtonLink>
            ),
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
