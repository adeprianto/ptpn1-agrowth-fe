import { cn } from "cn";
import { TOTAL_PHASES } from "../../utils/phase";

interface PhaseStepBarProps {
  /** Jumlah tahap yang sudah terisi */
  step: number;
  total?: number;
  className?: string;
}

/**
 * Progres x/5 sebagai lima ruas: ruas terisi hijau, sisanya abu. Ruas
 * (bukan satu bar) karena tahapnya memang terhitung, bukan persentase.
 */
export function PhaseStepBar({ step, total = TOTAL_PHASES, className }: PhaseStepBarProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className="flex flex-1 gap-0.5"
        role="img"
        aria-label={`${step} dari ${total} tahap terisi`}
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 first:rounded-l-full last:rounded-r-full",
              i < step ? "bg-primary-600" : "bg-slate-200",
            )}
          />
        ))}
      </div>
      <span className="w-7 shrink-0 text-right text-xs font-medium tabular-nums text-slate-700">
        {step}/{total}
      </span>
    </div>
  );
}
