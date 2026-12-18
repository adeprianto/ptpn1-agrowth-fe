"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, UserCheck, UserPlus, Users } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { RowActionMenu } from "@/components/shared/RowActionMenu";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  useServerDataTable,
} from "@/components/shared/data-table";
import { Alert, ButtonLink, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import {
  deleteParticipant,
  getOnboardingOptions,
  getOnboardingSummary,
  getParticipants,
  getRegionalOptions,
} from "../../api/onboardingApi";
import { useBatchSelection } from "../../hooks/useBatchSelection";
import { ONBOARDING_CRUMBS, onboardingRoutes } from "../../routes";
import type {
  OnboardingField,
  ParticipantListItem,
  RecruitmentSource,
} from "../../types/onboarding";
import { BatchSelect } from "../shared/BatchSelect";
import { PhaseStepBar } from "../shared/PhaseStepBar";
import { RecruitmentBadge } from "../shared/RecruitmentBadge";
import { ConfirmCkpDelete } from "./CkpDetail";

const col = createDataTableColumnHelper<ParticipantListItem>();

function createCkpTableConfig(onDelete: (row: ParticipantListItem) => void) {
  return defineTableConfig<ParticipantListItem>({
    getRowId: (row) => String(row.id),
    density: "compact",
    tableClassName: "min-w-280",
    globalSearch: { placeholder: "Cari nama atau NIK SAP...", label: "Cari CKP" },
    emptyMessage: "Tidak ada CKP yang cocok dengan pencarian atau filter.",
    columns: col.columns([
      col.accessor("nama_lengkap", {
        header: "CKP",
        enableSorting: false,
        meta: { sticky: true },
        cell: ({ row }) => (
          <>
            <p className="font-medium text-slate-800">{row.original.nama_lengkap}</p>
            <p className="text-xs tabular-nums text-slate-500">NIK SAP {row.original.nik_sap}</p>
          </>
        ),
      }),
      col.accessor("umur", {
        header: "JK / Umur",
        enableSorting: false,
        meta: { nowrap: true, cellClassName: "tabular-nums text-slate-700" },
        cell: ({ row }) => `${row.original.jenis_kelamin} · ${row.original.umur ?? "-"} th`,
      }),
      col.accessor((row) => row.current_field?.label ?? "", {
        id: "current_field",
        header: "Bidang saat ini",
        enableSorting: false,
        meta: { nowrap: true, cellClassName: "text-slate-700" },
        cell: ({ getValue }) => getValue() || <span className="text-slate-500">-</span>,
      }),
      col.accessor((row) => row.recruitment_source.value, {
        id: "recruitment_source",
        header: "Sumber",
        enableSorting: false,
        meta: { nowrap: true },
        cell: ({ row }) => <RecruitmentBadge source={row.original.recruitment_source.value} />,
      }),
      col.accessor((row) => row.origin.entity ?? row.origin.recruitment_origin ?? "", {
        id: "origin",
        header: "Asal",
        enableSorting: false,
        cell: ({ row }) => {
          const o = row.original.origin;
          if (row.original.recruitment_source.value === "eksternal") {
            return <p className="text-slate-700">{o.recruitment_origin ?? "-"}</p>;
          }
          return (
            <>
              <p className="text-slate-700">{o.position_title ?? "Jabatan belum diisi"}</p>
              <p className="text-xs text-slate-500">
                {[o.entity, o.regional].filter(Boolean).join(" · ") || "-"}
              </p>
            </>
          );
        },
      }),
      col.accessor((row) => row.last_phase?.step ?? 0, {
        id: "last_phase",
        header: "Tahap terakhir",
        enableSorting: false,
        meta: { width: "w-64" },
        cell: ({ row }) => {
          const last = row.original.last_phase;
          return (
            <div className="min-w-48">
              <p className="mb-1 text-sm text-slate-700">{last?.label ?? "Belum ada tahap"}</p>
              <PhaseStepBar step={last?.step ?? 0} />
            </div>
          );
        },
      }),
      col.display({
        id: "aksi",
        header: "Aksi",
        meta: { align: "right", nowrap: true },
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <ButtonLink href={onboardingRoutes.pesertaDetail(row.original.id)} variant="outline" size="sm">
              Detail
            </ButtonLink>
            <RowActionMenu
              label={`Aksi untuk ${row.original.nama_lengkap}`}
              actions={[
                { label: "Edit data", icon: Pencil, href: onboardingRoutes.pesertaEdit(row.original.id) },
                { label: "Hapus", icon: Trash2, variant: "danger", onClick: () => onDelete(row.original) },
              ]}
            />
          </div>
        ),
      }),
    ]),
  });
}

interface CkpListProps {
  initialBatchId: number | null;
}

