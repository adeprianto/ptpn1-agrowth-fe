import { OnboardingHub } from "@/features/onboarding/components/hub/OnboardingHub";
import { parseBatchId } from "@/features/onboarding/routes";

interface OnboardingPageProps {
  searchParams: Promise<{ batch_id?: string }>;
}

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const { batch_id } = await searchParams;
  return <OnboardingHub initialBatchId={parseBatchId(batch_id)} />;
}
