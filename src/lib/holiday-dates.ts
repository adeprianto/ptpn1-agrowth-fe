/**
 * Helper tanggal libur untuk kegiatan bertanggal mulai-selesai (laporan PSDM
 * dan tahap-tahap PLDP). Semua tanggal berupa string "YYYY-MM-DD" dan dihitung
 * dalam UTC supaya tidak bergeser sehari karena zona waktu.
 */

const DAY_MS = 86_400_000;

function toUtc(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Semua tanggal dari start sampai end, kedua ujung ikut. Kosong kalau tidak valid. */
export function eachDateInRange(start: string, end: string): string[] {
  if (!start || !end) return [];

  const from = toUtc(start);
  const to = toUtc(end);
  if (Number.isNaN(from) || Number.isNaN(to) || to < from) return [];

  const dates: string[] = [];
  for (let ms = from; ms <= to; ms += DAY_MS) dates.push(fromUtc(ms));
  return dates;
}

/** Jumlah hari kalender, kedua ujung ikut: 16 s/d 18 Maret -> 3. Belum lengkap / terbalik -> 0. */
export function countDays(start: string | null, end: string | null): number {
  return start && end ? eachDateInRange(start, end).length : 0;
}

/** Jumlah libur yang jatuh di rentang start-end. */
export function countHolidaysWithin(holidays: string[], start: string, end: string): number {
  if (!start || !end) return 0;
  return holidays.filter((date) => date >= start && date <= end).length;
}

/** Hari kalender dikurangi libur di dalam rentangnya; 0 kalau rentangnya belum lengkap. */
export function effectiveDays(holidays: string[], start: string, end: string): number {
  const calendar = eachDateInRange(start, end).length;
  return calendar === 0 ? 0 : calendar - countHolidaysWithin(holidays, start, end);
}

/**
 * Buang tanggal libur yang tidak lagi berada di rentang mana pun (dipanggil
 * saat tanggal mulai/selesai berubah). Bisa diberi beberapa rentang sekaligus,
 * mis. ketiga tahap PLDP.
 */
export function pruneHolidays(holidays: string[], ...ranges: [string, string][]): string[] {
  const inRange = new Set(ranges.flatMap(([start, end]) => eachDateInRange(start, end)));
  return holidays.filter((date) => inRange.has(date));
}

export function toggleHoliday(holidays: string[], date: string): string[] {
  return holidays.includes(date)
    ? holidays.filter((d) => d !== date)
    : [...holidays, date].sort();
}

/** Contoh: "Sen, 5 Okt" */
export function formatDateLabel(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(toUtc(date)));
}

/** Contoh: "Oktober 2026" */
export function formatMonthLabel(date: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(toUtc(date)));
}

/** Sabtu atau Minggu — hanya untuk penanda warna, tidak otomatis jadi libur. */
export function isWeekend(date: string): boolean {
  const day = new Date(toUtc(date)).getUTCDay();
  return day === 0 || day === 6;
}

/* -------------------------------------------------------------------------- */
/* Kalender bulanan                                                            */
/* -------------------------------------------------------------------------- */

/** "2026-10-05" -> "2026-10" */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** Geser bulan "YYYY-MM" sebanyak `delta` bulan, mis. ("2026-12", 1) -> "2027-01". */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  return fromUtc(Date.UTC(y, m - 1 + delta, 1)).slice(0, 7);
}

/**
 * Isi kotak kalender satu bulan, minggu dimulai Senin. Kotak sebelum
 * tanggal 1 diisi null supaya tanggal jatuh di kolom hari yang benar.
 */
export function monthGrid(month: string): (string | null)[] {
  const [y, m] = month.split("-").map(Number);
  const first = Date.UTC(y, m - 1, 1);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  // getUTCDay: 0 = Minggu; digeser supaya 0 = Senin
  const leading = (new Date(first).getUTCDay() + 6) % 7;

  return [
    ...Array<null>(leading).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => fromUtc(first + index * DAY_MS)),
  ];
}
