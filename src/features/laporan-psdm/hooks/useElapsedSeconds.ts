import { useEffect, useState } from "react";

/**
 * Detik yang sudah berlalu sejak `running` menjadi true; kembali ke 0 saat
 * `running` false. Dipakai untuk memunculkan pesan "masih berjalan" pada
 * proses yang lamanya tidak bisa diukur.
 */
export function useElapsedSeconds(running: boolean): number {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!running) return;

    const startedAt = Date.now();
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    return () => {
      window.clearInterval(id);
      setElapsed(0);
    };
  }, [running]);

  return running ? elapsed : 0;
}
