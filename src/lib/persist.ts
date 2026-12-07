/**
 * persist.ts — запазване на състоянието в localStorage и споделяне чрез URL.
 *
 * Чист TypeScript, без React и без външни зависимости -> лесно се тества.
 * Всички функции са "defensive": повредено съдържание води до null, а не до изключение.
 */

export const STORAGE_KEY = "fairodds.state.v1";
export const SHARE_PARAM = "s";

/* -------------------------------------------------------------------------- */
/*  Кодиране на състояние в URL-безопасен текст                                 */
/* -------------------------------------------------------------------------- */

/** JSON -> base64url. Работи еднакво в браузър и в Node (TextEncoder/atob са глобални). */
export function encodeState(state: unknown): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** base64url -> JSON. Връща null при всяка повреда. */
export function decodeState<T = unknown>(encoded: string): T | null {
  if (!encoded || typeof encoded !== "string") return null;
  try {
    const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (parsed === null || typeof parsed !== "object") return null;
    return parsed as T;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*  localStorage                                                               */
/* -------------------------------------------------------------------------- */

function storage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage ?? null;
  } catch {
    // Приватен режим на браузър localStorage може да хвърли при достъп.
    return null;
  }
}

/** Записва състоянието. Връща false, ако записът не е възможен. */
export function saveState(state: unknown, key: string = STORAGE_KEY): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(key, encodeState(state));
    return true;
  } catch {
    return false;
  }
}

/** Чете състоянието. Връща null, ако няма запис или той е повреден. */
export function loadState<T = unknown>(key: string = STORAGE_KEY): T | null {
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(key);
    if (!raw) return null;
    return decodeState<T>(raw);
  } catch {
    return null;
  }
}

/** Изтрива записа. */
export function clearState(key: string = STORAGE_KEY): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*  Споделяне чрез URL                                                         */
/* -------------------------------------------------------------------------- */

/** Поставя кодираното състояние в линка. */
export function buildShareUrl(baseUrl: string, state: unknown): string {
  const encoded = encodeState(state);
  const url = new URL(baseUrl);
  url.searchParams.set(SHARE_PARAM, encoded);
  return url.toString();
}

/** Извлича състоянието от линка. Връща null, ако няма параметър или той е повреден. */
export function readStateFromUrl<T = unknown>(url: string): T | null {
  try {
    const parsed = new URL(url);
    const encoded = parsed.searchParams.get(SHARE_PARAM);
    if (!encoded) return null;
    return decodeState<T>(encoded);
  } catch {
    return null;
  }
}
