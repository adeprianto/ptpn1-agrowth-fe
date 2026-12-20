"use client";

import { X } from "lucide-react";
import { Alert, Card, CardHeader, Field, SearchableSelect, Select, type SelectOption } from "@/components/ui";
import type { AksesEntitas } from "@/lib/akses-laporan";

const LEVEL_OPTIONS: SelectOption[] = [
  { value: "lihat", label: "Lihat" },
  { value: "edit", label: "Lihat & Edit" },
];

const TAMBAH_ID = "akses-entitas-tambah";

interface AksesEntitasCardProps {
  value: AksesEntitas[];
  onChange: (akses: AksesEntitas[]) => void;
  /** Head Office & Regional yang bisa diberi akses */
  options: SelectOption[];
  /** Pilihan entity masih dimuat */
  optionsLoading?: boolean;
  /** Pesan kalau pilihan entity gagal dimuat */
  optionsError?: string | null;
  /** Entity pemilik: aksesnya sudah penuh, jadi tidak ditawarkan */
  pemilikId?: string;
  /** Apa yang boleh dilakukan entity dengan akses edit */
  keteranganEdit: string;
  disabled?: boolean;
}

/** Kartu form: entity lain yang boleh melihat laporan ini, atau ikut mengatur karyawannya. */
export function AksesEntitasCard({
  value,
  onChange,
  options,
  optionsLoading,
  optionsError,
  pemilikId,
  keteranganEdit,
  disabled,
}: AksesEntitasCardProps) {
  const dipilih = new Set(value.map((item) => item.entityId));
  const tersedia = options.filter((option) => option.value !== pemilikId && !dipilih.has(option.value));

  const tambah = (entityId: string, option: SelectOption | null) => {
    if (!entityId || !option) return;
    onChange([...value, { entityId, nama: option.label, bisaEdit: false }]);
  };
  const ubahLevel = (entityId: string, level: string) =>
    onChange(value.map((item) => (item.entityId === entityId ? { ...item, bisaEdit: level === "edit" } : item)));
  const hapus = (entityId: string) => onChange(value.filter((item) => item.entityId !== entityId));

  return (
    <Card padding="roomy">
      <CardHeader
        title="Akses Entitas Lain"
        description="Entitas yang dipilih bisa membuka laporan ini. Akses ke Regional berlaku juga untuk Unit di bawahnya."
      />
      <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-slate-700">Lihat</dt>
        <dd className="text-slate-600">Laporan tampil di daftar entitas itu, hanya dengan karyawannya sendiri.</dd>
        <dt className="mt-2 font-medium text-slate-700 sm:mt-0">Lihat & Edit</dt>
        <dd className="text-slate-600">{keteranganEdit}</dd>
      </dl>

      <div className="mt-5 space-y-3">
        {optionsError && <Alert tone="error">Daftar entitas gagal dimuat: {optionsError}</Alert>}
        <Field label="Tambah Entitas" htmlFor={TAMBAH_ID}>
          <SearchableSelect
            id={TAMBAH_ID}
            value=""
            onChange={tambah}
            options={tersedia}
            placeholder={optionsLoading ? "Memuat entitas..." : "Pilih Head Office atau Regional"}
            searchPlaceholder="Cari Head Office atau Regional"
            emptyMessage="Tidak ada entitas lain"
            disabled={disabled || optionsLoading || Boolean(optionsError)}
          />
        </Field>
        {value.length === 0 ? (
          <p className="text-sm text-slate-500">
            Belum ada. Entitas yang karyawannya ikut tetap bisa melihat karyawannya sendiri.
          </p>
        ) : (
          <div className="rounded-xl border border-slate-200">
            {/* label kolom yang terlihat untuk pilihan akses tiap baris */}
            <div aria-hidden="true" className="flex gap-2 border-b border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 sm:gap-3">
              <span className="flex-1">Entitas</span>
              <span className="w-28 sm:w-40">Akses</span>
              <span className="w-7 pointer-coarse:w-11" />
            </div>
            <ul className="divide-y divide-slate-100">
              {value.map((item) => (
                <li key={item.entityId} className="flex items-center gap-2 px-4 py-2.5 sm:gap-3">
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-800">{item.nama}</span>
                  <Select
                    aria-label={`Akses ${item.nama}`}
                    value={item.bisaEdit ? "edit" : "lihat"}
                    onChange={(event) => ubahLevel(item.entityId, event.target.value)}
                    options={LEVEL_OPTIONS}
                    disabled={disabled}
                    className="w-28 sm:w-40"
                  />
                  <button
                    type="button"
                    aria-label={`Cabut akses ${item.nama}`}
                    disabled={disabled}
                    onClick={() => hapus(item.entityId)}
                    className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
