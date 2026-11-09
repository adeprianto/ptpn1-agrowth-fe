import { CklCostPage } from "@/features/onboarding/components/ckl/CklCostPage";
import { parseBatchId } from "@/features/onboarding/routes";

interface BiayaCklPageProps {
  searchParams: Promise<{ batch_id?: string }>;
}

export default async function BiayaCklPage({ searchParams }: BiayaCklPageProps) {
  const { batch_id } = await searchParams;
  return <CklCostPage initialBatchId={parseBatchId(batch_id)} />;
}
