import LaporanPsdmList from "@/features/laporan-psdm/components/LaporanPsdmList";
import { sectionFromSlug } from "@/features/laporan-psdm/model/sectionRoute";

interface LaporanPsdmKategoriPageProps {
  /** "semua" (konsolidasi) atau slug kategori, lihat KATEGORI_PSDM */
  params: Promise<{ kategori: string }>;
}

export default async function LaporanPsdmKategoriPage({ params }: LaporanPsdmKategoriPageProps) {
  const { kategori } = await params;

  return <LaporanPsdmList section={sectionFromSlug(kategori)} />;
}
