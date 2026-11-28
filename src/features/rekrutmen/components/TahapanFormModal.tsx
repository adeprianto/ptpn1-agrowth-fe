"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Alert, Button, CurrencyInput, Field, Input, Modal, ModalActions } from "@/components/ui";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { formatNumber } from "@/lib/format";
import { notBefore, requireText } from "@/lib/validation";
import { createTahapan, updateTahapan, type HasilTahapan } from "../api/rekrutmen";
import {
  emptyTahapanForm,
  toTahapanFormValues,
  type TahapanFormValues,
  type TahapanRekrutmen,
} from "../model/rekrutmen";

const FIELD_MAP = {
  name: "nama",
  start_date: "mulai",
  end_date: "selesai",
  participant_count: "peserta",
  cost: "biaya",
} as const;

interface TahapanFormModalProps {
  programId: string;
  /** Tahapan yang diubah; null = tambah tahapan baru (masuk paling akhir) */
  tahapan: TahapanRekrutmen | null;
  /** Tahapan tepat sebelumnya, untuk peringatan peserta yang bertambah */
  sebelumnya: TahapanRekrutmen | null;
  onClose: () => void;
  onSaved: (hasil: HasilTahapan) => void;
}

/**
 * Tambah atau ubah satu tahapan seleksi: nama, tanggal (boleh kosong dulu),
 * jumlah peserta, dan total biaya tahapan.
 */
export function TahapanFormModal({ programId, tahapan, sebelumnya, onClose, onSaved }: TahapanFormModalProps) {
  const isEdit = tahapan !== null;
  const [values, setValues] = useState<TahapanFormValues>(() =>
    tahapan ? toTahapanFormValues(tahapan) : emptyTahapanForm,
  );

  const { submit, saving, errors, formError } = useFormSubmit<TahapanFormValues>({
    fieldMap: FIELD_MAP,
    successMessage: (form) => `Tahapan "${form.nama.trim()}" berhasil ${isEdit ? "disimpan" : "ditambahkan"}`,
    errorMessage: "Tahapan gagal disimpan",
    validate: (form) => ({
      nama: requireText(form.nama, "Nama Tahapan"),
      // tanggal boleh kosong dua-duanya, tetapi tidak boleh terisi sebelah
      mulai: form.selesai && !form.mulai ? "Tanggal Mulai wajib diisi bila Tanggal Selesai diisi" : undefined,
      selesai:
        (form.mulai && !form.selesai ? "Tanggal Selesai wajib diisi bila Tanggal Mulai diisi" : undefined) ??
        notBefore(form.selesai, "Tanggal Selesai", form.mulai, "Tanggal Mulai"),
      peserta: requireText(form.peserta, "Jumlah Peserta"),
    }),
    onSubmit: async (form) => {
      const hasil = tahapan
        ? await updateTahapan(programId, tahapan.id, form)
        : await createTahapan(programId, form);
      onSaved(hasil);
    },
  });

  function setField<K extends keyof TahapanFormValues>(key: K, value: TahapanFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const peserta = values.peserta === "" ? null : Number(values.peserta);
  const melebihi = sebelumnya !== null && peserta !== null && peserta > sebelumnya.peserta;

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      size="lg"
      title={isEdit ? "Ubah Tahapan" : "Tambah Tahapan"}
      description={
        isEdit ? `Tahap ke-${tahapan.urutan}` : "Tahapan baru ditaruh paling akhir; urutannya bisa diubah setelah disimpan."
      }
      footer={
        <ModalActions>
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button loading={saving} onClick={() => submit(values)}>
            {isEdit ? "Simpan Perubahan" : "Tambahkan"}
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

        <Field
          label="Nama Tahapan"
          htmlFor="tahapan-nama"
          required
          error={errors.nama}
          hint="Nama tahapan tidak boleh kembar dalam satu program."
        >
          <Input
            id="tahapan-nama"
            value={values.nama}
            invalid={Boolean(errors.nama)}
            disabled={saving}
            maxLength={150}
            placeholder="Cth. Psikotes"
            onChange={(event) => setField("nama", event.target.value)}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Tanggal Mulai" htmlFor="tahapan-mulai" error={errors.mulai}>
            <Input
              id="tahapan-mulai"
              type="date"
              value={values.mulai}
              invalid={Boolean(errors.mulai)}
              disabled={saving}
              onChange={(event) => setField("mulai", event.target.value)}
            />
          </Field>

          <Field label="Tanggal Selesai" htmlFor="tahapan-selesai" error={errors.selesai}>
            <Input
              id="tahapan-selesai"
              type="date"
              value={values.selesai}
              min={values.mulai || undefined}
              invalid={Boolean(errors.selesai)}
              disabled={saving}
              onChange={(event) => setField("selesai", event.target.value)}
            />
          </Field>

          <p className="-mt-2 text-xs text-slate-500 sm:col-span-2">
            Tanggal boleh dikosongkan dulu. Biaya tahapan tanpa tanggal tetap dihitung ke tahun program,
            tetapi tidak masuk bulan mana pun.
          </p>

          <Field label="Jumlah Peserta" htmlFor="tahapan-peserta" required error={errors.peserta}>
            <Input
              id="tahapan-peserta"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={values.peserta}
              invalid={Boolean(errors.peserta)}
              disabled={saving}
              placeholder="0"
              className="text-right tabular-nums"
              onChange={(event) => setField("peserta", event.target.value.replace(/\D/g, ""))}
            />
          </Field>

          <Field label="Biaya Tahapan" htmlFor="tahapan-biaya" error={errors.biaya} hint="Total biaya satu tahapan.">
            <CurrencyInput
              id="tahapan-biaya"
              value={values.biaya}
              invalid={Boolean(errors.biaya)}
              disabled={saving}
              placeholder="0"
              onValueChange={(digits) => setField("biaya", digits)}
            />
          </Field>
        </div>

        {melebihi && sebelumnya && (
          <p className="flex items-start gap-2 rounded-xl border border-secondary-200 bg-secondary-50 px-3 py-2 text-sm text-secondary-800">
            <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-secondary-600" />
            <span>
              Peserta lebih banyak dari tahap sebelumnya, &ldquo;{sebelumnya.nama}&rdquo; (
              {formatNumber(sebelumnya.peserta)} orang). Periksa kembali angkanya; data tetap bisa disimpan.
            </span>
          </p>
        )}

        {/* supaya Enter di isian mana pun ikut menyimpan */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
