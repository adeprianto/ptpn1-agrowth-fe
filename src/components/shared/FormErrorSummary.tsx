"use client";

import { Alert } from "@/components/ui";

export interface FormErrorField {
  /** Nama isian seperti di label form */
  label: string;
  /** id kontrolnya, untuk dipindahi fokus saat butir ringkasan diklik */
  id: string;
}

interface FormErrorSummaryProps<K extends string> {
  errors: Partial<Record<K, string>>;
  /**
   * Urutan key di sini = urutan butir ringkasan (samakan dengan urutan form).
   * Error untuk key yang tidak terdaftar tidak ikut tampil.
   */
  fields: Partial<Record<K, FormErrorField>>;
}

function focusField(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.focus({ preventScroll: true });
}

/**
 * Daftar isian yang masih salah di atas form. Tiap butir memindahkan fokus ke
 * isiannya, jadi error tetap bisa ditemukan walau isiannya jauh di bawah.
 * Tidak tampil kalau tidak ada error.
 */
export function FormErrorSummary<K extends string>({ errors, fields }: FormErrorSummaryProps<K>) {
  const items = (Object.keys(fields) as K[]).flatMap((key) => {
    const field = fields[key];
    const message = errors[key];
    return field && message ? [{ key, field, message }] : [];
  });
  if (items.length === 0) return null;

  return (
    <Alert tone="error" title={`${items.length} isian perlu diperbaiki sebelum disimpan`}>
      <ul className="mt-1 space-y-0.5">
        {items.map(({ key, field, message }) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => focusField(field.id)}
              className="text-left underline decoration-rose-300 underline-offset-2 hover:decoration-rose-700"
            >
              <span className="font-medium">{field.label}</span>: {message}
            </button>
          </li>
        ))}
      </ul>
    </Alert>
  );
}
