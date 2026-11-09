import type { OnboardingSummary } from "../../types/onboarding";

interface PhaseProgressBarsProps {
  items: OnboardingSummary["phase_progress"];
  total: number;
}

/** Jumlah CKP yang lokasinya sudah terisi di tiap tahap, terhadap total CKP batch. */
export function PhaseProgressBars({ items, total }: PhaseProgressBarsProps) {
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const pct = total > 0 ? (item.filled / total) * 100 : 0;
        return (
          <li key={item.phase}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-slate-600">{item.label}</span>
              <span className="tabular-nums text-slate-900">
                <span className="font-medium">{item.filled}</span>
                <span className="text-slate-500"> /{total}</span>
              </span>
            </div>
            <div
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label={item.label}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={item.filled}
            >
              {item.filled > 0 && (
                <div
                  className="h-full rounded-full bg-primary-600"
                  style={{ width: `${pct}%` }}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
