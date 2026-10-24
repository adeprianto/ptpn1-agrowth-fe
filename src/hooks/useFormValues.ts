"use client";

import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { isEqualDeep } from "@/lib/is-equal-deep";

/**
 * State isian form yang otomatis terisi begitu data yang diedit selesai dimuat.
 *
 * Pengisiannya dilakukan saat render (pola resmi React "adjusting state when
 * props change"), bukan lewat `useEffect`, supaya form tidak sempat tampil
 * kosong satu frame lebih dulu.
 *
 * Elemen ketiga, `dirty`, bernilai true kalau isian sudah berbeda dari
 * baseline-nya: `initial` untuk mode tambah, atau hasil `map(source)` begitu
 * data edit selesai dimuat. Mengembalikan isian ke nilai awal membuatnya false
 * lagi. Teruskan ke `FormPageLayout` supaya user diperingatkan sebelum pergi.
 *
 * Elemen keempat, `autofill`, untuk isian yang diisi otomatis oleh form
 * (bukan diketik user), mis. nomor angkatan berikutnya. Perubahannya ikut
 * diterapkan ke baseline sehingga tidak dihitung sebagai perubahan. Pakai
 * bentuk fungsi (`prev => ...`) supaya isian lain di baseline tetap.
 *
 * @param source Data sumber; `null` selama belum dimuat
 * @param map    Ubah data sumber jadi isian form
 * @param initial Isian awal untuk mode tambah
 *
 * @example
 * const detail = useAsyncData((signal) => getUnit(id, signal), { deps: [id] });
 * const [values, setValues, dirty] = useFormValues(detail.data, toUnitFormValues, emptyForm);
 */
export function useFormValues<TSource, TValues>(
  source: TSource | null,
  map: (source: TSource) => TValues,
  initial: TValues,
): [TValues, Dispatch<SetStateAction<TValues>>, boolean, Dispatch<SetStateAction<TValues>>] {
  const [values, setValues] = useState<TValues>(initial);
  const [baseline, setBaseline] = useState<TValues>(initial);
  const [applied, setApplied] = useState<TSource | null>(null);

  if (source !== null && source !== applied) {
    const mapped = map(source);
    setApplied(source);
    setValues(mapped);
    setBaseline(mapped);
  }

  const dirty = useMemo(() => !isEqualDeep(values, baseline), [values, baseline]);

  const autofill = useCallback<Dispatch<SetStateAction<TValues>>>((action) => {
    setValues(action);
    setBaseline(action);
  }, []);

  return [values, setValues, dirty, autofill];
}
