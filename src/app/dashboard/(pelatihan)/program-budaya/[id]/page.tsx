import { KegiatanBudayaDetail } from "@/features/program-budaya/components/KegiatanBudayaDetail";

interface DetailKegiatanBudayaPageProps {
  params: Promise<{ id: string }>;
}

export default async function DetailKegiatanBudayaPage({ params }: DetailKegiatanBudayaPageProps) {
  const { id } = await params;

  return <KegiatanBudayaDetail kegiatanId={id} />;
}
