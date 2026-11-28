"use client";

import { MapPin, Plus, X } from "lucide-react";
import { Button, Card, CardHeader, CurrencyInput, Field, Input } from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import { CKL_ACTIVITY_LABELS, CKL_FIXED_COSTS } from "../../utils/cklCost";
import {
  cklFormToActivities,
  nextOtherKey,
  type CklActivityForm,
  type CklCostErrors,
  type CklCostForm,
  type CklFixedField,
} from "./cklCostForm";

interface ActivityPanelProps {
  value: CklActivityForm;
  subtotal: number;
  errors: CklCostErrors;
  disabled?: boolean;
  onChange: (next: CklActivityForm) => void;
}

function ActivityPanel({ value, subtotal, errors, disabled, onChange }: ActivityPanelProps) {
  const id = value.activity;
  const err = (key: string) => errors[`${id}.${key}`];

  function set<K extends keyof CklActivityForm>(key: K, v: CklActivityForm[K]) {
    onChange({ ...value, [key]: v });
  }

  function setOther(key: number, patch: Partial<{ name: string; amount: string }>) {
    set(
      "other_costs",
      value.other_costs.map((c) => (c.key === key ? { ...c, ...patch } : c)),
    );
  }

  return (
    // `relative`: legend & label sr-only di dalamnya berposisi absolute; tanpa induk berposisi,
    // letaknya dihitung terhadap halaman (bukan area scroll utama) dan memunculkan scrollbar kedua
    <fieldset className="relative space-y-4 rounded-xl bg-slate-50 p-4">
      <legend className="sr-only">{CKL_ACTIVITY_LABELS[id]}</legend>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold text-slate-900">{CKL_ACTIVITY_LABELS[id]}</p>
        <p className="text-sm text-slate-500">
          Subtotal <span className="font-semibold tabular-nums text-slate-900">{formatRupiah(subtotal)}</span>
        </p>
      </div>

      <Field label="Lokasi" htmlFor={`${id}-location`} error={err("location")}>
        <div className="relative">
          <MapPin aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            id={`${id}-location`}
            value={value.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="Cth. Rindam Jaya, Jakarta Timur"
            className="pl-9"
            disabled={disabled}
            invalid={Boolean(err("location"))}
          />
        </div>
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {CKL_FIXED_COSTS.map(({ field, label }) => (
          <Field key={field} label={label} htmlFor={`${id}-${field}`} error={err(field)}>
            <CurrencyInput
              id={`${id}-${field}`}
              value={value[field as CklFixedField]}
              onValueChange={(digits) => set(field as CklFixedField, digits)}
              placeholder="0"
              disabled={disabled}
              invalid={Boolean(err(field))}
            />
          </Field>
        ))}
      </div>

      <div>
        <p className="text-sm font-medium text-slate-700">Biaya lain-lain</p>
        {value.other_costs.length === 0 ? (
          <p className="mt-1 text-sm text-slate-500">Belum ada biaya lain-lain.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {value.other_costs.map((c, i) => (
              <li key={c.key} className="grid grid-cols-[1fr_auto] items-start gap-2 sm:grid-cols-[1fr_12rem_auto]">
                <Field
                  label={`Nama biaya lain-lain ${i + 1}`}
                  htmlFor={`${id}-other-${c.key}-name`}
                  error={err(`other.${c.key}.name`)}
                  className="[&>label]:sr-only"
                >
                  <Input
                    id={`${id}-other-${c.key}-name`}
                    value={c.name}
                    onChange={(e) => setOther(c.key, { name: e.target.value })}
                    placeholder="Cth. Seragam & atribut"
                    disabled={disabled}
                    invalid={Boolean(err(`other.${c.key}.name`))}
                  />
                </Field>
                <Field
                  label={`Nominal biaya lain-lain ${i + 1}`}
                  htmlFor={`${id}-other-${c.key}-amount`}
                  error={err(`other.${c.key}.amount`)}
                  className="order-3 col-span-1 [&>label]:sr-only sm:order-none"
                >
                  <CurrencyInput
                    id={`${id}-other-${c.key}-amount`}
                    value={c.amount}
                    onValueChange={(digits) => setOther(c.key, { amount: digits })}
                    placeholder="0"
                    disabled={disabled}
                    invalid={Boolean(err(`other.${c.key}.amount`))}
                  />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  icon={X}
                  aria-label={`Hapus biaya lain-lain ${c.name || i + 1}`}
                  disabled={disabled}
                  onClick={() => set("other_costs", value.other_costs.filter((x) => x.key !== c.key))}
                />
              </li>
            ))}
          </ul>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          icon={Plus}
          className="mt-2"
          disabled={disabled}
          onClick={() => set("other_costs", [...value.other_costs, { key: nextOtherKey(), name: "", amount: "" }])}
        >
          Tambah biaya lain-lain
        </Button>
      </div>
    </fieldset>
  );
}

interface CklCostEditorProps {
  value: CklCostForm;
  onChange: (next: CklCostForm) => void;
  errors: CklCostErrors;
  disabled?: boolean;
}

const SECTIONS = [
  { title: "Corporate Knowledge Learning (CKL)", fieldLearning: false },
  { title: "Field Learning", fieldLearning: true },
];

/**
 * Isian lokasi dan biaya kegiatan onboarding: dua kegiatan CKL lalu Field
 * Learning. Semua nominal adalah total untuk seluruh peserta batch, bukan
 * biaya per orang.
 */
export function CklCostEditor({
  value,
  onChange,
  errors,
  disabled,
}: CklCostEditorProps) {
  const activities = cklFormToActivities(value);

  return (
    <>
      {SECTIONS.map((section) => (
        <Card key={section.title}>
          <CardHeader
            title={section.title}
            description="Isi total biaya untuk seluruh CKP di batch ini, bukan per orang. Kosongkan yang belum diketahui."
          />
          <div className="mt-4 space-y-4">
            {value.map((activity, i) =>
              (activity.activity === "field_learning") === section.fieldLearning ? (
                <ActivityPanel
                  key={activity.activity}
                  value={activity}
                  subtotal={activities[i].total}
                  errors={errors}
                  disabled={disabled}
                  onChange={(next) => onChange(value.map((a, j) => (j === i ? next : a)))}
                />
              ) : null,
            )}
          </div>
        </Card>
      ))}
    </>
  );
}
