"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarRange,
  FileSpreadsheet,
  Shuffle,
  Table2,
  User,
} from "lucide-react";
import { AksesEntitasCard } from "@/components/shared/AksesEntitasCard";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { HolidayDatePicker } from "@/components/shared/HolidayDatePicker";
import {
  Badge,
  Card,
  CardHeader,
  CurrencyInput,
  Field,
  Input,
  SearchableSelect,
  SegmentedControl,
  Select,
  StaticValue,
  TabBar,
  Textarea,
  type TabItem,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { useAuth } from "@/hooks/useAuth";
import type { AksesEntitas } from "@/lib/akses-laporan";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import { countDays, pruneHolidays } from "@/lib/holiday-dates";
import { notBefore, requireText, requireSelection } from "@/lib/validation";
import {
  getTraining,
  searchProgramLaporanOptions,
} from "@/features/program-pelatihan/api/pelatihan";
import { AcakPesertaPerLevel } from "./AcakPesertaPerLevel";
import { EntityPelaporField } from "./EntityPelaporField";
import { PesertaBiayaTable } from "./PesertaBiayaTable";
import { PilihKaryawanTable } from "./PilihKaryawanTable";
import { UnggahPesertaExcel } from "./UnggahPesertaExcel";
import { biayaImporDipakai, type ImportResult } from "../api/importPeserta";
import {
  createTrainingRealization,
  getCostAllocationOptions,
  getTrainingRealizationDetail,
  updateTrainingRealization,
} from "../api/laporan";
import {
  needsLocation,
  emptyLaporanForm,
  participantFromEmployee,
  countEffectiveDays,
  JENIS_BIAYA_PELATIHAN_LABEL,
  PESAN_ADA_PESERTA_BELUM_TERDAFTAR,
  PESAN_PELATIHAN_NONAKTIF,
  METODE_OPTIONS,
  toNumber,
  totalLearningCost,
  type BiayaPesertaField,
  type JenisBiayaPelatihan,
  type LaporanFormValues,
  type Peserta,
} from "../model/laporan";
import {
  KATEGORI_PSDM,
  PSDM_HUB,
  sectionBreadcrumb,
  type LaporanSection,
} from "../model/section";

const FINANCING_OPTIONS = KATEGORI_PSDM.map((kategori) => ({
  value: kategori.kode,
  label: kategori.nama,
}));

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  learning_method: "metode",
  learning_city: "kota",
  learning_location: "alamat",
  start_date: "tanggalMulai",
  end_date: "tanggalAkhir",
  holiday_dates: "tanggalLibur",
  learning_cost_type: "jenisBiaya",
  cost_allocation_entity_id: "alokasiBiaya",
  entity_id: "entityPelapor",
} as const;

const JENIS_BIAYA_OPTIONS = [
  {
    value: "per_person" as const,
    label: JENIS_BIAYA_PELATIHAN_LABEL.per_person,
    icon: User,
  },
  {
    value: "per_activity" as const,
    label: JENIS_BIAYA_PELATIHAN_LABEL.per_activity,
    icon: CalendarRange,
  },
];

/** Sama dengan label opsi di searchProgramLaporanOptions: "KODE · Nama". */
const labelProgram = (program: { kode: string | null; nama: string }) =>
  program.kode ? `${program.kode} · ${program.nama}` : program.nama;

/** Cara memilih peserta di bagian "Karyawan Peserta Pelatihan". */
type CaraPilihPeserta = "acak" | "tabel" | "excel";

const PESERTA_TABS: TabItem<CaraPilihPeserta>[] = [
  { value: "tabel", label: "Pilih dari Tabel Karyawan", icon: Table2 },
  { value: "excel", label: "Unggah Excel", icon: FileSpreadsheet },
];

/** Program Budaya: acak per level jadi cara utama, pilih manual tetap ada. */
const PESERTA_TABS_DENGAN_ACAK: TabItem<CaraPilihPeserta>[] = [
  { value: "acak", label: "Acak per Level", icon: Shuffle },
  ...PESERTA_TABS,
];

