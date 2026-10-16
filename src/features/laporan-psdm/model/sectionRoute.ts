import { notFound } from "next/navigation";
import { laporanSectionFor, type LaporanSection } from "./section";

/**
 * Section untuk segmen URL `[kategori]` di halaman server; slug yang tidak
 * dikenal (termasuk link lama /laporan-psdm/{id}) berakhir di halaman 404.
 */
export function sectionFromSlug(slug: string): LaporanSection {
  const section = laporanSectionFor(slug);
  if (!section) notFound();
  return section;
}
