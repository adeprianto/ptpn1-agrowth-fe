"use client";

import { Field, SearchableSelect } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { getEntityOptions } from "@/features/organisasi/api/entityOptions";
import { ENTITY_TIPE_LABEL } from "@/features/organisasi/model/entity";

interface EntityPelaporFieldProps {
  /** Id entity; "" = entity akun sendiri */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  hint?: string;
}

/**
 * Pilihan Entity Pelapor (pemilik laporan / angkatan). Hanya admin yang
 * memilih; untuk akun lain tidak tampil karena backend mengunci pemiliknya
 * ke entity akun (PLAN-BATASAN-LAPORAN-PERENTITY K4, P2).
 */
export function EntityPelaporField({ value, onChange, disabled, error, hint }: EntityPelaporFieldProps) {
  const { user } = useAuth();
  const entities = useAsyncData(getEntityOptions, { enabled: user.isAdmin });

  if (!user.isAdmin) return null;

  return (
    <Field
      label="Entity Pelapor"
      error={error ?? entities.error ?? undefined}
      hint={hint ?? "Pemilik data: hanya admin dan entity ini yang bisa melihatnya."}
    >
      <SearchableSelect
        value={value}
        selectedLabel={entities.data?.find((entity) => entity.id === value)?.nama ?? null}
        disabled={disabled || entities.loading}
        placeholder={entities.loading ? "Memuat entity..." : `${user.officeName} (entity akun)`}
        searchPlaceholder="Cari Head Office, Regional, atau Unit..."
        emptyMessage="Entity tidak ditemukan"
        options={[
          { value: "", label: `${user.officeName} (entity akun)` },
          ...(entities.data ?? []).map((entity) => ({
            value: entity.id,
            label: `${entity.nama} (${ENTITY_TIPE_LABEL[entity.tipe]})`,
          })),
        ]}
        onChange={onChange}
      />
    </Field>
  );
}
