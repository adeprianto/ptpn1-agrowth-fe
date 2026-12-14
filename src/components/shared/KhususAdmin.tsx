import { useAuth } from "@/hooks/useAuth";
import { ReactNode } from "react";
import { Alert, ButtonLink } from "../ui";

export function KhususAdmin({
  modul,
  children,
}: {
  modul: string;
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (!user.isAdmin) {
    return (
      <Alert tone="warning" title="Khusus Admin">
        Halaman {modul} hanya dapat dibuka admin.{" "}
        <ButtonLink href="/dashboard" variant="ghost" size="sm">
          Kembali ke Dashboard
        </ButtonLink>
      </Alert>
    );
  }

  return children;
}
