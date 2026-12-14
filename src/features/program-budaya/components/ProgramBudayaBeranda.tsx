"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { canManageHeadOffice } from "@/types/auth";
import { KONSOLIDASI_BUDAYA_PATH } from "../model/budaya";
import { ProgramBudayaHub } from "./ProgramBudayaHub";

/** Menu Program Budaya: Head Office diarahkan ke konsolidasi, akun lain melihat daftar program. */
export function ProgramBudayaBeranda() {
  const keKonsolidasi = canManageHeadOffice(useAuth().user);
  const router = useRouter();

  useEffect(() => {
    if (keKonsolidasi) router.replace(KONSOLIDASI_BUDAYA_PATH);
  }, [keKonsolidasi, router]);

  if (keKonsolidasi) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  return <ProgramBudayaHub />;
}
