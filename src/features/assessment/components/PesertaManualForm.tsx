"use client";

import { useState } from "react";
import { Info, UserPlus } from "lucide-react";
import { Alert, Button, Field, Input, SearchableSelect, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getEmployeeList } from "@/features/pegawai/api/pegawai";
import { getEntityOptions } from "@/features/organisasi/api/entityOptions";
import { ENTITY_TIPE_LABEL } from "@/features/organisasi/model/entity";
import {
  barisDariPegawai,
  barisManual,
  ISIAN_MANUAL_KOSONG,
  LEVEL_BOD_OPTIONS,
  type BarisPeserta,
  type IsianManual,
} from "../model/assessment";

interface PesertaManualFormProps {
  /** Baris yang diubah; null = tambah peserta baru */
  baris: BarisPeserta | null;
  /** Seluruh baris di daftar, untuk mencegah NIK SAP / karyawan kembar */
  semuaBaris: BarisPeserta[];
  /** Peserta baru atau hasil ubahan; `pesan` muncul sebagai toast */
  onSave: (baris: BarisPeserta, pesan: string) => void;
  /** Tombol Batal; tidak ditampilkan kalau kosong (mis. di tab Tambah Manual) */
  onCancel?: () => void;
  disabled?: boolean;
  /** Prefix id isian, supaya form di tab dan di modal tidak bentrok */
  idPrefix?: string;
}

function toIsian(baris: BarisPeserta | null): IsianManual {
  if (!baris) return ISIAN_MANUAL_KOSONG;
  return {
    nik: baris.nik ?? "",
    nama: baris.nama,
    jabatan: baris.jabatan ?? "",
    levelBod: baris.levelBod === null ? "" : String(baris.levelBod),
    entityId: baris.entityId ?? "",
    entityNama: baris.entityNama ?? "",
  };
}

/**
 * Isian peserta yang belum ada di data karyawan. Kalau NIK SAP yang diisi
 * ternyata ada di data karyawan, peserta ditambahkan sebagai karyawan itu
 * (terdaftar), bukan sebagai isian manual. Mode tambah mengosongkan isian
 * setelah peserta ditambahkan, jadi bisa langsung mengisi peserta berikutnya.
 */
