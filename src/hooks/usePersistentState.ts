import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { loadState, saveState } from "@/lib/persist";

/**
 * usePersistentState — състояние, което се пази в localStorage.
 *
 * - При старт се опитва да прочете записа и го пречиства със sanitize.
 * - Записът е с debounce 250 ms, за да не се пише при всяко натискане на клавиш.
 */
export function usePersistentState<T>(
  key: string,
  initial: T,
  sanitize?: (raw: unknown) => T | null,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    const raw = loadState(key);
    if (raw === null) return initial;
    const clean = sanitize ? sanitize(raw) : (raw as T);
    return clean ?? initial;
  });

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      saveState(value, key);
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [value, key]);

  return [value, setValue];
}
