"use client";

import { X } from "lucide-react";
import { Button, SearchableSelect, Select, type SelectOption } from "@/components/ui";
import type { EntityOptionItem } from "../../data/onboardingDummyApi";

interface LocationPickerProps {
  id: string;
  /** Nama aksesibel lengkap, mis. "Lokasi awal OJT, Siti Rahmawati" */
  label: string;
  entityId: string;
  operationalId: string;
  entities: EntityOptionItem[];
  options: SelectOption[];
  onChange: (entityId: string, operationalId: string) => void;
  onOperationalChange: (operationalId: string) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
}

/**
 * Pilih unit (dicari) + komoditas kalau unitnya punya lebih dari satu.
 * Tombol X mengosongkan lokasi.
 */
export function LocationPicker({
  id,
  label,
  entityId,
  operationalId,
  entities,
  options,
  onChange,
  onOperationalChange,
  placeholder = "Pilih unit",
  disabled,
  invalid,
}: LocationPickerProps) {
  const entity = entities.find((e) => String(e.id) === entityId);

  function pick(value: string) {
    const picked = entities.find((e) => String(e.id) === value);
    onChange(value, picked?.operationals[0] ? String(picked.operationals[0].id) : "");
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex gap-1.5">
        <div className="min-w-0 flex-1">
          <SearchableSelect
            id={id}
            value={entityId}
            onChange={(value) => (value ? pick(value) : onChange("", ""))}
            options={options}
            placeholder={placeholder}
            searchPlaceholder="Cari nama unit..."
            disabled={disabled}
            invalid={invalid}
          />
        </div>
        {/* tempat tombol tetap dipesan supaya kolom tidak bergeser saat terisi */}
        <div className="w-10 shrink-0">
          {entityId && !disabled && (
            <Button
              variant="ghost"
              icon={X}
              className="w-10 px-0"
              onClick={() => onChange("", "")}
              aria-label={`Kosongkan ${label}`}
              title="Kosongkan"
            />
          )}
        </div>
      </div>
      {entity && entity.operationals.length > 1 && (
        <div className="pr-11.5">
          <Select
            aria-label={`Komoditas ${label}`}
            value={operationalId}
            onChange={(e) => onOperationalChange(e.target.value)}
            disabled={disabled}
            options={entity.operationals.map((o) => ({ value: String(o.id), label: o.commodity }))}
          />
        </div>
      )}
    </div>
  );
}
