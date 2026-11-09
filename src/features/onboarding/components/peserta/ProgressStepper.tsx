import { AlertTriangle, Check } from "lucide-react";
import { cn } from "cn";
import type { ParticipantLocation, ParticipantProgressPhase } from "../../types/onboarding";
import { allowsSecondLocation, formatDate, formatDateRange, getPhaseScheduleStatus } from "../../utils/phase";
import { PhaseStatusBadge } from "../shared/PhaseStatusBadge";

function LocationLine({ label, location }: { label?: string; location: ParticipantLocation }) {
  const meta = [
    location.regional?.name,
    location.commodity,
    location.moved_at ? `sejak ${formatDate(location.moved_at)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      {label && <span className="w-24 shrink-0 text-xs text-slate-500">{label}</span>}
      <p className="text-sm">
        <span className="font-medium text-slate-800">{location.entity?.name ?? "Unit belum cocok"}</span>
        {meta && <span className="text-slate-500"> · {meta}</span>}
      </p>
    </div>
  );
}

interface ProgressStepperProps {
  phases: ParticipantProgressPhase[];
}

/**
 * Lima tahap onboarding sebagai langkah tegak. Tahap terisi bertanda centang
 * hijau; jadwal di tiap tahap adalah jadwal batch (sama untuk semua CKP).
 */
export function ProgressStepper({ phases }: ProgressStepperProps) {
  const appointment = phases.find((p) => p.phase === "appointment")?.locations[0];

  return (
    <ol>
      {phases.map((phase, index) => {
        const filled = phase.locations.some((l) => l.sequence === 1);
        const isLast = index === phases.length - 1;
        const nextFilled = phases[index + 1]?.locations.some((l) => l.sequence === 1);
        const status = getPhaseScheduleStatus(phase.schedule.start_date, phase.schedule.end_date);
        const twoLocations = allowsSecondLocation(phase.phase);

        return (
          <li key={phase.phase} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-3.75 top-9 -bottom-0 w-0.5",
                  filled && nextFilled ? "bg-primary-300" : "bg-slate-200",
                )}
              />
            )}

            <span
              className={cn(
                "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                filled ? "bg-primary-600 text-white" : "border-2 border-slate-200 bg-white text-slate-500",
              )}
            >
              {filled ? <Check aria-hidden className="h-4 w-4" /> : index + 1}
            </span>

            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{phase.label}</p>
                <PhaseStatusBadge status={status} />
              </div>
              <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                Jadwal batch: {formatDateRange(phase.schedule.start_date, phase.schedule.end_date)}
              </p>

              <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 px-3 py-2.5">
                {!filled ? (
                  <p className="text-sm text-slate-500">Lokasi belum diisi</p>
                ) : twoLocations ? (
                  <>
                    {phase.locations.map((loc) => (
                      <LocationLine
                        key={loc.sequence}
                        label={loc.sequence === 1 ? "Lokasi awal" : "Dipindah ke"}
                        location={loc}
                      />
                    ))}
                    {phase.locations.length === 1 && (
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                        <span className="w-24 shrink-0 text-xs text-slate-500">Dipindah ke</span>
                        <p className="text-sm text-slate-500">Tidak dipindah</p>
                      </div>
                    )}
                  </>
                ) : (
                  phase.locations.map((loc) => <LocationLine key={loc.sequence} location={loc} />)
                )}
              </div>

              {phase.differs_from_appointment && (
                <p className="mt-2 flex items-start gap-2 rounded-xl border border-secondary-200 bg-secondary-50 px-3 py-2 text-sm text-secondary-800">
                  <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  Realisasi berbeda dari lokasi pengangkatan
                  {appointment?.entity ? ` (${appointment.entity.name})` : ""}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
