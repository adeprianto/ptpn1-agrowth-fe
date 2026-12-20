"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import {
  Alert,
  Card,
  CardHeader,
  Field,
  Input,
  SearchableSelect,
  Select,
  useToast,
  type SelectOption,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { formatNumber } from "@/lib/format";
import { mustBeNumeric, notBefore, requireSelection, requireText } from "@/lib/validation";
import { getPesertaBelumTerdaftar } from "@/features/peserta-belum-terdaftar/api/peserta";
import {
  PESERTA_BELUM_TERDAFTAR_HREF,
  type PesertaBelumTerdaftar,
} from "@/features/peserta-belum-terdaftar/model/peserta";
import { createEmployee, findJabatanByName, getEmployeeFormOptions } from "../api/pegawai";
import {
  emptyPegawaiForm,
  JENIS_KELAMIN_OPTIONS,
  resolveEntityId,
  toEmployeePayload,
  toPegawaiFormValues,
  type PegawaiFormValues,
} from "../model/pegawaiForm";
import { PenempatanJabatanSection } from "./PenempatanJabatanSection";

const PEGAWAI_HREF = "/dashboard/pegawai";

interface TambahPegawaiFormProps {
  /** Peserta belum terdaftar yang didaftarkan; isian diisi dari datanya */
  pesertaId?: string | null;
}

/** Field backend -> isian form; entity ditandai di pilihan level penempatan. */
const FIELD_MAP: Record<string, keyof PegawaiFormValues> = {
  name: "nama",
  jenis_kelamin: "jenisKelamin",
  tempat_lahir: "tempatLahir",
  tanggal_lahir: "tanggalLahir",
  entity_id: "levelPenempatan",
  entity_operational_id: "entityOperationalId",
  position_title_id: "jabatanId",
  tanggal_acuan_masa_kerja: "tanggalMasuk",
  kso_non_kso: "statusKso",
  employee_group: "employeeGroup",
  employee_subgroup: "employeeSubgroup",
  person_grade: "personGrade",
  golongan_phdp: "golonganPhdp",
};

/**
 * Tambah pegawai manual. Dari halaman Peserta Belum Terdaftar, form ini
 * dibuka dengan `?peserta={id}`: nama, NIK (= no SAP), penempatan, dan
 * jabatannya diisi dari data peserta, dan setelah disimpan semua laporan PSDM,
 * angkatan PLDP, dan assessment peserta itu pindah ke pegawai baru.
 */
