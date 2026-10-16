import { KompetensiForm } from "@/features/kompetensi/components/KompetensiForm";

interface UbahKompetensiPageProps {
  params: Promise<{ id: string }>;
}

export default async function UbahKompetensiPage({ params }: UbahKompetensiPageProps) {
  const { id } = await params;

  return <KompetensiForm kompetensiId={id} />;
}