export function PesertaManualForm({
  baris,
  semuaBaris,
  onSave,
  onCancel,
  disabled = false,
  idPrefix = "manual",
}: PesertaManualFormProps) {
  const isEdit = baris !== null;
  const entityOptions = useAsyncData(getEntityOptions);
  const [isian, setIsian] = useState<IsianManual>(() => toIsian(baris));
  const [errors, setErrors] = useState<Partial<Record<keyof IsianManual, string>>>({});
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const terkunci = disabled || checking;

  function set<K extends keyof IsianManual>(key: K, value: IsianManual[K]) {
    setIsian((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function selesai(hasil: BarisPeserta, pesan: string) {
    onSave(hasil, pesan);
    if (!isEdit) setIsian(ISIAN_MANUAL_KOSONG);
  }

  async function handleSave() {
    setError(null);
    const nik = isian.nik.trim();
    const nama = isian.nama.trim();
    const lainnya = semuaBaris.filter((item) => item.key !== baris?.key);

    if (nik && lainnya.some((item) => item.nik === nik)) {
      setErrors({ nik: "NIK SAP ini sudah ada di daftar peserta." });
      return;
    }

    if (nik) {
      setChecking(true);
      try {
        const { rows } = await getEmployeeList({ niks: [nik], perPage: 1 });
        const pegawai = rows.find((row) => row.nik === nik);
        if (pegawai) {
          if (lainnya.some((item) => item.pegawaiId === pegawai.id)) {
            setErrors({ nik: `${pegawai.nama} sudah ada di daftar peserta.` });
            return;
          }
          const terdaftar = barisDariPegawai(pegawai);
          selesai(
            baris ? { ...terdaftar, key: baris.key, id: baris.id, biayaAssessment: baris.biayaAssessment } : terdaftar,
            `NIK SAP ${nik} ada di data karyawan, ditambahkan sebagai ${pegawai.nama}.`,
          );
          return;
        }
      } catch (caught) {
        setError(`Gagal memeriksa NIK SAP: ${(caught as Error).message}`);
        return;
      } finally {
        setChecking(false);
      }
    }

    if (!nama) {
      setErrors({ nama: "Nama peserta wajib diisi." });
      return;
    }

    const manual = barisManual(isian);
    selesai(
      baris ? { ...manual, key: baris.key, id: baris.id, biayaAssessment: baris.biayaAssessment } : manual,
      isEdit ? `Data ${nama} diperbarui.` : `${nama} ditambahkan sebagai peserta belum terdaftar.`,
    );
  }

  return (
    // div, bukan form: komponen ini dipasang di dalam form halaman, dan form
    // bersarang tidak sah di HTML. Enter di isian ditangani manual.
    <div
      className="space-y-4"
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          event.stopPropagation();
          void handleSave();
        }
      }}
    >
      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p>
          Untuk peserta yang belum ada di data karyawan. Hanya nama yang wajib. Kalau NIK SAP diisi
          dan ternyata ada di data karyawan, peserta otomatis ditambahkan sebagai karyawan itu.
        </p>
      </div>

      {error && (
        <Alert tone="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="NIK SAP" htmlFor={`${idPrefix}-nik`} error={errors.nik}>
          <Input
            id={`${idPrefix}-nik`}
            value={isian.nik}
            inputMode="numeric"
            invalid={Boolean(errors.nik)}
            disabled={terkunci}
            placeholder="Opsional"
            onChange={(event) => set("nik", event.target.value)}
          />
        </Field>

        <Field label="Nama" htmlFor={`${idPrefix}-nama`} required error={errors.nama}>
          <Input
            id={`${idPrefix}-nama`}
            value={isian.nama}
            invalid={Boolean(errors.nama)}
            disabled={terkunci}
            placeholder="Nama lengkap peserta"
            onChange={(event) => set("nama", event.target.value)}
          />
        </Field>

        <Field label="Jabatan" htmlFor={`${idPrefix}-jabatan`} className="sm:col-span-2">
          <Input
            id={`${idPrefix}-jabatan`}
            value={isian.jabatan}
            disabled={terkunci}
            placeholder="Opsional"
            onChange={(event) => set("jabatan", event.target.value)}
          />
        </Field>

        <Field label="Level BOD" htmlFor={`${idPrefix}-level`}>
          <Select
            id={`${idPrefix}-level`}
            value={isian.levelBod}
            disabled={terkunci}
            placeholder="Tidak diketahui"
            options={LEVEL_BOD_OPTIONS}
            onChange={(event) => set("levelBod", event.target.value)}
          />
        </Field>

        <Field label="Entity" error={entityOptions.error ?? undefined}>
          <SearchableSelect
            value={isian.entityId}
            selectedLabel={isian.entityNama || null}
            disabled={terkunci || entityOptions.loading}
            placeholder={entityOptions.loading ? "Memuat entity..." : "Tidak diketahui"}
            searchPlaceholder="Cari Head Office, Regional, atau Unit..."
            emptyMessage="Entity tidak ditemukan"
            options={[
              { value: "", label: "Tidak diketahui" },
              ...(entityOptions.data ?? []).map((entity) => ({
                value: entity.id,
                label: `${entity.nama} (${ENTITY_TIPE_LABEL[entity.tipe]})`,
              })),
            ]}
            onChange={(value) =>
              setIsian((prev) => ({
                ...prev,
                entityId: value,
                entityNama: entityOptions.data?.find((entity) => entity.id === value)?.nama ?? "",
              }))
            }
          />
        </Field>
      </div>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="secondary" disabled={checking} onClick={onCancel}>
            Batal
          </Button>
        )}
        <Button icon={isEdit ? undefined : UserPlus} loading={checking} disabled={disabled} onClick={handleSave}>
          {isEdit ? "Simpan" : "Tambahkan ke Daftar Peserta"}
        </Button>
      </div>
    </div>
  );
}
