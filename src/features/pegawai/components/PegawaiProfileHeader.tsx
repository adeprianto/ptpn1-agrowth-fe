import Link from "next/link";
import { ChevronLeft, UserRound } from "lucide-react";

interface PegawaiProfileHeaderProps {
  /** null = nama belum diisi (peserta belum terdaftar) */
  nama: string | null;
  /** Kode SAP */
  nik: string;
  jabatan: string | null;
  penempatanNama: string;
  penempatanInduk: string | null;
  backHref: string;
  /** Nama aksesibel tombol kembali */
  backLabel?: string;
}

function getInitials(nama: string): string {
  return nama
    .replace(/[^A-Za-z\s]/g, " ")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export function PegawaiProfileHeader({
  nama,
  nik,
  jabatan,
  penempatanNama,
  penempatanInduk,
  backHref,
  backLabel = "Kembali ke daftar pegawai",
}: PegawaiProfileHeaderProps) {
  const penempatan = [penempatanNama, penempatanInduk].filter(Boolean).join(", ");

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-4">
        <Link
          href={backHref}
          aria-label={backLabel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>

        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-50 text-lg font-semibold text-primary-800">
          {/* tanpa nama, inisial tidak dibuat dari teks pengganti */}
          {nama ? getInitials(nama) : <UserRound aria-hidden className="h-6 w-6 text-primary-700" />}
        </div>

        <div>
          {nama ? (
            <h1 className="text-lg font-bold text-slate-900">{nama}</h1>
          ) : (
            <h1 className="text-lg font-semibold italic text-slate-500">Nama belum diisi</h1>
          )}
          <p className="text-sm text-slate-500">{nik}</p>
          <p className="text-sm text-slate-500">
            {[jabatan, penempatan].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}
