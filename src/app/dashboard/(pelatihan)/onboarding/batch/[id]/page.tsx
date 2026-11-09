import { BatchForm } from "@/features/onboarding/components/batch/BatchForm";

/** `id` = "baru" untuk membuat batch baru. */
export default async function KelolaBatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const batchId = Number(id);
  return <BatchForm batchId={id === "baru" || !Number.isInteger(batchId) ? null : batchId} />;
}
