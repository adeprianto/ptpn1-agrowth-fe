import { LaporanDetail } from "@/features/laporan-psdm/components/LaporanDetail";
import { sectionFromSlug } from "@/features/laporan-psdm/model/sectionRoute";

interface DetailLaporanPsdmPageProps {
  params: Promise<{ kategori: string; id: string }>;
}

export default async function DetailLaporanPsdmPage({ params }: DetailLaporanPsdmPageProps) {
  const { kategori, id } = await params;

  return <LaporanDetail laporanId={id} section={sectionFromSlug(kategori)} />;
}
