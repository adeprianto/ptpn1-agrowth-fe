import { PlacementSheetPage } from "@/features/onboarding/components/lokasi/PlacementSheetPage";
import { parseBatchId } from "@/features/onboarding/routes";
import { SCHEDULED_PHASES } from "@/features/onboarding/utils/phase";
import type { ScheduledPhase } from "@/features/onboarding/types/onboarding";

interface LokasiPageProps {
  searchParams: Promise<{ batch_id?: string; tahap?: string }>;
}

export default async function IsiLokasiPage({ searchParams }: LokasiPageProps) {
  const { batch_id, tahap } = await searchParams;
  const phase = (SCHEDULED_PHASES as string[]).includes(tahap ?? "") ? (tahap as ScheduledPhase) : null;
  return <PlacementSheetPage initialBatchId={parseBatchId(batch_id)} initialPhase={phase} />;
}
