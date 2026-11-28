"use client";

import { Building2, Landmark, Network } from "lucide-react";
import {
  Field,
  SearchableSelect,
  SegmentedControl,
  Select,
  StaticValue,
  type SegmentedOption,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getPositionTitle } from "@/features/organisasi/api/positionTitle";
import { searchJabatan } from "../api/pegawai";
import {
  headOfficeOf,
  levelTersedia,
  resolveEntityId,
  type LevelPenempatan,
  type PegawaiFormPilihan,
  type PenempatanJabatanValue,
} from "../model/pegawaiForm";

const LEVEL_OPTIONS: SegmentedOption<LevelPenempatan>[] = [
  { value: "HO", label: "Head Office", icon: Landmark },
  { value: "Regional", label: "Regional", icon: Network },
  { value: "Unit", label: "Unit", icon: Building2 },
];

/** Pesan error per isian, dari form induknya (validasi lokal maupun 422). */
export type PenempatanJabatanErrors = Partial<
  Record<"levelPenempatan" | "regionalId" | "unitId" | "entityOperationalId" | "jabatanId", string>
>;

interface PenempatanJabatanSectionProps {
  value: PenempatanJabatanValue;
  onChange: (value: PenempatanJabatanValue) => void;
  pilihan: PegawaiFormPilihan;
  errors?: PenempatanJabatanErrors;
  /** Teks di bawah isian jabatan, mis. jabatan asli dari laporan */
  jabatanHint?: string;
  disabled?: boolean;
}

/**
 * Penempatan pegawai (HO / Regional / Unit, beserta komoditasnya) dan
 * jabatannya dari master jabatan. Level BOD, Job Group, dan Job Function
 * mengikuti jabatan yang dipilih, jadi hanya ditampilkan.
 */
export function PenempatanJabatanSection({
  value,
  onChange,
  pilihan,
  errors = {},
  jabatanHint,
  disabled,
}: PenempatanJabatanSectionProps) {
  const { levelPenempatan, regionalId, unitId, entityOperationalId, jabatanId } = value;

  const levels = levelTersedia(pilihan);
  const regionals = pilihan.entities.filter((entity) => entity.type === "REGIONAL");
  const units = pilihan.entities.filter((entity) => entity.type === "UNIT" && entity.indukId === regionalId);
  // akun unit tidak melihat regionalnya, jadi unit dipilih tanpa menyaring regional
  const unitTanpaRegional = levelPenempatan === "Unit" && regionals.length === 0;
  const unitOptions = (unitTanpaRegional ? pilihan.entities.filter((e) => e.type === "UNIT") : units).map(
    (unit) => ({ value: unit.id, label: unit.nama }),
  );

  const entityId = resolveEntityId(value, pilihan);
  const entity = pilihan.entities.find((row) => row.id === entityId);
  const operasional = entity?.operasional ?? [];

  const jabatan = useAsyncData((signal) => getPositionTitle(jabatanId, signal), {
    deps: [jabatanId],
    enabled: Boolean(jabatanId),
  });
  const detailJabatan = jabatanId && jabatan.data?.id === jabatanId ? jabatan.data : null;

  /** Ganti entity; komoditas dipilihkan otomatis kalau entity-nya hanya punya satu. */
  function pilihEntity(next: Partial<PenempatanJabatanValue>) {
    const merged = { ...value, ...next };
    const target = pilihan.entities.find((row) => row.id === resolveEntityId(merged, pilihan));
    onChange({
      ...merged,
      entityOperationalId: target?.operasional.length === 1 ? target.operasional[0].value : "",
    });
  }

  const PLACEHOLDER_TURUNAN = "Pilih jabatan terlebih dahulu.";

  return (
    <div className="space-y-5">
      {levels.length > 1 && (
        <Field label="Level Penempatan" required error={errors.levelPenempatan}>
          <SegmentedControl
            options={LEVEL_OPTIONS.filter((option) => levels.includes(option.value))}
            columns={levels.length === 2 ? 2 : 3}
            value={levelPenempatan}
            onChange={(level) => pilihEntity({ levelPenempatan: level, regionalId: "", unitId: "" })}
          />
        </Field>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {levelPenempatan === "HO" && (
          <Field label="Penempatan" error={levels.length > 1 ? undefined : errors.levelPenempatan}>
            <StaticValue>{headOfficeOf(pilihan)?.nama ?? "-"}</StaticValue>
          </Field>
        )}

        {(levelPenempatan === "Regional" || levelPenempatan === "Unit") && !unitTanpaRegional && (
          <Field label="Regional" required htmlFor="pegawai-regional" error={errors.regionalId}>
            <Select
              id="pegawai-regional"
              value={regionalId}
              invalid={Boolean(errors.regionalId)}
              disabled={disabled}
              placeholder="Pilih regional..."
              options={regionals.map((row) => ({ value: row.id, label: row.nama }))}
              onChange={(event) => pilihEntity({ regionalId: event.target.value, unitId: "" })}
            />
          </Field>
        )}

        {levelPenempatan === "Unit" && (
          <Field
            label="Unit"
            required
            htmlFor="pegawai-unit"
            error={errors.unitId}
            hint={!regionalId && !unitTanpaRegional ? "Pilih regional dahulu" : undefined}
          >
            <SearchableSelect
              id="pegawai-unit"
              value={unitId}
              invalid={Boolean(errors.unitId)}
              disabled={disabled || (!regionalId && !unitTanpaRegional)}
              placeholder="Pilih unit..."
              searchPlaceholder="Cari nama unit..."
              options={unitOptions}
              onChange={(next) => pilihEntity({ unitId: next })}
            />
          </Field>
        )}

        {operasional.length > 1 && (
          <Field
            label="Komoditas"
            htmlFor="pegawai-operasional"
            error={errors.entityOperationalId}
            hint="Entity ini punya lebih dari satu komoditas"
          >
            <Select
              id="pegawai-operasional"
              value={entityOperationalId}
              disabled={disabled}
              placeholder="Pilih komoditas..."
              options={operasional}
              onChange={(event) => onChange({ ...value, entityOperationalId: event.target.value })}
            />
          </Field>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Field
          className="sm:col-span-3"
          label="Jabatan"
          required
          htmlFor="pegawai-jabatan"
          error={errors.jabatanId}
          hint={jabatanHint ?? "Ketik nama atau kode jabatan dari master jabatan."}
        >
          <SearchableSelect
            id="pegawai-jabatan"
            value={jabatanId}
            selectedLabel={value.jabatanLabel || null}
            invalid={Boolean(errors.jabatanId)}
            disabled={disabled}
            placeholder="Pilih jabatan..."
            searchPlaceholder="Mis. Manajer, Asisten Tanaman..."
            emptyMessage="Jabatan tidak ditemukan di master jabatan"
            loadOptions={searchJabatan}
            onChange={(next, option) =>
              onChange({ ...value, jabatanId: next, jabatanLabel: option?.label ?? "" })
            }
          />
        </Field>

        <Field label="Level BOD">
          <StaticValue placeholder={PLACEHOLDER_TURUNAN}>{detailJabatan && (detailJabatan.levelLabel ?? "-")}</StaticValue>
        </Field>
        <Field label="Job Group">
          <StaticValue placeholder={PLACEHOLDER_TURUNAN}>{detailJabatan && (detailJabatan.jobGroup?.nama ?? "-")}</StaticValue>
        </Field>
        <Field label="Job Function">
          <StaticValue placeholder={PLACEHOLDER_TURUNAN}>{detailJabatan && (detailJabatan.jobFunction?.nama ?? "-")}</StaticValue>
        </Field>
      </div>
    </div>
  );
}
