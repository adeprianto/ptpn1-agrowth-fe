import { Skeleton } from "@/components/ui";
import type { OnboardingSummary } from "../../types/onboarding";
import { PhaseStatusBadge } from "../shared/PhaseStatusBadge";
import { ScheduleRange } from "../shared/ScheduleRange";

interface PhaseSummaryCardsProps {
  summary: OnboardingSummary | null;
}

/**
 * Satu kartu per tahap: jumlah CKP yang lokasinya terisi dari total, jadwal
 * batch, dan status jadwalnya hari ini. Lima kartu; di layar sedang kartu
 * terakhir dilebarkan supaya tidak ada sel kosong.
 */
export function PhaseSummaryCards({ summary }: PhaseSummaryCardsProps) {
  if (!summary) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-30 rounded-xl last:col-span-2 lg:last:col-span-1" />
        ))}
      </div>
    );
  }

  const total = summary.totals.participants;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      {summary.phase_progress.map((item) => {
        const schedule = summary.calendar.find((c) => c.phase === item.phase);
        return (
          <div
            key={item.phase}
            className="rounded-xl border border-slate-200 bg-white p-4 last:col-span-2 lg:last:col-span-1"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-slate-500">{item.label}</p>
            </div>
            <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-900">
              {item.filled}
              <span className="text-base font-normal text-slate-500"> /{total}</span>
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-slate-500">
              <ScheduleRange start={schedule?.start_date ?? null} end={schedule?.end_date ?? null} />
            </p>
            <div className="mt-2">
              <PhaseStatusBadge status={schedule?.status ?? null} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
