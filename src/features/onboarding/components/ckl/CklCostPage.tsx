"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BedDouble, Bus, CircleEllipsis, Presentation, Wallet, type LucideIcon } from "lucide-react";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { Card, CardHeader, useToast } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormValues } from "@/hooks/useFormValues";
import { formatRupiah } from "@/lib/format";
import { ApiError } from "@/lib/http-client";
import { getBatchCklCost, saveBatchCklCost } from "../../data/onboardingDummyApi";
import { useBatchSelection } from "../../hooks/useBatchSelection";
import { ONBOARDING_CRUMBS, onboardingRoutes } from "../../routes";
import type { CklCostTotals } from "../../types/onboarding";
import { sumCklTotals } from "../../utils/cklCost";
import { CklCostEditor } from "./CklCostEditor";
import {
  EMPTY_CKL_FORM,
  cklFormToActivities,
  mapCklApiErrors,
  scrollToFirstFieldError,
  toCklForm,
  toCklPayload,
  validateCklForm,
  type CklCostErrors,
} from "./cklCostForm";

const CATEGORY_TILES: { key: keyof CklCostTotals; label: string; icon: LucideIcon }[] = [
  { key: "transport", label: "Transportasi peserta", icon: Bus },
  { key: "lodging", label: "Penginapan peserta", icon: BedDouble },
  { key: "activity", label: "Biaya kegiatan", icon: Presentation },
  { key: "other", label: "Biaya lain-lain", icon: CircleEllipsis },
];

function TotalsPanel({ totals, participants }: { totals: CklCostTotals; participants: number }) {
  return (
    <Card>
      <CardHeader title="Rekap biaya" description="Ikut berubah saat isian di bawah diubah, sebelum disimpan." />
      {/*
        Susunan mengikuti lebar kartu, bukan layar: total di atas rincian saat
        sempit (laptop 1024px dengan sidebar), berdampingan saat kartu ≥42rem.
      */}
      <div className="@container mt-4">
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:items-center">
          <div className="rounded-xl bg-primary-50 px-4 py-3">
            <p className="flex items-center gap-1.5 text-sm text-primary-800">
              <Wallet aria-hidden className="h-4 w-4" />
              Total biaya CKL
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{formatRupiah(totals.grand_total)}</p>
            {participants > 0 && totals.grand_total > 0 && (
              <p className="text-sm text-primary-800">
                ± {formatRupiah(Math.round(totals.grand_total / participants))} per CKP ({participants} CKP)
              </p>
            )}
          </div>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 @md:grid-cols-2">
            {CATEGORY_TILES.map(({ key, label, icon: Icon }) => (
              <div key={key} className="min-w-0">
                <dt className="flex items-center gap-1.5 text-sm text-slate-500">
                  <Icon aria-hidden className="h-4 w-4 shrink-0" />
                  {label}
                </dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">{formatRupiah(totals[key])}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Card>
  );
}

interface CklCostPageProps {
  /** `?batch_id=` dari URL */
  initialBatchId: number | null;
}

/**
 * Halaman biaya CKL satu batch: rekap di atas, isian lokasi & biaya dua
 * kegiatan di bawah. Satu-satunya tempat mengisi biaya CKL.
 */
export function CklCostPage({ initialBatchId }: CklCostPageProps) {
  const router = useRouter();
  const toast = useToast();
  const { batch, batchId, batchesError } = useBatchSelection(initialBatchId);

  const query = useAsyncData(async () => (await getBatchCklCost(batchId as number)).data, {
    deps: [batchId],
    enabled: batchId !== null,
  });
  const [values, setValues, dirty] = useFormValues(query.data, toCklForm, EMPTY_CKL_FORM);
  const [errors, setErrors] = useState<CklCostErrors>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const totals = sumCklTotals(cklFormToActivities(values));
  const backHref = onboardingRoutes.hub(batchId);

  async function save() {
    const local = validateCklForm(values);
    setErrors(local);
    setFormError(null);
    if (Object.keys(local).length > 0) {
      scrollToFirstFieldError();
      return;
    }

    setSaving(true);
    try {
      await saveBatchCklCost(batchId as number, toCklPayload(values));
      toast.success("Biaya CKL berhasil disimpan");
      router.push(backHref);
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) {
        setErrors(mapCklApiErrors(caught.errors, values));
        scrollToFirstFieldError();
      } else {
        setFormError(caught instanceof Error ? caught.message : "Biaya CKL gagal disimpan");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[...ONBOARDING_CRUMBS, { label: "Biaya CKL" }]}
      title="Biaya CKL"
      description={
        batch
          ? `${batch.name} · lokasi dan biaya Corporate Knowledge Learning untuk seluruh CKP di batch ini`
          : "Lokasi dan biaya Corporate Knowledge Learning per batch"
      }
      backHref={backHref}
      loading={!query.data && !query.error && !batchesError}
      loadingLabel="Memuat biaya CKL..."
      error={formError ?? batchesError ?? query.error}
      saving={saving}
      submitLabel="Simpan biaya CKL"
      onSubmit={save}
    >
      <TotalsPanel totals={totals} participants={batch?.participants_count ?? 0} />
      <CklCostEditor
        value={values}
        onChange={(next) => {
          setValues(next);
          if (Object.keys(errors).length > 0) setErrors(validateCklForm(next));
        }}
        errors={errors}
        disabled={saving}
      />
    </FormPageLayout>
  );
}
