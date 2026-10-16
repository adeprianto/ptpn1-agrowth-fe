import LaporanPsdmForm from "@/features/laporan-psdm/components/LaporanPsdmForm";
import { sectionFromSlug } from "@/features/laporan-psdm/model/sectionRoute";

interface TambahLaporanPsdmPageProps {
  params: Promise<{ kategori: string; trainingId: string }>;
}

export default async function TambahLaporanPsdmPage({
  params,
}: TambahLaporanPsdmPageProps) {
  const { kategori, trainingId } = await params;

  return <LaporanPsdmForm trainingId={trainingId} section={sectionFromSlug(kategori)} />;
}
