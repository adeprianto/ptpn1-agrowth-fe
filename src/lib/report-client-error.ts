const reported = new WeakSet<Error>();

/**
 * Laporkan halaman crash di browser ke System Log (lewat route handler
 * /api/system-logs/client-errors). Sekali per error (effect bisa jalan dua kali
 * di StrictMode); gagal kirim diabaikan karena error sudah ada di console.
 */
export function reportClientError(error: Error & { digest?: string }) {
  // ber-digest = error dari server, sudah dikirim onRequestError (src/instrumentation.ts)
  if (error.digest || reported.has(error)) return;
  reported.add(error);

  const stack = (error.stack ?? "")
    .split("\n")
    .slice(1) // baris pertama = pesan
    .map((line) => line.trim().slice(0, 500))
    .filter(Boolean)
    .slice(0, 15);

  fetch("/api/system-logs/client-errors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: (error.message || error.name || "Error").slice(0, 1000),
      name: error.name?.slice(0, 255),
      // tanpa query string (bisa berisi nama/NIK)
      path: window.location.pathname.slice(0, 500),
      stack,
    }),
    keepalive: true,
  }).catch(() => {});
}
