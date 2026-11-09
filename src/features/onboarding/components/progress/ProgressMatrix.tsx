import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { cn } from "cn";
import { TABLE_HEAD_CLASS } from "@/components/shared/data-table";
import type { ProgressCell, ProgressRow, ScheduledPhase } from "../../types/onboarding";
import { onboardingRoutes } from "../../routes";
import { formatDate } from "../../utils/phase";
import { PhaseStepBar } from "../shared/PhaseStepBar";
import { RecruitmentBadge } from "../shared/RecruitmentBadge";

/** Kolom matriks: FL, PA, dan OJT dipecah jadi lokasi awal & dipindah ke. */
const COLUMNS: { phase: ScheduledPhase; sequence: 1 | 2 }[] = [
  { phase: "field_learning", sequence: 1 },
  { phase: "field_learning", sequence: 2 },
  { phase: "project_assignment", sequence: 1 },
  { phase: "project_assignment", sequence: 2 },
  { phase: "ojt", sequence: 1 },
  { phase: "ojt", sequence: 2 },
  { phase: "appointment", sequence: 1 },
  { phase: "realization", sequence: 1 },
];

const HEAD_CELL = "whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium";
const BODY_CELL = "px-3 py-3 align-top";

function LocationCell({ cell, dash = "-" }: { cell: ProgressCell | undefined; dash?: string }) {
  if (!cell) return <span className="text-slate-500">{dash}</span>;
  return (
    <>
      <p className="whitespace-nowrap text-slate-800">{cell.entity ?? "Unit belum cocok"}</p>
      <p className="whitespace-nowrap text-xs text-slate-500">
        {cell.regional ?? "-"}
        {cell.moved_at && <> · sejak {formatDate(cell.moved_at)}</>}
      </p>
    </>
  );
}

/** Judul kolom tahap = link ke halaman isi lokasi tahap itu. */
function PhaseHead({ batchId, phase, children }: { batchId: number | null; phase: ScheduledPhase; children: string }) {
  return (
    <Link
      href={onboardingRoutes.lokasi(batchId, phase)}
      className="underline decoration-primary-400/60 underline-offset-4 hover:decoration-white"
      title={`Isi lokasi ${children}`}
    >
      {children}
    </Link>
  );
}

interface ProgressMatrixProps {
  rows: ProgressRow[];
  loading?: boolean;
  /** Untuk link judul tahap ke halaman isi lokasi */
  batchId: number | null;
}

/**
 * Tabel matriks lokasi per tahap. Dirakit sendiri (bukan `DataTable`) karena
 * butuh judul dua tingkat; warna judulnya tetap dari `TABLE_HEAD_CLASS`.
 */
export function ProgressMatrix({ rows, loading = false, batchId }: ProgressMatrixProps) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-2xl border border-slate-200 bg-white",
        loading && "opacity-60 transition-opacity",
      )}
    >
      <table className="w-full min-w-300 text-sm">
        <thead className={TABLE_HEAD_CLASS}>
          <tr className="border-b border-primary-800">
            <th rowSpan={2} className={cn(HEAD_CELL, "sticky left-0 z-10 min-w-44 bg-primary-900")}>CKP</th>
            <th colSpan={2} className={cn(HEAD_CELL, "border-l border-primary-800")}><PhaseHead batchId={batchId} phase="field_learning">Field Learning</PhaseHead></th>
            <th colSpan={2} className={cn(HEAD_CELL, "border-l border-primary-800")}><PhaseHead batchId={batchId} phase="project_assignment">Project Assignment</PhaseHead></th>
            <th colSpan={2} className={cn(HEAD_CELL, "border-l border-primary-800")}><PhaseHead batchId={batchId} phase="ojt">OJT</PhaseHead></th>
            <th rowSpan={2} className={cn(HEAD_CELL, "border-l border-primary-800")}><PhaseHead batchId={batchId} phase="appointment">Pengangkatan</PhaseHead></th>
            <th rowSpan={2} className={cn(HEAD_CELL, "border-l border-primary-800")}><PhaseHead batchId={batchId} phase="realization">Realisasi</PhaseHead></th>
            <th rowSpan={2} className={cn(HEAD_CELL, "border-l border-primary-800 w-32")}>Progress</th>
          </tr>
          <tr className="border-b border-primary-950">
            <th className={cn(HEAD_CELL, "border-l border-primary-800 font-normal text-primary-100")}>Lokasi awal</th>
            <th className={cn(HEAD_CELL, "font-normal text-primary-100")}>Dipindah ke</th>
            <th className={cn(HEAD_CELL, "border-l border-primary-800 font-normal text-primary-100")}>Lokasi awal</th>
            <th className={cn(HEAD_CELL, "font-normal text-primary-100")}>Dipindah ke</th>
            <th className={cn(HEAD_CELL, "border-l border-primary-800 font-normal text-primary-100")}>Lokasi awal</th>
            <th className={cn(HEAD_CELL, "font-normal text-primary-100")}>Dipindah ke</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={COLUMNS.length + 2} className="px-6 py-12 text-center text-sm text-slate-500">
                {loading ? "Memuat progress onboarding..." : "Tidak ada CKP yang cocok dengan pencarian atau filter."}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} className="group border-b border-slate-100 last:border-0">
                <td className={cn(BODY_CELL, "sticky left-0 bg-white group-hover:bg-slate-50")}>
                  <Link
                    href={onboardingRoutes.pesertaDetail(row.id)}
                    className="font-medium text-slate-800 hover:text-primary-700"
                  >
                    {row.nama_lengkap}
                  </Link>
                  <div className="mt-1">
                    <RecruitmentBadge source={row.recruitment_source} />
                  </div>
                </td>
                {COLUMNS.map(({ phase, sequence }) => {
                  const cell = row.cells[phase].find((c) => c.sequence === sequence);
                  const differs = phase === "realization" && row.realization_differs;
                  const isSecond = sequence === 2;
                  return (
                    <td
                      key={`${phase}-${sequence}`}
                      className={cn(
                        BODY_CELL,
                        !isSecond && "border-l border-slate-100",
                        differs ? "bg-secondary-50" : "group-hover:bg-slate-50",
                      )}
                    >
                      {/* lokasi kedua kosong = tidak dipindah, bukan data hilang */}
                      <LocationCell cell={cell} dash={isSecond ? "" : "-"} />
                      {differs && (
                        <p
                          className="mt-1 flex items-center gap-1 whitespace-nowrap text-xs font-medium text-secondary-800"
                          title="Realisasi berbeda dari lokasi pengangkatan"
                        >
                          <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
                          Beda
                        </p>
                      )}
                    </td>
                  );
                })}
                <td className={cn(BODY_CELL, "border-l border-slate-100 group-hover:bg-slate-50")}>
                  <PhaseStepBar step={row.step} className="min-w-24" />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
