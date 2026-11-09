import { MasterJabatanForm } from "@/features/organisasi/components/jabatan/MasterJabatanForm";

interface EditJabatanPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditJabatanPage({ params }: EditJabatanPageProps) {
  const { id } = await params;

  return <MasterJabatanForm mode="edit" jabatanId={id} />;
}
