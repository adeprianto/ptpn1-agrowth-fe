import { AngkatanPldpDetail } from "@/features/pldp/components/AngkatanPldpDetail";

interface DetailAngkatanPldpPageProps {
  params: Promise<{ id: string }>;
}

export default async function DetailAngkatanPldpPage({ params }: DetailAngkatanPldpPageProps) {
  const { id } = await params;

  return <AngkatanPldpDetail angkatanId={id} />;
}
