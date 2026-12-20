import type { ReactNode } from "react";
import { cn } from "cn";
import { Skeleton } from "@/components/ui";

// tinggi batang (persen) chart contoh; dibuat tidak rata supaya terbaca sebagai chart
const BARS = [72, 48, 88, 60, 80, 54, 38];
const TREND = [30, 42, 38, 55, 50, 64, 58, 70, 66, 78, 74, 85];

function SectionHeading() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-5 w-64 max-w-full" />
      <Skeleton className="h-3.5 w-full max-w-lg" />
    </div>
  );
}

function CardShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 bg-white p-5",
        className,
      )}
    >
      <div className="mb-5 space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-4 w-52 max-w-full" />
      </div>
      {children}
    </div>
  );
}

function TableRows({ rows, columns = 4 }: { rows: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-100">
      <div className="flex gap-3 bg-slate-100/80 px-3 py-2.5">
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton key={index} className="h-3 flex-1 bg-slate-300/60" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div
          key={row}
          className="flex gap-3 border-t border-slate-100 px-3 py-3"
        >
          {Array.from({ length: columns }, (_, index) => (
            <Skeleton
              key={index}
              className={cn("h-3 flex-1", index === 0 && "max-w-28")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function BarChartShape() {
  return (
    <div className="flex h-64 items-end gap-3 border-b border-l border-slate-100 pb-1 pl-2">
      {BARS.map((height, index) => (
        <div key={index} className="flex h-full flex-1 items-end gap-1">
          <Skeleton
            className="flex-1 rounded-b-none"
            style={{ height: `${height}%` }}
          />
          <Skeleton
            className="flex-1 rounded-b-none bg-slate-300/60"
            style={{ height: `${height * 0.8}%` }}
          />
        </div>
      ))}
    </div>
  );
}

function TrendShape() {
  return (
    <div className="flex h-56 items-end gap-2 border-b border-l border-slate-100 pb-1 pl-2">
      {TREND.map((height, index) => (
        <Skeleton
          key={index}
          className="flex-1 rounded-b-none"
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}

/**
 * Kerangka dashboard selama data dimuat: bentuknya mengikuti susunan asli
 * (ringkasan eksekutif, kartu chart), supaya terbaca sebagai "sedang dimuat",
 * bukan sebagai satu kotak kosong.
 */
export function DashboardSkeleton() {
  return (
    <div role="status" className="space-y-10">
      <span className="sr-only">Memuat dashboard</span>

      {/* 1. Ringkasan eksekutif */}
      <section className="space-y-4">
        <SectionHeading />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <CardShell>
            {/* gauge setengah lingkaran */}
            <div className="mx-auto aspect-2/1 w-full max-w-[220px] overflow-hidden">
              <Skeleton className="aspect-square w-full rounded-full" />
            </div>
            <Skeleton className="mx-auto mt-3 h-5 w-16" />
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
              {[0, 1].map((index) => (
                <div key={index} className="space-y-1.5">
                  <Skeleton className="h-2.5 w-full max-w-16" />
                  <Skeleton className="h-4 w-full max-w-20" />
                  <Skeleton className="h-2.5 w-full max-w-24" />
                </div>
              ))}
            </div>
          </CardShell>
          <CardShell className="lg:col-span-2">
            <Skeleton className="mb-3 h-8 w-56 rounded-lg" />
            <TableRows rows={6} columns={5} />
          </CardShell>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-10">
          <CardShell className="lg:col-span-4">
            <Skeleton className="h-2.5 w-28" />
            <Skeleton className="mt-2 h-7 w-24" />
            <Skeleton className="mt-3 h-2 w-full rounded-full" />
            <div className="mt-4">
              <TableRows rows={6} columns={3} />
            </div>
          </CardShell>
          <CardShell className="lg:col-span-6">
            <Skeleton className="h-2.5 w-28" />
            <Skeleton className="mt-2 h-7 w-40" />
            <Skeleton className="mt-3 h-2 w-full rounded-full" />
            <div className="mt-4">
              <TableRows rows={6} columns={6} />
            </div>
          </CardShell>
        </div>
      </section>

      {/* 2. Realisasi biaya */}
      <section className="space-y-4">
        <SectionHeading />
        <CardShell>
          <Skeleton className="mb-4 h-8 w-72 max-w-full rounded-lg" />
          <BarChartShape />
        </CardShell>
        <CardShell>
          <TrendShape />
        </CardShell>
      </section>
    </div>
  );
}
