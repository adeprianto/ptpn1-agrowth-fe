import { Skeleton } from "@/components/ui";

const SUMMARY_CARDS = 3;
const TABLE_ROWS = 6;

/**
 * Kerangka umum halaman dashboard selama segmen berikutnya dimuat:
 * breadcrumb, judul + deskripsi, kartu ringkasan, dan satu tabel. Satu bentuk
 * dipakai untuk semua halaman; tidak perlu kerangka khusus per halaman.
 */
export function PageSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Memuat halaman</span>

      {/* breadcrumb */}
      <Skeleton className="h-4 w-56" />

      {/* judul + deskripsi */}
      <div className="space-y-2">
        <Skeleton className="h-7 w-72 max-w-full" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>

      {/* kartu ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: SUMMARY_CARDS }, (_, index) => (
          <div key={index} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-32" />
            </div>
          </div>
        ))}
      </div>

      {/* tabel */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <Skeleton className="h-4 w-1/3" />
        </div>
        <div className="divide-y divide-slate-100">
          {Array.from({ length: TABLE_ROWS }, (_, index) => (
            <div key={index} className="flex items-center gap-4 px-4 py-3">
              <Skeleton className="h-4 w-8" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="hidden h-4 w-32 sm:block" />
              <Skeleton className="hidden h-4 w-24 md:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
