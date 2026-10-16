import { redirect } from "next/navigation";
import { MainLayout } from "@/components/layout/MainLayout";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { getSessionUser } from "@/lib/session";

/**
 * Sesi diperiksa di server sebelum halaman dikirim, jadi browser langsung
 * menerima halaman yang sudah berisi data user — tanpa layar "memeriksa
 * sesi" setiap kali halaman dimuat ulang.
 *
 * Layout tidak dirender ulang saat berpindah halaman, jadi pengecekan ini
 * hanya terjadi saat halaman dimuat penuh. Token yang kedaluwarsa di tengah
 * pemakaian ditangani http-client (respons 401 -> halaman login).
 */
export default async function MainRouteLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await getSessionUser();

  if (!user) redirect("/api/auth/session-expired");

  return (
    <AuthProvider user={user}>
      <MainLayout>{children}</MainLayout>
    </AuthProvider>
  );
}
