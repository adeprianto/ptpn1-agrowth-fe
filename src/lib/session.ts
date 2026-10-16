/**
 * Sesi login di sisi server. HANYA dipakai Server Component / route handler,
 * karena membaca cookie HttpOnly lewat api-client.
 */
import { cache } from "react";
import { cookies } from "next/headers";
import { callBackend, SESSION_COOKIE } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api/response";
import type { UserResource } from "@/types/api/user";
import type AuthUser from "@/types/auth";
import { toAuthUser } from "@/types/auth";

/**
 * User yang sedang login, atau null kalau belum login / tokennya sudah tidak
 * berlaku (401). Dibungkus `cache` supaya dalam satu render backend hanya
 * dipanggil sekali walau dipakai di beberapa tempat.
 *
 * Error selain 401 (mis. backend mati) dilempar, bukan dianggap logout,
 * supaya user tidak terlempar ke halaman login hanya karena server sedang
 * bermasalah.
 */
export const getSessionUser = cache(async (): Promise<AuthUser | null> => {
  if (!(await cookies()).get(SESSION_COOKIE)?.value) return null;

  const { status, body } = await callBackend<ApiResponse<UserResource>>("/me");

  if (status === 401) return null;
  if (status !== 200 || !body.data) {
    throw new Error(`Gagal memeriksa sesi (status ${status}): ${body.message ?? "tanpa pesan"}`);
  }

  return toAuthUser(body.data);
});
