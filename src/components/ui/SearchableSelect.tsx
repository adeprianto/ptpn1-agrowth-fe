"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "cn";
import { controlClasses } from "./Field";
import type { SelectOption } from "./Select";
import { TruncatedText } from "./TruncatedText";

interface SearchableSelectProps {
  value: string;
  onChange: (value: string, option: SelectOption | null) => void;
  /**
   * Ambil opsi dari server sesuai kata kunci (kosong = daftar awal). Dipanggil
   * dengan jeda 250 ms setelah berhenti mengetik; request lama dibatalkan.
   * Pakai ini untuk data yang bisa sangat banyak, mis. vendor.
   */
  loadOptions?: (query: string, signal: AbortSignal) => Promise<SelectOption[]>;
  /** Opsi tetap yang disaring di browser; dipakai kalau `loadOptions` kosong */
  options?: SelectOption[];
  /**
   * Label nilai terpilih saat opsinya belum dimuat, mis. nama vendor dari
   * data yang sedang diedit.
   */
  selectedLabel?: string | null;
  placeholder?: string;
  searchPlaceholder?: string;
  /** Teks saat pencarian tidak menemukan apa pun */
  emptyMessage?: string;
  disabled?: boolean;
  invalid?: boolean;
  id?: string;
}

/** Huruf kecil tanpa tanda baca diakritik, untuk pencocokan lokal. */
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * Dropdown pilihan tunggal yang bisa dicari. Klik kotaknya, ketik sebagian
 * nama, lalu pilih dengan klik atau Enter (panah atas/bawah untuk berpindah,
 * Esc untuk menutup).
 *
 * @example Data dari server
 * <SearchableSelect
 *   value={vendorId}
 *   selectedLabel={detail?.penyelenggara}
 *   loadOptions={(q, signal) => cariVendor(q, signal)}
 *   onChange={(value) => setVendorId(value)}
 * />
 */
export function SearchableSelect({
  value,
  onChange,
  loadOptions,
  options,
  selectedLabel,
  placeholder = "Pilih...",
  searchPlaceholder = "Ketik untuk mencari...",
  emptyMessage = "Tidak ada yang cocok",
  disabled,
  invalid,
  id,
}: SearchableSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState<{ query: string; items: SelectOption[] } | null>(null);
  const [error, setError] = useState(false);
  // label pilihan terakhir, supaya tetap tampil walau opsinya tidak ada di
  // hasil pencarian berikutnya
  const [chosen, setChosen] = useState<SelectOption | null>(null);

  // fungsi pemuat biasanya ditulis inline; identitasnya tidak boleh memicu ulang
  const loaderRef = useRef(loadOptions);
  useEffect(() => {
    loaderRef.current = loadOptions;
  });
  const hasLoader = Boolean(loadOptions);

  // Opsi dari server, dengan jeda supaya tidak request di tiap ketukan
  useEffect(() => {
    const load = loaderRef.current;
    if (!open || !load) return;

    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        load(query.trim(), controller.signal)
          .then((items) => {
            // loader yang mengabaikan signal: hasil pencarian lama jangan menimpa yang baru
            if (controller.signal.aborted) return;
            setRemote({ query, items });
            setError(false);
          })
          .catch((reason: unknown) => {
            if (!controller.signal.aborted) {
              console.error(reason);
              setError(true);
            }
          });
      },
      query ? 250 : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, hasLoader]);

  const loading = hasLoader && open && remote?.query !== query && !error;
  const items: SelectOption[] = hasLoader
    ? (remote?.items ?? [])
    : (options ?? []).filter((option) => normalize(option.label).includes(normalize(query.trim())));

  const label =
    (chosen?.value === value ? chosen.label : undefined) ??
    items.find((option) => option.value === value)?.label ??
    options?.find((option) => option.value === value)?.label ??
    (value ? (selectedLabel ?? undefined) : undefined);

  // Tutup saat klik di luar komponen
  useEffect(() => {
    if (!open) return;
    function handlePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    return () => document.removeEventListener("pointerdown", handlePointer);
  }, [open]);

  // Opsi yang disorot tetap terlihat saat berpindah dengan keyboard
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function openList() {
    if (disabled) return;
    setQuery("");
    setActive(0);
    setOpen(true);
    // tunggu popover dirender sebelum memindahkan fokus ke kotak cari
    requestAnimationFrame(() => searchRef.current?.focus());
  }

  function select(option: SelectOption) {
    if (option.disabled) return;
    setChosen(option);
    onChange(option.value, option);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = items[active];
      if (option) select(option);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openList())}
        className={cn(
          controlClasses(invalid),
          // tata letak
          "flex items-center justify-between gap-2 text-left",
        )}
      >
        <TruncatedText className={cn(!label && "text-slate-500")}>
          {label ?? placeholder}
        </TruncatedText>
        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-slate-500" />
      </button>

      {open && (
        <div
          className={cn(
            // tata letak — melayang tepat di bawah kotaknya, selebar kotaknya
            "absolute inset-x-0 top-full z-30 mt-1",
            // tampilan
            "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg",
          )}
        >
          <div className="relative border-b border-slate-100 p-2">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            />
            <input
              ref={searchRef}
              type="search"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
              value={query}
              placeholder={searchPlaceholder}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={handleKeyDown}
              className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-2 text-sm text-slate-700 placeholder:text-slate-500 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          </div>

          <ul ref={listRef} id={listId} role="listbox" className="max-h-64 overflow-y-auto p-1">
            {loading && items.length === 0 ? (
              <li className="px-3 py-2 text-sm text-slate-500">Mencari...</li>
            ) : error ? (
              <li className="px-3 py-2 text-sm text-rose-600">Gagal memuat daftar. Coba ketik ulang.</li>
            ) : items.length === 0 ? (
              <li className="px-3 py-2 text-sm text-slate-500">{emptyMessage}</li>
            ) : (
              items.map((option, index) => {
                const selected = option.value === value;
                return (
                  <li
                    key={option.value}
                    id={`${listId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={selected}
                    aria-disabled={option.disabled || undefined}
                    onPointerEnter={() => setActive(index)}
                    onClick={() => select(option)}
                    className={cn(
                      // tata letak
                      "flex cursor-pointer items-center justify-between gap-2",
                      // tampilan
                      "rounded-lg px-3 py-2 text-sm",
                      // keadaan
                      index === active ? "bg-slate-100" : "",
                      selected ? "font-medium text-primary-800" : "text-slate-700",
                      option.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    {/* nama panjang (mis. penyelenggara) dibungkus ke baris baru, bukan dipotong */}
                    <span className="min-w-0 break-words">{option.label}</span>
                    {selected && <Check aria-hidden className="h-4 w-4 shrink-0 text-primary-700" />}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
