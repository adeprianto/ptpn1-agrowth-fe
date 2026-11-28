import { AssessmentDetail } from "@/features/assessment/components/AssessmentDetail";

interface DetailAssessmentPageProps {
  params: Promise<{ id: string }>;
}

export default async function DetailAssessmentPage({ params }: DetailAssessmentPageProps) {
  const { id } = await params;

  return <AssessmentDetail kegiatanId={id} />;
}
