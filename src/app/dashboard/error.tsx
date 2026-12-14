"use client"; // error boundary wajib client component

import { useEffect } from "react";
import { AlertTriangle, LayoutDashboard, RotateCcw } from "lucide-react";
import { PageMessage } from "@/components/shared/PageMessage";
import { Button, ButtonLink } from "@/components/ui";
import { reportClientError } from "@/lib/report-client-error";

/**
 * Error tak terduga saat menampilkan halaman dashboard (mis. data berbentuk
 * aneh). Sidebar dan header tetap tampil karena boundary ini ada di bawah
 * layout dashboard. Pesan error mentah tidak ditampilkan; cukup kodenya.
 */
export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // tetap terbaca di konsol saat debug
    console.error(error);
    reportClientError(error);
  }, [error]);

  return (
    <PageMessage
      icon={AlertTriangle}
      tone="rose"
      className="mt-6"
      title="Terjadi kendala saat menampilkan halaman"
      description="Halaman ini tidak bisa ditampilkan. Coba muat ulang; kalau masih terjadi, hubungi admin dan sebutkan kode di bawah."
      actions={
        <>
          <Button icon={RotateCcw} onClick={() => retry()}>
            Coba lagi
          </Button>
          <ButtonLink href="/dashboard" variant="outline" icon={LayoutDashboard}>
            Kembali ke Dashboard
          </ButtonLink>
        </>
      }
      footnote={error.digest ? `Kode referensi: ${error.digest}` : undefined}
    />
  );
}
