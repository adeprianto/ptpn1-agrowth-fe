import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { callBackend, rejectCrossOrigin, SESSION_COOKIE } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api/response";
import type { LoginResponse } from "@/types/api/user";

const REMEMBER_ME_MAX_AGE = 7 * 24 * 60 * 60; // 7 hari, sama dengan backend

const fail = (message: string, status: number) =>
    NextResponse.json({ success: false, message, data: null }, { status });

/**
 * POST /api/auth/login
 * Token dari backend disimpan di cookie HttpOnly, jadi tidak ikut dikirim
 * ke browser. Yang dikembalikan hanya data user.
 */
export async function POST(request: NextRequest) {
    const rejected = rejectCrossOrigin(request);
    if (rejected) return rejected;

    const input = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const email = input?.email;
    const password = input?.password;
    if (typeof email !== "string" || typeof password !== "string") {
        return fail("Email dan kata sandi wajib diisi.", 422);
    }
    const remember = input?.rememberMe === true;

    // `remember` menentukan masa berlaku token di backend: 90 menit untuk login
    // biasa, 7 hari untuk "ingat saya" (dihitung dari saat login, tidak diperpanjang)
    let result: { status: number; body: ApiResponse<LoginResponse> };
    try {
        result = await callBackend<ApiResponse<LoginResponse>>("/login", {
            method: "POST",
            body: JSON.stringify({ email, password, remember }),
        });
    } catch (error) {
        // backend mati, atau balasannya bukan JSON
        console.error("[auth/login] gagal memanggil backend:", error);
        return fail("Tidak dapat terhubung ke server backend.", 502);
    }

    const { status, body } = result;
    if (status !== 200 || !body.data?.token) {
        return NextResponse.json(body, { status });
    }

    const cookieStore = await cookies();

    // "ingat saya": cookie habis bersamaan dengan tokennya di backend
    const tokenExpiry = body.data.expires_at ? new Date(body.data.expires_at) : null;
    const persistent =
        tokenExpiry && !Number.isNaN(tokenExpiry.getTime())
            ? { expires: tokenExpiry }
            : { maxAge: REMEMBER_ME_MAX_AGE };

    cookieStore.set(SESSION_COOKIE, body.data.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        // tanpa masa berlaku: cookie hilang saat browser ditutup
        ...(remember && persistent),
    });

    return NextResponse.json({
        success: true,
        message: body.message,
        data: body.data.user,
    });
}
