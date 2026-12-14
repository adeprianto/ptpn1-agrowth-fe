"use client";

import type { ReactNode } from "react";
import { Alert, ButtonLink } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { canManageHeadOffice } from "@/types/auth";

/**
 * Pembatas modul yang hanya untuk akun Head Office dan admin. Menu
 * sidebarnya sudah disembunyikan; ini menjaga kalau URL dibuka langsung.
 */
export function KhususHeadOffice({
  modul,
  children,
}: {
  modul: string;
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (!canManageHeadOffice(user)) {
    return (
      <Alert tone="warning" title="Khusus Head Office">
        Pencatatan {modul} hanya dapat dibuka akun Head Office.{" "}
        <ButtonLink href="/dashboard" variant="ghost" size="sm">
          Kembali ke Dashboard
        </ButtonLink>
      </Alert>
    );
  }

  return children;
}
