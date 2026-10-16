import KegiatanBudayaForm from "@/features/program-budaya/components/KegiatanBudayaForm";

interface UbahKegiatanBudayaPageProps {
  params: Promise<{ id: string }>;
}

export default async function UbahKegiatanBudayaPage({ params }: UbahKegiatanBudayaPageProps) {
  const { id } = await params;

  return <KegiatanBudayaForm kegiatanId={id} />;
}
