import { CkpDetail } from "@/features/onboarding/components/peserta/CkpDetail";

export default async function CkpDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CkpDetail id={Number(id)} />;
}
