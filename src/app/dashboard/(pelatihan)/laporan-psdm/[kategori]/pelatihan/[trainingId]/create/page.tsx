import { notFound } from "next/navigation";
import LaporanPsdmForm from "@/features/laporan-psdm/components/LaporanPsdmForm";
import { sectionFromSlug } from "@/features/laporan-psdm/model/sectionRoute";

interface TambahLaporanPsdmPageProps {
  params: Promise<{ kategori: string; trainingId: string }>;
}

export default async function TambahLaporanPsdmPage({
  params,
}: TambahLaporanPsdmPageProps) {
  const { kategori, trainingId } = await params;
  const section = sectionFromSlug(kategori);

  // Financing laporan diambil dari halaman, jadi laporan baru hanya bisa dibuat
  // dari halaman financing, bukan dari halaman Semua Financing.
  if (!section.kategoriRkap) notFound();

  return <LaporanPsdmForm trainingId={trainingId} section={section} />;
}
