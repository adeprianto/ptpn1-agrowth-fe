import { NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/session-cookie";

/**
 * GET /api/auth/session-expired
 * Dituju saat token di cookie sudah ditolak backend (401). Cookie dibuang
 * di sini, karena Server Component tidak boleh mengubah cookie, dan tanpa ini
 * proxy akan terus mengalihkan /login kembali ke /dashboard.
 *
 * Location sengaja relatif: di belakang tunnel/reverse proxy, `request.url`
 * berisi alamat internal server (mis. https://localhost:3000), bukan domain
 * yang dibuka user, sehingga redirect absolut mengarah ke halaman yang tidak ada.
 */
export async function GET() {
    const response = new NextResponse(null, {
        status: 307,
        headers: { Location: "/login?reason=expired" },
    });
    response.cookies.delete(SESSION_COOKIE);

    return response;
}
