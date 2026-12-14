"use client";

import { useMemo, useState } from "react";
import { cn } from "cn";
import {
  Alert,
  Button,
  CurrencyInput,
  Field,
  Input,
  Modal,
  ModalActions,
  SearchInput,
  SegmentedControl,
  Textarea,
} from "@/components/ui";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import { ApiError } from "@/lib/http-client";
import { notBefore, requireText } from "@/lib/validation";
import { createFeedback, updateFeedback } from "../api/assessment";
import {
  biayaFeedbackTersimpan,
  emptyFeedbackForm,
  JENIS_BIAYA_ASSESSMENT_OPTIONS,
  pesertaBisaFeedback,
  rincianBiayaFeedback,
  toFeedbackFormValues,
  type FeedbackAssessment,
  type FeedbackFormValues,
  type JenisBiayaAssessment,
  type KegiatanAssessmentDetail,
} from "../model/assessment";
import { BelumTerdaftarBadge } from "./PesertaBadge";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  feedback_date: "tanggal",
  notes: "catatan",
  participants: "pesertaIds",
} as const;

interface FeedbackFormModalProps {
  kegiatan: KegiatanAssessmentDetail;
  /** Feedback yang diubah; null = tambah feedback baru */
  feedback: FeedbackAssessment | null;
  onClose: () => void;
  /** Detail kegiatan terbaru dari backend setelah simpan */
  onSaved: (detail: KegiatanAssessmentDetail) => void;
}

/**
 * Tambah atau ubah satu feedback hasil assessment: tanggal, catatan, peserta
 * yang menerima, dan biaya feedback (per peserta atau per kegiatan dibagi
 * rata, sama seperti biaya assessment).
 *
 * Peserta yang bisa dipilih hanya peserta kegiatan ini yang belum mendapat
 * feedback, ditambah peserta feedback yang sedang diubah.
 */
