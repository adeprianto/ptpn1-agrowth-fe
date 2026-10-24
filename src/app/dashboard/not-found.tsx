import { FileQuestion, LayoutDashboard } from "lucide-react";
import { PageMessage } from "@/components/shared/PageMessage";
import { ButtonLink } from "@/components/ui";

/** Saat halaman dashboard memanggil `notFound()`; sidebar & header tetap tampil. */
export default function DashboardNotFound() {
  return (
    <PageMessage
      icon={FileQuestion}
      className="mt-6"
      title="Halaman tidak ditemukan"
      description="Halaman yang Anda buka tidak ada, sudah dipindah, atau datanya sudah dihapus."
      actions={
        <ButtonLink href="/dashboard" icon={LayoutDashboard}>
          Kembali ke Dashboard
        </ButtonLink>
      }
    />
  );
}
