"use client"; // error boundary wajib client component

import { useEffect } from "react";
import { reportClientError } from "@/lib/report-client-error";
import "./globals.css";

/**
 * Error di root layout (termasuk ToastProvider). Menggantikan seluruh
 * dokumen, jadi wajib punya <html>/<body> sendiri dan tidak boleh bergantung
 * pada komponen yang butuh provider.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  return (
    <html lang="id">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 p-4 font-sans antialiased">
        <title>Terjadi kendala | SI Pengembangan SDM</title>
        <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
          <h1 className="text-lg font-semibold text-slate-800">Terjadi kendala pada aplikasi</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Aplikasi tidak bisa ditampilkan. Coba muat ulang; kalau masih terjadi, hubungi admin dan sebutkan
            kode di bawah.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => retry()}
              className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800"
            >
              Muat ulang
            </button>
            {/* <a> biasa, bukan <Link>: router mungkin ikut rusak */}
            <a
              href="/dashboard"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Kembali ke Dashboard
            </a>
          </div>
          {error.digest && <p className="mt-4 text-xs text-slate-500">Kode referensi: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
