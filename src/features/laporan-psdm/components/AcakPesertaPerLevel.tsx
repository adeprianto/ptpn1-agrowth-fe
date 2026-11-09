"use client";

import { useState } from "react";
import { Info, Shuffle } from "lucide-react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber } from "@/lib/format";
import { getEmployeeFilterOptions, getRandomEmployees } from "@/features/pegawai/api/pegawai";
import { BOD_LEVELS } from "@/features/organisasi/model/positionTitle";
import { levelBodLabel, type Pegawai } from "@/features/pegawai/model/pegawai";
import { toNumber } from "../model/laporan";

/** Dipakai selama pilihan level dari backend belum dimuat. */
const SEMUA_LEVEL: number[] = [...BOD_LEVELS];

interface HasilAcak {
  jumlah: number;
  /** Jumlah peserta hasil acak per level; `null` = jabatan tanpa level BOD */
  perLevel: [number | null, number][];
  /** Pesan untuk level yang pegawainya kurang dari permintaan */
  kekurangan: string[];
}

interface AcakPesertaPerLevelProps<TPeserta> {
  /** Dipanggil dengan peserta hasil acak; form mengganti daftar pesertanya dengan ini */
  onApply: (peserta: TPeserta[]) => void;
  /** Ubah karyawan hasil acak menjadi peserta form */
  toPeserta: (pegawai: Pegawai) => TPeserta;
  /** Acak hanya dari entity ini beserta unit di bawahnya; kosong = seluruh cakupan akun */
  entityId?: string;
  /** Jumlah peserta yang langsung terisi, mis. jumlah peserta laporan */
  jumlahAwal?: number | null;
  disabled?: boolean;
}

/**
 * Tab "Acak per Level" (Program Budaya): untuk kegiatan yang pesertanya tidak
 * tercatat satu per satu, mis. kegiatan daring.
 *
 * User mengisi jumlah peserta, lalu boleh membaginya per level BOD. Sisa yang
 * tidak dibagi diambil acak dari semua level. Karyawannya dipilih acak oleh
 * backend dari cakupan akun, lalu menggantikan daftar peserta di form —
 * setelah itu tetap bisa ditambah/dikurangi lewat tab lain.
 *
 * Dipakai form Laporan PSDM dan laporan entity Program Budaya; masing-masing
 * memberi `toPeserta` sendiri.
 */
export function AcakPesertaPerLevel<TPeserta>({
  onApply,
  toPeserta,
  entityId,
  jumlahAwal,
  disabled = false,
}: AcakPesertaPerLevelProps<TPeserta>) {
  const [jumlah, setJumlah] = useState(jumlahAwal ? String(jumlahAwal) : "");
  const [perLevel, setPerLevel] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasil, setHasil] = useState<HasilAcak | null>(null);

  // hanya level yang memang ada pegawainya di cakupan akun ini
  const { data: filterOptions } = useAsyncData(getEmployeeFilterOptions);
  const levels = filterOptions?.levelBod.length ? filterOptions.levelBod : SEMUA_LEVEL;

  const total = toNumber(jumlah);
  const terbagi = levels.reduce((sum, level) => sum + toNumber(perLevel[level] ?? ""), 0);
  const sisa = total - terbagi;
  const melebihi = sisa < 0;
  const bisaAcak = total > 0 && !melebihi && !loading && !disabled;

  async function handleAcak() {
    setLoading(true);
    setError(null);
    setHasil(null);

    const diminta = Object.fromEntries(
      levels.map((level) => [level, toNumber(perLevel[level] ?? "")]),
    );

    try {
      const pegawai = await getRandomEmployees(total, diminta, entityId);
      onApply(pegawai.map(toPeserta));

      const hitung = new Map<number | null, number>();
      for (const item of pegawai) hitung.set(item.levelBod, (hitung.get(item.levelBod) ?? 0) + 1);

      setHasil({
        jumlah: pegawai.length,
        perLevel: [...hitung.entries()],
        kekurangan: levels
          .filter((level) => (hitung.get(level) ?? 0) < diminta[level])
          .map(
            (level) =>
              `${levelBodLabel(level)}: hanya tersedia ${formatNumber(hitung.get(level) ?? 0)} dari ${formatNumber(diminta[level])} karyawan.`,
          ),
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p>
          Untuk kegiatan yang pesertanya tidak tercatat (mis. daring): isi jumlah peserta, bagi
          per level BOD bila perlu, lalu karyawan dipilih <b>secara acak</b>. Sisa yang tidak
          dibagi diambil acak dari semua level. Daftar peserta yang sudah dipilih akan{" "}
          <b>diganti</b>.
        </p>
      </div>

      <Field label="Jumlah Peserta" required>
        <Input
          type="number"
          min={1}
          value={jumlah}
          disabled={disabled || loading}
          placeholder="Cth. 100"
          onChange={(event) => setJumlah(event.target.value)}
        />
      </Field>

      <div>
        <p className="text-sm font-medium text-slate-700">Pembagian per Level BOD</p>
        <p className="mb-3 mt-0.5 text-xs text-slate-500">
          Opsional. Kosongkan level yang tidak ditentukan.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {levels.map((level) => (
            <Field key={level} label={levelBodLabel(level)}>
              <Input
                type="number"
                min={0}
                value={perLevel[level] ?? ""}
                invalid={melebihi}
                disabled={disabled || loading}
                placeholder="0"
                onChange={(event) =>
                  setPerLevel((prev) => ({ ...prev, [level]: event.target.value }))
                }
              />
            </Field>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`text-sm ${melebihi ? "text-rose-600" : "text-slate-600"}`}>
          {melebihi ? (
            <>
              Pembagian per level ({formatNumber(terbagi)}) melebihi jumlah peserta (
              {formatNumber(total)}).
            </>
          ) : total > 0 ? (
            <>
              Terbagi ke level:{" "}
              <span className="font-semibold text-slate-800">
                {formatNumber(terbagi)} dari {formatNumber(total)}
              </span>{" "}
              peserta
              {sisa > 0 && <> · {formatNumber(sisa)} sisanya diacak dari semua level</>}
            </>
          ) : (
            "Isi jumlah peserta terlebih dahulu."
          )}
        </p>

        <Button icon={Shuffle} loading={loading} disabled={!bisaAcak} onClick={handleAcak}>
          {loading ? "Mengacak peserta..." : "Acak Peserta"}
        </Button>
      </div>

      {error && (
        <Alert tone="error" onDismiss={() => setError(null)}>
          Gagal mengacak peserta: {error}
        </Alert>
      )}

      {hasil && (
        <Alert tone="success" onDismiss={() => setHasil(null)}>
          {formatNumber(hasil.jumlah)} peserta diacak dan menggantikan daftar peserta sebelumnya
          ({hasil.perLevel.map(([level, n]) => `${levelBodLabel(level)}: ${formatNumber(n)}`).join(" · ")}).
        </Alert>
      )}

      {hasil && hasil.jumlah < total && (
        <Alert tone="warning">
          Karyawan dalam cakupan akun ini hanya {formatNumber(hasil.jumlah)} orang, kurang dari{" "}
          {formatNumber(total)} peserta yang diminta.
        </Alert>
      )}

      {hasil && hasil.kekurangan.length > 0 && (
        <Alert tone="warning" title="Sebagian level kekurangan karyawan; sisanya diambil dari level lain:">
          <ul className="list-disc pl-5">
            {hasil.kekurangan.map((pesan) => (
              <li key={pesan}>{pesan}</li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}
