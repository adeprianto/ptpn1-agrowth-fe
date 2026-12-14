"use client";

import { ServerCrash, ShieldAlert } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  PeriodFilter,
  usePeriodFilter,
} from "@/components/shared/PeriodFilter";
import { TabBar, type TabItem } from "@/components/ui";
import { LogKeamananTab } from "@/features/log-keamanan/LogKeamananTab";
import { SystemLogTeknisTab } from "./SystemLogTeknisTab";
import { KhususAdmin } from "@/components/shared/KhususAdmin";

type SystemLogTab = "teknis" | "keamanan";

const TABS: TabItem<SystemLogTab>[] = [
  { value: "teknis", label: "Teknis", icon: ServerCrash },
  { value: "keamanan", label: "Keamanan", icon: ShieldAlert },
];

const tabFromUrl = (value: string | null): SystemLogTab =>
  value === "keamanan" ? "keamanan" : "teknis";

/**
 * System Log (baca saja, khusus Head Office): tab Teknis untuk error aplikasi,
 * tab Keamanan untuk login gagal, pemblokiran, dan akses ditolak.
 */
export function SystemLogPage() {
  return (
    <KhususAdmin modul="system log">
      <SystemLogIsi />
    </KhususAdmin>
  );
}

function SystemLogIsi() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = tabFromUrl(searchParams.get("tab"));
  const periode = usePeriodFilter("last7");

  // tab disimpan di URL supaya /dashboard/log-keamanan bisa diarahkan ke tab Keamanan
  const changeTab = (next: SystemLogTab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "teknis") params.delete("tab");
    else params.set("tab", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "System Log" },
        ]}
      />

      <PageHeader
        title="System Log"
        description="Kejadian teknis dan masalah aplikasi (error server, database, timeout, error frontend) serta kejadian keamanan. Apa yang dilakukan pengguna tercatat di Log Aktivitas."
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <PeriodFilter
          id="system-log-period"
          value={periode.value}
          onChange={periode.setValue}
        />
        <TabBar tabs={TABS} value={tab} onChange={changeTab} />
      </div>

      {tab === "teknis" ? (
        <SystemLogTeknisTab
          dateFrom={periode.dateFrom}
          dateTo={periode.dateTo}
          periodLabel={periode.label}
        />
      ) : (
        <LogKeamananTab dateFrom={periode.dateFrom} dateTo={periode.dateTo} />
      )}
    </div>
  );
}