export function FeedbackFormModal({
  kegiatan,
  feedback,
  onClose,
  onSaved,
}: FeedbackFormModalProps) {
  const isEdit = feedback !== null;
  const [values, setValues] = useState<FeedbackFormValues>(() =>
    feedback ? toFeedbackFormValues(feedback) : emptyFeedbackForm,
  );
  const [cari, setCari] = useState("");
  /** Pesan error backend per peserta (id peserta -> pesan) */
  const [rowErrors, setRowErrors] = useState<Record<string, string[]>>({});

  const pilihan = useMemo(
    () => pesertaBisaFeedback(kegiatan.peserta, feedback?.id ?? null),
    [kegiatan.peserta, feedback],
  );
  const tersimpan = useMemo(() => biayaFeedbackTersimpan(feedback), [feedback]);
  const rincian = useMemo(
    () => rincianBiayaFeedback(values, pilihan, tersimpan),
    [values, pilihan, tersimpan],
  );
  const biayaPeserta = new Map(
    rincian.map((item) => [item.pesertaId, item.biaya]),
  );
  const total = rincian.reduce((sum, item) => sum + item.biaya, 0);

  const dipilih = new Set(values.pesertaIds);
  const kataKunci = cari.trim().toLowerCase();
  const tampil = kataKunci
    ? pilihan.filter((item) =>
        `${item.nama} ${item.nik ?? ""}`.toLowerCase().includes(kataKunci),
      )
    : pilihan;
  const semuaTampilDipilih =
    tampil.length > 0 && tampil.every((item) => dipilih.has(item.id));
  const sudahFeedbackLain = kegiatan.peserta.length - pilihan.length;

  const perPeserta = values.jenisBiaya === "per_peserta";
  const nominal = Number(values.biayaNominal || 0);
  const pakaiBiayaTersimpan =
    isEdit && perPeserta && values.biayaNominal === "";

  const { submit, saving, errors, formError } =
    useFormSubmit<FeedbackFormValues>({
      fieldMap: FIELD_MAP,
      successMessage: (form) =>
        `Feedback ${formatDate(form.tanggal)} untuk ${formatNumber(form.pesertaIds.length)} peserta berhasil ${isEdit ? "disimpan" : "ditambahkan"}`,
      errorMessage: "Feedback gagal disimpan",
      validate: (form) => ({
        tanggal:
          requireText(form.tanggal, "Tanggal Feedback") ??
          notBefore(
            form.tanggal,
            "Tanggal Feedback",
            kegiatan.mulai,
            "tanggal mulai assessment",
          ),
        pesertaIds:
          form.pesertaIds.length === 0
            ? "Pilih minimal satu peserta"
            : undefined,
        biayaNominal: cekBiaya(form, tersimpan),
      }),
      onSubmit: async (form) => {
        setRowErrors({});
        try {
          const detail = feedback
            ? await updateFeedback(
                kegiatan.id,
                feedback.id,
                form,
                pilihan,
                tersimpan,
              )
            : await createFeedback(kegiatan.id, form, pilihan, tersimpan);
          onSaved(detail);
        } catch (caught) {
          if (caught instanceof ApiError && caught.errors) {
            setRowErrors(
              errorPerPeserta(
                caught.errors,
                rincianBiayaFeedback(form, pilihan, tersimpan),
              ),
            );
          }
          throw caught;
        }
      },
    });

  function setField<K extends keyof FeedbackFormValues>(
    key: K,
    value: FeedbackFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function centang(id: string, aktif: boolean) {
    setValues((prev) => ({
      ...prev,
      pesertaIds: aktif
        ? [...prev.pesertaIds, id]
        : prev.pesertaIds.filter((item) => item !== id),
    }));
  }

  /** Pilih / lepas semua peserta yang sedang tampil (hasil pencarian). */
  function centangSemua(aktif: boolean) {
    const ids = new Set(tampil.map((item) => item.id));
    setValues((prev) => ({
      ...prev,
      pesertaIds: aktif
        ? [
            ...prev.pesertaIds,
            ...tampil
              .map((item) => item.id)
              .filter((id) => !prev.pesertaIds.includes(id)),
          ]
        : prev.pesertaIds.filter((id) => !ids.has(id)),
    }));
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      size="lg"
      title={isEdit ? "Ubah Feedback" : "Tambah Feedback"}
      description={kegiatan.nama}
      footer={
        <ModalActions
          secondary={
            <span className="text-sm text-slate-600">
              {formatNumber(values.pesertaIds.length)} peserta ·{" "}
              <span className="font-semibold tabular-nums text-slate-900">
                {formatRupiah(total)}
              </span>
            </span>
          }
        >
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
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void submit(values);
        }}
      >
        {formError && <Alert tone="error">{formError}</Alert>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Tanggal Feedback"
            htmlFor="feedback-tanggal"
            required
            error={errors.tanggal}
            hint={`Tidak boleh sebelum ${formatDate(kegiatan.mulai)}.`}
          >
            <Input
              id="feedback-tanggal"
              type="date"
              value={values.tanggal}
              min={kegiatan.mulai}
              invalid={Boolean(errors.tanggal)}
              disabled={saving}
              onChange={(event) => setField("tanggal", event.target.value)}
            />
          </Field>

          <Field
            label="Catatan"
            htmlFor="feedback-catatan"
            error={errors.catatan}
            className="sm:col-span-2"
          >
            <Textarea
              id="feedback-catatan"
              rows={2}
              maxLength={1000}
              value={values.catatan}
              invalid={Boolean(errors.catatan)}
              disabled={saving}
              placeholder="Catatan singkat (opsional), mis. feedback gelombang pertama"
              onChange={(event) => setField("catatan", event.target.value)}
            />
          </Field>
        </div>

        <div className="space-y-4 rounded-xl border border-slate-200 p-4">
          <Field label="Jenis Biaya Feedback" required>
            <SegmentedControl<JenisBiayaAssessment>
              columns={2}
              options={JENIS_BIAYA_ASSESSMENT_OPTIONS}
              value={values.jenisBiaya}
              onChange={(jenis) => setField("jenisBiaya", jenis)}
            />
          </Field>

          <Field
            label={
              perPeserta
                ? "Biaya Feedback per Peserta"
                : "Biaya Feedback per Kegiatan"
            }
            htmlFor="feedback-biaya"
            required={!pakaiBiayaTersimpan}
            error={errors.biayaNominal}
            hint={
              perPeserta
                ? "Berlaku sama untuk setiap peserta yang dipilih."
                : "Satu nominal untuk feedback ini, dibagi rata ke setiap peserta."
            }
          >
            <CurrencyInput
              id="feedback-biaya"
              value={values.biayaNominal}
              invalid={Boolean(errors.biayaNominal)}
              disabled={saving}
              placeholder={perPeserta ? "Cth. 1.500.000" : "Cth. 15.000.000"}
              onValueChange={(digits) => setField("biayaNominal", digits)}
            />
          </Field>

          {pakaiBiayaTersimpan && values.pesertaIds.length > 0 && (
            <Alert tone="info">
              Biaya kosong: peserta lama memakai biaya feedback tersimpannya.
              Isi biaya di atas untuk menyamakan biaya semua peserta.
            </Alert>
          )}

          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {values.pesertaIds.length === 0 ? (
              "Pilih peserta untuk melihat total biaya feedback."
            ) : pakaiBiayaTersimpan ? (
              <>
                Total biaya {formatNumber(values.pesertaIds.length)} peserta ={" "}
                <span className="font-semibold text-slate-800">
                  {formatRupiah(total)}
                </span>
              </>
            ) : perPeserta ? (
              <>
                {formatRupiah(nominal)} ×{" "}
                {formatNumber(values.pesertaIds.length)} peserta ={" "}
                <span className="font-semibold text-slate-800">
                  {formatRupiah(total)}
                </span>
              </>
            ) : (
              <>
                {formatRupiah(nominal)} ÷{" "}
                {formatNumber(values.pesertaIds.length)} peserta ≈{" "}
                <span className="font-semibold text-slate-800">
                  {formatRupiah(Math.floor(nominal / values.pesertaIds.length))}{" "}
                  per peserta
                </span>
              </>
            )}
          </p>
        </div>

        <Field
          label={`Peserta Penerima Feedback · ${formatNumber(values.pesertaIds.length)} dipilih`}
          required
          error={errors.pesertaIds}
          hint={
            sudahFeedbackLain > 0
              ? `${formatNumber(sudahFeedbackLain)} peserta lain sudah mendapat feedback dan tidak ditampilkan.`
              : "Tiap peserta hanya mendapat satu feedback per assessment."
          }
        >
          {pilihan.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-sm text-slate-500">
              Semua peserta sudah mendapat feedback.
            </p>
          ) : (
            <div className="space-y-2">
              {pilihan.length > 8 && (
                <SearchInput
                  value={cari}
                  onValueChange={setCari}
                  placeholder="Cari nama atau NIK SAP..."
                />
              )}

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <label className="flex cursor-pointer items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer rounded accent-primary-600"
                    checked={semuaTampilDipilih}
                    disabled={saving || tampil.length === 0}
                    onChange={(event) => centangSemua(event.target.checked)}
                  />
                  {kataKunci
                    ? `Pilih semua hasil pencarian (${formatNumber(tampil.length)})`
                    : "Pilih semua"}
                </label>

                <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {tampil.length === 0 && (
                    <li className="px-3 py-4 text-center text-sm text-slate-500">
                      Peserta tidak ditemukan.
                    </li>
                  )}
                  {tampil.map((item) => {
                    const aktif = dipilih.has(item.id);
                    const errorBaris = rowErrors[item.id];

                    return (
                      <li
                        key={item.id}
                        className={cn(errorBaris && "bg-rose-50")}
                      >
                        <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm">
                          <input
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 cursor-pointer rounded accent-primary-600"
                            checked={aktif}
                            disabled={saving}
                            onChange={(event) =>
                              centang(item.id, event.target.checked)
                            }
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium text-slate-800">
                              {item.nama}
                            </span>
                            <span className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <span className="font-mono">
                                {item.nik ?? "Tanpa NIK SAP"}
                              </span>
                              {item.entityNama && (
                                <span>· {item.entityNama}</span>
                              )}
                              {!item.pegawaiId && <BelumTerdaftarBadge />}
                            </span>
                            {errorBaris?.map((pesan) => (
                              <span
                                key={pesan}
                                className="mt-1 block text-xs font-medium text-rose-700"
                              >
                                {pesan}
                              </span>
                            ))}
                          </span>
                          <span className="whitespace-nowrap tabular-nums text-slate-700">
                            {aktif
                              ? formatRupiah(biayaPeserta.get(item.id) ?? 0)
                              : "-"}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </Field>

        {/* supaya Enter di isian mana pun ikut menyimpan */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

/**
 * Nominal per peserta boleh kosong hanya saat mengubah feedback dan semua
 * peserta terpilih sudah punya biaya tersimpan; peserta baru belum punya biaya.
 */
function cekBiaya(
  form: FeedbackFormValues,
  tersimpan: Map<string, number>,
): string | undefined {
  if (form.biayaNominal !== "") return undefined;
  if (form.jenisBiaya === "per_kegiatan")
    return "Biaya Feedback per Kegiatan wajib diisi.";
  const semuaTersimpan =
    form.pesertaIds.length > 0 &&
    form.pesertaIds.every((id) => tersimpan.has(id));
  return semuaTersimpan ? undefined : "Biaya Feedback per Peserta wajib diisi.";
}

/** Error 422 "participants.2.assessment_participant_id" -> pesan di peserta urutan ke-3 payload. */
function errorPerPeserta(
  errors: Record<string, string[]>,
  rincian: { pesertaId: string }[],
): Record<string, string[]> {
  const hasil: Record<string, string[]> = {};
  Object.entries(errors).forEach(([field, messages]) => {
    if (!field.startsWith("participants.")) return;
    const id = rincian[Number(field.split(".")[1])]?.pesertaId;
    if (id) hasil[id] = [...(hasil[id] ?? []), ...messages];
  });
  return hasil;
}
