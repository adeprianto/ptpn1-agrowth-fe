"use client";

import { useMemo, useState, type Dispatch, type KeyboardEvent, type SetStateAction } from "react";
import { FileSpreadsheet, Pencil, Table2, UserPlus, Users, X } from "lucide-react";
import { cn } from "cn";
import { TABLE_HEAD_BORDER_CLASS, TABLE_HEAD_CLASS } from "@/components/shared/data-table";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  CurrencyInput,
  EmptyState,
  Field,
  SegmentedControl,
  TabBar,
  useToast,
  type TabItem,
} from "@/components/ui";
import { formatNumber, formatRupiah, orDash } from "@/lib/format";
import { levelBodLabel } from "@/features/pegawai/model/pegawai";
import { PilihKaryawanTable } from "@/features/laporan-psdm/components/PilihKaryawanTable";
import type { ImportPesertaResult } from "../api/importPeserta";
import {
  barisDariPegawai,
  biayaEfektif,
  gabungkanPeserta,
  JENIS_BIAYA_ASSESSMENT_OPTIONS,
  type BarisPeserta,
  type BiayaAssessment,
  type JenisBiayaAssessment,
} from "../model/assessment";
import { BelumTerdaftarBadge } from "./PesertaBadge";
import { PesertaManualForm } from "./PesertaManualForm";
import { PesertaManualModal } from "./PesertaManualModal";
import { UnggahPesertaAssessment } from "./UnggahPesertaAssessment";

type CaraPilihPeserta = "tabel" | "excel" | "manual";

const PESERTA_TABS: TabItem<CaraPilihPeserta>[] = [
  { value: "tabel", label: "Pilih dari Tabel Karyawan", icon: Table2 },
  { value: "excel", label: "Unggah Excel", icon: FileSpreadsheet },
  { value: "manual", label: "Tambah Manual", icon: UserPlus },
];

const HEAD_CELL = "whitespace-nowrap px-3 py-2.5 text-left font-medium";
const BODY_CELL = "px-3 py-2.5 align-top";

/** Enter di kotak biaya tidak boleh langsung menyimpan seluruh halaman. */
function tahanEnter(event: KeyboardEvent<HTMLElement>) {
  if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
}

interface PesertaBiayaSectionProps {
  baris: BarisPeserta[];
  setBaris: Dispatch<SetStateAction<BarisPeserta[]>>;
  biaya: BiayaAssessment;
  onBiayaChange: (biaya: BiayaAssessment) => void;
  /** Pesan error kotak nominal biaya */
  biayaError?: string;
  /** Nominal biaya wajib diisi (form tambah); di Kelola Peserta boleh kosong */
  biayaWajib?: boolean;
  /** Pesan error backend per baris (key baris -> pesan) */
  rowErrors?: Record<string, string[]>;
  disabled?: boolean;
}

/**
 * Tiga kartu di bawah informasi kegiatan, mengikuti form Laporan PSDM:
 * 1. Biaya Assessment       — satu-satunya tempat mengisi biaya: per peserta,
 *                             atau per kegiatan dibagi rata
 * 2. Peserta Assessment     — pilih dari tabel karyawan, unggah Excel, atau tambah manual
 * 3. Daftar Peserta & Biaya — peserta terpilih beserta total biayanya (hanya tampil)
 *
 * Dipakai form tambah kegiatan dan halaman Kelola Peserta & Biaya.
 */
