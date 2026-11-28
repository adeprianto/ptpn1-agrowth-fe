/**
 * Tujuan setelah login: hanya halaman di aplikasi ini. callbackUrl dari luar
 * (https://..., //..., /\...) atau yang rusak (mis. "http://[") -> /dashboard.
 */
export function safeCallbackUrl(callbackUrl: string | null, origin: string): string {
  try {
    const target = new URL(callbackUrl || "/dashboard", origin);
    if (target.origin === origin) return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    // alamat tidak bisa dibaca
  }
  return "/dashboard";
}
