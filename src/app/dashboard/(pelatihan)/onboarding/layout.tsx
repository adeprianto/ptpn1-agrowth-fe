import type { ReactNode } from "react";
import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";

// semua halaman onboarding: hanya akun Head Office dan admin (backend juga menolak lewat head.office)
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return <KhususHeadOffice modul="Onboarding">{children}</KhususHeadOffice>;
}
