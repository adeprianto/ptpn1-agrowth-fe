import AngkatanPldpForm from "@/features/pldp/components/AngkatanPldpForm";

interface UbahAngkatanPldpPageProps {
  params: Promise<{ id: string }>;
}

export default async function UbahAngkatanPldpPage({ params }: UbahAngkatanPldpPageProps) {
  const { id } = await params;

  return <AngkatanPldpForm angkatanId={id} />;
}
