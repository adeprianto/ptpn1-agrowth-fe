import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";
import { KompetensiForm } from "@/features/kompetensi/components/KompetensiForm";

export default function TambahKompetensiPage() {
  return (
    <KhususHeadOffice modul="Master Kompetensi">
      <KompetensiForm />
    </KhususHeadOffice>
  );
}