export function TambahPegawaiForm({ pesertaId = null }: TambahPegawaiFormProps) {
  const router = useRouter();
  const toast = useToast();

  const source = useAsyncData(
    async (signal) => {
      const [pilihan, peserta] = await Promise.all([
        getEmployeeFormOptions(signal),
        pesertaId ? getPesertaBelumTerdaftar(pesertaId, signal) : Promise.resolve(null),
      ]);
      // jabatan di laporan berupa teks bebas; dipilihkan hanya kalau namanya persis ada di master
      const jabatan = peserta ? await findJabatanByName(peserta.jabatan, signal).catch(() => null) : null;

      return { pilihan, peserta, jabatan };
    },
    { deps: [pesertaId] },
  );

  const [values, setValues, dirty] = useFormValues(
    source.data,
    (data) => toPegawaiFormValues(data.pilihan, data.peserta, data.jabatan),
    emptyPegawaiForm,
  );

  const pilihan = source.data?.pilihan ?? null;
  const peserta = source.data?.peserta ?? null;
  const sudahTerhubung = peserta?.status === "resolved";

  const { submit, saving, errors, formError } = useFormSubmit<PegawaiFormValues>({
    fieldMap: FIELD_MAP,
    validate: (form) => ({
      nama: requireText(form.nama, "Nama Lengkap"),
      nik: requireText(form.nik, "NIK") ?? mustBeNumeric(form.nik, "NIK"),
      regionalId:
        form.levelPenempatan !== "HO" && pilihan?.entities.some((e) => e.type === "REGIONAL")
          ? requireSelection(form.regionalId, "Regional")
          : undefined,
      unitId: form.levelPenempatan === "Unit" ? requireSelection(form.unitId, "Unit") : undefined,
      levelPenempatan:
        pilihan && !resolveEntityId(form, pilihan) && form.levelPenempatan === "HO"
          ? "Penempatan wajib dipilih"
          : undefined,
      jabatanId: requireSelection(form.jabatanId, "Jabatan"),
      tanggalMasuk: form.tanggalMasuk
        ? notBefore(form.tanggalMasuk, "Tanggal Masuk", form.tanggalLahir, "Tanggal Lahir")
        : undefined,
    }),
    onSubmit: async (form) => {
      if (!pilihan) return;
      const { id, relink, message } = await createEmployee(toEmployeePayload(form, pilihan, pesertaId));

      if (relink?.conflicts.length || relink?.assessment_conflicts.length) {
        toast.warning("Pegawai tersimpan, tetapi belum semua keikutsertaan dipindahkan", message);
      } else {
        toast.success(message);
      }
      router.push(`${PEGAWAI_HREF}/${id}`);
    },
  });

  function setField<K extends keyof PegawaiFormValues>(key: K, value: PegawaiFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const backHref = pesertaId ? `${PESERTA_BELUM_TERDAFTAR_HREF}/${pesertaId}` : PEGAWAI_HREF;
  const disabled = saving || sudahTerhubung;

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        pesertaId
          ? { label: "Peserta Belum Terdaftar", href: PESERTA_BELUM_TERDAFTAR_HREF }
          : { label: "Pegawai", href: PEGAWAI_HREF },
        { label: pesertaId ? "Daftarkan sebagai Pegawai" : "Tambah Pegawai" },
      ]}
      title={pesertaId ? "Daftarkan sebagai Pegawai" : "Tambah Pegawai Baru"}
      description={
        pesertaId
          ? "Tambahkan peserta ini ke data karyawan supaya riwayat pelatihannya tercatat atas namanya"
          : "Yang wajib hanya NIK, nama, penempatan, dan jabatan; sisanya bisa dilengkapi kemudian"
      }
      backHref={backHref}
      loading={source.loading && !source.data}
      loadingLabel="Memuat pilihan form..."
      error={formError ?? (source.error ? `Gagal memuat form: ${source.error}` : null)}
      saving={saving}
      submitLabel={pesertaId ? "Daftarkan Pegawai" : "Simpan Pegawai"}
      submitDisabledReason={
        sudahTerhubung ? "Peserta ini sudah terhubung ke data karyawan" : !pilihan ? "Form belum siap" : null
      }
      onSubmit={() => submit(values)}
    >
      {peserta && <PesertaBanner peserta={peserta} />}

      {pilihan && (
        <>
          <Card padding="roomy">
            <CardHeader title="Informasi Pribadi" />

            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Nama Lengkap" required htmlFor="pegawai-nama" error={errors.nama}>
                  <Input
                    id="pegawai-nama"
                    value={values.nama}
                    invalid={Boolean(errors.nama)}
                    disabled={disabled}
                    placeholder="Cth. Slamet Riyadi"
                    onChange={(event) => setField("nama", event.target.value)}
                  />
                </Field>

                <Field
                  label="NIK (SAP)"
                  required
                  htmlFor="pegawai-nik"
                  error={errors.nik}
                  hint={
                    peserta
                      ? peserta.sap
                        ? `No SAP di laporan: ${peserta.sap}. Ubah kalau salah ketik; no SAP peserta ikut diperbarui.`
                        : "Peserta ini belum punya no SAP di laporan; isi NIK-nya."
                      : undefined
                  }
                >
                  <Input
                    id="pegawai-nik"
                    value={values.nik}
                    invalid={Boolean(errors.nik)}
                    disabled={disabled}
                    inputMode="numeric"
                    placeholder="Cth. 1000234"
                    onChange={(event) => setField("nik", event.target.value)}
                  />
                </Field>

                <Field label="Jenis Kelamin" htmlFor="pegawai-jk" error={errors.jenisKelamin}>
                  <Select
                    id="pegawai-jk"
                    value={values.jenisKelamin}
                    disabled={disabled}
                    placeholder="Pilih..."
                    options={JENIS_KELAMIN_OPTIONS}
                    onChange={(event) => setField("jenisKelamin", event.target.value)}
                  />
                </Field>

                <Field label="Tempat Lahir" htmlFor="pegawai-tempat-lahir" error={errors.tempatLahir}>
                  <Input
                    id="pegawai-tempat-lahir"
                    value={values.tempatLahir}
                    disabled={disabled}
                    placeholder="Cth. Sumedang"
                    onChange={(event) => setField("tempatLahir", event.target.value)}
                  />
                </Field>

                <Field label="Tanggal Lahir" htmlFor="pegawai-tanggal-lahir" error={errors.tanggalLahir}>
                  <Input
                    id="pegawai-tanggal-lahir"
                    type="date"
                    value={values.tanggalLahir}
                    invalid={Boolean(errors.tanggalLahir)}
                    disabled={disabled}
                    onChange={(event) => setField("tanggalLahir", event.target.value)}
                  />
                </Field>

                <ChoiceField
                  id="pegawai-pendidikan"
                  label="Pendidikan Terakhir"
                  value={values.pendidikan}
                  options={pilihan.pendidikan}
                  error={errors.pendidikan}
                  disabled={disabled}
                  onChange={(value) => setField("pendidikan", value)}
                />

                <Field
                  label="Jurusan"
                  htmlFor="pegawai-jurusan"
                  error={errors.jurusan}
                  className="sm:col-span-2"
                >
                  <Input
                    id="pegawai-jurusan"
                    value={values.jurusan}
                    disabled={disabled}
                    placeholder="Cth. Agroteknologi"
                    onChange={(event) => setField("jurusan", event.target.value)}
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card padding="roomy">
            <CardHeader title="Penempatan & Jabatan" />

            <div className="mt-5">
              <PenempatanJabatanSection
                value={values}
                pilihan={pilihan}
                errors={errors}
                disabled={disabled}
                jabatanHint={
                  peserta?.jabatan
                    ? `Jabatan di laporan: ${peserta.jabatan}${peserta.levelBod ? ` (${peserta.levelBod})` : ""}. Pilih padanannya di master jabatan.`
                    : undefined
                }
                onChange={(penempatan) => setValues((prev) => ({ ...prev, ...penempatan }))}
              />
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Tanggal Masuk"
                htmlFor="pegawai-tanggal-masuk"
                error={errors.tanggalMasuk}
                hint="Acuan perhitungan masa kerja"
              >
                <Input
                  id="pegawai-tanggal-masuk"
                  type="date"
                  value={values.tanggalMasuk}
                  invalid={Boolean(errors.tanggalMasuk)}
                  disabled={disabled}
                  onChange={(event) => setField("tanggalMasuk", event.target.value)}
                />
              </Field>

              <ChoiceField
                id="pegawai-status"
                label="Status Kepegawaian"
                value={values.status}
                options={pilihan.status}
                error={errors.status}
                disabled={disabled}
                onChange={(value) => setField("status", value)}
              />
            </div>
          </Card>

          <Card padding="roomy">
            <CardHeader
              title="Data Kepegawaian"
              description="Pilihan mengikuti nilai yang dipakai data SAP"
            />

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <ChoiceField
                id="pegawai-group"
                label="Employee Group"
                value={values.employeeGroup}
                options={pilihan.employeeGroup}
                error={errors.employeeGroup}
                disabled={disabled}
                onChange={(value) => setField("employeeGroup", value)}
              />
              <ChoiceField
                id="pegawai-subgroup"
                label="Employee Subgroup"
                value={values.employeeSubgroup}
                options={pilihan.employeeSubgroup}
                error={errors.employeeSubgroup}
                disabled={disabled}
                onChange={(value) => setField("employeeSubgroup", value)}
              />
              <ChoiceField
                id="pegawai-kso"
                label="Status KSO"
                value={values.statusKso}
                options={pilihan.statusKso}
                error={errors.statusKso}
                disabled={disabled}
                onChange={(value) => setField("statusKso", value)}
              />
              <ChoiceField
                id="pegawai-grade"
                label="Person Grade"
                value={values.personGrade}
                options={pilihan.personGrade}
                error={errors.personGrade}
                disabled={disabled}
                onChange={(value) => setField("personGrade", value)}
              />
              <ChoiceField
                id="pegawai-phdp"
                label="Golongan PHDP"
                value={values.golonganPhdp}
                options={pilihan.golonganPhdp}
                error={errors.golonganPhdp}
                disabled={disabled}
                onChange={(value) => setField("golonganPhdp", value)}
              />
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              Import data SAP berikutnya memperbarui pegawai ini lewat NIK yang sama, jadi
              isian yang dikosongkan di sini bisa terisi dari SAP nanti.
            </div>
          </Card>
        </>
      )}
    </FormPageLayout>
  );
}

