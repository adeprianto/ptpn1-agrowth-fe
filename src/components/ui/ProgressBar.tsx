import { cn } from "cn";

interface ProgressBarProps {
  /** 0–100; kosongkan untuk bar indeterminate (lama proses tidak bisa diukur) */
  value?: number;
  /** Teks untuk pembaca layar */
  label: string;
  className?: string;
}

/**
 * Bar progres tipis. Dengan `value` menampilkan persen nyata; tanpa `value`
 * menampilkan potongan bar yang bergeser (indeterminate). Jangan isi `value`
 * dengan angka karangan.
 */
export function ProgressBar({ value, label, className }: ProgressBarProps) {
  const determinate = value !== undefined;
  const percent = determinate ? Math.min(100, Math.max(0, value)) : undefined;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={determinate ? 0 : undefined}
      aria-valuemax={determinate ? 100 : undefined}
      aria-valuenow={percent}
      className={cn(
        // tata letak
        "relative h-2 w-full overflow-hidden",
        // tampilan
        "rounded-full bg-emerald-100",
        className,
      )}
    >
      {determinate ? (
        <div
          className="h-full rounded-full bg-emerald-600 transition-[width] duration-200 ease-out"
          style={{ width: `${percent}%` }}
        />
      ) : (
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-2/5 rounded-full bg-emerald-600",
            "animate-progress-indeterminate",
            // tanpa gerakan: bar penuh statis yang lebih pudar
            "motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-60",
          )}
        />
      )}
    </div>
  );
}
