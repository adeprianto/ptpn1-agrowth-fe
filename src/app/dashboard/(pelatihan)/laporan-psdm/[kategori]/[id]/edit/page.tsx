import LaporanPsdmForm from "@/features/laporan-psdm/components/LaporanPsdmForm";
import { sectionFromSlug } from "@/features/laporan-psdm/model/sectionRoute";

interface UbahLaporanPsdmPageProps {
  params: Promise<{ kategori: string; id: string }>;
}

export default async function UbahLaporanPsdmPage({ params }: UbahLaporanPsdmPageProps) {
  const { kategori, id } = await params;

  return <LaporanPsdmForm laporanId={id} section={sectionFromSlug(kategori)} />;
}
