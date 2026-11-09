import { formatDate as formatDateId } from "@/lib/format";
import type {
  BatchPhase,
  OnboardingPhase,
  PhaseScheduleStatus,
  ScheduledPhase,
} from "../types/onboarding";

export const SCHEDULED_PHASES: ScheduledPhase[] = [
  "field_learning",
  "project_assignment",
  "ojt",
  "appointment",
  "realization",
];

export const TOTAL_PHASES = SCHEDULED_PHASES.length;

/** Urutan tahap di jadwal batch: CKL lalu lima tahap CKP. */
export const BATCH_PHASES: BatchPhase[] = [
  "corporate_knowledge_learning",
  ...SCHEDULED_PHASES,
];

export const PHASE_LABELS: Record<OnboardingPhase | BatchPhase, string> = {
  previous: "Entitas Sebelumnya",
  corporate_knowledge_learning: "Corporate Knowledge Learning",
  field_learning: "Field Learning",
  project_assignment: "Project Assignment",
  ojt: "On the Job Training",
  appointment: "Pengangkatan",
  realization: "Realisasi Penempatan",
};

export const PHASE_SHORT_LABELS: Record<ScheduledPhase, string> = {
  field_learning: "FL",
  project_assignment: "PA",
  ojt: "OJT",
  appointment: "Pengangkatan",
  realization: "Realisasi",
};

export const PHASE_STATUS_LABELS: Record<PhaseScheduleStatus, string> = {
  selesai: "Selesai",
  berjalan: "Berjalan",
  akan_datang: "Akan datang",
};

/** Tahap yang bisa punya lokasi kedua ("Dipindah ke"). */
export const TWO_LOCATION_PHASES: ScheduledPhase[] = [
  "field_learning",
  "project_assignment",
  "ojt",
];

export function allowsSecondLocation(phase: OnboardingPhase): boolean {
  return (TWO_LOCATION_PHASES as OnboardingPhase[]).includes(phase);
}

export function phaseStep(phase: ScheduledPhase): number {
  return SCHEDULED_PHASES.indexOf(phase) + 1;
}

export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function parseIso(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function durationDays(
  start: string | null,
  end: string | null,
): number | null {
  if (!start || !end) return null;
  const diff = (parseIso(end) - parseIso(start)) / 86_400_000;
  return diff < 0 ? null : diff + 1;
}

export function calculateAge(
  birthDate: string,
  today: string = todayIso(),
): number {
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

/** "2026-01-05" -> "5 Jan 2026"; kosong -> "-" (format sama dengan modul lain). */
export function formatDate(iso: string | null | undefined): string {
  return formatDateId(iso, "short");
}

export function formatDateRange(
  start: string | null,
  end: string | null,
): string {
  if (!start && !end) return "Belum dijadwalkan";
  return `${formatDate(start)} - ${formatDate(end)}`;
}

type DateRangeLike = { start_date: string | null; end_date: string | null };

export function getPhaseScheduleStatus(
  start: string | null,
  end: string | null,
  today: string = todayIso(),
): PhaseScheduleStatus | null {
  if (!start || !end) return null;
  if (today < start) return "akan_datang";
  if (today > end) return "selesai";
  return "berjalan";
}

export function getBatchRange(phases: DateRangeLike[]): DateRangeLike {
  const starts = phases
    .map((p) => p.start_date)
    .filter((d): d is string => !!d)
    .sort();
  const ends = phases
    .map((p) => p.end_date)
    .filter((d): d is string => !!d)
    .sort();
  return {
    start_date: starts[0] ?? null,
    end_date: ends[ends.length - 1] ?? null,
  };
}

export function getCalendarYear(phases: DateRangeLike[]): string | null {
  const { start_date, end_date } = getBatchRange(phases);
  const first = start_date ?? end_date;
  const last = end_date ?? start_date;
  if (!first || !last) return null;
  const a = first.slice(0, 4);
  const b = last.slice(0, 4);
  return a === b ? a : `${a}-${b}`;
}

export function getCurrentPhase(
  phases: (DateRangeLike & { phase: BatchPhase })[],
  today: string = todayIso(),
): BatchPhase | null {
  const current = phases.find(
    (p) =>
      getPhaseScheduleStatus(p.start_date, p.end_date, today) === "berjalan",
  );
  return current?.phase ?? null;
}
