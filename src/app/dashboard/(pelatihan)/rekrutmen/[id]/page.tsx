import { RekrutmenDetail } from "@/features/rekrutmen/components/RekrutmenDetail";

interface DetailRekrutmenPageProps {
  params: Promise<{ id: string }>;
}

export default async function DetailRekrutmenPage({ params }: DetailRekrutmenPageProps) {
  const { id } = await params;

  return <RekrutmenDetail programId={id} />;
}
