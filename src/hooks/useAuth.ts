"use client";

import { useAuthContext } from "@/features/auth/AuthProvider";
import type AuthUser from "@/types/auth";

/**
 * User yang sedang login beserta fungsi logout. Hanya bisa dipakai di area
 * dashboard: layout-nya sudah memastikan user ada sebelum halaman dirender.
 */
export function useAuth(): { user: AuthUser; logout: () => Promise<void> } {
  return useAuthContext();
}
