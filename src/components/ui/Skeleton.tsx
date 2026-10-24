import { cn } from "cn";

/**
 * Blok abu-abu berdenyut sebagai pengganti konten yang sedang dimuat.
 * Murni dekorasi: pembungkusnya yang memberi `role="status"` dan teks
 * untuk pembaca layar, supaya tidak diumumkan per blok.
 *
 * @example
 * <Skeleton className="h-4 w-40" />
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        // tampilan
        "rounded-md bg-slate-200/70",
        // gerak
        "animate-pulse motion-reduce:animate-none",
        className,
      )}
    />
  );
}
