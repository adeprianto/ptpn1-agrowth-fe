interface DashboardHeadingProps {
  systemName: string;
  description: string;
  /** Konteks singkat di atas judul, mis. "PTPN 1 · Dashboard Eksekutif" */
  eyebrow?: string;
  /** Chip info singkat di bawah deskripsi, mis. tahun anggaran */
  chips?: string[];
}

/**
 * Baris judul halaman dashboard: judul, satu kalimat ringkasan, dan chip
 * cakupan data (tahun anggaran, entitas, metrik).
 *
 * Sengaja tanpa banner: di halaman kerja yang dibuka tiap hari, yang perlu
 * cepat terbaca adalah angkanya. Judul cukup memberi tahu ini halaman apa.
 */
export function DashboardHeading({
  systemName,
  description,
  eyebrow,
  chips = [],
}: DashboardHeadingProps) {
  return (
    <header className="flex flex-col gap-3 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-sm text-slate-500">{eyebrow}</p>}
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {systemName}
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">{description}</p>
      </div>

      {chips.length > 0 && (
        <ul className="flex shrink-0 flex-wrap gap-2" aria-label="Cakupan data">
          {chips.map((chip) => (
            <li
              key={chip}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600"
            >
              {chip}
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
