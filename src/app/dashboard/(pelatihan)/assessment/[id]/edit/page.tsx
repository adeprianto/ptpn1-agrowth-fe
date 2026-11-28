import { AssessmentForm } from "@/features/assessment/components/AssessmentForm";

interface UbahAssessmentPageProps {
  params: Promise<{ id: string }>;
}

export default async function UbahAssessmentPage({ params }: UbahAssessmentPageProps) {
  const { id } = await params;

  return <AssessmentForm kegiatanId={id} />;
}