export function PesertaBiayaSection({
  baris,
  setBaris,
  biaya,
  onBiayaChange,
  biayaError,
  biayaWajib = true,
  rowErrors = {},
  disabled = false,
}: PesertaBiayaSectionProps) {
  const toast = useToast();
  const [tab, setTab] = useState<CaraPilihPeserta>("tabel");
  const [diubah, setDiubah] = useState<BarisPeserta | null>(null);

  const perPeserta = biaya.jenis === "per_peserta";
  const nominal = Number(biaya.nominal || 0);
  const efektif = useMemo(() => biayaEfektif(baris, biaya), [baris, biaya]);
  const total = efektif.reduce((sum, value) => sum + value, 0);
  const belumTerdaftar = baris.filter((item) => !item.pegawaiId).length;
  // Kelola Peserta: kegiatan lama dengan biaya berbeda-beda per orang
  const pakaiBiayaTersimpan = perPeserta && biaya.nominal === "" && baris.some((item) => item.biayaAssessment !== "");

  function keluarkan(key: string) {
    setBaris((prev) => prev.filter((item) => item.key !== key));
  }

  function simpanManual(hasil: BarisPeserta, pesan: string) {
    setBaris((prev) =>
      prev.some((item) => item.key === hasil.key)
        ? prev.map((item) => (item.key === hasil.key ? hasil : item))
        : [...prev, hasil],
    );
    toast.success(pesan);
    setDiubah(null);
  }

  function terapkanImpor(result: ImportPesertaResult) {
    setBaris((prev) => gabungkanPeserta(prev, result.peserta));
  }

  return (
    <>
      {/* 2. Biaya Assessment ------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Biaya Assessment"
          description="Assessment hanya mencatat biaya assessment, tanpa biaya perjalanan dinas"
        />

        <div className="mt-5 space-y-5">
          <Field label="Jenis Biaya Assessment" required>
            <SegmentedControl<JenisBiayaAssessment>
              columns={2}
              options={JENIS_BIAYA_ASSESSMENT_OPTIONS}
              value={biaya.jenis}
              onChange={(jenis) => onBiayaChange({ ...biaya, jenis })}
            />
          </Field>

          <Field
            label={perPeserta ? "Biaya Assessment per Peserta" : "Biaya Assessment per Kegiatan"}
            required={biayaWajib || !perPeserta}
            error={biayaError}
            hint={
              perPeserta
                ? "Berlaku sama untuk setiap peserta yang dipilih."
                : "Satu nominal untuk seluruh kegiatan, dibagi rata ke setiap peserta."
            }
          >
            <div onKeyDown={tahanEnter}>
              <CurrencyInput
                value={biaya.nominal}
                invalid={Boolean(biayaError)}
                disabled={disabled}
                placeholder={perPeserta ? "Cth. 7.500.000" : "Cth. 150.000.000"}
                onValueChange={(nominalBaru) => onBiayaChange({ ...biaya, nominal: nominalBaru })}
              />
            </div>
          </Field>

          {pakaiBiayaTersimpan && (
            <Alert tone="info">
              Biaya peserta kegiatan ini berbeda-beda, jadi biaya tersimpan tiap peserta tetap dipakai.
              Isi biaya di atas untuk menyamakan biaya semua peserta.
            </Alert>
          )}

          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            {baris.length === 0 ? (
              "Pilih peserta untuk melihat total biaya assessment."
            ) : pakaiBiayaTersimpan ? (
              <>
                Total biaya tersimpan {formatNumber(baris.length)} peserta ={" "}
                <span className="font-semibold text-slate-800">{formatRupiah(total)}</span>
              </>
            ) : perPeserta ? (
              <>
                {formatRupiah(nominal)} × {formatNumber(baris.length)} peserta ={" "}
                <span className="font-semibold text-slate-800">{formatRupiah(total)}</span>
              </>
            ) : (
              <>
                {formatRupiah(nominal)} ÷ {formatNumber(baris.length)} peserta ≈{" "}
                <span className="font-semibold text-slate-800">
                  {formatRupiah(Math.floor(nominal / baris.length))} per peserta
                </span>
              </>
            )}
          </p>
        </div>
      </Card>

      {/* 3. Peserta Assessment ----------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              Peserta Assessment
              <Badge tone="emerald">{formatNumber(baris.length)} Dipilih</Badge>
            </span>
          }
          description="Pilih karyawan dari tabel, unggah daftar dari Excel, atau tambah manual peserta yang belum ada di data karyawan. Pilihan tetap tersimpan saat berpindah tab, halaman, atau pencarian."
          action={<TabBar tabs={PESERTA_TABS} value={tab} onChange={setTab} />}
        />

        {/* Semua tab selalu terpasang dan hanya disembunyikan, supaya halaman,
            filter, dan pencarian tabel karyawan tidak ter-reset saat pindah tab. */}
        <div className="mt-5" hidden={tab !== "tabel"}>
          <PilihKaryawanTable
            peserta={baris}
            onChange={setBaris}
            toPeserta={barisDariPegawai}
            disabled={disabled}
          />
        </div>

        <div className="mt-5" hidden={tab !== "excel"}>
          <UnggahPesertaAssessment onImport={terapkanImpor} />
        </div>

        <div className="mt-5" hidden={tab !== "manual"}>
          <PesertaManualForm baris={null} semuaBaris={baris} onSave={simpanManual} disabled={disabled} />
        </div>
      </Card>

      {/* 4. Daftar Peserta & Biaya ------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              Daftar Peserta & Biaya
              <Badge tone="emerald">{formatNumber(baris.length)} Peserta</Badge>
              {belumTerdaftar > 0 && (
                <Badge tone="amber" variant="outline">
                  {formatNumber(belumTerdaftar)} belum terdaftar
                </Badge>
              )}
            </span>
          }
          description="Biaya tiap peserta mengikuti isian di bagian Biaya Assessment."
        />

        {baris.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300">
            <EmptyState
              icon={Users}
              title="Belum ada peserta"
              description="Pilih peserta lewat tab di atas: tabel karyawan, unggah Excel, atau tambah manual."
            />
          </div>
        ) : (
          <>
            <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[960px] text-sm">
                <thead className={TABLE_HEAD_CLASS}>
                  <tr className={TABLE_HEAD_BORDER_CLASS}>
                    <th className={cn(HEAD_CELL, "w-12")}>No</th>
                    <th className={HEAD_CELL}>NIK</th>
                    <th className={cn(HEAD_CELL, "min-w-56")}>Nama Peserta</th>
                    <th className={HEAD_CELL}>Regional</th>
                    <th className={cn(HEAD_CELL, "min-w-40")}>Entity / Unit</th>
                    <th className={cn(HEAD_CELL, "min-w-48")}>Jabatan</th>
                    <th className={cn(HEAD_CELL, "text-right")}>Total Biaya</th>
                    <th className="w-20 px-2 py-2.5">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {baris.map((item, index) => {
                    const errorBaris = rowErrors[item.key];

                    return (
                      <tr key={item.key} className={errorBaris ? "bg-rose-50" : "bg-white"}>
                        <td className={cn(BODY_CELL, "tabular-nums text-slate-500")}>{index + 1}</td>
                        <td className={cn(BODY_CELL, "whitespace-nowrap font-mono text-xs text-slate-700")}>
                          {orDash(item.nik)}
                        </td>
                        <td className={BODY_CELL}>
                          <p className="font-medium text-slate-800">{item.nama}</p>
                          {!item.pegawaiId && (
                            <div className="mt-1">
                              <BelumTerdaftarBadge />
                            </div>
                          )}
                          {errorBaris?.map((pesan) => (
                            <p key={pesan} className="mt-1 text-xs font-medium text-rose-700">
                              {pesan}
                            </p>
                          ))}
                        </td>
                        <td className={cn(BODY_CELL, "whitespace-nowrap text-slate-700")}>{orDash(item.regional)}</td>
                        <td className={cn(BODY_CELL, "text-slate-700")}>{orDash(item.entityNama)}</td>
                        <td className={cn(BODY_CELL, "text-slate-700")}>
                          {orDash(item.jabatan)}
                          {item.levelBod !== null && (
                            <span className="block text-xs text-slate-500">{levelBodLabel(item.levelBod)}</span>
                          )}
                        </td>
                        <td className={cn(BODY_CELL, "whitespace-nowrap text-right tabular-nums text-slate-800")}>
                          {formatRupiah(efektif[index])}
                        </td>
                        <td className="px-2 py-2 align-top">
                          <div className="flex justify-end gap-1">
                            {!item.pegawaiId && (
                              <Button
                                variant="ghost"
                                size="sm"
                                icon={Pencil}
                                aria-label={`Ubah data ${item.nama}`}
                                disabled={disabled}
                                onClick={() => setDiubah(item)}
                              />
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={X}
                              aria-label={`Keluarkan ${item.nama}`}
                              disabled={disabled}
                              onClick={() => keluarkan(item.key)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
                  <tr>
                    <td className="px-3 py-3" colSpan={6}>
                      Total {formatNumber(baris.length)} peserta
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-primary-800">{formatRupiah(total)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {Object.keys(rowErrors).length > 0 && (
              <Alert tone="error" className="mt-4">
                Ada {formatNumber(Object.keys(rowErrors).length)} baris yang perlu diperbaiki (ditandai merah).
              </Alert>
            )}
          </>
        )}
      </Card>

      {diubah && (
        <PesertaManualModal
          baris={diubah}
          semuaBaris={baris}
          onClose={() => setDiubah(null)}
          onSave={simpanManual}
        />
      )}
    </>
  );
}

/**
 * Error 422 backend "participants.3.nik_sap" -> pesan di baris ke-4, dikunci
 * dengan key barisnya supaya tetap menempel walau urutan tabel berubah.
 */
export function errorPerBaris(
  errors: Record<string, string[]>,
  baris: BarisPeserta[],
): Record<string, string[]> {
  const hasil: Record<string, string[]> = {};
  Object.entries(errors).forEach(([field, messages]) => {
    if (!field.startsWith("participants.")) return;
    const key = baris[Number(field.split(".")[1])]?.key;
    if (key) hasil[key] = [...(hasil[key] ?? []), ...messages];
  });
  return hasil;
}
