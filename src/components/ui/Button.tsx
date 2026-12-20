import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

// hover & active memakai `not-disabled:` supaya tombol nonaktif tidak ikut berubah warna
const variantClass: Record<ButtonVariant, string> = {
  // primary-700/rose-600: teks putih di atasnya lolos kontras 4,5:1
  primary: cn(
    "bg-primary-700 text-white focus-visible:outline-primary-700",
    "not-disabled:hover:bg-primary-800 not-disabled:active:bg-primary-900",
  ),
  secondary: cn(
    "bg-slate-100 text-slate-700 focus-visible:outline-slate-400",
    "not-disabled:hover:bg-slate-200 not-disabled:active:bg-slate-300",
  ),
  outline: cn(
    "border border-slate-300 bg-white text-slate-700 focus-visible:outline-slate-400",
    "not-disabled:hover:border-primary-300 not-disabled:hover:bg-primary-50 not-disabled:hover:text-primary-800",
    "not-disabled:active:bg-primary-100",
  ),
  ghost: cn(
    "text-slate-600 focus-visible:outline-slate-400",
    "not-disabled:hover:bg-slate-100 not-disabled:hover:text-slate-900 not-disabled:active:bg-slate-200",
  ),
  danger: cn(
    "bg-rose-600 text-white focus-visible:outline-rose-600",
    "not-disabled:hover:bg-rose-700 not-disabled:active:bg-rose-800",
  ),
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "gap-1.5 rounded-lg px-3 py-1.5 text-xs",
  md: "gap-2 rounded-xl px-4 py-2 text-sm",
  lg: "gap-2 rounded-xl px-4 py-2.5 text-sm",
};

const baseClass = cn(
  // tata letak; di layar sentuh minimal 44px supaya mudah diketuk, di desktop tetap rapat
  "inline-flex items-center justify-center pointer-coarse:min-h-11",
  // teks
  "font-medium",
  // interaksi: sedikit mengecil saat ditekan, kecuali pengguna mematikan animasi
  "transition-[color,background-color,border-color,scale] duration-150 ease-out",
  "not-disabled:active:scale-[0.97] motion-reduce:transition-none motion-reduce:not-disabled:active:scale-100",
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
);

// saat memuat tombol dikunci tapi tidak dipudarkan, supaya tidak terlihat seperti nonaktif
const stateClass = (loading: boolean) =>
  loading ? "cursor-wait" : "disabled:cursor-not-allowed disabled:opacity-50";

interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ikon di kiri teks */
  icon?: LucideIcon;
  /** Tampilkan spinner dan nonaktifkan tombol */
  loading?: boolean;
  /** Lebarkan tombol mengikuti kontainer */
  block?: boolean;
  children?: ReactNode;
  className?: string;
}

function content({ icon: Icon, loading, children }: ButtonBaseProps) {
  return (
    <>
      {loading ? (
        <span
          aria-hidden
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : (
        Icon && <Icon className="h-4 w-4" />
      )}
      {children}
    </>
  );
}

export type ButtonProps = ButtonBaseProps &
  Omit<ComponentProps<"button">, "children" | "className">;

/**
 * Tombol standar aplikasi.
 *
 * @example
 * <Button icon={Plus}>Tambah Unit</Button>
 * <Button variant="danger" loading={saving}>Hapus</Button>
 */
export function Button({
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  block = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        baseClass,
        stateClass(loading),
        variantClass[variant],
        sizeClass[size],
        block && "w-full",
        className,
      )}
    >
      {content({ icon, loading, children })}
    </button>
  );
}

export type ButtonLinkProps = Omit<ButtonBaseProps, "loading"> &
  Omit<ComponentProps<typeof Link>, "children" | "className">;

/**
 * Versi tautan dari `Button` — tampilannya identik, tapi menghasilkan
 * `<Link>` sehingga navigasinya tetap client-side.
 *
 * @example
 * <ButtonLink href="/dashboard/pegawai/create" icon={Plus}>Tambah Pegawai</ButtonLink>
 */
export function ButtonLink({
  variant = "primary",
  size = "md",
  icon,
  block = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      {...rest}
      className={cn(
        baseClass,
        stateClass(false),
        variantClass[variant],
        sizeClass[size],
        block && "w-full",
        className,
      )}
    >
      {content({ icon, children })}
    </Link>
  );
}
