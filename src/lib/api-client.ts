/**
 * Jembatan ke backend Laravel. HANYA dipakai di route handler (src/app/api/**),
 * karena membaca cookie HttpOnly lewat next/headers.
 *
 * Komponen client tidak boleh mengimpor file ini — pakai @/lib/http-client.
 */
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000/api/v1";

export const SESSION_COOKIE = "session_token";

/** Accept JSON + token dari cookie kalau user sudah login. */
async function authHeaders(): Promise<Record<string, string>> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;

    return {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

/** Header standar untuk body JSON. */
async function backendHeaders(): Promise<HeadersInit> {
    return { ...(await authHeaders()), "Content-Type": "application/json" };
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
