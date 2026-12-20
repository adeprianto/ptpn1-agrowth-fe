"use client";

import { useCallback, useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, useToast } from "@/components/ui";
import { useUnsavedChangesGuard } from "@/components/shared/UnsavedChangesProvider";
import { formatNumber } from "@/lib/format";
import { isEqualDeep } from "@/lib/is-equal-deep";
import { updateOwnParticipants } from "../api/laporan";
import {
  participantFromEmployee,
  type BiayaPesertaField,
  type JenisBiayaPelatihan,
  type Peserta,
} from "../model/laporan";
import { PesertaBiayaTable } from "./PesertaBiayaTable";
import { PilihKaryawanTable } from "./PilihKaryawanTable";

interface PesertaEntitasSayaProps {
  laporanId: string;
  /** Karyawan entity akun yang sudah ada di laporan (backend hanya mengirim baris ini) */
  pesertaAwal: Peserta[];
  jenisBiaya: JenisBiayaPelatihan;
  biayaPelatihan: number;
  onSaved: () => void;
}

/**
 * Laporan milik entity lain yang memuat karyawan akun: karyawannya bisa
 * ditambah/dikeluarkan dan biaya perjalanan dinasnya diisi. Jam dan biaya
 * pelatihan mengikuti laporan, jadi tetap di tangan pemiliknya.
 */
export function PesertaEntitasSaya({
  laporanId,
  pesertaAwal,
  jenisBiaya,
  biayaPelatihan,
  onSaved,
}: PesertaEntitasSayaProps) {
  const toast = useToast();
  const [peserta, setPeserta] = useState(pesertaAwal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = !isEqualDeep(peserta, pesertaAwal);
  useUnsavedChangesGuard(dirty);

  // identitas tetap supaya kotak biaya di tabel tidak kehilangan fokus
  const changeCost = useCallback(
    (pegawaiId: string, field: BiayaPesertaField, nilai: number) =>
      setPeserta((prev) =>
        prev.map((item) => (item.pegawaiId === pegawaiId ? { ...item, [field]: nilai } : item)),
      ),
    [],
  );
  const remove = useCallback(
    (pegawaiId: string) => setPeserta((prev) => prev.filter((item) => item.pegawaiId !== pegawaiId)),
    [],
  );

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateOwnParticipants(laporanId, peserta);
      toast.success("Peserta entity Anda tersimpan");
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card padding="roomy">
        <CardHeader
          title="Karyawan Anda di Laporan Ini"
          action={<Badge tone="emerald">{formatNumber(peserta.length)} Dipilih</Badge>}
          description="Centang untuk menambah, hapus centang untuk mengeluarkan. Jam dan biaya pelatihan mengikuti laporan."
        />
        <div className="mt-5">
          <PilihKaryawanTable
            peserta={peserta}
            onChange={setPeserta}
            toPeserta={participantFromEmployee}
            disabled={saving}
          />
        </div>
      </Card>

      <Card padding="roomy">
        <CardHeader
          title="Informasi Peserta & Alokasi Biaya Riil"
          description="Isi biaya perjalanan dinas (transport, per diem, penginapan) untuk karyawan Anda"
        />
        <div className="mt-5 space-y-4">
          {jenisBiaya === "per_activity" && (
            <Alert tone="info">
              Biaya pelatihan laporan ini per kegiatan. Setelah disimpan, totalnya dibagi ulang ke semua peserta
              laporan, jadi bagian per orang bisa berbeda dari yang tampil di sini.
            </Alert>
          )}
          <PesertaBiayaTable
            peserta={peserta}
            jenisBiaya={jenisBiaya}
            biayaPelatihan={biayaPelatihan}
            // per kegiatan: bagian per orang baru final setelah backend membagi ulang
            biayaPerkiraan={jenisBiaya === "per_activity"}
            onCostChange={changeCost}
            onRemove={remove}
            disabled={saving}
          />
          {error && <Alert tone="error">Gagal menyimpan: {error}</Alert>}
          <div className="flex items-center justify-end gap-3">
            {!dirty && <p className="text-sm text-slate-500">Belum ada perubahan.</p>}
            <Button size="lg" onClick={save} loading={saving} disabled={!dirty}>
              Simpan Peserta
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}
