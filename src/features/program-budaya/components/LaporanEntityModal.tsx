"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  CurrencyInput,
  Field,
  Input,
  Modal,
  ModalActions,
  Select,
  StaticValue,
} from "@/components/ui";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { formatNumber } from "@/lib/format";
import { numberBetween, requireSelection } from "@/lib/validation";
import { createLaporanEntity, updateLaporanEntity, type EntityPelapor } from "../api/budaya";
import {
  emptyLaporanEntityForm,
  hitungJamFormal,
  toLaporanEntityFormValues,
  type LaporanEntity,
  type LaporanEntityFormValues,
} from "../model/budaya";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  entity_id: "entityId",
  documentation_url: "linkDokumentasi",
  learning_hours_per_day: "jamPerHari",
  // jam formal learning dihitung dari jam per hari, jadi errornya ditaruh di sana
  formal_learning_hours: "jamPerHari",
  learning_cost: "biayaKegiatan",
} as const;

/** Batas jam formal learning per peserta di backend (CultureActivityEntityRequest). */
const MAX_JAM_FORMAL = 1000;

/** Jam per hari: bilangan bulat 0–24, dan hasil kali hari efektifnya tidak melebihi batas. */
function validasiJamPerHari(jamPerHari: string, hariEfektif: number | null): string | undefined {
  const rentang = numberBetween(jamPerHari, "Jam Belajar per Hari", 0, 24);
  if (rentang || !jamPerHari.trim()) return rentang;
  if (!Number.isInteger(Number(jamPerHari))) return "Jam Belajar per Hari harus bilangan bulat";

  const jamFormal = hitungJamFormal(jamPerHari, hariEfektif);
  return jamFormal !== null && jamFormal > MAX_JAM_FORMAL
    ? `Jam formal learning (${formatNumber(jamFormal)} jam) melebihi batas ${formatNumber(MAX_JAM_FORMAL)} jam`
    : undefined;
}

interface LaporanEntityModalProps {
  kegiatanId: string;
  /** Hari efektif kegiatan: jam formal learning = jam per hari x hari efektif */
  hariEfektif: number | null;
  /** Mode ubah: laporan yang diedit; kosong = laporan baru */
  laporan?: LaporanEntity | null;
  /** Mode tambah: entity dalam cakupan akun yang belum melapor */
  entityOptions: EntityPelapor[];
  onClose: () => void;
  /** Dipanggil setelah laporan tersimpan, lalu detail kegiatan diambil ulang */
  onSaved: () => void;
}

/**
 * Form laporan satu entity untuk sebuah kegiatan budaya: jam belajar per hari
 * (jam formal learning dihitung otomatis darinya) dan satu angka biaya
 * kegiatan, selalu per kegiatan (bukan per peserta). Daftar karyawan
 * pesertanya diisi terpisah lewat "Kelola Peserta", tanpa batas jumlah.
 *
 * Komponen ini dipasang hanya saat dibuka, jadi isiannya selalu mulai segar.
 */
