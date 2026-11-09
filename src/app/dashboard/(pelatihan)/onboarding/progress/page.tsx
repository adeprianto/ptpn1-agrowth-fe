import { ProgressOnboarding } from "@/features/onboarding/components/progress/ProgressOnboarding";
import { parseBatchId } from "@/features/onboarding/routes";

interface ProgressPageProps {
  searchParams: Promise<{ batch_id?: string }>;
}

export default async function ProgressOnboardingPage({ searchParams }: ProgressPageProps) {
  const { batch_id } = await searchParams;
  return <ProgressOnboarding initialBatchId={parseBatchId(batch_id)} />;
}
