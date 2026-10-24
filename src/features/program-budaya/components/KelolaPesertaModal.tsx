"use client";

import { useCallback, useState } from "react";
import { ListChecks, Shuffle, Table2 } from "lucide-react";
import { Alert, Badge, Button, Modal, ModalActions, TabBar, useToast, type TabItem } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { AcakPesertaPerLevel } from "@/features/laporan-psdm/components/AcakPesertaPerLevel";
import { PilihKaryawanTable } from "@/features/laporan-psdm/components/PilihKaryawanTable";
import { PesertaBudayaTable } from "./PesertaBudayaTable";
import { syncPesertaLaporan } from "../api/budaya";
import { participantFromEmployee, type LaporanEntity, type PesertaBudaya } from "../model/budaya";

type TabPeserta = "daftar" | "acak" | "tabel";

const TABS: TabItem<TabPeserta>[] = [
  { value: "daftar", label: "Daftar Peserta", icon: ListChecks },
  { value: "acak", label: "Acak per Level", icon: Shuffle },
  { value: "tabel", label: "Pilih dari Tabel Karyawan", icon: Table2 },
];

interface KelolaPesertaModalProps {
  kegiatanId: string;
  laporan: LaporanEntity;
  /** Hanya menampilkan daftar, mis. laporan milik entity di luar cakupan akun */
  readOnly?: boolean;
  onClose: () => void;
  /** Dipanggil setelah daftar peserta tersimpan — detail kegiatan diambil ulang */
  onSaved: () => void;
}

/**
 * Daftar karyawan peserta satu laporan entity.
 *
 * Program Budaya umumnya tidak mencatat peserta satu per satu, jadi daftarnya
 * bisa diacak per level BOD dari jumlah peserta laporan; memilih manual dari
 * tabel karyawan tetap bisa. Karyawannya harus dari entity pelapor atau unit
 * di bawahnya, dan jumlahnya tidak boleh melebihi jumlah peserta laporan.
 *
 * Perubahan baru tersimpan setelah tombol Simpan ditekan. Komponen ini
 * dipasang hanya saat dibuka, jadi daftarnya selalu mulai dari data tersimpan.
 */
export function KelolaPesertaModal({
  kegiatanId,
  laporan,
  readOnly = false,
  onClose,
  onSaved,
}: KelolaPesertaModalProps) {
  const toast = useToast();
  const [tab, setTab] = useState<TabPeserta>(
    readOnly || laporan.peserta.length > 0 ? "daftar" : "acak",
  );
  const [peserta, setPeserta] = useState<PesertaBudaya[]>(laporan.peserta);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const batas = laporan.jumlahPeserta;
  const melebihi = batas !== null && peserta.length > batas;

  const removeParticipant = useCallback(
    (pegawaiId: string) =>
      setPeserta((prev) => prev.filter((item) => item.pegawaiId !== pegawaiId)),
    [],
  );

  /** Hasil acak menggantikan daftar; rinciannya tampil di tab acak, isinya di tab daftar. */
  const applyRandom = useCallback((hasil: PesertaBudaya[]) => setPeserta(hasil), []);

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      await syncPesertaLaporan(
        kegiatanId,
        laporan.id,
        peserta.map((item) => item.pegawaiId),
      );
      toast.success(`Peserta laporan "${laporan.entityNama}" berhasil disimpan`);
      onSaved();
      onClose();
    } catch (caught) {
      setError((caught as Error).message);
      toast.error("Peserta gagal disimpan", (caught as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!saving}
      size="full"
      title={
        <span className="flex flex-wrap items-center gap-2">
          Peserta {laporan.entityNama}
          <Badge tone={melebihi ? "rose" : "emerald"}>
            {formatNumber(peserta.length)}
            {batas !== null && ` dari ${formatNumber(batas)}`} Peserta
          </Badge>
        </span>
      }
      description={
        readOnly
          ? "Daftar karyawan peserta laporan ini"
          : "Acak per level BOD atau pilih karyawan satu per satu, lalu simpan"
      }
      footer={
        readOnly ? (
          <ModalActions>
            <Button variant="secondary" onClick={onClose}>
              Tutup
            </Button>
          </ModalActions>
        ) : (
          <ModalActions
            secondary={
              melebihi && (
                <p className="text-sm text-rose-600">
                  Daftar peserta melebihi jumlah peserta laporan ({formatNumber(batas)}).
                </p>
              )
            }
          >
            <Button variant="secondary" disabled={saving} onClick={onClose}>
              Batal
            </Button>
            <Button loading={saving} disabled={melebihi} onClick={handleSave}>
              Simpan {formatNumber(peserta.length)} Peserta
            </Button>
          </ModalActions>
        )
      }
    >
      <div className="space-y-4">
        {error && (
          <Alert tone="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        {!readOnly && batas === null && (
          <Alert tone="info">
            Jumlah peserta laporan ini belum diisi, jadi daftar peserta tidak dibatasi jumlahnya.
          </Alert>
        )}

        {!readOnly && (
          <div className="overflow-x-auto">
            <TabBar tabs={TABS} value={tab} onChange={setTab} />
          </div>
        )}

        {/* Ketiga tab selalu terpasang; yang tidak aktif hanya disembunyikan
            supaya halaman & filter tabel karyawan tidak ter-reset. */}
        <div hidden={tab !== "daftar"}>
          <PesertaBudayaTable
            peserta={peserta}
            onRemove={readOnly ? undefined : removeParticipant}
            disabled={saving}
          />
        </div>

        {!readOnly && (
          <>
            <div hidden={tab !== "acak"}>
              <AcakPesertaPerLevel
                onApply={applyRandom}
                toPeserta={participantFromEmployee}
                entityId={laporan.entityId}
                jumlahAwal={batas}
                disabled={saving}
              />
            </div>

            <div hidden={tab !== "tabel"}>
              <PilihKaryawanTable
                peserta={peserta}
                onChange={setPeserta}
                toPeserta={participantFromEmployee}
                // Head Office membawahi semua entity, jadi hanya Regional yang perlu dibatasi
                regionalId={laporan.entityTipe === "REGIONAL" ? laporan.entityId : undefined}
                disabled={saving}
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
