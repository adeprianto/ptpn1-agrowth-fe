import { NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/api-client";

/**
 * GET /api/auth/session-expired
 * Dituju saat token di cookie sudah ditolak backend (401). Cookie dibuang
 * di sini — Server Component tidak boleh mengubah cookie, dan tanpa ini
 * proxy akan terus mengalihkan /login kembali ke /dashboard.
 */
export async function GET(request: NextRequest) {
    const response = NextResponse.redirect(new URL("/login?reason=expired", request.url));
    response.cookies.delete(SESSION_COOKIE);

    return response;
}
