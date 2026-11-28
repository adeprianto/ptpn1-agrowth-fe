"use client";

import type { ReactNode } from "react";
import { KhususHeadOffice as KhususHeadOfficeShared } from "@/components/shared/KhususHeadOffice";

/** Modul Assessment hanya untuk akun Head Office (dan nanti akun full access). */
export function KhususHeadOffice({ children }: { children: ReactNode }) {
  return <KhususHeadOfficeShared modul="Assessment">{children}</KhususHeadOfficeShared>;
}
