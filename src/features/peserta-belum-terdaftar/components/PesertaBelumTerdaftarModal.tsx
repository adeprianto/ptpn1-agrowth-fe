"use client";

import { useState } from "react";
import Link from "next/link";
import { Save } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Field,
  Input,
  Modal,
  ModalActions,
  Select,
  StaticValue,
  useToast,
} from "@/components/ui";
import { JENIS_KELAMIN_OPTIONS } from "@/features/pegawai/model/pegawaiForm";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/http-client";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import {
  getEntityOptions,
  getPesertaBelumTerdaftar,
  updatePesertaBelumTerdaftar,
} from "../api/peserta";
import {
  LEVEL_BOD_OPTIONS,
  STATUS_PESERTA,
  toPesertaFormValues,
  type PesertaBelumTerdaftar,
  type PesertaFormValues,
} from "../model/peserta";

interface PesertaBelumTerdaftarModalProps {
  /** null = modal tertutup */
  pesertaId: string | null;
  onClose: () => void;
  /** Dipanggil setelah tersimpan, untuk memuat ulang daftar & ringkasan */
  onSaved: () => void;
}

/**
 * Lengkapi data satu peserta belum terdaftar, beserta daftar laporan yang
 * memuatnya. Peserta yang sudah terhubung ke karyawan hanya bisa dilihat.
 */
export function PesertaBelumTerdaftarModal({
  pesertaId,
  onClose,
  onSaved,
}: PesertaBelumTerdaftarModalProps) {
  const toast = useToast();
  const detail = useAsyncData(
    (signal) => getPesertaBelumTerdaftar(pesertaId as string, signal),
    {
      deps: [pesertaId],
      enabled: pesertaId !== null,
    },
  );
  const entityOptions = useAsyncData(getEntityOptions);
  const { user } = useAuth();
  // daftar alokasi biaya berisi semua HO & Regional, tetapi selain admin backend hanya menerima entity akun sendiri
  const entityPilihan = user.isAdmin
    ? entityOptions.data
    : entityOptions.data?.filter((option) => option.value === String(user.entityId));

  const [values, setValues] = useState<PesertaFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const peserta = detail.data;

  // isi ulang form setiap kali data peserta yang dimuat berganti
  // (pola "menyesuaikan state saat prop berubah", tanpa useEffect)
  const [formFor, setFormFor] = useState<PesertaBelumTerdaftar | null>(null);
  if (peserta !== formFor) {
    setFormFor(peserta);
    setValues(peserta ? toPesertaFormValues(peserta) : null);
    setErrors({});
    setFormError(null);
  }

  const readOnly = peserta?.status === "resolved";

  function set<K extends keyof PesertaFormValues>(
    field: K,
    value: PesertaFormValues[K],
  ) {
    setValues((current) =>
      current ? { ...current, [field]: value } : current,
    );
  }

  async function handleSave() {
    if (!pesertaId || !values) return;
    setSaving(true);
    setErrors({});
    setFormError(null);

    try {
      const { relink, message } = await updatePesertaBelumTerdaftar(
        pesertaId,
        values,
      );
      // tersimpan semua, tetapi ada catatan: bukan error
      if (relink?.conflicts.length || relink?.assessment_conflicts.length) {
        toast.warning(
          "No SAP cocok, tetapi belum semua keikutsertaan dipindahkan",
          message,
        );
      } else if (relink && relink.employee_id === null) {
        // data tersimpan, no SAP-nya belum ada di data karyawan: kabar netral
        toast.info(message);
      } else {
        toast.success(message);
      }
      onSaved();
      onClose();
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.errors &&
        !Array.isArray(error.errors)
      ) {
        // kunci validasi backend -> isian form
        const map: Record<string, keyof PesertaFormValues> = {
          sap: "sap",
          name: "nama",
          jenis_kelamin: "jenisKelamin",
          level_bod: "levelBod",
          position: "jabatan",
          entity_id: "entityId",
        };
        setErrors(
          Object.fromEntries(
            Object.entries(error.errors).map(([field, messages]) => [
              map[field] ?? field,
              messages[0],
            ]),
          ),
        );
      }
      setFormError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={pesertaId !== null}
      onClose={() => !saving && onClose()}
      dismissable={!saving}
      size="lg"
      title={
        readOnly ? "Peserta Terhubung ke Karyawan" : "Lengkapi Data Peserta"
      }
      description="Kalau no SAP cocok dengan data karyawan, laporan dan angkatan PLDP peserta ini otomatis dipindahkan ke karyawan itu."
      footer={
        <ModalActions>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {readOnly ? "Tutup" : "Batal"}
          </Button>
          {!readOnly && (
            <Button
              icon={Save}
              onClick={handleSave}
              loading={saving}
              disabled={!values}
            >
              Simpan
            </Button>
          )}
        </ModalActions>
      }
    >
      {detail.error && (
        <Alert tone="error">Gagal memuat peserta: {detail.error}</Alert>
      )}
      {!peserta || !values ? (
        !detail.error && (
          <p className="py-6 text-center text-sm text-slate-500">
            Memuat data peserta...
          </p>
        )
      ) : (
        <div className="space-y-5">
          {formError && <Alert tone="error">{formError}</Alert>}

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_PESERTA[peserta.status].tone}>
              {STATUS_PESERTA[peserta.status].label}
            </Badge>
            {peserta.status === "incomplete" && (
              <span className="text-sm text-slate-500">
                Belum diisi: {peserta.belumDiisi.join(", ")}
              </span>
            )}
          </div>

          {readOnly ? (
            <ResolvedInfo peserta={peserta} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="No SAP" htmlFor="peserta-sap" error={errors.sap}>
                <Input
                  id="peserta-sap"
                  inputMode="numeric"
                  value={values.sap}
                  onChange={(event) => set("sap", event.target.value)}
                  invalid={Boolean(errors.sap)}
                  disabled={saving}
                />
              </Field>
              <Field label="Nama" htmlFor="peserta-nama" error={errors.nama}>
                <Input
                  id="peserta-nama"
                  value={values.nama}
                  onChange={(event) => set("nama", event.target.value)}
                  invalid={Boolean(errors.nama)}
                  disabled={saving}
                />
              </Field>
              <Field
                label="Jenis Kelamin"
                htmlFor="peserta-jenis-kelamin"
                error={errors.jenisKelamin}
              >
                <Select
                  id="peserta-jenis-kelamin"
                  value={values.jenisKelamin}
                  onChange={(event) => set("jenisKelamin", event.target.value)}
                  placeholder="Pilih jenis kelamin"
                  options={JENIS_KELAMIN_OPTIONS}
                  invalid={Boolean(errors.jenisKelamin)}
                  disabled={saving}
                />
              </Field>
              <Field
                label="Level BOD"
                htmlFor="peserta-level"
                error={errors.levelBod}
              >
                <Select
                  id="peserta-level"
                  value={values.levelBod}
                  onChange={(event) => set("levelBod", event.target.value)}
                  placeholder="Pilih level"
                  options={LEVEL_BOD_OPTIONS}
                  invalid={Boolean(errors.levelBod)}
                  disabled={saving}
                />
              </Field>
              <Field
                label="Entity"
                htmlFor="peserta-entity"
                error={errors.entityId ?? (entityOptions.error ? `Gagal memuat daftar entity: ${entityOptions.error}` : undefined)}
              >
                <Select
                  id="peserta-entity"
                  value={values.entityId}
                  onChange={(event) => set("entityId", event.target.value)}
                  placeholder="Pilih entity"
                  options={entityPilihan ?? []}
                  invalid={Boolean(errors.entityId)}
                  disabled={saving}
                />
              </Field>
              <Field
                label="Jabatan"
                htmlFor="peserta-jabatan"
                error={errors.jabatan}
              >
                <Input
                  id="peserta-jabatan"
                  value={values.jabatan}
                  onChange={(event) => set("jabatan", event.target.value)}
                  invalid={Boolean(errors.jabatan)}
                  disabled={saving}
                />
              </Field>
            </div>
          )}

          <LaporanList peserta={peserta} />
          <AngkatanList peserta={peserta} />
        </div>
      )}
    </Modal>
  );
}

