import { CkpForm } from "@/features/onboarding/components/peserta/CkpForm";

export default async function EditCkpPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CkpForm initialBatchId={null} participantId={Number(id)} />;
}
