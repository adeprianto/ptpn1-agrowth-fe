/**
 * Klien HTTP untuk komponen client.
 *
 * Selalu menembak route handler Next (path diawali "/api/..."), tidak pernah
 * backend Laravel langsung. Token sesi ada di cookie HttpOnly dan disisipkan
 * oleh route handler, jadi browser tidak perlu tahu soal token.
 *
 * Backend membungkus semua respons dengan { success, message, data, meta? },
 * jadi fungsi di sini mengembalikan bagian itu.
 */
import type { ApiResponse, PaginationMeta } from "@/types/api/response";

export type { PaginationMeta };

/** Error dari backend (status non-2xx atau success: false). */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Detail validasi Laravel: { field: ["pesan"] } — hanya ada pada 422. */
    public errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type QueryValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | ReadonlyArray<string | number>;

export type Query = Record<string, QueryValue>;

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "";

/**
 * Rakit "/api/units" + { per_page: 20 } jadi "/api/units?per_page=20".
 *
 * Nilai berupa array dikirim sebagai `key[]=a&key[]=b` — itulah bentuk yang
 * dibaca Laravel sebagai array. Kalau digabung jadi `key=a,b`, backend
 * membacanya sebagai satu nilai "a,b" dan hasilnya selalu kosong.
 */
function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query ?? {})) {
    if (isEmpty(value)) continue;

    if (Array.isArray(value)) {
      for (const item of value) {
        if (!isEmpty(item)) params.append(`${key}[]`, String(item));
      }
      continue;
    }

    params.set(key, String(value));
  }

  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(
  path: string,
  { method = "GET", query, body, signal }: RequestOptions = {},
): Promise<ApiResponse<T>> {
  // FormData (upload file) dikirim apa adanya; browser yang mengisi boundary multipart-nya
  const isForm = body instanceof FormData;
  const response = await fetch(buildUrl(path, query), {
    method,
    headers: body !== undefined && !isForm ? { "Content-Type": "application/json" } : {},
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  // Token ditolak backend di tengah pemakaian (kedaluwarsa / dicabut): buang
  // cookie dan kembali ke login. Promise sengaja dibiarkan menggantung supaya
  // pemanggil tidak sempat menampilkan toast error sebelum halaman berpindah.
  // Rute /api/auth/* dikecualikan: 401 di login berarti kredensial salah.
  if (response.status === 401 && !path.startsWith("/api/auth/")) {
    // Tujuannya route handler (bukan halaman) yang membuang cookie lalu
    // mengalihkan ke /login, dan cache router memang harus ikut dibuang —
    // jadi muat ulang penuh di sini disengaja, bukan router.push().
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/api/auth/session-expired");
    return new Promise<never>(() => {});
  }

  const json = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || json?.success === false) {
    throw new ApiError(
      response.status,
      json?.message ?? `Request gagal (${response.status})`,
      json?.errors,
    );
  }

  return json as ApiResponse<T>;
}

export const apiGet = <T>(path: string, query?: Query, signal?: AbortSignal) =>
  request<T>(path, { query, signal });

export const apiPost = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body: body ?? {} });

/** POST multipart/form-data, mis. upload file Excel. */
export const apiPostForm = <T>(path: string, form: FormData) =>
  request<T>(path, { method: "POST", body: form });

export interface UploadProgress {
  loaded: number;
  total: number;
  /** 0–100, null bila ukuran tidak diketahui */
  percent: number | null;
}

export interface UploadCallbacks {
  onUploadProgress?: (progress: UploadProgress) => void;
  /** File sudah terkirim seluruhnya; server mulai memproses */
  onUploadComplete?: () => void;
  signal?: AbortSignal;
}

/** Batas tunggu upload + pemrosesan server; dibuat lebih panjang dari batas waktu server */
const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;

/**
 * POST multipart/form-data dengan event progres unggah.
 *
 * `fetch` tidak punya event progres unggah, jadi dipakai `XMLHttpRequest`.
 * Perilaku error disamakan dengan `request()`: 401 mengalihkan ke login,
 * non-2xx / `success: false` jadi `ApiError`, dan abort menolak dengan
 * `AbortError` seperti `fetch`.
 */
export function apiPostFormWithProgress<T>(
  path: string,
  form: FormData,
  { onUploadProgress, onUploadComplete, signal }: UploadCallbacks = {},
): Promise<ApiResponse<T>> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();

    xhr.open("POST", path);
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    // listener upload harus terpasang sebelum send(), kalau tidak browser tidak mengirim event-nya
    xhr.upload.onprogress = (event) => {
      onUploadProgress?.({
        loaded: event.loaded,
        total: event.total,
        percent:
          event.lengthComputable && event.total > 0
            ? Math.round((event.loaded / event.total) * 100)
            : null,
      });
    };
    xhr.upload.onload = () => onUploadComplete?.();

    xhr.onload = () => {
      // lihat penjelasan 401 di request()
      if (xhr.status === 401 && !path.startsWith("/api/auth/")) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/api/auth/session-expired");
        return;
      }

      let json: ApiResponse<T> | null = null;
      try {
        json = JSON.parse(xhr.responseText) as ApiResponse<T>;
      } catch {
        // respons bukan JSON, mis. halaman error proxy
      }

      if (xhr.status < 200 || xhr.status >= 300 || json?.success === false) {
        reject(new ApiError(xhr.status, json?.message ?? `Request gagal (${xhr.status})`, json?.errors));
        return;
      }

      resolve(json as ApiResponse<T>);
    };
    xhr.onerror = () =>
      reject(new ApiError(0, "Koneksi terputus. Periksa jaringan lalu coba lagi."));
    xhr.ontimeout = () =>
      reject(
        new ApiError(
          0,
          `Server tidak merespons dalam ${UPLOAD_TIMEOUT_MS / 60000} menit. Coba lagi, atau pecah file menjadi beberapa bagian.`,
        ),
      );
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    xhr.onloadend = () => signal?.removeEventListener("abort", abort);

    signal?.addEventListener("abort", abort, { once: true });
    xhr.send(form);
  });
}

export const apiPut = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "PUT", body: body ?? {} });

export const apiDelete = <T>(path: string) =>
  request<T>(path, { method: "DELETE" });
