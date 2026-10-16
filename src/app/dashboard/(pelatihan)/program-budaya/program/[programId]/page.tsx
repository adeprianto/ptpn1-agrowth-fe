import { KegiatanBudayaList } from "@/features/program-budaya/components/KegiatanBudayaList";

interface KegiatanProgramBudayaPageProps {
  params: Promise<{ programId: string }>;
}

export default async function KegiatanProgramBudayaPage({ params }: KegiatanProgramBudayaPageProps) {
  const { programId } = await params;

  return <KegiatanBudayaList programId={programId} />;
}
