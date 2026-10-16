import KegiatanBudayaForm from "@/features/program-budaya/components/KegiatanBudayaForm";

interface TambahKegiatanBudayaPageProps {
  /** Program yang dipilih di halaman hub: langsung terpilih di form */
  params: Promise<{ programId: string }>;
}

export default async function TambahKegiatanBudayaPage({ params }: TambahKegiatanBudayaPageProps) {
  const { programId } = await params;

  return <KegiatanBudayaForm programId={programId} />;
}
