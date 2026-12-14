/**
 * Jembatan ke backend Laravel. HANYA dipakai di route handler (src/app/api/**),
 * karena membaca cookie HttpOnly lewat next/headers.
 *
 * Komponen client tidak boleh mengimpor file ini — pakai @/lib/http-client.
 */
import { cookies, headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000/api/v1";

import { SESSION_COOKIE } from "@/lib/session-cookie";

export { SESSION_COOKIE };

/**
 * Pengganti CSRF token: request yang mengubah data hanya diterima dari
 * halaman aplikasi ini sendiri. Browser selalu mengirim `Origin` pada
 * POST/PUT/DELETE lintas situs, dan halaman lain tidak bisa memalsukannya.
 * `SameSite=Lax` saja tidak menutup serangan dari subdomain lain.
 *
 * Tanpa `Origin` (mis. curl, request dari server) dibiarkan lewat; yang
 * berbahaya hanya request yang dibawa browser korban, dan browser selalu
 * mengirimnya. Host dibaca dari `x-forwarded-host` bila ada (di belakang
 * reverse proxy); halaman lain tidak bisa mengisi header itu.
 *
 * @returns respons 403 bila ditolak, null bila boleh lanjut
 */
export function rejectCrossOrigin(request: NextRequest): NextResponse | null {
    if (request.method === "GET" || request.method === "HEAD") return null;

    const origin = request.headers.get("origin");
    if (origin === null) return null;

    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    let originHost: string | null = null;
    try {
        originHost = new URL(origin).host;
    } catch {
        // "null" (mis. dari iframe sandbox) atau nilai rusak: ditolak
    }

    if (originHost !== null && originHost === host) return null;

    return NextResponse.json(
        { success: false, message: "Permintaan ditolak: asal halaman tidak dikenal.", data: null },
        { status: 403 },
    );
}

/**
 * Accept JSON + token dari cookie kalau user sudah login.
 *
 * Alamat pengunjung ikut diteruskan lewat X-Forwarded-For. Tanpa itu backend
 * hanya melihat alamat server ini, sehingga pembatas percobaan login tidak
 * bisa membedakan satu pengunjung dari yang lain.
 *
 * Hanya alamat paling kanan yang diteruskan: itu yang ditambahkan reverse
 * proxy (nginx), sedangkan alamat di kirinya bisa dikarang browser. Next.js
 * hanya mengisi header ini kalau browser tidak mengirimnya, jadi port Next
 * tidak boleh dibuka langsung ke pengguna (lihat README).
 */
async function authHeaders(): Promise<Record<string, string>> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const incoming = await headers();
    const forwardedFor = incoming.get("x-forwarded-for")?.split(",").pop()?.trim();
    // browser pengunjung, supaya log keamanan backend tidak hanya mencatat "node"
    const userAgent = incoming.get("user-agent");

    return {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(forwardedFor ? { "X-Forwarded-For": forwardedFor } : {}),
        ...(userAgent ? { "User-Agent": userAgent } : {}),
    };
}

/** Header standar untuk body JSON. */
async function backendHeaders(): Promise<HeadersInit> {
    return { ...(await authHeaders()), "Content-Type": "application/json" };
}

/**
 * Endpoint hanya boleh berupa segmen huruf/angka/`-`/`_`, mis. "/onboarding/batches/5".
 * `[id]` dari URL sudah di-decode Next, jadi "..%2Fauth-logs" tiba sebagai
 * "../auth-logs" dan fetch akan pindah ke endpoint backend lain. `..`, `%`, `\`,
 * `?` dan `#` tertolak di sini.
 */
export function rejectUnsafeEndpoint(endpoint: string): NextResponse | null {
    if (/^(\/[\w-]+)+$/.test(endpoint)) return null;

    return NextResponse.json(
        { success: false, message: "Alamat tidak valid.", data: null },
        { status: 400 },
    );
}

/** Respons 502 seragam saat backend tidak bisa dihubungi. */
function backendUnreachable(request: NextRequest, endpoint: string, error: unknown) {
    console.error(`[backend] ${request.method} ${endpoint} gagal:`, error);

    return NextResponse.json(
        {
            success: false,
            message: "Tidak dapat terhubung ke server backend.",
            data: null,
        },
        { status: 502 },
    );
}

/**
 * Panggil backend dan kembalikan hasilnya sebagai objek biasa.
 * Dipakai route handler yang masih perlu mengolah hasilnya (mis. login).
 */
export async function callBackend<T>(
    endpoint: string,
    init: RequestInit = {},
): Promise<{ status: number; body: T }> {
    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        ...init,
        headers: { ...(await backendHeaders()), ...init.headers },
    });

    return { status: response.status, body: (await response.json()) as T };
}

/**
 * Teruskan request dari browser ke backend apa adanya: method, query string,
 * dan body-nya ikut. Ini yang dipakai hampir semua route handler.
 *
 *   export async function GET(request: NextRequest) {
 *       return forward(request, "/regionals");
 *   }
 */
export async function forward(request: NextRequest, endpoint: string) {
    const rejected = rejectCrossOrigin(request) ?? rejectUnsafeEndpoint(endpoint);
    if (rejected) return rejected;

    const hasBody = request.method !== "GET" && request.method !== "DELETE";

    try {
        const response = await fetch(
            `${BACKEND_URL}${endpoint}${request.nextUrl.search}`,
            {
                method: request.method,
                headers: await backendHeaders(),
                body: hasBody ? await request.text() : undefined,
            },
        );

        // Diteruskan sebagai teks supaya envelope backend tidak berubah bentuk.
        return new NextResponse(await response.text(), {
            status: response.status,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        return backendUnreachable(request, endpoint, error);
    }
}

/**
 * Teruskan upload file (multipart/form-data). Body dibaca sebagai FormData
 * lalu dikirim ulang; Content-Type sengaja tidak diisi supaya fetch membuat
 * boundary multipart-nya sendiri.
 */
export async function forwardFormData(request: NextRequest, endpoint: string) {
    const rejected = rejectCrossOrigin(request) ?? rejectUnsafeEndpoint(endpoint);
    if (rejected) return rejected;

    try {
        const response = await fetch(`${BACKEND_URL}${endpoint}${request.nextUrl.search}`, {
            method: request.method,
            headers: await authHeaders(),
            body: await request.formData(),
        });

        return new NextResponse(await response.text(), {
            status: response.status,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        return backendUnreachable(request, endpoint, error);
    }
}

/**
 * Teruskan unduhan file biner (mis. template Excel) beserta Content-Type dan
 * nama filenya. Kalau backend menolak, balasannya tetap JSON `{ success, message }`.
 */
export async function forwardFile(request: NextRequest, endpoint: string) {
    const rejected = rejectCrossOrigin(request) ?? rejectUnsafeEndpoint(endpoint);
    if (rejected) return rejected;

    try {
        const response = await fetch(`${BACKEND_URL}${endpoint}${request.nextUrl.search}`, {
            method: request.method,
            headers: await authHeaders(),
        });

        if (!response.ok) {
            return new NextResponse(await response.text(), {
                status: response.status,
                headers: { "Content-Type": "application/json" },
            });
        }

        const headers = new Headers();
        for (const name of ["content-type", "content-disposition"]) {
            const value = response.headers.get(name);
            if (value) headers.set(name, value);
        }

        return new NextResponse(response.body, { status: response.status, headers });
    } catch (error) {
        return backendUnreachable(request, endpoint, error);
    }
}