interface LaporanPsdmFormProps {
  /**
   * Mode tambah dari halaman program: program awal yang dilaporkan. Kosong =
   * dibuka dari tombol Tambah Laporan, user memilih programnya di form.
   */
  trainingId?: string;
  /** Mode ubah: id laporan yang diedit */
  laporanId?: string;
  /** Halaman konsolidasi atau satu kategori PSDM — menentukan judul dan link kembali */
  section: LaporanSection;
}

/**
 * Form tambah/ubah laporan realisasi pengembangan SDM.
 *
 * Urutan isinya mengikuti mockup:
 * 1. Rincian Pelatihan        — hanya tampil, dari program pembelajaran
 * 2. Waktu & Lokasi Pelatihan — termasuk tanggal libur di antara mulai & akhir
 * 3. Durasi Pelatihan         — jam/hari x hari efektif, sama untuk semua peserta
 * 4. Biaya Pelatihan          — per peserta, atau per kegiatan yang dibagi rata
 * 5. Karyawan Peserta         — centang karyawan dari direktori, unggah Excel,
 *                               atau acak per level BOD (Program Budaya)
 * 6. Informasi Peserta & Alokasi Biaya Riil — biaya perjalanan dinas per peserta
 */
export default function LaporanPsdmForm({
  trainingId,
  laporanId,
  section,
}: LaporanPsdmFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isEdit = Boolean(laporanId);
  // Admin bisa memindah laporan ke financing lain; "" = financing tetap
  const gantiFinancing = isEdit && user.isAdmin;
  const [financingBaru, setFinancingBaru] = useState("");
  // Jenis biaya yang dikunci halaman ini (Program Budaya: selalu per kegiatan)
  const jenisBiayaTetap = section.form.jenisBiaya;
  const pesertaTabs = section.form.pesertaAcak
    ? PESERTA_TABS_DENGAN_ACAK
    : PESERTA_TABS;
  const [pesertaTab, setPesertaTab] = useState<CaraPilihPeserta>(
    pesertaTabs[0].value,
  );

  // Mode ubah: muat laporannya dulu, id pelatihannya ikut dari situ.
  const laporan = useAsyncData(
    (signal) =>
      getTrainingRealizationDetail(
        laporanId as string,
        signal,
        jenisBiayaTetap,
      ),
    { deps: [laporanId, jenisBiayaTetap], enabled: isEdit },
  );

  // Mode tambah: program dipilih di form (awalnya dari URL kalau ada)
  const [programDipilih, setProgramDipilih] = useState(trainingId ?? "");
  const idPelatihan = isEdit
    ? laporan.data?.trainingId
    : programDipilih || undefined;

  const pelatihan = useAsyncData(
    (signal) => getTraining(idPelatihan as string, signal),
    {
      deps: [idPelatihan],
      enabled: Boolean(idPelatihan),
    },
  );

  // Pilihan Alokasi Biaya: Head Office dan seluruh Regional
  const alokasiOptions = useAsyncData(getCostAllocationOptions);

  const [values, setValues, dirty] = useFormValues(
    laporan.data,
    (data) => data.form,
    jenisBiayaTetap
      ? { ...emptyLaporanForm, jenisBiaya: jenisBiayaTetap }
      : emptyLaporanForm,
  );

  // Kembali ke halaman asal: halaman program (ubah / tambah dari halaman
  // program), atau daftar financing (tombol Tambah Laporan).
  const asalId = isEdit ? idPelatihan : trainingId;
  const kembaliKe = asalId
    ? `${section.basePath}/pelatihan/${asalId}`
    : section.basePath;

  const { submit, saving, errors, formError } =
    useFormSubmit<LaporanFormValues>({
      fieldMap: FIELD_MAP,
      // laporan dikenali dari periodenya; satu pelatihan bisa punya banyak laporan
      successMessage: (form) =>
        `Laporan realisasi "${formatDateRange(form.tanggalMulai, form.tanggalAkhir)}" berhasil ${
          isEdit ? "disimpan" : "ditambahkan"
        }`,
      errorMessage: "Laporan realisasi gagal disimpan",
      // Peserta tidak dicek di sini: tombol Simpan sudah mati selama belum ada
      // karyawan yang dipilih (lihat `alasanTidakBisaSimpan`).
      validate: (form) => ({
        tanggalMulai: requireText(form.tanggalMulai, "Tanggal Mulai"),
        tanggalAkhir:
          requireText(form.tanggalAkhir, "Tanggal Akhir") ??
          notBefore(
            form.tanggalAkhir,
            "Tanggal Akhir",
            form.tanggalMulai,
            "Tanggal Mulai",
          ),
        metode: requireSelection(form.metode, "Metode Pelatihan"),
        jamExperiential: requireText(
          form.jamExperiential,
          "Experiential Learning",
        ),
        jamSocial: requireText(form.jamSocial, "Social Learning"),
        jamFormal: requireText(form.jamFormal, "Formal Learning"),
        alokasiBiaya: requireSelection(form.alokasiBiaya, "Alokasi Biaya"),
        biayaPelatihan: requireText(form.biayaPelatihan, "Biaya Pelatihan"),
      }),
      onSubmit: async (form) => {
        // tanpa ini toast "berhasil" muncul padahal tidak ada yang dikirim
        if (!idPelatihan)
          throw new Error(
            isEdit
              ? "Data pelatihan belum selesai dimuat. Coba lagi."
              : "Pilih program pembelajaran yang dilaporkan.",
          );

        // financing laporan baru = financing halaman ini; saat ubah, tetap
        // kecuali admin memindahnya
        if (laporanId) {
          await updateTrainingRealization(
            laporanId,
            idPelatihan,
            form,
            laporan.data?.versi ?? null,
            financingBaru,
          );
        } else {
          if (!section.kategoriRkap)
            throw new Error("Laporan baru hanya bisa ditambah dari halaman kategori pembiayaan.");
          await createTrainingRealization(idPelatihan, form, section.kategoriRkap);
        }

        // setelah simpan: daftar laporan program yang dilaporkan, di halaman
        // financing barunya kalau laporan dipindah dari halaman financing
        const slugBaru = KATEGORI_PSDM.find((kategori) => kategori.kode === financingBaru)?.slug;
        const basePath =
          slugBaru && section.kategoriRkap ? `${PSDM_HUB.href}/${slugBaru}` : section.basePath;
        router.push(`${basePath}/pelatihan/${idPelatihan}`);
      },
    });

  // --- Pengubah isian --------------------------------------------------------
  // Dibungkus useCallback supaya identitasnya tetap: tabel peserta memakai
  // fungsi ini di kolomnya, dan kotak isian biaya tidak boleh kehilangan fokus.

  const setField = useCallback(
    <K extends keyof LaporanFormValues>(key: K, value: LaporanFormValues[K]) =>
      setValues((prev) => ({ ...prev, [key]: value })),
    [setValues],
  );

  const changeAkses = useCallback(
    (akses: AksesEntitas[]) => setValues((prev) => ({ ...prev, akses })),
    [setValues],
  );

  const changeParticipants = useCallback(
    (peserta: Peserta[]) => setValues((prev) => ({ ...prev, peserta })),
    [setValues],
  );

  /**
   * Tanggal libur di luar rentang baru langsung dibuang, supaya libur yang
   * sudah tidak terlihat tidak ikut terkirim.
   */
  const changeDate = useCallback(
    (key: "tanggalMulai" | "tanggalAkhir", tanggal: string) =>
      setValues((prev) => {
        const next = { ...prev, [key]: tanggal };
        return {
          ...next,
          tanggalLibur: pruneHolidays(prev.tanggalLibur, [
            next.tanggalMulai,
            next.tanggalAkhir,
          ]),
        };
      }),
    [setValues],
  );

  /**
   * Hasil impor Excel mengganti seluruh daftar peserta. Biaya di file ikut
   * diisi beserta jenisnya (template Program Budaya: per kegiatan, template
   * lain: per peserta) — kecuali jenis biaya dikunci halaman ini dan jenis di
   * file berbeda; biaya di file lalu diabaikan.
   */
  const applyImport = useCallback(
    (result: ImportResult) =>
      setValues((prev) => ({
        ...prev,
        peserta: result.peserta,
        ...(biayaImporDipakai(result, jenisBiayaTetap) && {
          jenisBiaya: result.jenisBiaya,
          biayaPelatihan: result.biayaPelatihan as string,
        }),
      })),
    [setValues, jenisBiayaTetap],
  );

  const changeParticipantCost = useCallback(
    (pegawaiId: string, field: BiayaPesertaField, nilai: number) =>
      setValues((prev) => ({
        ...prev,
        peserta: prev.peserta.map((item) =>
          item.pegawaiId === pegawaiId ? { ...item, [field]: nilai } : item,
        ),
      })),
    [setValues],
  );

  const removeParticipant = useCallback(
    (pegawaiId: string) =>
      setValues((prev) => ({
        ...prev,
        peserta: prev.peserta.filter((item) => item.pegawaiId !== pegawaiId),
      })),
    [setValues],
  );

  // --- Nilai turunan untuk ditampilkan ----------------------------------------

  const hariKalender = countDays(values.tanggalMulai, values.tanggalAkhir);
  const hari = countEffectiveDays(values);
  const nominalBiaya = toNumber(values.biayaPelatihan);
  const jumlahPeserta = values.peserta.length;
  const perPeserta = values.jenisBiaya === "per_person";
  const jamPerHari =
    toNumber(values.jamExperiential) +
    toNumber(values.jamSocial) +
    toNumber(values.jamFormal);
  const data = pelatihan.data;
  // Financing laporan baru = halaman ini; laporan yang diubah memakai
  // financing-nya sendiri (hanya admin yang bisa memindahnya).
  const financingKode = financingBaru || laporan.data?.kategoriBiayaKode || "";
  const financing = isEdit ? (laporan.data?.kategoriBiayaNama ?? null) : section.title;
  // Tombol Simpan dimatikan dengan alasan berikut (yang pertama cocok dipakai):
  // 1. pelatihannya non-aktif -> laporan dikunci
  // 2. ada peserta belum terdaftar (hasil upload): form hanya mengenal karyawan,
  //    jadi menyimpan di sini akan membuang peserta itu
  // 3. belum ada peserta yang dipilih
  const alasanTidakBisaSimpan = !idPelatihan
    ? "Pilih program pembelajaran yang dilaporkan."
    : data && !data.aktif
      ? PESAN_PELATIHAN_NONAKTIF
      : values.peserta.some((peserta) => peserta.belumTerdaftar)
        ? PESAN_ADA_PESERTA_BELUM_TERDAFTAR
        : values.peserta.length === 0
          ? "Pilih minimal satu karyawan peserta untuk menyimpan."
          : null;
  const judul = isEdit
    ? `Ubah ${section.reportTitle}`
    : `Tambah ${section.reportTitle}`;

  return (
    <FormPageLayout
      dirty={dirty || financingBaru !== ""}
      variant="plain"
      breadcrumb={[
        ...sectionBreadcrumb(section),
        ...(asalId ? [{ label: data?.nama ?? "Pelatihan", href: kembaliKe }] : []),
        { label: isEdit ? "Ubah Laporan" : "Tambah Laporan" },
      ]}
      title={judul}
      description={`Lengkapi Data ${section.reportTitle}`}
      backHref={kembaliKe}
      // Ganti program di form tidak menutup seluruh form: rinciannya saja yang menunggu
      loading={laporan.loading || (Boolean(asalId) && pelatihan.loading && !data)}
      loadingLabel="Memuat data laporan..."
      error={formError ?? laporan.error ?? pelatihan.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Laporan"}
      submitDisabledReason={alasanTidakBisaSimpan}
      onSubmit={() => submit(values)}
    >
      {/* 1. Rincian Pelatihan ------------------------------------------------ */}
      <Card padding="roomy">
        <CardHeader
          title="Rincian Pelatihan"
          description={
            isEdit
              ? "Terisi otomatis dari program pembelajaran yang dilaporkan"
              : "Pilih program pembelajaran yang dilaporkan; rinciannya terisi otomatis"
          }
        />

        <div className="mt-5 space-y-5">
          {isEdit ? (
            <Field label="Nama Pelatihan">
              <StaticValue>{data?.nama}</StaticValue>
            </Field>
          ) : (
            <Field
              label="Program Pembelajaran"
              required
              hint={
                pelatihan.loading
                  ? "Memuat rincian program..."
                  : "Program aktif. Program yang sama boleh dilaporkan di beberapa kategori pembiayaan."
              }
            >
              <SearchableSelect
                value={programDipilih}
                selectedLabel={data ? labelProgram(data) : null}
                loadOptions={searchProgramLaporanOptions}
                placeholder="Pilih program..."
                searchPlaceholder="Cari kode atau nama program..."
                emptyMessage="Program aktif tidak ditemukan"
                disabled={saving}
                onChange={(value) => setProgramDipilih(value)}
              />
            </Field>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {gantiFinancing ? (
              <Field
                label="Kategori Pembiayaan"
                hint={
                  financingBaru && financingBaru !== laporan.data?.kategoriBiayaKode
                    ? `Dipindah dari ${financing}. Realisasi RKAP ikut pindah ke kategori pembiayaan baru.`
                    : "Admin: ganti untuk memindah laporan ke kategori pembiayaan lain"
                }
              >
                <Select
                  value={financingKode}
                  disabled={saving}
                  options={FINANCING_OPTIONS}
                  onChange={(event) => setFinancingBaru(event.target.value)}
                />
              </Field>
            ) : (
              <Field
                label="Kategori Pembiayaan"
                hint={
                  isEdit
                    ? "Tidak bisa diubah. Hubungi admin untuk memindah laporan ke kategori pembiayaan lain."
                    : "Mengikuti halaman tempat laporan ini dibuat"
                }
              >
                <StaticValue>{financing}</StaticValue>
              </Field>
            )}
            <Field
              label="Jenis Pengembangan"
              hint="Mengikuti program pembelajaran"
            >
              <StaticValue>{data?.jenisPsdmLabel ?? null}</StaticValue>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Penyelenggara Pelatihan">
              <StaticValue>{data?.penyelenggara}</StaticValue>
            </Field>
            <Field label="Jenis Kompetensi">
              <StaticValue>{data?.jenisKompetensiLabel}</StaticValue>
            </Field>
            <Field label="Bidang">
              <StaticValue>{data?.bidangLabel}</StaticValue>
            </Field>
          </div>

          <Field label="Deskripsi Pelatihan">
            <StaticValue>{data?.deskripsi}</StaticValue>
          </Field>

          <EntityPelaporField
            value={values.entityPelapor}
            error={errors.entityPelapor}
            disabled={saving}
            onChange={(value) => setField("entityPelapor", value)}
          />
        </div>
      </Card>

      {/* 2. Waktu & Lokasi Pelatihan ---------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Waktu & Lokasi Pelatihan"
          description="Waktu dan lokasi pelatihan yang dilaksanakan"
        />

        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Tanggal Mulai" required error={errors.tanggalMulai}>
              <Input
                type="date"
                value={values.tanggalMulai}
                invalid={Boolean(errors.tanggalMulai)}
                disabled={saving}
                onChange={(event) =>
                  changeDate("tanggalMulai", event.target.value)
                }
              />
            </Field>

            <Field
              label="Tanggal Akhir"
              required
              error={errors.tanggalAkhir}
              hint={
                hariKalender > 0 ? `${hariKalender} hari kalender` : undefined
              }
            >
              <Input
                type="date"
                value={values.tanggalAkhir}
                min={values.tanggalMulai || undefined}
                invalid={Boolean(errors.tanggalAkhir)}
                disabled={saving}
                onChange={(event) =>
                  changeDate("tanggalAkhir", event.target.value)
                }
              />
            </Field>
          </div>

          <div data-field-error={errors.tanggalLibur ? true : undefined}>
            <p className="text-sm font-medium text-slate-700">Tanggal Libur</p>
            <p className="mb-3 mt-0.5 text-xs text-slate-500">
              Klik tanggal yang libur (bisa lebih dari satu). Sabtu/Minggu tidak
              otomatis dihitung libur.
            </p>
            <HolidayDatePicker
              startDate={values.tanggalMulai}
              endDate={values.tanggalAkhir}
              value={values.tanggalLibur}
              onChange={(tanggalLibur) =>
                setField("tanggalLibur", tanggalLibur)
              }
              disabled={saving}
              error={errors.tanggalLibur}
            />
          </div>

          <Field label="Metode Pelatihan" required error={errors.metode}>
            <Select
              value={values.metode}
              invalid={Boolean(errors.metode)}
              disabled={saving}
              placeholder="Pilih..."
              options={METODE_OPTIONS}
              onChange={(event) => setField("metode", event.target.value)}
            />
          </Field>

          {/* Lokasi hanya untuk pelatihan yang ada tatap mukanya */}
          {needsLocation(values.metode) && (
            <>
              <Field label="Kota Pelatihan" error={errors.kota}>
                <Input
                  value={values.kota}
                  invalid={Boolean(errors.kota)}
                  disabled={saving}
                  placeholder="Cth. Jakarta Selatan"
                  onChange={(event) => setField("kota", event.target.value)}
                />
              </Field>

              <Field label="Lokasi Pelatihan (Alamat)" error={errors.alamat}>
                <Textarea
                  value={values.alamat}
                  invalid={Boolean(errors.alamat)}
                  disabled={saving}
                  placeholder="Cth. Hotel Gran Melia Jakarta, Jl. H. R. Rasuna Said Kav. X-0, Kuningan Timur, Setiabudi"
                  onChange={(event) => setField("alamat", event.target.value)}
                />
              </Field>
            </>
          )}
        </div>
      </Card>

      {/* 3. Durasi Pelatihan -------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Durasi Pelatihan"
          description="Durasi pembelajaran dalam jam per hari (jam/hari), berlaku untuk semua peserta"
        />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Field
            label="Experiential Learning"
            required
            error={errors.jamExperiential}
          >
            <Input
              type="number"
              min={0}
              value={values.jamExperiential}
              invalid={Boolean(errors.jamExperiential)}
              disabled={saving}
              placeholder="Jam/Hari"
              onChange={(event) =>
                setField("jamExperiential", event.target.value)
              }
            />
          </Field>

          <Field label="Social Learning" required error={errors.jamSocial}>
            <Input
              type="number"
              min={0}
              value={values.jamSocial}
              invalid={Boolean(errors.jamSocial)}
              disabled={saving}
              placeholder="Jam/Hari"
              onChange={(event) => setField("jamSocial", event.target.value)}
            />
          </Field>

          <Field label="Formal Learning" required error={errors.jamFormal}>
            <Input
              type="number"
              min={0}
              value={values.jamFormal}
              invalid={Boolean(errors.jamFormal)}
              disabled={saving}
              placeholder="Jam/Hari"
              onChange={(event) => setField("jamFormal", event.target.value)}
            />
          </Field>
        </div>

        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Total jam per peserta:{" "}
          <span className="font-semibold text-slate-800">
            {jamPerHari} jam/hari × {hari} hari efektif ={" "}
            {formatNumber(jamPerHari * hari)} jam
          </span>
        </p>
      </Card>

      {/* 4. Biaya Pelatihan --------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Biaya Pelatihan"
          description="Rincian pembiayaan pelatihan dan alokasi anggaran"
        />

        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Alokasi Biaya" required error={errors.alokasiBiaya}>
              <Select
                value={values.alokasiBiaya}
                invalid={Boolean(errors.alokasiBiaya)}
                disabled={saving}
                placeholder="Pilih Head Office / Regional..."
                options={alokasiOptions.data ?? []}
                onChange={(event) =>
                  setField("alokasiBiaya", event.target.value)
                }
              />
            </Field>
          </div>

          {/* dikunci halaman ini (Program Budaya selalu per kegiatan): tidak perlu dipilih */}
          {!jenisBiayaTetap && (
            <Field
              label="Jenis Biaya Pelatihan"
              required
              error={errors.jenisBiaya}
            >
              <SegmentedControl<JenisBiayaPelatihan>
                columns={2}
                options={JENIS_BIAYA_OPTIONS}
                value={values.jenisBiaya}
                onChange={(jenis) => setField("jenisBiaya", jenis)}
              />
            </Field>
          )}

          <Field
            label={
              perPeserta
                ? "Biaya Pelatihan per Peserta"
                : "Biaya Pelatihan per Kegiatan"
            }
            required
            error={errors.biayaPelatihan}
            hint={
              perPeserta
                ? "Berlaku sama untuk setiap peserta yang dipilih"
                : "Satu nominal untuk seluruh kegiatan, dibagi rata ke setiap peserta"
            }
          >
            <CurrencyInput
              value={values.biayaPelatihan}
              invalid={Boolean(errors.biayaPelatihan)}
              disabled={saving}
              placeholder={perPeserta ? "Cth. 7.500.000" : "Cth. 75.000.000"}
              onValueChange={(digits) => setField("biayaPelatihan", digits)}
            />
          </Field>

          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            {perPeserta ? (
              <>
                Total biaya pelatihan: {formatRupiah(nominalBiaya)} ×{" "}
                {formatNumber(jumlahPeserta)} peserta ={" "}
                <span className="font-semibold text-slate-800">
                  {formatRupiah(
                    totalLearningCost(
                      values.jenisBiaya,
                      nominalBiaya,
                      jumlahPeserta,
                    ),
                  )}
                </span>
              </>
            ) : jumlahPeserta > 0 ? (
              <>
                {formatRupiah(nominalBiaya)} ÷ {formatNumber(jumlahPeserta)}{" "}
                peserta ≈{" "}
                <span className="font-semibold text-slate-800">
                  {formatRupiah(Math.floor(nominalBiaya / jumlahPeserta))} per
                  peserta
                </span>
              </>
            ) : (
              "Pilih peserta untuk melihat pembagian biaya per peserta."
            )}
          </p>
        </div>
      </Card>

      {/* 5. Karyawan Peserta Pelatihan --------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              Karyawan Peserta Pelatihan
              {/* spasi: tanpa ini nama heading menempel jadi "Pelatihan2 Dipilih" */}{" "}
              <Badge tone="emerald">{values.peserta.length} Dipilih</Badge>
            </span>
          }
          description={
            section.form.pesertaAcak
              ? "Acak karyawan per level BOD, pilih dari tabel, atau unggah daftar dari Excel. Hasil acak tetap bisa ditambah/dikurangi lewat tabel karyawan."
              : "Pilih karyawan dari tabel atau unggah daftar dari Excel. Pilihan tetap tersimpan saat berpindah tab, halaman, atau pencarian."
          }
          action={
            <TabBar
              tabs={pesertaTabs}
              value={pesertaTab}
              onChange={setPesertaTab}
            />
          }
        />

        {/* Semua tab selalu terpasang; yang tidak aktif hanya disembunyikan
            (`hidden`). Dengan begitu halaman, filter, dan pencarian tabel
            karyawan tidak ter-reset saat berpindah tab. */}
        {section.form.pesertaAcak && (
          <div className="mt-5" hidden={pesertaTab !== "acak"}>
            <AcakPesertaPerLevel
              onApply={changeParticipants}
              toPeserta={participantFromEmployee}
              disabled={saving}
            />
          </div>
        )}

        <div className="mt-5" hidden={pesertaTab !== "tabel"}>
          <PilihKaryawanTable
            peserta={values.peserta}
            onChange={changeParticipants}
            toPeserta={participantFromEmployee}
            disabled={saving}
          />
        </div>

        <div className="mt-5" hidden={pesertaTab !== "excel"}>
          <UnggahPesertaExcel
            trainingId={idPelatihan}
            onImport={applyImport}
            jenisBiayaTetap={jenisBiayaTetap}
          />
        </div>
      </Card>

      {/* 6. Informasi Peserta & Alokasi Biaya Riil --------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Informasi Peserta & Alokasi Biaya Riil"
          action={<Badge tone="emerald">{values.peserta.length} Peserta Terpilih</Badge>}
          description="Isi biaya perjalanan dinas (transport, per diem, penginapan) untuk tiap peserta"
        />

        <div className="mt-5">
          <PesertaBiayaTable
            peserta={values.peserta}
            jenisBiaya={values.jenisBiaya}
            biayaPelatihan={nominalBiaya}
            onCostChange={changeParticipantCost}
            onRemove={removeParticipant}
            disabled={saving}
          />
        </div>
      </Card>

      {/* 7. Akses entitas lain ------------------------------------------------ */}
      <AksesEntitasCard
        value={values.akses}
        onChange={changeAkses}
        options={alokasiOptions.data ?? []}
        optionsLoading={alokasiOptions.loading}
        optionsError={alokasiOptions.error}
        pemilikId={values.entityPelapor || (user.entityId === null ? undefined : String(user.entityId))}
        keteranganEdit="Seperti Lihat, ditambah: entitas itu bisa menambah atau mengeluarkan karyawannya sendiri dan mengisi biaya perjalanan dinasnya."
        disabled={saving}
      />
    </FormPageLayout>
  );
}
