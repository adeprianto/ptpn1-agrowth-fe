"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import type AuthUser from "@/types/auth";
import { apiPost } from "@/lib/http-client";

interface AuthContextValue {
  user: AuthUser;
  /** Cabut token & buang cookie; navigasi ke /login diurus pemanggilnya */
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Membagikan user yang sedang login ke komponen client di area dashboard.
 *
 * User-nya sudah diambil di server oleh layout dashboard (lib/session.ts),
 * jadi provider ini tidak perlu mengambil user sendiri dan tidak punya
 * keadaan "memuat".
 */
export function AuthProvider({ user, children }: { user: AuthUser; children: ReactNode }) {
  const logout = useCallback(async () => {
    try {
      await apiPost("/api/auth/logout");
    } catch (error) {
      // Cookie tetap dibuang di sisi server pada kasus apa pun; kalaupun
      // request gagal total, pemanggil tetap mengarahkan user ke /login.
      console.error("Logout gagal dikirim ke server:", error);
    }
  }, []);

  const value = useMemo(() => ({ user, logout }), [user, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext harus dipakai di dalam <AuthProvider> (area dashboard)");
  }

  return context;
}
