import { useState } from "react";
import { Field, Input, Select } from "@/components/ui";

export const PERIOD_LABEL = {
  today: "Hari ini",
  yesterday: "Kemarin",
  last7: "7 hari terakhir",
  last30: "30 hari terakhir",
  this_month: "Bulan ini",
  last_month: "Bulan lalu",
  all: "Semua waktu",
  custom: "Rentang kustom",
} as const;

export type Period = keyof typeof PERIOD_LABEL;

export interface PeriodValue {
  period: Period;
  from: string;
  to: string;
}

const PERIOD_OPTIONS = Object.entries(PERIOD_LABEL).map(([value, label]) => ({
  value,
  label,
}));

export const toLocalIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function periodRange(value: PeriodValue): {
  dateFrom?: string;
  dateTo?: string;
} {
  const now = new Date();
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const day = (offset: number) => toLocalIsoDate(new Date(y, m, d + offset));

  switch (value.period) {
    case "today":
      return { dateFrom: day(0), dateTo: day(0) };
    case "yesterday":
      return { dateFrom: day(-1), dateTo: day(-1) };
    case "last7":
      return { dateFrom: day(-6), dateTo: day(0) };
    case "last30":
      return { dateFrom: day(-29), dateTo: day(0) };
    case "this_month":
      return { dateFrom: toLocalIsoDate(new Date(y, m, 1)), dateTo: day(0) };
    case "last_month":
      return {
        dateFrom: toLocalIsoDate(new Date(y, m - 1, 1)),
        dateTo: toLocalIsoDate(new Date(y, m, 0)),
      };
    case "custom":
      return {
        dateFrom: value.from || undefined,
        dateTo: value.to || undefined,
      };
    case "all":
      return {};
  }
}

export function usePeriodFilter(initial: Period = "last7") {
  const [value, setValue] = useState<PeriodValue>({
    period: initial,
    from: "",
    to: "",
  });

  return {
    value,
    setValue,
    label: PERIOD_LABEL[value.period],
    ...periodRange(value),
  };
}

interface PeriodFilterProps {
  id: string;
  value: PeriodValue;
  onChange: (value: PeriodValue) => void;
}

export function PeriodFilter({ id, value, onChange }: PeriodFilterProps) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <Field label="Periode" htmlFor={id}>
        <Select
          id={id}
          value={value.period}
          options={PERIOD_OPTIONS}
          onChange={(e) =>
            onChange({ ...value, period: e.target.value as Period })
          }
        />
      </Field>
      {value.period === "custom" && (
        <>
          <Field label="Dari tanggal" htmlFor={`${id}-from`}>
            <Input
              id={`${id}-from`}
              type="date"
              value={value.from}
              max={value.to || undefined}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
            />
          </Field>
          <Field label="Sampai tanggal" htmlFor={`${id}-to`}>
            <Input
              id={`${id}-to`}
              type="date"
              value={value.to}
              min={value.from || undefined}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
            />
          </Field>
        </>
      )}
    </div>
  );
}
