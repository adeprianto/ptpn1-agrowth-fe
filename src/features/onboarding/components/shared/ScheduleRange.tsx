import { formatDate } from "../../utils/phase";

interface ScheduleRangeProps {
  start: string | null;
  end: string | null;
}

/**
 * Rentang jadwal ("5 Jan 2026 – 27 Feb 2026") yang boleh turun baris di
 * antara dua tanggal, bukan di tengah tanggal. Untuk tempat sempit seperti
 * kartu tahap dan kolom label kalender di ponsel.
 */
export function ScheduleRange({ start, end }: ScheduleRangeProps) {
  if (!start && !end) return <>Belum dijadwalkan</>;
  return (
    <>
      <span className="whitespace-nowrap">{formatDate(start)}</span> –{" "}
      <span className="whitespace-nowrap">{formatDate(end)}</span>
    </>
  );
}
