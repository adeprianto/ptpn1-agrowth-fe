/**
 * Nama cookie HttpOnly yang menyimpan token backend. File terpisah dari
 * api-client supaya proxy.ts bisa memakainya tanpa ikut mengimpor next/headers.
 */
export const SESSION_COOKIE = "session_token";
