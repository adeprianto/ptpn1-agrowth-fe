"use client";

import { useRouter } from "next/navigation";
import { CalendarCheck2, CircleDashed, FileClock, Trash2 } from "lucide-react";
import { cn } from "cn";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { TABLE_HEAD_CLASS } from "@/components/shared/data-table";
import { Badge, Button, Card, CardHeader, Field, Input, SegmentedControl } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { useFormSubmit, type FieldErrors } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { requireText } from "@/lib/validation";
import { createBatch, deleteBatch, getBatch, updateBatch } from "../../api/onboardingApi";
import { ONBOARDING_CRUMBS, onboardingRoutes } from "../../routes";
import type { BatchDetail, BatchPayload, BatchStatus, BatchPhase } from "../../types/onboarding";
import { durationDays, formatDateRange, getBatchRange, getCalendarYear, PHASE_LABELS, BATCH_PHASES } from "../../utils/phase";

type DateKey = `${BatchPhase}_${"start" | "end"}`;

/** Isian datar supaya error per tanggal bisa menempel di selnya sendiri. */
type BatchFormValues = { name: string; status: BatchStatus } & Record<DateKey, string>;

const dateKey = (phase: BatchPhase, edge: "start" | "end") => `${phase}_${edge}` as DateKey;

const EMPTY_FORM = {
  name: "",
  status: "draft",
  ...Object.fromEntries(BATCH_PHASES.flatMap((p) => [[dateKey(p, "start"), ""], [dateKey(p, "end"), ""]])),
} as BatchFormValues;

/** Error 422 backend `phases.{tahap}.{start|end}_date` → key isian datar. */
const FIELD_MAP = Object.fromEntries(
  BATCH_PHASES.flatMap((p) => [
    [`phases.${p}.start_date`, dateKey(p, "start")],
    [`phases.${p}.end_date`, dateKey(p, "end")],
  ]),
) as Record<string, keyof BatchFormValues>;

function toFormValues(batch: BatchDetail): BatchFormValues {
  const values = { ...EMPTY_FORM, name: batch.name, status: batch.status.value };
  for (const ph of batch.phases) {
    values[dateKey(ph.phase, "start")] = ph.start_date ?? "";
    values[dateKey(ph.phase, "end")] = ph.end_date ?? "";
  }
  return values;
}

function toPayload(v: BatchFormValues): BatchPayload {
  return {
    name: v.name.trim(),
    status: v.status,
    phases: BATCH_PHASES.map((phase) => ({
      phase,
      start_date: v[dateKey(phase, "start")] || null,
      end_date: v[dateKey(phase, "end")] || null,
    })),
  };
}

function validate(v: BatchFormValues): FieldErrors<BatchFormValues> {
  const errors: FieldErrors<BatchFormValues> = { name: requireText(v.name, "Nama batch") };
  for (const phase of BATCH_PHASES) {
    const start = v[dateKey(phase, "start")];
    const end = v[dateKey(phase, "end")];
    if (v.status !== "draft") {
      if (!start) errors[dateKey(phase, "start")] = "Wajib diisi sebelum batch berjalan";
      if (!end) errors[dateKey(phase, "end")] = "Wajib diisi sebelum batch berjalan";
    }
    if (start && end && end < start) errors[dateKey(phase, "end")] = "Tidak boleh sebelum tanggal mulai";
  }
  return errors;
}

const STATUS_OPTIONS = [
  { value: "draft" as const, label: "Draft", icon: CircleDashed },
  { value: "berjalan" as const, label: "Berjalan", icon: FileClock },
  { value: "selesai" as const, label: "Selesai", icon: CalendarCheck2 },
];

interface BatchFormProps {
  /** null = batch baru */
  batchId: number | null;
}