/** Ringkasan peserta yang sedang didaftarkan dan apa yang terjadi setelah disimpan. */
function PesertaBanner({ peserta }: { peserta: PesertaBelumTerdaftar }) {
  if (peserta.status === "resolved") {
    return (
      <Alert tone="warning" title="Peserta ini sudah terhubung ke data karyawan">
        {peserta.karyawan ? (
          <>
            Riwayat pelatihannya sudah tercatat atas nama{" "}
            <Link href={`${PEGAWAI_HREF}/${peserta.karyawan.id}`} className="font-medium underline">
              {peserta.karyawan.nik} · {peserta.karyawan.nama}
            </Link>
            .
          </>
        ) : (
          "Tidak perlu didaftarkan lagi."
        )}
      </Alert>
    );
  }

  const keikutsertaan = [
    peserta.jumlahLaporan ? `${formatNumber(peserta.jumlahLaporan)} laporan PSDM` : null,
    peserta.jumlahAngkatanPldp ? `${formatNumber(peserta.jumlahAngkatanPldp)} angkatan PLDP` : null,
  ].filter(Boolean);

  return (
    <Alert tone="info" title={`Mendaftarkan ${peserta.nama ?? "peserta"} dari Peserta Belum Terdaftar`}>
      Isian di bawah diambil dari data peserta; periksa NIK dan pilih jabatannya.
      {keikutsertaan.length > 0
        ? ` Setelah disimpan, ${keikutsertaan.join(" dan ")} miliknya dipindahkan ke pegawai ini.`
        : " Setelah disimpan, riwayat pelatihannya akan tercatat atas nama pegawai ini."}
    </Alert>
  );
}

interface ChoiceFieldProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/** Pilihan dari nilai data SAP; bisa dicari kalau pilihannya banyak. */
function ChoiceField({ id, label, value, options, error, disabled, onChange }: ChoiceFieldProps) {
  return (
    <Field label={label} htmlFor={id} error={error}>
      {options.length > 8 ? (
        <SearchableSelect
          id={id}
          value={value}
          selectedLabel={value || null}
          invalid={Boolean(error)}
          disabled={disabled}
          placeholder="Pilih..."
          options={options}
          onChange={(next) => onChange(next)}
        />
      ) : (
        <Select
          id={id}
          value={value}
          invalid={Boolean(error)}
          disabled={disabled}
          placeholder="Pilih..."
          options={options}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}
