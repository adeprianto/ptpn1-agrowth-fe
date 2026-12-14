import { Suspense } from "react";
import AnggaranRkap from "@/features/anggaran-rkap/components/AnggaranRkap";

export default function AnggaranRkapPage() {
  // AnggaranRkap membaca tahun + entity dari useSearchParams, jadi perlu
  // Suspense supaya halaman ini tetap bisa di-prerender saat build.
  return (
    <Suspense>
      <AnggaranRkap />
    </Suspense>
  );
}
