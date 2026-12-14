"use client";

import { useEffect, useState } from "react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTablePagination } from "@/components/shared/data-table";
import { MapPin } from "lucide-react";
import { Alert, ButtonLink, SearchInput, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getOnboardingSummary, getProgress, getRegionalOptions } from "../../api/onboardingApi";
import { useBatchSelection } from "../../hooks/useBatchSelection";
import { ONBOARDING_CRUMBS, onboardingRoutes } from "../../routes";
import type { ScheduledPhase } from "../../types/onboarding";
import { PHASE_LABELS, SCHEDULED_PHASES } from "../../utils/phase";
import { BatchSelect } from "../shared/BatchSelect";
import { PhaseSummaryCards } from "./PhaseSummaryCards";
import { ProgressMatrix } from "./ProgressMatrix";

const PAGE_SIZE = 10;

interface ProgressOnboardingProps {
  initialBatchId: number | null;
}

/** Matriks lokasi tiap CKP per tahap, dari Field Learning sampai pengangkatan. */
export function ProgressOnboarding({ initialBatchId }: ProgressOnboardingProps) {
  const { batches, batchId, batch, selectBatch } = useBatchSelection(initialBatchId);

  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  // jeda sebelum mencari, supaya tiap huruf tidak memanggil API (sama dengan kotak cari tabel)
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchDraft.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchDraft]);
  const [lastPhase, setLastPhase] = useState<ScheduledPhase | "">("");
  const [regionalId, setRegionalId] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const filterKey = [batchId, search, lastPhase, regionalId, pageSize].join("|");
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  // filter berubah → kembali ke halaman pertama
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey);
    setPage(0);
  }

  const summary = useAsyncData(async (signal) => (await getOnboardingSummary(batchId as number, signal)).data, {
    deps: [batchId],
    enabled: batchId !== null,
  });
  const regionals = useAsyncData(async (signal) => (await getRegionalOptions(signal)).data);
  const progress = useAsyncData(
    // respons utuh: baris di `data`, total halaman di `meta`
    (signal) =>
      getProgress(
        {
          batch_id: batchId as number,
          search: search || undefined,
          last_phase: lastPhase || undefined,
          appointment_regional_id: regionalId ? Number(regionalId) : undefined,
          page: page + 1,
          per_page: pageSize,
        },
        signal,
      ),
    { deps: [filterKey, page], enabled: batchId !== null },
  );

  // baris lama tetap tampil (redup) selama halaman/filter baru dimuat
  const [shown, setShown] = useState(progress.data);
  if (progress.data && progress.data !== shown) setShown(progress.data);
  const meta = shown?.meta;

  return (
    <div className="space-y-4">
      <Breadcrumb items={[...ONBOARDING_CRUMBS, { label: "Progress Onboarding" }]} />

      <PageHeader
        title="Progress Onboarding"
        description={
          batch
            ? `${batch.name} · lokasi tiap CKP dari Field Learning sampai pengangkatan`
            : "Lokasi tiap CKP dari Field Learning sampai pengangkatan"
        }
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <BatchSelect batches={batches} value={batchId} onChange={selectBatch} />
            <ButtonLink href={onboardingRoutes.lokasi(batchId)} size="lg" icon={MapPin}>
              Isi lokasi
            </ButtonLink>
          </div>
        }
      />

      <PhaseSummaryCards summary={summary.data} />

      {/*
        Lebar filter mengikuti area konten (container query), bukan layar:
        sidebar memakan ±280px. Tiga isian dibagi rata; baru berlebar tetap
        sebaris kalau kontennya ≥72rem.
      */}
      <div className="@container">
        <div className="grid grid-cols-1 gap-3 @xl:grid-cols-3 @6xl:flex @6xl:items-center">
          <div className="min-w-0 @6xl:w-72">
            <SearchInput value={searchDraft} onValueChange={setSearchDraft} placeholder="Cari nama CKP..." aria-label="Cari nama CKP" />
          </div>
          <Select
            aria-label="Filter tahap terakhir"
            className="min-w-0 @6xl:w-60"
            value={lastPhase}
            onChange={(e) => setLastPhase(e.target.value as ScheduledPhase | "")}
            placeholder="Semua tahap terakhir"
            options={SCHEDULED_PHASES.map((p) => ({ value: p, label: `Terakhir: ${PHASE_LABELS[p]}` }))}
          />
          <Select
            aria-label="Filter regional pengangkatan"
            className="min-w-0 @6xl:w-60"
            value={regionalId}
            onChange={(e) => setRegionalId(e.target.value)}
            placeholder="Semua regional pengangkatan"
            options={regionals.data?.map((r) => ({ value: String(r.id), label: `Diangkat di ${r.name}` })) ?? []}
          />
        </div>
      </div>

      {progress.error && <Alert tone="error">Gagal memuat progress onboarding: {progress.error}</Alert>}

      <ProgressMatrix rows={shown?.data ?? []} loading={progress.loading} batchId={batchId} />

      {meta && meta.total > 0 && (
        <DataTablePagination
          pageIndex={page}
          pageSize={pageSize}
          totalRows={meta.total}
          onPageIndexChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}
    </div>
  );
}
