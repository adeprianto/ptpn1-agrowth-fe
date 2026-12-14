import type { Instrumentation } from "next";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000/api/v1";

/**
 * Error render / route handler / server action di server Next.js dikirim ke
 * System Log backend (docs/PLAN-SYSTEM-LOG.md §6). Hanya pesan, digest, path
 * tanpa query, dan stack yang dipotong; header request tidak dikirim.
 * Tanpa SYSTEM_LOG_INGEST_KEY tidak mengirim apa pun.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  const key = process.env.SYSTEM_LOG_INGEST_KEY;
  if (!key) return;

  const error = err instanceof Error ? err : new Error(String(err));
  const digest =
    typeof err === "object" && err !== null && "digest" in err
      ? String(err.digest).slice(0, 64)
      : undefined;

  try {
    // di-await (wajib menurut dokumentasi), tapi dengan batas waktu pendek
    await fetch(`${BACKEND_URL}/system-logs/server-errors`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-System-Log-Key": key,
      },
      body: JSON.stringify({
        message: (error.message || error.name || "Error").slice(0, 1000),
        name: error.name.slice(0, 255),
        digest,
        path: request.path.split("?")[0].slice(0, 500),
        method: request.method,
        route_path: context.routePath.slice(0, 255),
        route_type: context.routeType,
        stack: stackLines(error.stack),
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch (failure) {
    console.error("[system-log] gagal mengirim error server:", failure);
  }
};

function stackLines(stack: string | undefined): string[] {
  return (stack ?? "")
    .split("\n")
    .slice(1) // baris pertama = pesan, sudah dikirim
    .map((line) => line.trim().slice(0, 500))
    .filter(Boolean)
    .slice(0, 15);
}