/** Kelola batch: nama, status, dan jadwal tiap tahap (CKL + empat tahap CKP, berlaku untuk semua CKP di batch). */
export function BatchForm({ batchId }: BatchFormProps) {
  const router = useRouter();
  const isEdit = batchId !== null;

  const detail = useAsyncData(async (signal) => (await getBatch(batchId as number, signal)).data, {
    deps: [batchId],
    enabled: isEdit,
  });
  const [values, setValues, dirty] = useFormValues(detail.data, toFormValues, EMPTY_FORM);

  const { submit, saving, errors, formError } = useFormSubmit<BatchFormValues>({
    fieldMap: FIELD_MAP,
    validate,
    successMessage: (form) => (isEdit ? `Batch "${form.name}" berhasil disimpan` : `Batch "${form.name}" berhasil dibuat`),
    errorMessage: "Batch gagal disimpan",
    onSubmit: async (form) => {
      const res = isEdit ? await updateBatch(batchId, toPayload(form)) : await createBatch(toPayload(form));
      router.push(onboardingRoutes.hub(res.data.id));
    },
  });

  const hapus = useDeleteConfirm<BatchDetail>({
    onDelete: async (batch) => {
      await deleteBatch(batch.id);
    },
    // batch yang dipilih di hub sudah tidak ada; hub memilih batch berjalan/terbaru
    onSuccess: () => router.push(onboardingRoutes.hub()),
    successMessage: (batch) => `Batch "${batch.name}" berhasil dihapus`,
    errorMessage: () => "Batch gagal dihapus",
  });
  const participantCount = detail.data?.participants_count ?? 0;

  function setField<K extends keyof BatchFormValues>(key: K, value: BatchFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const phases = BATCH_PHASES.map((phase) => ({
    phase,
    start_date: values[dateKey(phase, "start")] || null,
    end_date: values[dateKey(phase, "end")] || null,
  }));
  const range = getBatchRange(phases);
  const calendarYear = getCalendarYear(phases);
  const backHref = onboardingRoutes.hub(batchId);

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[...ONBOARDING_CRUMBS, { label: isEdit ? "Kelola batch" : "Batch baru" }]}
      title={isEdit ? "Kelola batch" : "Batch baru"}
      description="Jadwal tahap menempel ke batch, jadi berlaku sama untuk semua CKP di dalamnya."
      backHref={backHref}
      loading={isEdit && !detail.data && !detail.error}
      loadingLabel="Memuat data batch..."
      error={formError ?? detail.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan batch" : "Buat batch"}
      onSubmit={() => submit(values)}
    >
      <Card>
        <CardHeader title="Informasi batch" />
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field label="Nama batch" required htmlFor="name" error={errors.name} hint="Format: CKP [tahun mulai]-[tahun selesai] Batch [nomor]">
            <Input id="name" value={values.name} onChange={(e) => setField("name", e.target.value)} invalid={Boolean(errors.name)} />
          </Field>
          <Field
            label="Status"
            required
            hint={values.status === "draft" ? "Draft boleh belum lengkap jadwalnya." : "Semua tahap wajib punya tanggal."}
          >
            <SegmentedControl columns={3} value={values.status} onChange={(s) => setField("status", s)} options={STATUS_OPTIONS} />
          </Field>
        </div>
      </Card>

      <Card padding="none">
        <div className="p-4 sm:p-5">
          <CardHeader
            title="Jadwal tahap"
            description={range.start_date ? `Rentang batch ${formatDateRange(range.start_date, range.end_date)}` : "Isi tanggal mulai dan selesai tiap tahap"}
            action={calendarYear && <Badge tone="slate">Tahun kalender {calendarYear}</Badge>}
          />
        </div>
        {/* relative: label sr-only (position absolute) di sel tanggal ikut terpotong area
            gulir tabel; tanpa ini label lolos keluar dan memunculkan scrollbar kedua */}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-170 text-sm">
            <thead className={TABLE_HEAD_CLASS}>
              <tr>
                <th className="px-5 py-2.5 text-left text-xs font-medium">Tahap</th>
                <th className="px-5 py-2.5 text-left text-xs font-medium">Tanggal mulai</th>
                <th className="px-5 py-2.5 text-left text-xs font-medium">Tanggal selesai</th>
                <th className="px-5 py-2.5 text-right text-xs font-medium">Durasi</th>
              </tr>
            </thead>
            <tbody>
              {BATCH_PHASES.map((phase) => {
                const start = dateKey(phase, "start");
                const end = dateKey(phase, "end");
                const days = durationDays(values[start] || null, values[end] || null);
                return (
                  <tr key={phase} className="border-b border-slate-100 align-top last:border-0">
                    <td className="px-5 py-3">
                      <p className="pt-2.5 font-medium text-slate-800">{PHASE_LABELS[phase]}</p>
                      {phase === "corporate_knowledge_learning" && (
                        <p className="mt-0.5 text-xs text-slate-500">Diikuti semua CKP, tidak dicatat per CKP</p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <Field label={`Mulai ${PHASE_LABELS[phase]}`} error={errors[start]} className="[&>label]:sr-only">
                        <Input
                          type="date"
                          value={values[start]}
                          onChange={(e) => setField(start, e.target.value)}
                          invalid={Boolean(errors[start])}
                        />
                      </Field>
                    </td>
                    <td className="px-5 py-3">
                      <Field label={`Selesai ${PHASE_LABELS[phase]}`} error={errors[end]} className="[&>label]:sr-only">
                        <Input
                          type="date"
                          value={values[end]}
                          min={values[start] || undefined}
                          onChange={(e) => setField(end, e.target.value)}
                          invalid={Boolean(errors[end])}
                        />
                      </Field>
                    </td>
                    <td className={cn("px-5 py-3 pt-5.5 text-right tabular-nums", days ? "text-slate-800" : "text-slate-500")}>
                      {days ? `${days} hari` : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {isEdit && detail.data && (
        <Card>
          <CardHeader
            title="Hapus batch"
            description={
              participantCount > 0
                ? `Batch ini masih berisi ${participantCount} CKP. Pindahkan CKP ke batch lain atau hapus CKP-nya dulu.`
                : "Batch ini belum punya CKP. Jadwal tahap dan biaya onboarding-nya ikut terhapus."
            }
            action={
              <Button
                variant="outline"
                icon={Trash2}
                disabled={participantCount > 0}
                title={participantCount > 0 ? "Batch masih berisi CKP" : undefined}
                onClick={() => detail.data && hapus.ask(detail.data)}
              >
                Hapus batch
              </Button>
            }
          />
        </Card>
      )}

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus ${hapus.target?.name ?? "batch"}?`}
        description="Batch beserta jadwal tahap dan biaya onboarding-nya dihapus permanen."
        confirmLabel="Hapus batch"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </FormPageLayout>
  );
}
