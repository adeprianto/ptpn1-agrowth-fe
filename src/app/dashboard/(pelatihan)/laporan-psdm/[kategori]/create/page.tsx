import { notFound } from "next/navigation";
import LaporanPsdmForm from "@/features/laporan-psdm/components/LaporanPsdmForm";
import { sectionFromSlug } from "@/features/laporan-psdm/model/sectionRoute";

interface TambahLaporanPageProps {
  params: Promise<{ kategori: string }>;
}

/** Tambah laporan dari halaman financing; program dipilih di dalam form. */
export default async function TambahLaporanPage({ params }: TambahLaporanPageProps) {
  const { kategori } = await params;
  const section = sectionFromSlug(kategori);

  // Financing laporan diambil dari halaman, jadi halaman Semua Financing
  // tidak bisa menambah laporan.
  if (!section.kategoriRkap) notFound();

  return <LaporanPsdmForm section={section} />;
}
