import { KompetensiDetailView } from "@/features/kompetensi/components/KompetensiDetailView";

interface DetailKompetensiPageProps {
  params: Promise<{ id: string }>;
}

export default async function DetailKompetensiPage({ params }: DetailKompetensiPageProps) {
  const { id } = await params;

  return <KompetensiDetailView kompetensiId={id} />;
}
