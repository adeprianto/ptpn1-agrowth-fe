"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "cn";
import {
  addMonths,
  countHolidaysWithin,
  eachDateInRange,
  formatDateLabel,
  formatMonthLabel,
  isWeekend,
  monthGrid,
  monthOf,
  toggleHoliday,
} from "@/lib/holiday-dates";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

interface HolidayDatePickerProps {
  startDate: string;
  endDate: string;
  /**
   * Seluruh tanggal libur yang tersimpan. Boleh berisi tanggal di luar
   * rentang ini (mis. libur tahap PLDP lain); yang ditampilkan dan dihitung
   * hanya yang ada di dalam rentang, sisanya tidak diubah.
   */
  value: string[];
  onChange: (holidays: string[]) => void;
  disabled?: boolean;
  error?: string;
}

/**
 * Kalender bulanan untuk menandai tanggal libur di antara mulai dan selesai.
 * Hanya tanggal di dalam rentang yang bisa diklik; rentang yang melewati
 * beberapa bulan dijelajahi dengan tombol ‹ ›. Sabtu/Minggu hanya diberi
 * warna berbeda dan TIDAK otomatis jadi libur.
 *
 * Libur yang sudah dipilih juga tampil sebagai daftar di bawah kalender,
 * supaya libur di bulan lain tetap terlihat dan bisa dibatalkan.
 */
export function HolidayDatePicker({
  startDate,
  endDate,
  value,
  onChange,
  disabled,
  error,
}: HolidayDatePickerProps) {
  const [viewMonth, setViewMonth] = useState<string | null>(null);
  const dates = eachDateInRange(startDate, endDate);

  if (dates.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Pilih tanggal mulai dan selesai untuk menandai hari libur.
      </p>
    );
  }

  const firstMonth = monthOf(startDate);
  const lastMonth = monthOf(endDate);
  // bulan yang dilihat selalu dijaga di dalam rentang, juga saat tanggalnya diubah
  const month =
    viewMonth === null || viewMonth < firstMonth
      ? firstMonth
      : viewMonth > lastMonth
        ? lastMonth
        : viewMonth;

  const holidays = value.filter((date) => date >= startDate && date <= endDate);
  const holidayCount = countHolidaysWithin(value, startDate, endDate);
  const effectiveDays = dates.length - holidayCount;

  return (
    <div className="space-y-3">
      <div className="w-full rounded-xl border border-slate-300 bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            disabled={month <= firstMonth}
            onClick={() => setViewMonth(addMonths(month, -1))}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:invisible"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="text-sm font-semibold capitalize text-slate-800">
            {formatMonthLabel(`${month}-01`)}
          </p>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            disabled={month >= lastMonth}
            onClick={() => setViewMonth(addMonths(month, 1))}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:invisible"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day, index) => (
            <span
              key={day}
              className={cn(
                "py-1 text-xs font-medium",
                index >= 5 ? "text-rose-400" : "text-slate-400",
              )}
            >
              {day}
            </span>
          ))}

          {monthGrid(month).map((date, index) => {
            if (date === null) return <span key={`kosong-${index}`} />;

            const inRange = date >= startDate && date <= endDate;
            const isHoliday = inRange && value.includes(date);
            // Hari efektif minimal 1: tanggal terakhir yang tersisa tidak bisa dijadikan libur.
            const isLocked = !isHoliday && effectiveDays <= 1;
            const day = Number(date.slice(8));

            if (!inRange) {
              return (
                <span key={date} className="py-1.5 text-sm text-slate-300">
                  {day}
                </span>
              );
            }

            return (
              <button
                key={date}
                type="button"
                aria-pressed={isHoliday}
                aria-label={`${formatDateLabel(date)}${isHoliday ? " (libur)" : ""}`}
                title={
                  isLocked ? "Minimal harus ada satu hari efektif" : undefined
                }
                disabled={disabled || isLocked}
                onClick={() => onChange(toggleHoliday(value, date))}
                className={cn(
                  "rounded-lg py-1.5 text-sm font-medium transition-colors",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  isHoliday
                    ? "bg-rose-500 text-white hover:bg-rose-600"
                    : isWeekend(date)
                      ? "bg-emerald-100 text-rose-500 hover:bg-emerald-200"
                      : "bg-emerald-100 text-slate-900 hover:bg-emerald-200",
                )}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      {holidays.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500">Libur:</span>
          {holidays.map((date) => (
            <span
              key={date}
              className="inline-flex items-center gap-1 rounded-full bg-rose-50 py-0.5 pl-2.5 pr-1 text-xs text-rose-700"
            >
              {formatDateLabel(date)}
              <button
                type="button"
                aria-label={`Batalkan libur ${formatDateLabel(date)}`}
                disabled={disabled}
                onClick={() => onChange(toggleHoliday(value, date))}
                className="rounded-full p-0.5 hover:bg-rose-100"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <p className="text-sm text-slate-600">
        {dates.length} hari kalender − {holidayCount} libur ={" "}
        <span className="font-semibold text-slate-900">
          {effectiveDays} hari efektif
        </span>
      </p>

      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
}
