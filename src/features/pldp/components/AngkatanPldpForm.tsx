"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Table2, UserPlus, Users } from "lucide-react";
import { AksesEntitasCard } from "@/components/shared/AksesEntitasCard";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { HolidayDatePicker } from "@/components/shared/HolidayDatePicker";
import {
  Alert,
  Badge,
  Card,
  CardHeader,
  CurrencyInput,
  Field,
  Input,
  SearchableSelect,
  Select,
  TabBar,
  type SelectOption,
  type TabItem,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import type { AksesEntitas } from "@/lib/akses-laporan";
import { formatNumber, formatRupiah } from "@/lib/format";
import { countDays, effectiveDays, pruneHolidays } from "@/lib/holiday-dates";
import {
  mustBeNumeric,
  notBefore,
  requireSelection,
  requireText,
} from "@/lib/validation";
import { getCostAllocationOptions } from "@/features/laporan-psdm/api/laporan";
import { EntityPelaporField } from "@/features/laporan-psdm/components/EntityPelaporField";
import { PilihKaryawanTable } from "@/features/laporan-psdm/components/PilihKaryawanTable";
import { searchVendorOptions } from "@/features/penyelenggara-pelatihan/api/vendor";
import { PESERTA_BELUM_TERDAFTAR_HREF } from "@/features/peserta-belum-terdaftar/model/peserta";
import { PesertaPldpTable } from "./PesertaPldpTable";
import { TambahPesertaManual } from "./TambahPesertaManual";
import { UnggahPesertaPldp } from "./UnggahPesertaPldp";
import type { ImportPesertaResult } from "../api/importPeserta";
import {
  createAngkatan,
  getAngkatan,
  getNomorAngkatanBerikutnya,
  getProgramList,
  updateAngkatan,
} from "../api/pldp";
import {
  BIDANG_OPTIONS,
  dataLengkap,
  emptyAngkatanForm,
  hitungTotalBiaya,
  JENIS_PEMBELAJARAN,
  participantFromEmployee,
  toAngkatanFormValues,
  type AngkatanFormValues,
  type BidangPldp,
  type PesertaPldp,
} from "../model/pldp";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  development_program_id: "programId",
  batch_number: "nomor",
  sector: "bidang",
  vendor_id: "penyelenggaraId",
  entity_id: "entityPelapor",
  location: "lokasi",
  pre_learning_start: "preMulai",
  pre_learning_end: "preSelesai",
  offline_class_start: "kelasMulai",
  offline_class_end: "kelasSelesai",
  project_assignment_start: "projectMulai",
  project_assignment_end: "projectSelesai",
  pre_learning_formal_hours: "preFormal",
  offline_class_experiential_hours: "kelasExperiential",
  offline_class_social_hours: "kelasSocial",
  offline_class_formal_hours: "kelasFormal",
  project_assignment_experiential_hours: "projectExperiential",
  holiday_dates: "tanggalLibur",
  cost_amount: "nominalBiaya",
  service_fee: "biayaLayanan",
  participants: "peserta",
} as const;

/**
 * Tiga tahap PLDP beserta key tanggal dan durasinya di form. Durasi hanya
 * untuk jenis pembelajaran yang berlaku di tahap itu: Pre-Learning formal,
 * Kelas Tatap Muka ketiganya, Project Assignment experiential.
 */
const TAHAP = [
  {
    label: "Pre-Learning",
    mulai: "preMulai",
    selesai: "preSelesai",
    durasi: [{ jenis: "formal", key: "preFormal" }],
  },
  {
    label: "Kelas Tatap Muka",
    mulai: "kelasMulai",
    selesai: "kelasSelesai",
    durasi: [
      { jenis: "experiential", key: "kelasExperiential" },
      { jenis: "social", key: "kelasSocial" },
      { jenis: "formal", key: "kelasFormal" },
    ],
  },
  {
    label: "Project Assignment",
    mulai: "projectMulai",
    selesai: "projectSelesai",
    durasi: [{ jenis: "experiential", key: "projectExperiential" }],
  },
] as const;

type DurasiKey = (typeof TAHAP)[number]["durasi"][number]["key"];

