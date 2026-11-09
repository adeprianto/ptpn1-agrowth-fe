import { FilePlus } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import type { LaporanSection } from "../model/section";

/**
 * Tombol "Tambah Laporan" di halaman financing PSDM Hub. Langsung membuka
 * form laporan dengan financing halaman ini; program pembelajarannya dipilih
 * di dalam form.
 */
export function TambahLaporanButton({ section }: { section: LaporanSection }) {
  return (
    <ButtonLink href={`${section.basePath}/create`} size="lg" icon={FilePlus}>
      Tambah Laporan
    </ButtonLink>
  );
}
