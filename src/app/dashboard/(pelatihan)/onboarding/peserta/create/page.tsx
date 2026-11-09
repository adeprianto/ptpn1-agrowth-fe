import { CkpForm } from "@/features/onboarding/components/peserta/CkpForm";
import { parseBatchId } from "@/features/onboarding/routes";

interface TambahCkpPageProps {
  searchParams: Promise<{ batch_id?: string }>;
}

export default async function TambahCkpPage({ searchParams }: TambahCkpPageProps) {
  const { batch_id } = await searchParams;
  return <CkpForm initialBatchId={parseBatchId(batch_id)} />;
}
