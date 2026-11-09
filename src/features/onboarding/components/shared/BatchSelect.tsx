import { Select } from "@/components/ui";
import type { BatchListItem } from "../../types/onboarding";

interface BatchSelectProps {
  batches: BatchListItem[];
  value: number | null;
  onChange: (id: number) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Dropdown pilih batch; dipakai di header hub, daftar CKP, dan progress. */
export function BatchSelect({
  batches,
  value,
  onChange,
  disabled,
  id = "batch-select",
  className = "sm:w-64",
}: BatchSelectProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="sr-only">
        Pilih batch
      </label>
      <Select
        id={id}
        value={value ?? ""}
        disabled={disabled || batches.length === 0}
        onChange={(e) => onChange(Number(e.target.value))}
        placeholder={batches.length === 0 ? "Memuat batch..." : undefined}
        options={batches.map((b) => ({
          value: String(b.id),
          label: `${b.name}${b.status.value === "draft" ? " (Draft)" : ""}`,
        }))}
      />
    </div>
  );
}