/** Jumlah jam/hari seluruh jenis pembelajaran di satu tahap. */
function jamPerHari(
  values: AngkatanFormValues,
  tahap: (typeof TAHAP)[number],
): number {
  return tahap.durasi.reduce(
    (jumlah, durasi) => jumlah + Number(values[durasi.key] || 0),
    0,
  );
}

/** Penyelenggara boleh kosong: "Tanpa penyelenggara" ditaruh paling atas daftar awal. */
async function cariPenyelenggaraOpsional(query: string, signal: AbortSignal): Promise<SelectOption[]> {
  const options = await searchVendorOptions(query, signal);
  return query ? options : [{ value: "", label: "Tanpa penyelenggara" }, ...options];
}

type CaraPilihPeserta = "tabel" | "excel" | "manual";

const PESERTA_TABS: TabItem<CaraPilihPeserta>[] = [
  { value: "tabel", label: "Pilih dari Tabel Karyawan", icon: Table2 },
  { value: "excel", label: "Unggah Excel", icon: FileSpreadsheet },
  { value: "manual", label: "Isi Manual", icon: UserPlus },
];

interface AngkatanPldpFormProps {
  /** Mode ubah: id angkatan yang diedit */
  angkatanId?: string;
  /** Mode tambah: program yang langsung terpilih (dari tab di halaman daftar) */
  programIdAwal?: string;
}

/**
 * Form tambah/ubah angkatan PLDP:
 * 1. Informasi Angkatan — program, nomor, lokasi; bidang hanya untuk PLDP III & IV
 * 2. Jadwal             — tiga tahap (boleh dikosongkan) + durasi jam/hari dan
 *                        tanggal libur per tahap
 * 3. Biaya              — biaya per peserta + biaya layanan opsional
 * 4. Peserta            — centang karyawan atau unggah Excel
 */
