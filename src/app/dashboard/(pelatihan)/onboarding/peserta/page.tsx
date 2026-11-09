import { CkpList } from "@/features/onboarding/components/peserta/CkpList";
import { parseBatchId } from "@/features/onboarding/routes";

interface CkpListPageProps {
  searchParams: Promise<{ batch_id?: string }>;
}

export default async function CkpListPage({ searchParams }: CkpListPageProps) {
  const { batch_id } = await searchParams;
  return <CkpList initialBatchId={parseBatchId(batch_id)} />;
}