function ResolvedInfo({ peserta }: { peserta: PesertaBelumTerdaftar }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Karyawan">
        <StaticValue>
          {peserta.karyawan
            ? `${peserta.karyawan.nik} · ${peserta.karyawan.nama}`
            : "-"}
        </StaticValue>
      </Field>
      <Field label="Data dari upload">
        <StaticValue>
          {[peserta.sap, peserta.nama, peserta.levelBod]
            .filter(Boolean)
            .join(" · ") || "-"}
        </StaticValue>
      </Field>
    </div>
  );
}

/** Laporan yang (masih) memuat peserta ini. */
function LaporanList({ peserta }: { peserta: PesertaBelumTerdaftar }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-700">
        Laporan PSDM yang memuat peserta ini (
        {formatNumber(peserta.laporan.length)})
      </p>
      {peserta.laporan.length === 0 ? (
        <p className="text-sm text-slate-500">
          {peserta.status === "resolved"
            ? "Semua laporannya sudah dipindahkan ke karyawan."
            : "Belum ada laporan PSDM yang memuat peserta ini."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {peserta.laporan.map((laporan) => (
            <li
              key={laporan.id}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <Link
                  href={laporan.href}
                  className="font-medium text-primary-700 hover:underline"
                >
                  {laporan.kodeProgram} · {laporan.namaProgram}
                </Link>
                <p className="text-xs text-slate-500">
                  {laporan.tanggalMulai && laporan.tanggalAkhir
                    ? formatDateRange(
                        laporan.tanggalMulai,
                        laporan.tanggalAkhir,
                      )
                    : "-"}{" "}
                  · {laporan.kategori} · {laporan.alokasiBiaya}
                </p>
              </div>
              <p className="whitespace-nowrap text-xs text-slate-600">
                {formatNumber(laporan.jam)} jam · {formatRupiah(laporan.biaya)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Angkatan PLDP yang (masih) memuat peserta ini; tidak tampil kalau tidak ada. */
function AngkatanList({ peserta }: { peserta: PesertaBelumTerdaftar }) {
  if (peserta.angkatanPldp.length === 0) return null;

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-700">
        Angkatan PLDP yang memuat peserta ini (
        {formatNumber(peserta.angkatanPldp.length)})
      </p>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {peserta.angkatanPldp.map((angkatan) => (
          <li
            key={angkatan.id}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
          >
            <Link
              href={angkatan.href}
              className="font-medium text-primary-700 hover:underline"
            >
              {angkatan.label}
            </Link>
            <p className="text-xs text-slate-500">
              {angkatan.tanggalMulai && angkatan.tanggalAkhir
                ? formatDateRange(angkatan.tanggalMulai, angkatan.tanggalAkhir)
                : "-"}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
