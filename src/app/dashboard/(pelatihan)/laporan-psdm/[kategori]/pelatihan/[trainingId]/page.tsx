import { LaporanPerPelatihan } from "@/features/laporan-psdm/components/LaporanPerPelatihan";
import { sectionFromSlug } from "@/features/laporan-psdm/model/sectionRoute";

interface LaporanPerPelatihanPageProps {
  params: Promise<{ kategori: string; trainingId: string }>;
}

export default async function LaporanPerPelatihanPage({
  params,
}: LaporanPerPelatihanPageProps) {
  const { kategori, trainingId } = await params;

  return <LaporanPerPelatihan trainingId={trainingId} section={sectionFromSlug(kategori)} />;
}
