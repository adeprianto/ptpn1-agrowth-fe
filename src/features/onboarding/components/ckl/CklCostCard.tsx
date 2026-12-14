"use client";

import { useState } from "react";
import { ChevronDown, MapPin, Wallet } from "lucide-react";
import { cn } from "cn";
import { Button, ButtonLink, Card, CardHeader, Skeleton } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatRupiah } from "@/lib/format";
import { getBatchCklCost } from "../../api/onboardingApi";
import { onboardingRoutes } from "../../routes";
import { hasAnyCklCost } from "../../utils/cklCost";
import { CklCostBreakdown } from "./CklCostBreakdown";

interface CklCostCardProps {
  batchId: number;
  /** Jumlah CKP di batch, untuk rata-rata per CKP */
  participants: number;
}

/**
 * Ringkasan biaya onboarding (CKL + Field Learning) satu batch di halaman Onboarding: total dulu, rincian
 * per kegiatan dan jenis biaya bisa dibuka.
 */
export function CklCostCard({ batchId, participants }: CklCostCardProps) {
  const [open, setOpen] = useState(false);
  const query = useAsyncData(async (signal) => (await getBatchCklCost(batchId, signal)).data, { deps: [batchId] });
  const cost = query.data;

  return (
    <Card>
      <CardHeader
        title="Biaya Onboarding"
        description="CKL (Bela Negara & Holding, Sub Holding) dan Field Learning · total untuk seluruh CKP di batch ini"
        action={
          <ButtonLink href={onboardingRoutes.biayaCkl(batchId)} variant="outline" size="sm" icon={Wallet}>
            Kelola biaya onboarding
          </ButtonLink>
        }
      />

      {!cost ? (
        query.error ? (
          <p className="mt-4 text-sm text-rose-700">{query.error}</p>
        ) : (
          <Skeleton className="mt-4 h-24 rounded-xl" />
        )
      ) : (
        <>
          {/* susunan sama dengan rekap di halaman Biaya Onboarding: total menonjol, kegiatan sebagai daftar tanpa bingkai */}
          <div className="@container mt-4">
            <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:items-center">
              <div className="rounded-xl bg-primary-50 px-4 py-3">
                <p className="text-sm text-primary-800">Total biaya onboarding</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {hasAnyCklCost(cost.activities) ? formatRupiah(cost.totals.grand_total) : "Belum diisi"}
                </p>
                {participants > 0 && cost.totals.grand_total > 0 && (
                  <p className="text-sm text-primary-800">
                    ± {formatRupiah(Math.round(cost.totals.grand_total / participants))} per CKP
                  </p>
                )}
              </div>
              <ul className="divide-y divide-slate-100">
                {cost.activities.map((a) => (
                  <li key={a.activity} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800">{a.label}</p>
                      <p className="mt-0.5 flex items-start gap-1 text-sm text-slate-500">
                        <MapPin aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {a.location ?? "Lokasi belum diisi"}
                      </p>
                    </div>
                    <p className="shrink-0 text-base font-semibold tabular-nums text-slate-900">
                      {formatRupiah(a.total)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
            {open ? "Sembunyikan rincian biaya" : "Lihat rincian biaya"}
          </Button>

          {open && (
            <div className="mt-3">
              <CklCostBreakdown activities={cost.activities} totals={cost.totals} />
            </div>
          )}
        </>
      )}
    </Card>
  );
}
