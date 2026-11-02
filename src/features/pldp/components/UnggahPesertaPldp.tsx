"use client";

import { useState } from "react";
import { Download, Info } from "lucide-react";
import FormFieldFile from "@/components/shared/FormFieldFile";
import { Alert, Button, Spinner } from "@/components/ui";
import {
  downloadParticipantTemplate,
  importParticipantsFromExcel,
  type ImportPesertaResult,
} from "../api/importPeserta";

interface UnggahPesertaPldpProps {
  /** Dipanggil dengan hasil impor; form MENAMBAHKAN peserta ini ke daftarnya */
  onImport: (result: ImportPesertaResult) => void;
}

/**
 * Tab "Unggah Excel" di form angkatan: unduh template (No SAP, Nama,
 * Regional, Jabatan, Level BOD), isi, lalu unggah kembali.
 *
 * Berbeda dengan Laporan PSDM, hasil impor ditambahkan ke daftar peserta,
 * bukan menggantinya — supaya peserta lama (termasuk alumni yang sudah tidak
 * ada di data karyawan) tidak ikut terhapus tanpa sengaja.
 */
export function UnggahPesertaPldp({ onImport }: UnggahPesertaPldpProps) {
  const [downloading, setDownloading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastImport, setLastImport] = useState<ImportPesertaResult | null>(null);

  async function handleDownloadTemplate() {
    setDownloading(true);
    setError(null);
    try {
      await downloadParticipantTemplate();
    } catch (err) {
      setError(`Gagal membuat template: ${(err as Error).message}`);
    } finally {
      setDownloading(false);
    }
  }

  async function handleFileSelect(file: File | null) {
    setError(null);
    setLastImport(null);
    if (!file) return; // file dibatalkan dari kotak unggah

    setImporting(true);
    try {
      const result = await importParticipantsFromExcel(file);
      onImport(result);
      setLastImport(result);
    } catch (err) {
      setError(`Gagal mengimpor peserta: ${(err as Error).message}`);
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-slate-50 p-4">
        <div className="flex items-start gap-2 text-sm text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <p>
            Unduh template, isi satu peserta per baris (<b>No SAP</b> wajib), lalu unggah kembali.
            Peserta dari file akan <b>ditambahkan</b> ke daftar yang sudah ada. No SAP yang belum
            ada di data karyawan disimpan sebagai <b>peserta belum terdaftar</b> — untuk mereka{" "}
            <b>Nama</b> wajib diisi, sedangkan Regional, Jabatan, dan Level BOD boleh dilengkapi
            nanti.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={Download}
          loading={downloading}
          onClick={handleDownloadTemplate}
        >
          Unduh Template
        </Button>
      </div>

      <FormFieldFile onFileSelect={handleFileSelect} />

      {importing && (
        <p className="flex items-center justify-center gap-2 text-sm text-slate-500">
          <Spinner size="sm" /> Membaca file dan mencocokkan No SAP...
        </p>
      )}

      {error && (
        <Alert tone="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {lastImport && (
        <Alert tone="success" onDismiss={() => setLastImport(null)}>
          {lastImport.peserta.length} peserta dari file ditambahkan ke daftar
          {lastImport.belumTerdaftar > 0 &&
            `, ${lastImport.belumTerdaftar} di antaranya belum ada di data karyawan`}{" "}
          (yang sudah ada di daftar tidak digandakan).
        </Alert>
      )}

      {lastImport && lastImport.catatan.length > 0 && (
        <Alert tone="info" title={`${lastImport.catatan.length} catatan:`}>
          <ul className="list-disc pl-5">
            {lastImport.catatan.map((pesan) => (
              <li key={pesan}>{pesan}</li>
            ))}
          </ul>
        </Alert>
      )}

      {lastImport && lastImport.dilewati.length > 0 && (
        <Alert tone="warning" title={`${lastImport.dilewati.length} baris dilewati:`}>
          <ul className="list-disc pl-5">
            {lastImport.dilewati.map((pesan) => (
              <li key={pesan}>{pesan}</li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}
