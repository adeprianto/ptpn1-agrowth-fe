import { Badge } from "@/components/ui";

/** Penanda peserta yang belum ada di data karyawan (diisi manual). */
export function BelumTerdaftarBadge() {
  return (
    <Badge tone="amber" variant="outline">
      Belum terdaftar
    </Badge>
  );
}
