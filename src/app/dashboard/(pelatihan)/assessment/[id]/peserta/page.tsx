import { PesertaEditor } from "@/features/assessment/components/PesertaEditor";

interface PesertaAssessmentPageProps {
  params: Promise<{ id: string }>;
}

export default async function PesertaAssessmentPage({ params }: PesertaAssessmentPageProps) {
  const { id } = await params;

  return <PesertaEditor kegiatanId={id} />;
}