export default function AngkatanPldpForm({
  angkatanId,
  programIdAwal,
}: AngkatanPldpFormProps) {
  const router = useRouter();
  const isEdit = Boolean(angkatanId);
  const [pesertaTab, setPesertaTab] = useState<CaraPilihPeserta>("tabel");

  const detail = useAsyncData(
    (signal) => getAngkatan(angkatanId as string, signal),
    {
      deps: [angkatanId],
      enabled: isEdit,
    },
  );
  const programs = useAsyncData(getProgramList);
  // pilihan akses entitas lain: Head Office dan seluruh Regional
  const aksesOptions = useAsyncData(getCostAllocationOptions);
  const { user } = useAuth();

  // isiOtomatis: nomor angkatan hasil hitungan tidak dianggap perubahan user
  const [values, setValues, dirty, isiOtomatis] = useFormValues(detail.data, toAngkatanFormValues, {
    ...emptyAngkatanForm,
    programId: programIdAwal ?? "",
  });

  // Bidang hanya muncul (dan wajib) untuk program yang dibagi per bidang.
  const punyaBidang =
    programs.data?.find((program) => program.id === values.programId)
      ?.punyaBidang ?? false;

  // --- Nomor angkatan otomatis (mode tambah) ---------------------------------
  // Diisi nomor terakhir + 1 di program terpilih. PLDP III & IV bernomor
  // sendiri per bidang, jadi baru bisa dihitung setelah bidangnya dipilih.
  // Nomor yang sudah diketik user untuk program & bidang ini tidak ditimpa.
  const bidangNomor = punyaBidang ? values.bidang : "";
  const kunciNomor = `${values.programId}|${bidangNomor}`;
  const siapHitungNomor =
    !isEdit && Boolean(values.programId) && Boolean(programs.data) && (!punyaBidang || Boolean(bidangNomor));
  const saranNomor = useAsyncData(
    (signal) => getNomorAngkatanBerikutnya(values.programId, bidangNomor || null, signal),
    { deps: [kunciNomor, siapHitungNomor], enabled: siapHitungNomor },
  );
  const saran = siapHitungNomor ? saranNomor.data : null;
  const [nomorDiketikUntuk, setNomorDiketikUntuk] = useState<string | null>(null);
  const [saranTerpakai, setSaranTerpakai] = useState<typeof saran>(null);
  const [kunciTerakhir, setKunciTerakhir] = useState(kunciNomor);

  // Program / bidang berganti: nomor otomatis yang lama tidak berlaku lagi.
  if (!isEdit && kunciNomor !== kunciTerakhir) {
    setKunciTerakhir(kunciNomor);
    if (nomorDiketikUntuk !== kunciNomor) {
      isiOtomatis((prev) => ({ ...prev, nomor: "" }));
    }
  }

  if (saran && saran !== saranTerpakai) {
    setSaranTerpakai(saran);
    if (nomorDiketikUntuk !== kunciNomor) {
      isiOtomatis((prev) => ({ ...prev, nomor: String(saran.berikutnya) }));
    }
  }

  const hintNomor = isEdit
    ? undefined
    : punyaBidang && !bidangNomor
      ? "Pilih bidang dulu, nomor angkatan terisi otomatis"
      : saran
        ? saran.terakhir === null
          ? "Belum ada angkatan sebelumnya, jadi dimulai dari 1"
          : `Angkatan terakhir: ${saran.terakhir}. Terisi otomatis, tetap bisa diubah.`
        : undefined;

  const kembaliKe = angkatanId
    ? `/dashboard/pldp/${angkatanId}`
    : "/dashboard/pldp";

  /** `Angkatan 3 "PLDP-I"`, sama dengan pesan hapus di daftar angkatan */
  const namaAngkatan = (form: AngkatanFormValues) => {
    const kode = programs.data?.find((program) => program.id === form.programId)?.kode;
    return `Angkatan ${form.nomor || "-"}${kode ? ` "${kode}"` : ""}`;
  };

  const { submit, saving, errors, formError } =
    useFormSubmit<AngkatanFormValues>({
      fieldMap: FIELD_MAP,
      successMessage: (form) =>
        `${namaAngkatan(form)} berhasil ${isEdit ? "disimpan" : "ditambahkan"}`,
      errorMessage: "Angkatan gagal disimpan",
      validate: (form) => {
        /** Tanggal selesai wajib kalau tanggal mulai diisi, dan tidak boleh sebelum mulainya. */
        const selesai = (mulai: string, akhir: string) =>
          (mulai ? requireText(akhir, "Tanggal Selesai") : undefined) ??
          notBefore(akhir, "Tanggal Selesai", mulai, "Tanggal Mulai");

        // Durasi wajib begitu tahapnya dijadwalkan (tanggal mulai diisi).
        const durasi: Partial<Record<DurasiKey, string | undefined>> = {};
        for (const tahap of TAHAP) {
          for (const item of tahap.durasi) {
            durasi[item.key] = form[tahap.mulai]
              ? requireText(
                  form[item.key],
                  JENIS_PEMBELAJARAN[item.jenis].label,
                )
              : undefined;
          }
        }

        return {
          ...durasi,
          programId: requireSelection(form.programId, "Program"),
          nomor:
            requireText(form.nomor, "Nomor Angkatan") ??
            mustBeNumeric(form.nomor, "Nomor Angkatan"),
          bidang: punyaBidang
            ? requireSelection(form.bidang, "Bidang")
            : undefined,
          preSelesai: selesai(form.preMulai, form.preSelesai),
          kelasSelesai: selesai(form.kelasMulai, form.kelasSelesai),
          projectSelesai: selesai(form.projectMulai, form.projectSelesai),
          biayaLayanan: form.adaBiayaLayanan
            ? requireText(form.biayaLayanan, "Biaya Layanan")
            : undefined,
        };
      },
      onSubmit: async (form) => {
        const saved = angkatanId
          ? await updateAngkatan(angkatanId, form, punyaBidang, detail.data?.versi ?? null)
          : await createAngkatan(form, punyaBidang);
        router.push(`/dashboard/pldp/${saved.id}`);
      },
    });

  // --- Pengubah isian --------------------------------------------------------
  // Dibungkus useCallback karena dipakai di kolom tabel peserta.

  const setField = useCallback(
    <K extends keyof AngkatanFormValues>(
      key: K,
      value: AngkatanFormValues[K],
    ) => setValues((prev) => ({ ...prev, [key]: value })),
    [setValues],
  );

  /**
   * Ubah tanggal satu tahap. Tanggal libur yang tidak lagi berada di tahap
   * mana pun langsung dibuang, supaya tidak ikut terkirim tanpa terlihat.
   */
  const changeDate = useCallback(
    (key: (typeof TAHAP)[number]["mulai" | "selesai"], tanggal: string) =>
      setValues((prev) => {
        const next = { ...prev, [key]: tanggal };
        return {
          ...next,
          tanggalLibur: pruneHolidays(
            prev.tanggalLibur,
            ...TAHAP.map((tahap): [string, string] => [
              next[tahap.mulai],
              next[tahap.selesai],
            ]),
          ),
        };
      }),
    [setValues],
  );

  const changeParticipants = useCallback(
    (peserta: PesertaPldp[]) => setValues((prev) => ({ ...prev, peserta })),
    [setValues],
  );

  const changeAkses = useCallback(
    (akses: AksesEntitas[]) => setValues((prev) => ({ ...prev, akses })),
    [setValues],
  );

  const removeParticipant = useCallback(
    (nik: string) =>
      setValues((prev) => ({
        ...prev,
        peserta: prev.peserta.filter((item) => item.nik !== nik),
      })),
    [setValues],
  );

  /** Hasil impor ditambahkan; NIK yang sudah ada di daftar tidak digandakan. */
  const applyImport = useCallback(
    (result: ImportPesertaResult) =>
      setValues((prev) => {
        const sudahAda = new Set(prev.peserta.map((item) => item.nik));
        return {
          ...prev,
          peserta: [
            ...prev.peserta,
            ...result.peserta.filter((item) => !sudahAda.has(item.nik)),
          ],
        };
      }),
    [setValues],
  );

  /** Peserta dari tab Isi Manual; no SAP-nya sudah dicek tidak ganda di sana. */
  const addParticipant = useCallback(
    (peserta: PesertaPldp) =>
      setValues((prev) =>
        prev.peserta.some((item) => item.nik === peserta.nik)
          ? prev
          : { ...prev, peserta: [...prev.peserta, peserta] },
      ),
    [setValues],
  );

  const nikTerpilih = useMemo(
    () => new Set(values.peserta.map((item) => item.nik)),
    [values.peserta],
  );

  // --- Nilai turunan ------------------------------------------------------------

  const jumlahPeserta = values.peserta.length;
  const nominal = Number(values.nominalBiaya || 0);
  const layanan = values.adaBiayaLayanan ? Number(values.biayaLayanan || 0) : 0;
  const total = hitungTotalBiaya(nominal, layanan, jumlahPeserta);
  const biayaUtama = nominal * jumlahPeserta;
  // Total jam per peserta di ketiga tahap (tahap yang belum dijadwalkan = 0)
  const totalJam = TAHAP.reduce(
    (jumlah, tahap) =>
      jumlah +
      jamPerHari(values, tahap) *
        effectiveDays(
          values.tanggalLibur,
          values[tahap.mulai],
          values[tahap.selesai],
        ),
    0,
  );
  const belumTerdaftar = values.peserta.filter((item) => item.pegawaiId === null);
  const belumLengkap = belumTerdaftar.filter(
    (item) => !item.belumTerdaftar || !dataLengkap(item.belumTerdaftar),
  ).length;

  const programOptions =
    programs.data?.map((program) => ({
      value: program.id,
      label: `${program.kode} · ${program.nama}`,
    })) ?? [];

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "PLDP", href: "/dashboard/pldp" },
        { label: isEdit ? "Ubah Angkatan" : "Tambah Angkatan" },
      ]}
      title={isEdit ? "Ubah Angkatan PLDP" : "Tambah Angkatan PLDP"}
      description="Lengkapi informasi, jadwal, biaya, dan peserta angkatan"
      backHref={kembaliKe}
      loading={detail.loading || programs.loading}
      loadingLabel="Memuat data angkatan..."
      error={formError ?? detail.error ?? programs.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Angkatan"}
      onSubmit={() => submit(values)}
    >
      {/* 1. Informasi Angkatan ---------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader title="Informasi Angkatan" />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Program" required error={errors.programId}>
            <Select
              value={values.programId}
              invalid={Boolean(errors.programId)}
              disabled={saving}
              placeholder="Pilih program..."
              options={programOptions}
              onChange={(event) => setField("programId", event.target.value)}
            />
          </Field>

          <Field label="Nomor Angkatan" required error={errors.nomor} hint={hintNomor}>
            <Input
              type="number"
              min={1}
              value={values.nomor}
              invalid={Boolean(errors.nomor)}
              disabled={saving}
              placeholder="Cth. 33"
              onChange={(event) => {
                setNomorDiketikUntuk(kunciNomor);
                setField("nomor", event.target.value);
              }}
            />
          </Field>

          {/* PLDP I & II tidak dibagi per bidang: isiannya dikunci "-" */}
          {punyaBidang ? (
            <Field
              label="Bidang"
              required
              error={errors.bidang}
              hint="Program ini dibagi per bidang"
            >
              <Select
                value={values.bidang}
                invalid={Boolean(errors.bidang)}
                disabled={saving}
                placeholder="Pilih bidang..."
                options={BIDANG_OPTIONS}
                onChange={(event) =>
                  setField("bidang", event.target.value as BidangPldp | "")
                }
              />
            </Field>
          ) : (
            <Field
              label="Bidang"
              hint={
                values.programId
                  ? "Program ini tidak dibagi per bidang"
                  : undefined
              }
            >
              <Input value="-" disabled readOnly />
            </Field>
          )}

          <Field label="Lokasi" error={errors.lokasi}>
            <Input
              value={values.lokasi}
              invalid={Boolean(errors.lokasi)}
              disabled={saving}
              placeholder="Cth. PT LPPAN Yogyakarta"
              onChange={(event) => setField("lokasi", event.target.value)}
            />
          </Field>

          {/* boleh kosong untuk sementara, sama dengan backend */}
          <Field
            label="Penyelenggara"
            error={errors.penyelenggaraId}
            hint="Opsional. Kosongkan kalau penyelenggaranya belum diketahui."
          >
            <SearchableSelect
              value={values.penyelenggaraId}
              selectedLabel={detail.data?.penyelenggara}
              invalid={Boolean(errors.penyelenggaraId)}
              disabled={saving}
              placeholder="Tanpa penyelenggara"
              searchPlaceholder="Cari nama, kota, atau email penyelenggara..."
              emptyMessage="Penyelenggara tidak ditemukan"
              loadOptions={cariPenyelenggaraOpsional}
              onChange={(value) => setField("penyelenggaraId", value)}
            />
          </Field>

          <EntityPelaporField
            value={values.entityPelapor}
            error={errors.entityPelapor}
            disabled={saving}
            onChange={(value) => setField("entityPelapor", value)}
          />
        </div>
      </Card>

      {/* 2. Jadwal ------------------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Jadwal Program"
          description="Isi durasi pembelajaran (jam/hari) tiap tahap dan tandai tanggal liburnya - Sabtu/Minggu tidak otomatis dihitung libur."
        />

        {/* `data-field-error` supaya halaman digulir ke sini kalau backend menolak liburnya */}
        {errors.tanggalLibur && (
          <div className="mt-4" data-field-error>
            <Alert tone="error">{errors.tanggalLibur}</Alert>
          </div>
        )}

        <div className="mt-5 space-y-6">
          {TAHAP.map((tahap, index) => {
            const mulai = values[tahap.mulai];
            const selesai = values[tahap.selesai];
            const hari = countDays(mulai || null, selesai || null);
            const efektif = effectiveDays(values.tanggalLibur, mulai, selesai);
            const jam = jamPerHari(values, tahap);

            return (
              <div
                key={tahap.label}
                className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-[12rem_1fr_1fr]"
              >
                <p className="flex items-center gap-2 pt-2 text-sm font-semibold text-slate-700 sm:pt-8">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-800">
                    {index + 1}
                  </span>
                  {tahap.label}
                </p>
                <Field label="Tanggal Mulai" error={errors[tahap.mulai]}>
                  <Input
                    type="date"
                    value={values[tahap.mulai]}
                    invalid={Boolean(errors[tahap.mulai])}
                    disabled={saving}
                    onChange={(event) =>
                      changeDate(tahap.mulai, event.target.value)
                    }
                  />
                </Field>
                <Field
                  label="Tanggal Selesai"
                  error={errors[tahap.selesai]}
                  hint={
                    !hari
                      ? undefined
                      : efektif < hari
                        ? `${efektif} hari efektif dari ${hari} hari`
                        : `${hari} hari`
                  }
                >
                  <Input
                    type="date"
                    value={values[tahap.selesai]}
                    min={values[tahap.mulai] || undefined}
                    invalid={Boolean(errors[tahap.selesai])}
                    disabled={saving}
                    onChange={(event) =>
                      changeDate(tahap.selesai, event.target.value)
                    }
                  />
                </Field>

                {/* Durasi pembelajaran tahap ini, jam/hari */}
                <div className="space-y-3 sm:col-start-2 sm:col-span-2">
                  <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-3">
                    {tahap.durasi.map((item) => (
                      <Field
                        key={item.key}
                        label={JENIS_PEMBELAJARAN[item.jenis].label}
                        required={Boolean(mulai)}
                        error={errors[item.key]}
                      >
                        <Input
                          type="number"
                          min={0}
                          max={24}
                          value={values[item.key]}
                          invalid={Boolean(errors[item.key])}
                          disabled={saving}
                          placeholder="Jam/Hari"
                          onChange={(event) =>
                            setField(item.key, event.target.value)
                          }
                        />
                      </Field>
                    ))}
                  </div>
                  {hari !== null && (
                    <p className="rounded-xl bg-slate-50 px-4 py-2.5 text-sm text-slate-600">
                      Total jam per peserta:{" "}
                      <span className="font-semibold text-slate-800">
                        {jam} jam/hari × {efektif} hari efektif ={" "}
                        {formatNumber(jam * efektif)} jam
                      </span>
                    </p>
                  )}
                </div>

                {hari !== null && (
                  <details
                    className="group sm:col-start-2 sm:col-span-2"
                    open={efektif < hari}
                  >
                    <summary className="cursor-pointer select-none text-sm font-medium text-primary-800 hover:text-primary-900">
                      Tanggal libur {tahap.label}
                      <span className="ml-2 font-normal text-slate-500">
                        ({hari - efektif} libur · {efektif} hari efektif)
                      </span>
                    </summary>
                    <div className="mt-3">
                      <HolidayDatePicker
                        startDate={mulai}
                        endDate={selesai}
                        value={values.tanggalLibur}
                        onChange={(tanggalLibur) =>
                          setField("tanggalLibur", tanggalLibur)
                        }
                        disabled={saving}
                      />
                    </div>
                  </details>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-6 rounded-xl bg-primary-50 px-4 py-3 text-sm text-slate-700">
          Total jam per peserta (ketiga tahap):{" "}
          <span className="font-bold text-primary-800">
            {formatNumber(totalJam)} jam
          </span>
        </p>
      </Card>

      {/* 3. Biaya -------------------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Biaya Program"
          description="Biaya dihitung per peserta; biaya layanan (bila ada) dihitung sekali per angkatan"
        />

        <div className="mt-5 space-y-5">
          <Field
            label="Biaya per Peserta"
            error={errors.nominalBiaya}
            hint="Dikalikan jumlah peserta. Kosongkan kalau biaya belum diketahui."
          >
            <CurrencyInput
              value={values.nominalBiaya}
              invalid={Boolean(errors.nominalBiaya)}
              disabled={saving}
              placeholder="Cth. 24.400.000"
              onValueChange={(digits) => setField("nominalBiaya", digits)}
            />
          </Field>

          <div className="space-y-3">
            <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary-700"
                checked={values.adaBiayaLayanan}
                disabled={saving}
                onChange={(event) =>
                  setField("adaBiayaLayanan", event.target.checked)
                }
              />
              Ada biaya layanan
            </label>

            {values.adaBiayaLayanan && (
              <Field
                label="Biaya Layanan"
                required
                error={errors.biayaLayanan}
                hint="Dihitung sekali per angkatan, tidak dikalikan jumlah peserta"
              >
                <CurrencyInput
                  value={values.biayaLayanan}
                  invalid={Boolean(errors.biayaLayanan)}
                  disabled={saving}
                  placeholder="Cth. 5.000.000"
                  onValueChange={(digits) => setField("biayaLayanan", digits)}
                />
              </Field>
            )}
          </div>

          <div className="space-y-1 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <p>
              Biaya peserta:{" "}
              <span className="text-slate-800">
                {`${formatRupiah(nominal)} × ${formatNumber(jumlahPeserta)} peserta = ${formatRupiah(biayaUtama)}`}
              </span>
            </p>
            {values.adaBiayaLayanan && (
              <p>
                Biaya layanan:{" "}
                <span className="text-slate-800">{formatRupiah(layanan)}</span>
              </p>
            )}
            <p className="pt-1 text-base">
              Total biaya angkatan:{" "}
              <span className="font-bold text-primary-800">
                {formatRupiah(total)}
              </span>
            </p>
          </div>
        </div>
      </Card>

      {/* 4. Peserta ------------------------------------------------------------ */}
      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              Pilih Peserta
              {/* spasi: tanpa ini nama heading menempel jadi "Peserta2 Dipilih" */}{" "}
              <Badge tone="emerald">{jumlahPeserta} Dipilih</Badge>
            </span>
          }
          description="Centang karyawan dari tabel, unggah dari Excel, atau isi manual peserta yang belum ada di data karyawan. Pilihan tetap tersimpan saat berpindah tab, halaman, atau pencarian."
          action={
            <TabBar
              tabs={PESERTA_TABS}
              value={pesertaTab}
              onChange={setPesertaTab}
            />
          }
        />

        {/* Semua tab selalu terpasang; yang tidak aktif hanya disembunyikan
            supaya halaman & filter tabel karyawan tidak ter-reset. */}
        <div className="mt-5" hidden={pesertaTab !== "tabel"}>
          <PilihKaryawanTable
            peserta={values.peserta}
            onChange={changeParticipants}
            toPeserta={participantFromEmployee}
            disabled={saving}
          />
        </div>

        <div className="mt-5" hidden={pesertaTab !== "excel"}>
          <UnggahPesertaPldp onImport={applyImport} />
        </div>

        <div className="mt-5" hidden={pesertaTab !== "manual"}>
          <TambahPesertaManual
            nikTerpilih={nikTerpilih}
            onAdd={addParticipant}
            disabled={saving}
          />
        </div>
      </Card>

      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Users aria-hidden className="h-5 w-5 text-slate-500" />
              Daftar Peserta Angkatan
            </span>
          }
          action={<Badge tone="emerald">{jumlahPeserta} Peserta</Badge>}
          description="Jabatan dan penempatan yang tampil adalah posisi peserta saat ini"
        />

        {errors.peserta && (
          <Alert tone="error" className="mt-4">
            {errors.peserta}
          </Alert>
        )}
        {belumTerdaftar.length > 0 && (
          <Alert tone="info" className="mt-4">
            {formatNumber(belumTerdaftar.length)} peserta belum ada di data karyawan dan
            disimpan sebagai peserta belum terdaftar
            {belumLengkap > 0 &&
              ` (${formatNumber(belumLengkap)} di antaranya nama, level BOD, atau regionalnya belum lengkap)`}
            . Datanya bisa dilengkapi di halaman{" "}
            <Link href={PESERTA_BELUM_TERDAFTAR_HREF} className="font-medium underline">
              Peserta Belum Terdaftar
            </Link>
            ; begitu No SAP-nya masuk data karyawan, peserta otomatis terhubung.
          </Alert>
        )}

        <div className="mt-5">
          <PesertaPldpTable
            peserta={values.peserta}
            onRemove={removeParticipant}
            disabled={saving}
          />
        </div>
      </Card>

      <AksesEntitasCard
        value={values.akses}
        onChange={changeAkses}
        options={aksesOptions.data ?? []}
        optionsLoading={aksesOptions.loading}
        optionsError={aksesOptions.error}
        pemilikId={values.entityPelapor || (user.entityId === null ? undefined : String(user.entityId))}
        keteranganEdit="Seperti Lihat, ditambah: entitas itu bisa menambah atau mengeluarkan karyawannya sendiri."
        disabled={saving}
      />
    </FormPageLayout>
  );
}
