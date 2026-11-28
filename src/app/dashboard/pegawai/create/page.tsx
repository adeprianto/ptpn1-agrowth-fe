import { TambahPegawaiForm } from "@/features/pegawai/components/TambahPegawaiForm";

interface TambahPegawaiPageProps {
  /** `peserta` = id peserta belum terdaftar yang didaftarkan sebagai pegawai */
  searchParams: Promise<{ peserta?: string }>;
}

export default async function TambahPegawaiPage({ searchParams }: TambahPegawaiPageProps) {
  const { peserta } = await searchParams;
  return <TambahPegawaiForm key={peserta ?? "baru"} pesertaId={peserta ?? null} />;
}
