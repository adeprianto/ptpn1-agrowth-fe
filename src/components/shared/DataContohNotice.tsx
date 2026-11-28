import { Alert } from "@/components/ui";

/**
 * Penanda bagian yang masih memakai data contoh karena backend-nya belum ada,
 * supaya angka contoh tidak dibaca sebagai data asli. Hapus saat bagian itu
 * sudah mengambil data dari API.
 */
export function DataContohNotice({ bagian }: { bagian: string }) {
  return (
    <Alert tone="warning" title="Data contoh">
      {bagian} belum tersambung ke sistem. Angkanya hanya contoh tampilan, bukan data asli.
    </Alert>
  );
}
