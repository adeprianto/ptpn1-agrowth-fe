import { Suspense } from "react";
import { SystemLogPage } from "@/features/log-system/SystemLogPage";

// Suspense wajib karena SystemLogPage memakai useSearchParams (tab di URL)
export default function Page() {
  return (
    <Suspense>
      <SystemLogPage />
    </Suspense>
  );
}
