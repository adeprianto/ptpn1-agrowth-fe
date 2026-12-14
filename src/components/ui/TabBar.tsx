"use client";

import { useLayoutEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

export interface TabItem<TValue extends string> {
  value: TValue;
  label: string;
  icon?: LucideIcon;
}

interface TabBarProps<TValue extends string> {
  tabs: TabItem<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
  className?: string;
}

/**
 * Deretan tab kecil untuk berpindah tampilan, mis. di pojok kanan atas kartu.
 * Komponen ini hanya menampilkan tab; isi tiap tab diatur oleh pemakainya.
 *
 * @example
 * const [tab, setTab] = useState<"tabel" | "excel">("tabel");
 *
 * <TabBar
 *   value={tab}
 *   onChange={setTab}
 *   tabs={[
 *     { value: "tabel", label: "Pilih dari Tabel" },
 *     { value: "excel", label: "Unggah Excel" },
 *   ]}
 * />
 */
export function TabBar<TValue extends string>({
  tabs,
  value,
  onChange,
  className,
}: TabBarProps<TValue>) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  // Latar putih tab aktif digeser ke tab yang baru dipilih, jadi terlihat dari
  // mana ke mana pilihan berpindah. Posisi ditulis langsung ke DOM: tidak
  // perlu render ulang, dan ResizeObserver mengikuti lebar tab yang berubah
  // (mis. font selesai dimuat).
  useLayoutEffect(() => {
    const list = listRef.current;
    const pill = pillRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !pill || !active) return;

    const place = () => {
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.translate = `${active.offsetLeft}px 0`;
    };

    place();
    if (!list.hasAttribute("data-ready")) {
      // posisi pertama dipasang tanpa transisi, baru setelah itu boleh bergeser
      pill.getBoundingClientRect();
      list.setAttribute("data-ready", "");
    }

    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div
      ref={listRef}
      role="tablist"
      className={cn("group relative inline-flex gap-1 rounded-xl bg-slate-100 p-1", className)}
    >
      <span
        ref={pillRef}
        aria-hidden
        className={cn(
          "absolute top-1 bottom-1 left-0 rounded-lg bg-white shadow-sm",
          // sebelum posisinya diukur, tab aktif memakai latarnya sendiri
          "invisible group-data-ready:visible",
          "group-data-ready:transition-[translate,width] duration-200 ease-out motion-reduce:transition-none",
        )}
      />
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        const Icon = tab.icon;

        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={cn(
              // tata letak
              // relative: di atas latar putih yang bergeser
              "relative flex items-center gap-2",
              // tampilan
              "rounded-lg px-3 py-1.5",
              // teks
              "text-sm font-medium",
              // interaksi
              "transition-colors",
              // keadaan
              isActive
                ? "bg-white text-primary-700 shadow-sm group-data-ready:bg-transparent group-data-ready:shadow-none"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {Icon && <Icon className="h-4 w-4" />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
