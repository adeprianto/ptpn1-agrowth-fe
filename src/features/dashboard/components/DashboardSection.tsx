import type { ReactNode } from "react";

interface DashboardSectionProps {
  /** Label kecil di atas judul, mis. "Overview" */
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
}

export function DashboardSection({
  eyebrow,
  title,
  description,
  children,
}: DashboardSectionProps) {
  return (
    <section className="space-y-4">
      <div>
        {/* konteks bagian, dibaca sebagai keterangan kecil, bukan label berteriak */}
        <p className="text-sm text-slate-500">{eyebrow}</p>
        <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-0.5 text-sm text-slate-600">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}
