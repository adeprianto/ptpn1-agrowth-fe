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
import { formatNumber, formatRupiah } from "@/lib/format";
import { numberBetween, requireSelection } from "@/lib/validation";
import { createLaporanEntity, updateLaporanEntity, type EntityPelapor } from "../api/budaya";
import {
  emptyLaporanEntityForm,
  hitungBiayaLaporan,
  toLaporanEntityFormValues,
  type LaporanEntity,
  type LaporanEntityFormValues,
} from "../model/budaya";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  entity_id: "entityId",
  documentation_url: "linkDokumentasi",
  total_participants: "jumlahPeserta",
  learning_hours_per_day: "jamPerHari",
  formal_learning_hours: "jamFormal",
  learning_cost: "biayaPelatihan",
  transport_cost: "biayaTransport",
  accomodation_cost: "biayaAkomodasi",
  perdiem_cost: "biayaPerdiem",
} as const;

const BIAYA_FIELDS = [
  { key: "biayaPelatihan", label: "Biaya Pelatihan" },
  { key: "biayaTransport", label: "Biaya Transport" },
  { key: "biayaAkomodasi", label: "Biaya Akomodasi" },
  { key: "biayaPerdiem", label: "Biaya Perdiem" },
] as const;

interface LaporanEntityModalProps {
  kegiatanId: string;
  /** Hari efektif kegiatan, untuk mengisi otomatis jam formal learning */
  hariEfektif: number | null;
  /** Mode ubah: laporan yang diedit; kosong = laporan baru */
  laporan?: LaporanEntity | null;
  /** Mode tambah: entity dalam cakupan akun yang belum melapor */
  entityOptions: EntityPelapor[];
  onClose: () => void;
  /** Dipanggil setelah laporan tersimpan — detail kegiatan diambil ulang */
  onSaved: () => void;
}

/**
 * Form laporan satu entity untuk sebuah kegiatan budaya: jumlah peserta, jam
 * formal learning, dan biaya. Biaya selalu per kegiatan (bukan per peserta);
 * daftar karyawan pesertanya diisi terpisah lewat "Kelola Peserta".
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
  const terdaftar = laporan?.peserta.length ?? 0;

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
      // daftar peserta yang sudah ada tidak boleh melebihi jumlah peserta
      jumlahPeserta:
        form.jumlahPeserta.trim() !== "" && Number(form.jumlahPeserta) < terdaftar
          ? `Jumlah Peserta tidak boleh kurang dari ${formatNumber(terdaftar)} peserta yang sudah terdaftar`
          : undefined,
      jamPerHari: numberBetween(form.jamPerHari, "Jam Belajar per Hari", 0, 24),
      jamFormal: numberBetween(form.jamFormal, "Jam Formal Learning", 0, 1000),
    }),
    onSubmit: async (form) => {
      if (laporan) await updateLaporanEntity(kegiatanId, laporan.id, form);
      else await createLaporanEntity(kegiatanId, form);
      onSaved();
      onClose();
    },
  });

  const setField = <K extends keyof LaporanEntityFormValues>(
    key: K,
    value: LaporanEntityFormValues[K],
  ) => setValues((prev) => ({ ...prev, [key]: value }));

  /** Jam formal learning ikut terisi: jam per hari x hari efektif kegiatan. */
  const changeJamPerHari = (jam: string) =>
    setValues((prev) => ({
      ...prev,
      jamPerHari: jam,
      jamFormal:
        hariEfektif && jam.trim() !== "" ? String(Number(jam) * hariEfektif) : prev.jamFormal,
    }));

  const biaya = hitungBiayaLaporan(values);
  const namaEntity = laporan?.entityNama;

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      size="lg"
      title={isEdit ? `Ubah Laporan ${namaEntity}` : "Tambah Laporan Entity"}
      description="Jumlah peserta, jam formal learning, dan biaya kegiatan untuk satu entity"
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Field
            label="Jumlah Peserta"
            error={errors.jumlahPeserta}
            hint="Batas jumlah karyawan di daftar peserta"
          >
            <Input
              type="number"
              min={0}
              value={values.jumlahPeserta}
              invalid={Boolean(errors.jumlahPeserta)}
              disabled={saving}
              placeholder="Cth. 120"
              onChange={(event) => setField("jumlahPeserta", event.target.value)}
            />
          </Field>

          <Field label="Jam Belajar per Hari" error={errors.jamPerHari}>
            <Input
              type="number"
              min={0}
              max={24}
              value={values.jamPerHari}
              invalid={Boolean(errors.jamPerHari)}
              disabled={saving}
              placeholder="Jam/Hari"
              onChange={(event) => changeJamPerHari(event.target.value)}
            />
          </Field>

          <Field
            label="Jam Formal Learning"
            error={errors.jamFormal}
            hint={
              hariEfektif
                ? `Per peserta. Terisi dari jam/hari × ${formatNumber(hariEfektif)} hari efektif, tetap bisa diubah.`
                : "Per peserta"
            }
          >
            <Input
              type="number"
              min={0}
              value={values.jamFormal}
              invalid={Boolean(errors.jamFormal)}
              disabled={saving}
              placeholder="Jam"
              onChange={(event) => setField("jamFormal", event.target.value)}
            />
          </Field>
        </div>

        <div>
          <p className="text-sm font-medium text-slate-700">Biaya Kegiatan</p>
          <p className="mb-3 mt-0.5 text-xs text-slate-400">
            Biaya untuk seluruh kegiatan di entity ini, bukan per peserta. Kosongkan yang tidak ada.
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {BIAYA_FIELDS.map((item) => (
              <Field key={item.key} label={item.label} error={errors[item.key]}>
                <CurrencyInput
                  value={values[item.key]}
                  invalid={Boolean(errors[item.key])}
                  disabled={saving}
                  placeholder="0"
                  onValueChange={(digits) => setField(item.key, digits)}
                />
              </Field>
            ))}
          </div>

          <div className="mt-4 space-y-1 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <p>
              Biaya perjalanan dinas (transport + akomodasi + perdiem):{" "}
              <span className="text-slate-800">{formatRupiah(biaya.perjalanan)}</span>
            </p>
            <p className="pt-1 text-base">
              Total biaya:{" "}
              <span className="font-bold text-emerald-800">{formatRupiah(biaya.total)}</span>
            </p>
          </div>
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
