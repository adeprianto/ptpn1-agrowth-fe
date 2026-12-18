"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "cn";
import { Badge, Card, CardHeader } from "@/components/ui";
import { todayIso } from "@/lib/format";
import type { CalendarItem, PhaseScheduleStatus } from "../../types/onboarding";
import {
  formatDate,
  formatDateRange,
  getBatchRange,
} from "../../utils/phase";
import { PhaseStatusBadge } from "../shared/PhaseStatusBadge";
import { ScheduleRange } from "../shared/ScheduleRange";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Ags",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
const DAY_MS = 86_400_000;

/** Warna bar sama dengan badge statusnya: selesai hijau, berjalan biru, akan datang abu. */
const BAR_CLASS: Record<PhaseScheduleStatus, string> = {
  selesai: "bg-primary-600",
  berjalan: "bg-tertiary-600",
  akan_datang: "bg-slate-300",
};

interface MonthCell {
  year: number;
  month: number; // 0–11
}

interface TimelineWindow {
  months: MonthCell[];
  startMs: number;
  endMs: number;
}

function isoToMs(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Jendela garis waktu:
 * - batch dalam satu tahun → Jan–Des tahun itu
 * - batch lintas tahun → mulai dari bulan pertama batch, minimal 12 bulan
 */
function buildWindow(
  start: string | null,
  end: string | null,
): TimelineWindow | null {
  if (!start || !end) return null;
  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = end.split("-").map(Number);
  const sameYear = sy === ey;
  const fromMonth = sameYear ? 0 : sm - 1;
  const span = (ey - sy) * 12 + em - sm + 1;
  const count = sameYear ? 12 : Math.max(12, span);

  const months = Array.from({ length: count }, (_, i) => {
    const t = fromMonth + i;
    return { year: sy + Math.floor(t / 12), month: t % 12 };
  });
  const last = months[months.length - 1];

  return {
    months,
    startMs: Date.UTC(sy, fromMonth, 1),
    endMs: Date.UTC(last.year, last.month + 1, 1),
  };
}

function toPercent(ms: number, w: TimelineWindow): number {
  const pct = ((ms - w.startMs) / (w.endMs - w.startMs)) * 100;
  return Math.min(100, Math.max(0, pct));
}

/**
 * Kolom label tahap + kolom garis waktu; dipakai baris judul bulan dan tiap
 * tahap. Lebar label mengikuti lebar kartu (container query pada area gulir):
 * 9rem saat sempit (ponsel) supaya garis waktu tetap terlihat, 264px saat lega.
 * Termasuk jarak 16px ke garis waktu.
 */
const ROW_GRID = "grid grid-cols-[9rem_1fr] items-center @xl:grid-cols-[264px_1fr]";

/**
 * Kolom label menempel di kiri saat garis waktu digeser (laptop dengan
 * sidebar tidak muat 12–13 bulan). Latar putih menutup garis waktu di bawahnya;
 * pr-4 menggantikan jarak antarkolom supaya celahnya ikut tertutup.
 */
const STICKY_LABEL = "sticky left-0 z-10 self-stretch bg-white pr-4";

interface TimelineRowProps {
  item: CalendarItem;
  timeline: TimelineWindow;
  columns: CSSProperties;
  todayPct: number | null;
}

function TimelineRow({ item, timeline, columns, todayPct }: TimelineRowProps) {
  let bar: { left: number; width: number } | null = null;
  if (item.start_date && item.end_date) {
    const left = toPercent(isoToMs(item.start_date), timeline);
    const right = toPercent(isoToMs(item.end_date) + DAY_MS, timeline);
    bar = { left, width: Math.max(right - left, 0.5) };
  }

  return (
    <li className={ROW_GRID}>
      <div className={cn(STICKY_LABEL, "flex min-w-0 flex-col justify-center py-2.5")}>
        <div className="flex flex-col items-start gap-1 @xl:flex-row @xl:justify-between @xl:gap-2">
          <span className="text-sm font-medium leading-snug text-slate-800">
            {item.label}
          </span>
          <span className="shrink-0">
            <PhaseStatusBadge status={item.status} />
          </span>
        </div>
        <p className="mt-0.5 text-xs tabular-nums text-slate-500">
          <ScheduleRange start={item.start_date} end={item.end_date} />
        </p>
      </div>

      <div className="relative h-9">
        <div className="absolute inset-0 grid" style={columns} aria-hidden>
          {timeline.months.map((m) => (
            <div
              key={`${m.year}-${m.month}`}
              className="border-l border-slate-200"
            />
          ))}
        </div>

        {bar && (
          <div
            className={cn(
              "absolute top-1/2 h-5 -translate-y-1/2",
              item.status ? BAR_CLASS[item.status] : "bg-slate-300",
            )}
            style={{ left: `${bar.left}%`, width: `${bar.width}%` }}
            title={`${item.label}: ${formatDateRange(item.start_date, item.end_date)}`}
          />
        )}

        {todayPct !== null && (
          <div
            className="absolute inset-y-0 w-2 bg-secondary-500"
            style={{ left: `${todayPct}%` }}
            aria-hidden
          />
        )}
      </div>
    </li>
  );
}

interface BatchCalendarPanelProps {
  batchName: string;
  calendarYear: string | null;
  items: CalendarItem[];
  /** ISO date; default hari ini */
  today?: string;
}

/**
 * Kalender batch: garis waktu setahun, satu baris per tahap. Jadwal menempel
 * ke batch, jadi berlaku sama untuk semua CKP di dalamnya.
 */
export function BatchCalendarPanel({
  batchName,
  calendarYear,
  items,
  today = todayIso(),
}: BatchCalendarPanelProps) {
  const range = getBatchRange(items);
  const timeline = buildWindow(range.start_date, range.end_date);
  const todayMs = isoToMs(today);
  const todayPct =
    timeline && todayMs >= timeline.startMs && todayMs < timeline.endMs
      ? toPercent(todayMs, timeline)
      : null;
  const columns: CSSProperties = timeline
    ? {
        gridTemplateColumns: `repeat(${timeline.months.length}, minmax(0, 1fr))`,
      }
    : {};

  // Saat garis waktu lebih lebar dari kartu, geser supaya "hari ini" ada di
  // tengah area yang terlihat; tanpa ini tahap yang sedang berjalan (biasanya
  // di kanan) tersembunyi di laptop 1024–1280px.
  const scrollerRef = useRef<HTMLDivElement>(null);
  const monthCount = timeline?.months.length ?? 0;
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || todayPct === null || el.scrollWidth <= el.clientWidth) return;
    // lebar kolom label dibaca dari DOM karena berubah mengikuti lebar kartu
    const labelWidth = el.querySelector("li > div")?.getBoundingClientRect().width ?? 0;
    const track = el.scrollWidth - labelWidth;
    const visibleTrack = el.clientWidth - labelWidth;
    el.scrollLeft = Math.max(0, (track * todayPct) / 100 - visibleTrack / 2);
  }, [todayPct, monthCount]);

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {/* spasi: tanpa ini nama heading menempel jadi "Kalender batchTahun kalender …" */}
            Kalender batch{" "}
            {calendarYear && (
              <Badge tone="slate">Tahun kalender {calendarYear}</Badge>
            )}
          </span>
        }
        description={`${batchName} · ${formatDateRange(range.start_date, range.end_date)} · Jadwal berlaku untuk semua CKP di batch ini`}
        action={
          todayPct !== null && (
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="h-3.5 w-2 bg-secondary-500" aria-hidden />
              Hari ini, {formatDate(today)}
            </span>
          )
        }
      />

      {!timeline ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          Jadwal tahap batch ini belum diisi. Lengkapi lewat Kelola batch.
        </p>
      ) : (
        <div
          ref={scrollerRef}
          role="region"
          aria-label="Garis waktu tahap batch"
          tabIndex={0}
          className="@container mt-4 overflow-x-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
        >
          <div className="min-w-190">
            <div className={ROW_GRID}>
              <span className={cn(STICKY_LABEL, "flex items-end pb-1 text-xs text-slate-500")}>Tahap</span>
              <div className="grid pb-1" style={columns}>
                {timeline.months.map((m, i) => (
                  <div
                    key={`${m.year}-${m.month}`}
                    className="self-end border-l border-slate-300 pl-1.5 text-xs leading-tight text-slate-500"
                  >
                    {/* tahun di baris sendiri supaya tidak bertumpuk saat kolom bulan sempit */}
                    {(i === 0 || m.month === 0) && (
                      <span className="block text-xs text-slate-500">
                        {m.year}
                      </span>
                    )}
                    {MONTH_LABELS[m.month]}
                  </div>
                ))}
              </div>
            </div>

            <ul className="divide-y divide-slate-300">
              {items.map((item) => (
                <TimelineRow
                  key={item.phase}
                  item={item}
                  timeline={timeline}
                  columns={columns}
                  todayPct={todayPct}
                />
              ))}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}
