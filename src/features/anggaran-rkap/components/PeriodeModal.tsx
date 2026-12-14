"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  ModalActions,
} from "@/components/ui";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import type {
  RkapBudgetPeriod,
  RkapBudgetPeriodPayload,
} from "@/types/api/rkap-budget";
import { simpanPeriode } from "../api/anggaranApi";

interface PeriodeModalProps {
  open: boolean;
  periode: RkapBudgetPeriod;
  onClose: () => void;
  onSaved: (periode: RkapBudgetPeriod) => void;
}

/** Atur tanggal buka & tutup pengisian anggaran untuk semua Regional pada satu tahun anggaran. */
export function PeriodeModal({
  open,
  periode,
  onClose,
  onSaved,
}: PeriodeModalProps) {
  if (!open) return null;
  // komponen isi dipasang ulang tiap modal dibuka, jadi isiannya selalu mulai dari data terbaru
  return (
    <PeriodeModalIsi periode={periode} onClose={onClose} onSaved={onSaved} />
  );
}

function PeriodeModalIsi({
  periode,
  onClose,
  onSaved,
}: Omit<PeriodeModalProps, "open">) {
  const [values, setValues] = useState<RkapBudgetPeriodPayload>({
    opens_on: periode.opens_on ?? "",
    closes_on: periode.closes_on ?? "",
  });
  const { submit, saving, errors, formError } =
    useFormSubmit<RkapBudgetPeriodPayload>({
      onSubmit: async (payload) =>
        onSaved(await simpanPeriode(periode.year, payload)),
      successMessage: `Periode pengisian ${periode.year} disimpan`,
      errorMessage: "Periode pengisian gagal disimpan",
    });

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      title={`Periode Pengisian ${periode.year}`}
      description="Berlaku untuk semua Regional. Head Office tetap bisa mengubah anggaran kapan saja."
      footer={
        <ModalActions>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button onClick={() => submit(values)} loading={saving}>
            Simpan periode
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Dibuka"
            htmlFor="periode-dibuka"
            required
            error={errors.opens_on}
          >
            <Input
              id="periode-dibuka"
              type="date"
              value={values.opens_on}
              disabled={saving}
              invalid={Boolean(errors.opens_on)}
              onChange={(event) =>
                setValues({ ...values, opens_on: event.target.value })
              }
            />
          </Field>
          <Field
            label="Ditutup"
            htmlFor="periode-ditutup"
            required
            error={errors.closes_on}
            hint="Masih bisa diisi sampai pukul 23.59 WIB"
          >
            <Input
              id="periode-ditutup"
              type="date"
              value={values.closes_on}
              min={values.opens_on || undefined}
              disabled={saving}
              invalid={Boolean(errors.closes_on)}
              onChange={(event) =>
                setValues({ ...values, closes_on: event.target.value })
              }
            />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