/** Daftar Calon Karyawan Pimpinan satu batch. */
export function CkpList({ initialBatchId }: CkpListProps) {
  const { batches, batchesLoading, batchId, batch, selectBatch } = useBatchSelection(initialBatchId);
  // kartu ringkasan sekaligus jadi pintasan filter sumber rekrutmen
  const [source, setSource] = useState<RecruitmentSource | null>(null);
  const [field, setField] = useState<OnboardingField | "">("");
  const [regionalId, setRegionalId] = useState("");

  const options = useAsyncData(async (signal) => (await getOnboardingOptions(signal)).data);
  const regionals = useAsyncData(async (signal) => (await getRegionalOptions(signal)).data);
  const summary = useAsyncData(async (signal) => (await getOnboardingSummary(batchId as number, signal)).data, {
    deps: [batchId],
    enabled: batchId !== null,
  });

  const { tableState, rows, total, loading, error, refresh } = useServerDataTable<ParticipantListItem>({
    deps: [batchId, source, field, regionalId],
    fetcher: async ({ search, page, perPage }, signal) => {
      if (batchId === null) return { rows: [], total: 0 };
      const res = await getParticipants({
        batch_id: batchId,
        search,
        recruitment_source: source ?? undefined,
        current_field: field || undefined,
        regional_id: regionalId ? Number(regionalId) : undefined,
        page,
        per_page: perPage,
      }, signal);
      return { rows: res.data, total: res.meta?.total ?? res.data.length };
    },
  });

  const hapus = useDeleteConfirm<ParticipantListItem>({
    onDelete: async (row) => {
      await deleteParticipant(row.id);
    },
    // jumlah di kartu ringkasan ikut berubah
    onSuccess: () => {
      refresh();
      summary.refresh();
    },
    successMessage: (row) => `CKP "${row.nama_lengkap}" berhasil dihapus`,
    errorMessage: () => "CKP gagal dihapus",
  });

  const config = useMemo(() => createCkpTableConfig(hapus.ask), [hapus.ask]);

  const totals = summary.data?.totals;
  /** Ganti sumber; regional asal hanya berlaku untuk internal, jadi dikosongkan saat memilih eksternal. */
  const selectSource = (next: RecruitmentSource | null) => {
    setSource(next);
    if (next === "eksternal") setRegionalId("");
  };
  const toggle = (next: RecruitmentSource | null) => selectSource(source === next ? null : next);

  return (
    <div className="space-y-4">
      <Breadcrumb items={[...ONBOARDING_CRUMBS, { label: "Calon Karyawan Pimpinan" }]} />

      <PageHeader
        title="Calon Karyawan Pimpinan"
        description={
          batch
            ? `${batch.name} · data diri, asal rekrutmen, dan tahap terakhir tiap CKP`
            : "Data diri, asal rekrutmen, dan tahap terakhir tiap CKP"
        }
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <BatchSelect batches={batches} value={batchId} onChange={selectBatch} />
            <ButtonLink href={onboardingRoutes.pesertaCreate(batchId)} size="lg" icon={Plus}>
              Tambah CKP
            </ButtonLink>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryStatCard
          label="Semua CKP"
          value={totals?.participants ?? "-"}
          icon={Users}
          loading={summary.loading || batchesLoading}
          hint="Tampilkan semua sumber"
          highlighted={source === null}
          onClick={() => setSource(null)}
        />
        <SummaryStatCard
          label="Internal"
          value={totals?.internal ?? "-"}
          icon={UserCheck}
          loading={summary.loading || batchesLoading}
          hint={totals ? `Dari ${totals.internal_origin_entities} entitas asal` : undefined}
          highlighted={source === "internal"}
          onClick={() => toggle("internal")}
        />
        <SummaryStatCard
          label="Eksternal"
          value={totals?.eksternal ?? "-"}
          icon={UserPlus}
          loading={summary.loading || batchesLoading}
          hint={totals ? `Dari ${totals.external_origins} asal rekrutmen` : undefined}
          highlighted={source === "eksternal"}
          onClick={() => toggle("eksternal")}
        />
      </div>

      {summary.error && <Alert tone="error">Gagal memuat ringkasan CKP: {summary.error}</Alert>}
      {(options.error || regionals.error) && (
        <Alert tone="error">Gagal memuat pilihan filter: {options.error ?? regionals.error}</Alert>
      )}
      <DataTable
        config={config}
        data={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        error={error}
        onRetry={refresh}
        toolbarExtra={
          <div className="flex flex-col gap-2 sm:flex-row">
            {/* sama dengan kartu ringkasan di atas: keduanya membaca state `source` */}
            <Select
              aria-label="Filter sumber rekrutmen"
              className="sm:w-44"
              value={source ?? ""}
              onChange={(e) => selectSource((e.target.value || null) as RecruitmentSource | null)}
              placeholder="Semua sumber"
              options={
                options.data?.recruitment_sources.map((s) => ({ value: s.value, label: s.label })) ?? []
              }
            />
            <Select
              aria-label="Filter bidang saat ini"
              className="sm:w-52"
              value={field}
              onChange={(e) => setField(e.target.value as OnboardingField | "")}
              placeholder="Semua bidang"
              options={options.data?.fields.map((f) => ({ value: f.value, label: f.label })) ?? []}
            />
            <Select
              aria-label="Filter regional asal"
              className="sm:w-52"
              value={regionalId}
              onChange={(e) => setRegionalId(e.target.value)}
              disabled={source === "eksternal"}
              // alasan ditulis di kotaknya sendiri, bukan tooltip, supaya terbaca di layar sentuh
              placeholder={source === "eksternal" ? "Tidak berlaku untuk eksternal" : "Semua regional asal"}
              options={regionals.data?.map((r) => ({ value: String(r.id), label: r.name })) ?? []}
            />
          </div>
        }
      />

      <ConfirmCkpDelete target={hapus.target} deleting={hapus.deleting} onConfirm={hapus.confirm} onCancel={hapus.cancel} />
    </div>
  );
}
