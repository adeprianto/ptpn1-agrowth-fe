"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { formatNumber } from "@/lib/format";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

interface SlidingNumberProps {
  value: number;
  /** Ubah angka jadi teks, mis. formatRupiah; default pemisah ribuan id-ID */
  format?: (value: number) => string;
  /** Mulai bergulir saat terlihat di layar (default), bukan saat dimuat */
  inView?: boolean;
  /** Jeda sebelum mulai bergulir, dalam milidetik */
  delay?: number;
  className?: string;
}

/**
 * Angka yang tiap digitnya bergulir dari 0 ke nilainya, dan bergulir lagi
 * saat nilainya berubah. Mengikuti Sliding Number milik Animate UI, tetapi
 * dengan transisi CSS sehingga tidak perlu library animasi.
 *
 * @example
 * <SlidingNumber value={1891} />
 * <SlidingNumber value={anggaran} format={formatRupiah} />
 */
export function SlidingNumber({
  value,
  format = formatNumber,
  inView = true,
  delay = 0,
  className,
}: SlidingNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [started, setStarted] = useState(false);
  const text = format(value);

  useEffect(() => {
    if (started) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      timer = setTimeout(() => setStarted(true), delay);
    };

    if (!inView || typeof IntersectionObserver === "undefined" || !ref.current) {
      start();
      return () => clearTimeout(timer);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        start();
      }
    });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [started, inView, delay]);

  const chars = [...text];

  return (
    <span ref={ref} className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((char, index) => {
        // kunci dihitung dari kanan: digit satuan tetap digit satuan walau panjang angka berubah
        const key = chars.length - index;
        return /\d/.test(char) ? (
          <Digit key={key} digit={started ? Number(char) : 0} />
        ) : (
          <span key={key} aria-hidden className="whitespace-pre">
            {char}
          </span>
        );
      })}
    </span>
  );
}

function Digit({ digit }: { digit: number }) {
  return (
    <span aria-hidden className="relative inline-block h-[1lh] overflow-hidden">
      {/* penentu lebar; gulungan di atasnya diposisikan dalam persen tingginya sendiri */}
      <span className="invisible">0</span>
      <span
        className="absolute inset-x-0 top-0 flex flex-col items-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ transform: `translateY(-${digit * 10}%)` }}
      >
        {DIGITS.map((n) => (
          <span key={n} className="h-[1lh]">
            {n}
          </span>
        ))}
      </span>
    </span>
  );
}
