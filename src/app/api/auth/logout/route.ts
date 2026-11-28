import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { callBackend, rejectCrossOrigin, SESSION_COOKIE } from "@/lib/api-client";

/**
 * POST /api/auth/logout
 * Cabut token di backend, lalu buang cookie. Kalau backend gagal dihubungi
 * cookie tetap dibuang supaya user tidak terkunci di sesi yang tidak dipakai.
 */
export async function POST(request: NextRequest) {
    const rejected = rejectCrossOrigin(request);
    if (rejected) return rejected;

    try {
        await callBackend("/logout", { method: "POST" });
    } catch (error) {
        console.error("[auth/logout] gagal memanggil backend:", error);
    }

    (await cookies()).delete(SESSION_COOKIE);

    return NextResponse.json({
        success: true,
        message: "Logout berhasil",
        data: null,
    });
}