export function LaporanEntityModal({
  kegiatanId,
  hariEfektif,
  laporan,
  entityOptions,
  onClose,
  onSaved,
}: LaporanEntityModalProps) {
  const isEdit = Boolean(laporan);

  const [values, setValues] = useState<LaporanEntityFormValues>(() =>
    laporan
      ? toLaporanEntityFormValues(laporan)
      : {
          ...emptyLaporanEntityForm,
          // hanya satu entity yang bisa dipilih (mis. akun Regional): langsung terisi
          entityId: entityOptions.length === 1 ? entityOptions[0].id : "",
        },
  );

  const { submit, saving, errors, formError } = useFormSubmit<LaporanEntityFormValues>({
    fieldMap: FIELD_MAP,
    successMessage: (form) =>
      `Laporan "${entityOptions.find((entity) => entity.id === form.entityId)?.nama ?? laporan?.entityNama ?? "entity"}" berhasil ${
        isEdit ? "disimpan" : "ditambahkan"
      }`,
    errorMessage: "Laporan gagal disimpan",
    validate: (form) => ({
      entityId: isEdit ? undefined : requireSelection(form.entityId, "Entity"),
      linkDokumentasi:
        form.linkDokumentasi.trim() && !/^https?:\/\/\S+$/i.test(form.linkDokumentasi.trim())
          ? "Format Link Dokumentasi tidak valid"
          : undefined,
      jamPerHari: validasiJamPerHari(form.jamPerHari, hariEfektif),
    }),
    onSubmit: async (form) => {
      if (laporan) await updateLaporanEntity(kegiatanId, laporan.id, form, hariEfektif);
      else await createLaporanEntity(kegiatanId, form, hariEfektif);
      onSaved();
      onClose();
    },
  });

  const setField = <K extends keyof LaporanEntityFormValues>(
    key: K,
    value: LaporanEntityFormValues[K],
  ) => setValues((prev) => ({ ...prev, [key]: value }));

  // jam formal learning tidak diinput: ditampilkan sebagai keterangan saja
  const jamFormal = hitungJamFormal(values.jamPerHari, hariEfektif);
  const hintJamFormal =
    jamFormal !== null && hariEfektif !== null
      ? `Jam formal learning: ${formatNumber(jamFormal)} jam/peserta (${formatNumber(Number(values.jamPerHari))} jam × ${formatNumber(hariEfektif)} hari efektif)`
      : hariEfektif !== null
        ? `Jam formal learning dihitung otomatis: jam/hari × ${formatNumber(hariEfektif)} hari efektif`
        : undefined;

  const namaEntity = laporan?.entityNama;

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      size="lg"
      title={isEdit ? `Ubah Laporan ${namaEntity}` : "Tambah Laporan Entity"}
      description="Jam belajar dan biaya kegiatan untuk satu entity. Peserta diisi lewat Kelola Peserta."
      footer={
        <ModalActions>
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button loading={saving} onClick={() => submit(values)}>
            {isEdit ? "Simpan Perubahan" : "Simpan Laporan"}
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-5">
        {formError && <Alert tone="error">{formError}</Alert>}

        <Field
          label="Entity Pelapor"
          required={!isEdit}
          error={errors.entityId}
          hint={isEdit ? "Entity laporan tidak bisa diganti" : "Head Office atau Regional"}
        >
          {isEdit ? (
            <StaticValue>{namaEntity}</StaticValue>
          ) : (
            <Select
              value={values.entityId}
              invalid={Boolean(errors.entityId)}
              disabled={saving}
              placeholder="Pilih entity..."
              options={entityOptions.map((entity) => ({ value: entity.id, label: entity.nama }))}
              onChange={(event) => setField("entityId", event.target.value)}
            />
          )}
        </Field>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Jam Belajar per Hari" error={errors.jamPerHari} hint={hintJamFormal}>
            <Input
              type="number"
              min={0}
              max={24}
              step={1}
              value={values.jamPerHari}
              invalid={Boolean(errors.jamPerHari)}
              disabled={saving}
              placeholder="Jam/Hari"
              onChange={(event) => setField("jamPerHari", event.target.value)}
            />
          </Field>

          <Field
            label="Biaya Kegiatan"
            error={errors.biayaKegiatan}
            hint="Untuk seluruh kegiatan di entity ini, bukan per peserta. Kosongkan bila tidak ada."
          >
            <CurrencyInput
              value={values.biayaKegiatan}
              invalid={Boolean(errors.biayaKegiatan)}
              disabled={saving}
              placeholder="0"
              onValueChange={(digits) => setField("biayaKegiatan", digits)}
            />
          </Field>
        </div>

        <Field label="Link Dokumentasi" error={errors.linkDokumentasi} hint="Opsional">
          <Input
            type="url"
            value={values.linkDokumentasi}
            invalid={Boolean(errors.linkDokumentasi)}
            disabled={saving}
            placeholder="https://..."
            onChange={(event) => setField("linkDokumentasi", event.target.value)}
          />
        </Field>
      </div>
    </Modal>
  );
}
