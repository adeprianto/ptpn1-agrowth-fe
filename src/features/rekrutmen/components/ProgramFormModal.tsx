"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  ModalActions,
  SearchableSelect,
  Select,
  StaticValue,
  Textarea,
  type SelectOption,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { numberBetween, requireSelection, requireText } from "@/lib/validation";
import { searchVendorOptions } from "@/features/penyelenggara-pelatihan/api/vendor";
import { createProgram, getOpsiProgram, updateProgram } from "../api/rekrutmen";
import {
  emptyProgramForm,
  toProgramFormValues,
  type ProgramFormValues,
  type ProgramRekrutmen,
} from "../model/rekrutmen";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  name: "nama",
  year: "tahun",
  description: "keterangan",
  field: "bidang",
  entity_id: "entitasId",
  vendor_id: "vendorId",
} as const;

/** Vendor boleh kosong: pilihan "Tanpa vendor" ditaruh paling atas daftar awal. */
async function vendorOptions(query: string, signal: AbortSignal): Promise<SelectOption[]> {
  const vendors = await searchVendorOptions(query, signal);
  return query ? vendors : [{ value: "", label: "Tanpa vendor" }, ...vendors];
}

interface ProgramFormModalProps {
  /** Program yang diubah; null = tambah program baru */
  program: ProgramRekrutmen | null;
  /** Tahun awal untuk program baru, mis. tahun yang sedang dipilih di daftar */
  tahunAwal: number;
  onClose: () => void;
  onSaved: (program: ProgramRekrutmen) => void;
}

/**
 * Tambah atau ubah program rekrutmen: nama, tahun, bidang, entitas tujuan,
 * vendor (opsional), dan keterangan. Tahapan seleksinya diisi di halaman
 * detail program.
 */
export function ProgramFormModal({ program, tahunAwal, onClose, onSaved }: ProgramFormModalProps) {
  const isEdit = program !== null;
  const [values, setValues] = useState<ProgramFormValues>(() =>
    program ? toProgramFormValues(program) : emptyProgramForm(tahunAwal),
  );

  const opsi = useAsyncData(getOpsiProgram);
  // program lama dibuat sebelum ada isian bidang & entitas
  const belumLengkap = isEdit && (!program.bidang || !program.entitasId);

  const { submit, saving, errors, formError } = useFormSubmit<ProgramFormValues>({
    fieldMap: FIELD_MAP,
    successMessage: (form) => `Program "${form.nama.trim()}" berhasil ${isEdit ? "disimpan" : "ditambahkan"}`,
    errorMessage: "Program gagal disimpan",
    validate: (form) => ({
      nama: requireText(form.nama, "Nama Program"),
      tahun: requireText(form.tahun, "Tahun") ?? numberBetween(form.tahun, "Tahun", 2000, 2100),
      bidang: requireSelection(form.bidang, "Bidang"),
      entitasId: requireSelection(form.entitasId, "Entitas Tujuan"),
    }),
    onSubmit: async (form) => {
      const saved = program ? await updateProgram(program.id, form) : await createProgram(form);
      onSaved(saved);
    },
  });

  function setField<K extends keyof ProgramFormValues>(key: K, value: ProgramFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      size="lg"
      title={isEdit ? "Ubah Program Rekrutmen" : "Tambah Program Rekrutmen"}
      description={
        isEdit ? undefined : "Setelah disimpan, Anda diarahkan ke halaman program untuk mengisi tahapannya."
      }
      footer={
        <ModalActions>
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button loading={saving} onClick={() => submit(values)}>
            {isEdit ? "Simpan Perubahan" : "Simpan & Isi Tahapan"}
          </Button>
        </ModalActions>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void submit(values);
        }}
      >
        {formError && <Alert tone="error">{formError}</Alert>}
        {opsi.error && <Alert tone="error">Gagal memuat pilihan bidang & entitas: {opsi.error}</Alert>}
        {belumLengkap && (
          <Alert tone="info">Program ini dibuat sebelum ada isian Bidang dan Entitas Tujuan. Lengkapi keduanya untuk menyimpan.</Alert>
        )}

        <Field
          label="Nama Program"
          htmlFor="program-nama"
          required
          error={errors.nama}
          hint="Nama tiap program harus berbeda."
        >
          <Input
            id="program-nama"
            value={values.nama}
            invalid={Boolean(errors.nama)}
            disabled={saving}
            maxLength={200}
            placeholder="Cth. Rekrutmen Management Trainee 2026"
            onChange={(event) => setField("nama", event.target.value)}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Tahun"
            htmlFor="program-tahun"
            required
            error={errors.tahun}
            hint="Dipakai untuk tahapan yang belum bertanggal."
          >
            <Input
              id="program-tahun"
              type="number"
              inputMode="numeric"
              min={2000}
              max={2100}
              value={values.tahun}
              invalid={Boolean(errors.tahun)}
              disabled={saving}
              onChange={(event) => setField("tahun", event.target.value)}
            />
          </Field>

          <Field label="Bidang" htmlFor="program-bidang" required error={errors.bidang}>
            <Select
              id="program-bidang"
              value={values.bidang}
              invalid={Boolean(errors.bidang)}
              disabled={saving || opsi.loading}
              placeholder={opsi.loading ? "Memuat bidang..." : "Pilih bidang"}
              options={opsi.data?.bidang ?? []}
              onChange={(event) => setField("bidang", event.target.value)}
            />
          </Field>

          <Field
            label="Entitas Tujuan"
            required
            error={errors.entitasId}
            hint="Entitas yang membutuhkan rekrutmen ini. Tidak mengubah pembebanan biaya."
          >
            <SearchableSelect
              value={values.entitasId}
              selectedLabel={values.entitasNama || null}
              invalid={Boolean(errors.entitasId)}
              disabled={saving || opsi.loading}
              placeholder={opsi.loading ? "Memuat entitas..." : "Pilih entitas..."}
              searchPlaceholder="Cari Head Office, Regional, atau Unit..."
              emptyMessage="Entitas tidak ditemukan"
              options={opsi.data?.entitas ?? []}
              onChange={(value, option) =>
                setValues((prev) => ({ ...prev, entitasId: value, entitasNama: option?.label ?? "" }))
              }
            />
          </Field>

          <Field label="Vendor" error={errors.vendorId} hint="Opsional. Biaya program dengan vendor LPP masuk realisasi RKAP LPP, selain itu Non-LPP.">
            <SearchableSelect
              value={values.vendorId}
              selectedLabel={values.vendorNama || null}
              invalid={Boolean(errors.vendorId)}
              disabled={saving}
              placeholder="Tanpa vendor"
              searchPlaceholder="Cari nama, kota, atau email vendor..."
              emptyMessage="Vendor tidak ditemukan"
              loadOptions={vendorOptions}
              onChange={(value, option) =>
                setValues((prev) => ({ ...prev, vendorId: value, vendorNama: value ? (option?.label ?? "") : "" }))
              }
            />
          </Field>

          <Field label="Pembebanan Biaya" hint="Seluruh biaya rekrutmen dibebankan ke Head Office.">
            <StaticValue>Head Office</StaticValue>
          </Field>
        </div>

        <Field label="Keterangan" htmlFor="program-keterangan" error={errors.keterangan}>
          <Textarea
            id="program-keterangan"
            rows={3}
            value={values.keterangan}
            invalid={Boolean(errors.keterangan)}
            disabled={saving}
            placeholder="Catatan singkat tentang program (opsional)"
            onChange={(event) => setField("keterangan", event.target.value)}
          />
        </Field>

        {/* supaya Enter di isian mana pun ikut menyimpan */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}