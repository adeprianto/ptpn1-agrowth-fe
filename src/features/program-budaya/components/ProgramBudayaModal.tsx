"use client";

import { useState } from "react";
import { Alert, Button, Field, Input, Modal, ModalActions, SegmentedControl, useToast } from "@/components/ui";
import { ApiError } from "@/lib/http-client";
import { createProgram, updateProgram } from "../api/budaya";
import {
  KELOMPOK_PROGRAM,
  type KelompokProgram,
  type ProgramBudaya,
  type ProgramFormValues,
} from "../model/budaya";

const FORM_ID = "form-program-budaya";

// Nama field di backend -> key form, untuk memetakan error 422.
const FIELD_MAP: Record<string, keyof ProgramFormValues> = {
  name: "nama",
  year: "tahun",
  program_group: "kelompok",
};

type Errors = Partial<Record<keyof ProgramFormValues, string>>;

interface ProgramBudayaModalProps {
  open: boolean;
  /** Program yang diubah; null = tambah baru */
  program: ProgramBudaya | null;
  /** Isian awal saat tambah baru */
  tahunAwal: number;
  kelompokAwal?: KelompokProgram;
  onClose: () => void;
  onSaved: (program: ProgramBudaya) => void;
}

function validate(values: ProgramFormValues): Errors {
  const errors: Errors = {};
  const tahun = Number(values.tahun);

  if (!values.nama.trim()) errors.nama = "Nama program wajib diisi.";
  if (!values.kelompok) errors.kelompok = "Pilih kelompok program.";
  if (!Number.isInteger(tahun) || tahun < 2000 || tahun > 2100) errors.tahun = "Isi tahun 4 digit, mis. 2026.";

  return errors;
}

/**
 * Tambah / ubah satu program budaya di master: tahun, kelompok (Utama,
 * Well-being, Participatory), dan nama programnya tahun itu.
 */
export function ProgramBudayaModal({
  open,
  program,
  tahunAwal,
  kelompokAwal,
  onClose,
  onSaved,
}: ProgramBudayaModalProps) {
  const toast = useToast();
  // Modal ini dipasang ulang tiap kali dibuka (lihat ProgramBudayaMaster),
  // jadi isian awal cukup diambil sekali di sini.
  const [values, setValues] = useState<ProgramFormValues>(() =>
    program
      ? { nama: program.nama, tahun: String(program.tahun), kelompok: program.kelompok }
      : { nama: "", tahun: String(tahunAwal), kelompok: kelompokAwal ?? "" },
  );
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof ProgramFormValues>(key: K, value: ProgramFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function submit() {
    const found = validate(values);
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const saved = program ? await updateProgram(program.id, values) : await createProgram(values);
      toast.success(program ? `Program "${saved.nama}" berhasil disimpan` : `Program "${saved.nama}" berhasil ditambahkan`);
      onSaved(saved);
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) {
        const mapped: Errors = {};
        for (const [field, messages] of Object.entries(caught.errors)) {
          const key = FIELD_MAP[field];
          if (key) mapped[key] = messages[0];
        }
        setErrors(mapped);
        if (Object.keys(mapped).length === 0) setMessage(caught.message);
      } else {
        setMessage((caught as Error).message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissable={!saving}
      size="lg"
      title={program ? "Ubah Program Budaya" : "Tambah Program Budaya"}
      description="Nama program boleh berganti tiap tahun; kelompoknya menentukan di bagian mana program tampil."
      footer={
        <ModalActions>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            {program ? "Simpan" : "Tambah Program"}
          </Button>
        </ModalActions>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {message && <Alert tone="error">{message}</Alert>}

        <Field label="Tahun" required htmlFor="program-tahun" error={errors.tahun} className="max-w-40">
          <Input
            id="program-tahun"
            type="number"
            inputMode="numeric"
            min={2000}
            max={2100}
            value={values.tahun}
            disabled={saving}
            invalid={Boolean(errors.tahun)}
            onChange={(event) => set("tahun", event.target.value)}
          />
        </Field>

        <Field label="Kelompok" required error={errors.kelompok}>
          <SegmentedControl
            columns={3}
            value={values.kelompok as KelompokProgram}
            onChange={(value) => set("kelompok", value)}
            options={KELOMPOK_PROGRAM.map((kelompok) => ({ value: kelompok.value, label: kelompok.short }))}
          />
        </Field>

        <Field
          label="Nama Program"
          required
          htmlFor="program-nama"
          error={errors.nama}
          hint="Mis. Go-Digi. Aktivitasnya nanti ditambahkan di halaman program ini."
        >
          <Input
            id="program-nama"
            autoFocus
            maxLength={150}
            value={values.nama}
            disabled={saving}
            invalid={Boolean(errors.nama)}
            placeholder="Nama program"
            onChange={(event) => set("nama", event.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}
