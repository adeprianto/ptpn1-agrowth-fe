import { FileQuestion, LayoutDashboard } from "lucide-react";
import { PageMessage } from "@/components/shared/PageMessage";
import { ButtonLink } from "@/components/ui";

/**
 * URL yang tidak cocok dengan route mana pun (di mana saja, termasuk di bawah
 * /dashboard). Dirender di root layout tanpa sidebar, jadi cukup kartu di
 * tengah layar.
 */
export default function NotFound() {
  return (
    <main className="flex min-h-full items-center justify-center p-4">
      <PageMessage
        icon={FileQuestion}
        className="w-full"
        title="Halaman tidak ditemukan"
        description="Alamat yang Anda buka tidak ada atau sudah dipindah. Periksa kembali alamatnya, atau kembali ke Dashboard."
        actions={
          <ButtonLink href="/dashboard" icon={LayoutDashboard}>
            Kembali ke Dashboard
          </ButtonLink>
        }
      />
    </main>
  );
}
