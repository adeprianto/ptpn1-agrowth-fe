import { DetailPesertaBelumTerdaftar } from "@/features/peserta-belum-terdaftar/components/DetailPesertaBelumTerdaftar";

export default async function PesertaBelumTerdaftarDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DetailPesertaBelumTerdaftar id={id} />;
}
