import AngkatanPldpForm from "@/features/pldp/components/AngkatanPldpForm";

interface TambahAngkatanPldpPageProps {
  /** `?program=3` dari tab di halaman daftar: program itu langsung terpilih */
  searchParams: Promise<{ program?: string }>;
}

export default async function TambahAngkatanPldpPage({ searchParams }: TambahAngkatanPldpPageProps) {
  const { program } = await searchParams;

  return <AngkatanPldpForm programIdAwal={program} />;
}
