"use client";

import { AlertTriangle, CalendarRange, GraduationCap, ListChecks, Plus, Settings2, UserCheck, UserPlus, Users } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import { Alert, Button, ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getOnboardingSummary } from "../../data/onboardingDummyApi";
import { useBatchSelection } from "../../hooks/useBatchSelection";
import { onboardingRoutes } from "../../routes";
import type { OnboardingSummary } from "../../types/onboarding";
import { CklCostCard } from "../ckl/CklCostCard";
import { BatchSelect } from "../shared/BatchSelect";
import { RECRUITMENT_COLORS } from "../shared/RecruitmentBadge";
import { BatchCalendarPanel } from "./BatchCalendarPanel";
import { BatchTable } from "./BatchTable";
import { FieldChart, RealizationByRegionalChart } from "./HubCharts";
import { HubEntryCard } from "./HubEntryCard";
import { PhaseProgressBars } from "./PhaseProgressBars";

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function HubSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat ringkasan onboarding">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-27 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-2xl" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

/** Komposisi internal/eksternal sebagai satu batang dua warna. */
function SourceSplit({ totals }: { totals: OnboardingSummary["totals"] }) {
  const rows = [
    {
      key: "internal" as const,
      label: "Internal",
      value: totals.internal,
      note: `dari ${totals.internal_origin_entities} entitas asal`,
    },
    {
      key: "eksternal" as const,
      label: "Eksternal",
      value: totals.eksternal,
      note: `dari ${totals.external_origins} asal rekrutmen`,
    },
  ];

  return (
    <div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        {rows.map((row) =>
          row.value > 0 ? (
            <span
              key={row.key}
              style={{ width: `${percent(row.value, totals.participants)}%`, backgroundColor: RECRUITMENT_COLORS[row.key] }}
            />
          ) : null,
        )}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4">
        {rows.map((row) => (
          <div key={row.key}>
            <dt className="flex items-center gap-1.5 text-sm text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: RECRUITMENT_COLORS[row.key] }} />
              {row.label}
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
              {row.value}
              <span className="ml-1 text-sm font-normal text-slate-500">CKP</span>
            </dd>
            <dd className="text-sm text-slate-500">{row.note}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface OnboardingHubProps {
  /** `?batch_id=` dari URL */
  initialBatchId: number | null;
}

/**
 * Halaman awal Onboarding: ringkasan satu batch (angka, kalender, grafik)
 * dan pintu masuk ke daftar CKP serta progress penempatan. Pola hub sama
 * dengan Organisasi dan PSDM.
 */
export function OnboardingHub({ initialBatchId }: OnboardingHubProps) {
  const { batches, batchesLoading, batchesError, batchId, selectBatch } = useBatchSelection(initialBatchId);

  const summaryQuery = useAsyncData(async () => (await getOnboardingSummary(batchId as number)).data, {
    deps: [batchId],
    enabled: batchId !== null,
  });
  const summary = summaryQuery.data;
  const error = batchesError ?? summaryQuery.error;
  const noBatch = !batchesLoading && !batchesError && batches.length === 0;

  return (
    <div className="space-y-5">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Onboarding" }]} />

      <PageHeader
        title="Onboarding"
        description="Calon Karyawan Pimpinan (CKP) per batch dan progress penempatannya."
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <BatchSelect batches={batches} value={batchId} onChange={selectBatch} />
            {batchId !== null && (
              <ButtonLink href={onboardingRoutes.batchForm(batchId)} variant="outline" size="lg" icon={Settings2}>
                Kelola batch
              </ButtonLink>
            )}
            <ButtonLink href={onboardingRoutes.pesertaCreate(batchId)} size="lg" icon={Plus}>
              Tambah CKP
            </ButtonLink>
          </div>
        }
      />

      {error ? (
        <Alert tone="error" title="Gagal memuat data onboarding">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={summaryQuery.refresh}>
            Coba lagi
          </Button>
        </Alert>
      ) : noBatch ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
          <EmptyState
            icon={CalendarRange}
            title="Belum ada batch onboarding"
            description="Buat batch dulu beserta jadwal tahapnya, lalu CKP bisa mulai dicatat."
            action={
              <ButtonLink href={onboardingRoutes.batchForm("baru")} icon={Plus}>
                Buat batch
              </ButtonLink>
            }
          />
        </div>
      ) : !summary ? (
        <HubSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SummaryStatCard
              label="Total CKP"
              value={summary.totals.participants}
              icon={Users}
              hint="Calon Karyawan Pimpinan"
            />
            <SummaryStatCard
              label="Internal"
              value={summary.totals.internal}
              icon={UserCheck}
              hint={`${percent(summary.totals.internal, summary.totals.participants)}% dari total CKP`}
            />
            <SummaryStatCard
              label="Eksternal"
              value={summary.totals.eksternal}
              icon={UserPlus}
              hint={`${percent(summary.totals.eksternal, summary.totals.participants)}% dari total CKP`}
            />
          </div>

          <BatchCalendarPanel
            batchName={summary.batch.name}
            calendarYear={summary.batch.calendar_year}
            items={summary.calendar}
          />

          <CklCostCard batchId={summary.batch.id} participants={summary.totals.participants} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <HubEntryCard
              href={onboardingRoutes.pesertaList(summary.batch.id)}
              icon={GraduationCap}
              colorClass="bg-primary-100 text-primary-700"
              title="Calon Karyawan Pimpinan"
              desc="Data diri, asal rekrutmen, bidang, dan tahap terakhir tiap CKP di batch ini."
              linkLabel="Lihat daftar CKP"
            >
              <SourceSplit totals={summary.totals} />
            </HubEntryCard>

            <HubEntryCard
              href={onboardingRoutes.progress(summary.batch.id)}
              icon={ListChecks}
              colorClass="bg-tertiary-100 text-tertiary-700"
              title="Progress Onboarding"
              desc="Lokasi tiap tahap dari Field Learning sampai realisasi penempatan."
              linkLabel="Lihat progress"
            >
              <PhaseProgressBars items={summary.phase_progress} total={summary.totals.participants} />
              {summary.realization_differs_count > 0 && (
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-secondary-200 bg-secondary-50 px-3 py-2 text-sm text-secondary-800">
                  <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  {summary.realization_differs_count} CKP realisasi penempatannya berbeda dari lokasi pengangkatan
                </p>
              )}
            </HubEntryCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <FieldChart data={summary.by_field} />
            <RealizationByRegionalChart
              data={summary.realization_by_regional}
              filled={summary.phase_progress.find((p) => p.phase === "realization")?.filled ?? 0}
              total={summary.totals.participants}
            />
          </div>
        </>
      )}

      {batches.length > 0 && <BatchTable batches={batches} selectedId={batchId} onSelect={selectBatch} />}
    </div>
  );
}
