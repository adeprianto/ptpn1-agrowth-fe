"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Field,
  Input,
  Modal,
  ModalActions,
  Textarea,
} from "@/components/ui";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import type {
  RkapBudgetEntity,
  RkapBudgetExtension,
  RkapBudgetExtensionPayload,
  RkapBudgetPeriod,
} from "@/types/api/rkap-budget";
import { simpanPerpanjangan } from "../api/anggaranApi";
import { hariIniWib } from "../model/anggaran";

interface PerpanjanganModalProps {
  tahun: number;
  /** Regional yang dibuka ulang (dari barisnya); null = modal tertutup */
  entity: RkapBudgetEntity | null;
  /** Diisi bila regional itu sudah punya perpanjangan: diubah, bukan dibuat */
  perpanjangan: RkapBudgetExtension | null;
  onClose: () => void;
  onSaved: (periode: RkapBudgetPeriod) => void;
}

const MAKS_ALASAN = 255;

/** Buka ulang pengisian untuk satu Regional setelah periode tutup, atau ubah perpanjangannya. */
export function PerpanjanganModal({ entity, ...rest }: PerpanjanganModalProps) {
  if (!entity) return null;
  // komponen isi dipasang ulang tiap modal dibuka, jadi isiannya selalu mulai dari data terbaru
  return <PerpanjanganModalIsi entity={entity} {...rest} />;
}

function PerpanjanganModalIsi({
  tahun,
  entity,
  perpanjangan,
  onClose,
  onSaved,
}: Omit<PerpanjanganModalProps, "entity"> & { entity: RkapBudgetEntity }) {
  const [values, setValues] = useState<RkapBudgetExtensionPayload>({
    until: perpanjangan?.until ?? "",
    reason: perpanjangan?.reason ?? "",
  });
  // error di luar isian (mis. "entity": bukan Regional) tampil sebagai formError
  const { submit, saving, errors, formError } =
    useFormSubmit<RkapBudgetExtensionPayload>({
      onSubmit: async (payload) =>
        onSaved(await simpanPerpanjangan(tahun, entity.id, payload)),
      successMessage: `Pengisian ${tahun} dibuka ulang untuk ${entity.name}`,
      errorMessage: "Perpanjangan gagal disimpan",
    });

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      title={
        perpanjangan
          ? `Ubah Perpanjangan ${entity.name}`
          : `Buka Ulang Pengisian ${entity.name}`
      }
      description={`Hanya ${entity.name} yang bisa mengubah anggaran ${tahun} sampai batas tanggal. Regional lain tetap terkunci.`}
      footer={
        <ModalActions>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button onClick={() => submit(values)} loading={saving}>
            {perpanjangan ? "Simpan perubahan" : "Buka ulang"}
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <Field
          label="Dibuka sampai"
          htmlFor="perpanjangan-batas"
          required
          error={errors.until}
          hint="Masih bisa diisi sampai pukul 23.59 WIB"
        >
          <Input
            id="perpanjangan-batas"
            type="date"
            value={values.until}
            min={hariIniWib()}
            disabled={saving}
            invalid={Boolean(errors.until)}
            onChange={(event) =>
              setValues({ ...values, until: event.target.value })
            }
          />
        </Field>
        <Field
          label="Alasan"
          htmlFor="perpanjangan-alasan"
          required
          error={errors.reason}
          hint={`${values.reason.length}/${MAKS_ALASAN} karakter. Tampil di halaman ${entity.name}.`}
        >
          <Textarea
            id="perpanjangan-alasan"
            value={values.reason}
            maxLength={MAKS_ALASAN}
            placeholder="Mis. Salah input anggaran IHT bulan Maret"
            disabled={saving}
            invalid={Boolean(errors.reason)}
            onChange={(event) =>
              setValues({ ...values, reason: event.target.value })
            }
          />
        </Field>
      </div>
    </Modal>
  );
}
