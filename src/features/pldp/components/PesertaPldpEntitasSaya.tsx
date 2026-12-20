"use client";

import { useCallback, useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, useToast } from "@/components/ui";
import { useUnsavedChangesGuard } from "@/components/shared/UnsavedChangesProvider";
import { formatNumber } from "@/lib/format";
import { isEqualDeep } from "@/lib/is-equal-deep";
import { PilihKaryawanTable } from "@/features/laporan-psdm/components/PilihKaryawanTable";
import { PesertaPldpTable } from "./PesertaPldpTable";
import { updatePesertaSendiri } from "../api/pldp";
import { participantFromEmployee, type PesertaPldp } from "../model/pldp";

interface PesertaPldpEntitasSayaProps {
  angkatanId: string;
  /** Karyawan entity akun yang sudah ada di angkatan (backend hanya mengirim baris ini) */
  pesertaAwal: PesertaPldp[];
  onSaved: () => void;
}

/**
 * Angkatan milik entity lain yang dibagikan dengan akses edit: karyawan akun
 * bisa ditambah/dikeluarkan. Jadwal, biaya, dan peserta entity lain tetap di
 * tangan pemiliknya.
 */
export function PesertaPldpEntitasSaya({ angkatanId, pesertaAwal, onSaved }: PesertaPldpEntitasSayaProps) {
  const toast = useToast();
  const [peserta, setPeserta] = useState(pesertaAwal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = !isEqualDeep(peserta, pesertaAwal);
  useUnsavedChangesGuard(dirty);

  const remove = useCallback(
    (nik: string) => setPeserta((prev) => prev.filter((item) => item.nik !== nik)),
    [],
  );

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await updatePesertaSendiri(angkatanId, peserta);
      toast.success("Peserta entity Anda tersimpan");
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card padding="roomy">
      <CardHeader
        title="Karyawan Anda di Angkatan Ini"
        // di luar judul supaya nama heading tidak ikut berisi angka
        action={<Badge tone="emerald">{formatNumber(peserta.length)} Dipilih</Badge>}
        description="Centang untuk menambah, hapus centang untuk mengeluarkan. Jadwal dan biaya mengikuti angkatan."
      />
      <div className="mt-5 space-y-5">
        <PilihKaryawanTable
          peserta={peserta}
          onChange={setPeserta}
          toPeserta={participantFromEmployee}
          disabled={saving}
        />
        <PesertaPldpTable peserta={peserta} onRemove={remove} disabled={saving} />
        {error && <Alert tone="error">Gagal menyimpan: {error}</Alert>}
        <div className="flex items-center justify-end gap-3">
          {!dirty && <p className="text-sm text-slate-500">Belum ada perubahan.</p>}
          <Button size="lg" onClick={save} loading={saving} disabled={!dirty}>
            Simpan Peserta
          </Button>
        </div>
      </div>
    </Card>
  );
}
