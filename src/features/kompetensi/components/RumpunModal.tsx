"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Alert, Button, Input, Modal, ModalActions, TruncatedText, useToast } from "@/components/ui";
import { ApiError } from "@/lib/http-client";
import { formatNumber } from "@/lib/format";
import { createRumpun, deleteRumpun, updateRumpun } from "../api/kompetensi";
import type { RumpunKompetensi } from "../model/kompetensi";

interface RumpunModalProps {
  open: boolean;
  rumpun: RumpunKompetensi[];
  /** Pesan gagal memuat daftar rumpun di halaman induk */
  loadError?: string | null;
  onClose: () => void;
  /** Dipanggil setelah rumpun ditambah, diubah, atau dihapus */
  onChanged: () => void;
}

/**
 * Kelola rumpun kompetensi langsung dari halaman daftar: tambah, ganti nama
 * (di tempat), dan hapus. Rumpun yang masih berisi kompetensi tidak bisa
 * dihapus: tombolnya mati dan backend juga menolak.
 */
export function RumpunModal({ open, rumpun, loadError = null, onClose, onChanged }: RumpunModalProps) {
  const toast = useToast();
  const [namaBaru, setNamaBaru] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editNama, setEditNama] = useState("");
  const [hapusId, setHapusId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // modal tetap terpasang setelah ditutup, jadi sisa error/mode ubah dibuang di sini
  function tutup() {
    setError(null);
    setEditId(null);
    setHapusId(null);
    onClose();
  }

  /** Jalankan satu aksi; pesan 422/409 dari backend ditampilkan di atas daftar. */
  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError(null);

    try {
      await action();
      toast.success(success);
      onChanged();
      return true;
    } catch (caught) {
      const message =
        caught instanceof ApiError && caught.errors
          ? Object.values(caught.errors)[0]?.[0] ?? caught.message
          : (caught as Error).message;
      setError(message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function tambah() {
    const nama = namaBaru.trim();
    if (!nama) return;
    if (await run(() => createRumpun(nama), `Rumpun "${nama}" berhasil ditambahkan`)) setNamaBaru("");
  }

  async function simpanUbah(id: string) {
    const nama = editNama.trim();
    if (!nama) return;
    if (await run(() => updateRumpun(id, nama), `Rumpun "${nama}" berhasil disimpan`)) setEditId(null);
  }

  return (
    <Modal
      open={open}
      onClose={tutup}
      size="lg"
      title="Kelola Rumpun Kompetensi"
      description="Rumpun mengelompokkan kompetensi, mis. Plantation & Agronomy atau Human Capital."
      footer={
        <ModalActions>
          <Button variant="secondary" onClick={tutup}>
            Tutup
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}

        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void tambah();
          }}
        >
          <Input
            value={namaBaru}
            disabled={busy}
            placeholder="Nama rumpun baru, mis. Research & Development"
            aria-label="Nama rumpun baru"
            onChange={(event) => setNamaBaru(event.target.value)}
          />
          <Button type="submit" icon={Plus} disabled={busy || !namaBaru.trim()}>
            Tambah
          </Button>
        </form>

        <p className="text-xs text-slate-500">Rumpun hanya bisa dihapus setelah tidak berisi kompetensi.</p>

        <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
          {rumpun.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
              {hapusId === item.id ? (
                <>
                  <p className="min-w-0 flex-1 text-sm text-slate-800">
                    Hapus <span className="font-medium">{item.nama}</span>?
                  </p>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy}
                    onClick={async () => {
                      if (await run(() => deleteRumpun(item.id), `Rumpun "${item.nama}" berhasil dihapus`)) {
                        setHapusId(null);
                      }
                    }}
                  >
                    Hapus
                  </Button>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => setHapusId(null)}>
                    Batal
                  </Button>
                </>
              ) : editId === item.id ? (
                <form
                  className="flex flex-1 items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void simpanUbah(item.id);
                  }}
                >
                  <Input
                    autoFocus
                    value={editNama}
                    disabled={busy}
                    aria-label={`Nama baru untuk ${item.nama}`}
                    onChange={(event) => setEditNama(event.target.value)}
                  />
                  <button
                    type="submit"
                    aria-label="Simpan nama rumpun"
                    disabled={busy}
                    className="inline-flex items-center justify-center rounded-lg p-2 pointer-coarse:min-h-11 pointer-coarse:min-w-11 text-primary-700 hover:bg-primary-50"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Batal ubah nama"
                    disabled={busy}
                    onClick={() => setEditId(null)}
                    className="inline-flex items-center justify-center rounded-lg p-2 pointer-coarse:min-h-11 pointer-coarse:min-w-11 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <TruncatedText className="block text-sm font-medium text-slate-800">{item.nama}</TruncatedText>
                    <p className="text-xs text-slate-500">{formatNumber(item.jumlahKompetensi)} kompetensi</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Ubah nama ${item.nama}`}
                    disabled={busy}
                    onClick={() => {
                      setHapusId(null);
                      setEditId(item.id);
                      setEditNama(item.nama);
                    }}
                    className="inline-flex items-center justify-center rounded-lg p-2 pointer-coarse:min-h-11 pointer-coarse:min-w-11 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${item.nama}`}
                    title={item.jumlahKompetensi > 0 ? "Rumpun yang masih berisi kompetensi tidak bisa dihapus" : undefined}
                    disabled={busy || item.jumlahKompetensi > 0}
                    onClick={() => {
                      setEditId(null);
                      setHapusId(item.id);
                    }}
                    className="inline-flex items-center justify-center rounded-lg p-2 pointer-coarse:min-h-11 pointer-coarse:min-w-11 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </li>
          ))}
          {rumpun.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-slate-500">
              {loadError ? `Daftar rumpun gagal dimuat: ${loadError}` : "Belum ada rumpun."}
            </li>
          )}
        </ul>
      </div>
    </Modal>
  );
}
