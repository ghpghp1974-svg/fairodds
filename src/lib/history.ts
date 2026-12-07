/**
 * history.ts — история на изчисленията с localStorage.
 *
 * Всеки запис (AnalysisRecord) съдържа:
 *   - идентификатор и времеви печат
 *   - режим (калкулатор/търсач/сравнение/комбиниран)
 *   - име на събитието и бележка
 *   - snapshot на състоянието (за възстановяване)
 *   - обобщени метрики (за показване в списъка)
 *
 * localStorage ключ: fairodds.history.v1
 * Лимит: 50 записа (по-старите се премахват автоматично).
 */

import type { DevigMethod } from "./odds";
import type { OutcomeDef, BookDef, AccLeg } from "./state";

export type AnalysisMode = "calc" | "value" | "compare" | "acc";

export interface AnalysisSummary {
  /** Марж в проценти (за calc/compare). */
  margin?: number;
  /** Най-добър EV в проценти (за value). */
  bestEv?: number;
  /** Име на изхода с най-добър EV. */
  bestEvOutcome?: string;
  /** Препоръчителен Kelly залог в €. */
  kellyStake?: number;
  /** Общ коефициент (за acc). */
  totalOdds?: number;
  /** Потенциална възвръщаемост в € (за acc). */
  potentialReturn?: number;
  /** Арбитражна печалба на 100 € (за compare). */
  arbitrageProfit?: number;
}

export interface AnalysisSnapshot {
  outcomes: OutcomeDef[];
  books: BookDef[];
  activeBookId: number;
  method: DevigMethod;
  userProbs: string[];
  bankroll: string;
  kellyFraction: number;
  commissionPct: string;
  accLegs: AccLeg[];
  accStake: string;
  evThreshold: number;
  eventName: string;
  oddsTime: string;
  notes: string;
}

export interface AnalysisRecord {
  /** Уникален идентификатор (timestamp-based). */
  id: string;
  /** Unix timestamp в милисекунди. */
  timestamp: number;
  /** Режим на който е бил потребителят. */
  mode: AnalysisMode;
  /** Име на събитието (ако е въведено). */
  eventName: string;
  /** Бележка (ако е въведена). */
  notes: string;
  /** Snapshot на състоянието за възстановяване. */
  snapshot: AnalysisSnapshot;
  /** Обобщени метрики за бърз преглед. */
  summary: AnalysisSummary;
}

export const HISTORY_STORAGE_KEY = "fairodds.history.v1";
export const MAX_HISTORY_RECORDS = 50;

/** Зарежда историята от localStorage. Връща празен масив при грешка. */
export function loadHistory(): AnalysisRecord[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Базова валидация на всеки запис
    return parsed
      .filter((r: unknown): r is AnalysisRecord => {
        if (!r || typeof r !== "object") return false;
        const rec = r as Record<string, unknown>;
        return (
          typeof rec.id === "string" &&
          typeof rec.timestamp === "number" &&
          typeof rec.mode === "string" &&
          rec.snapshot !== null &&
          typeof rec.snapshot === "object"
        );
      })
      .slice(0, MAX_HISTORY_RECORDS);
  } catch {
    return [];
  }
}

/** Запазва историята в localStorage. Връща false при грешка. */
export function saveHistory(records: AnalysisRecord[]): boolean {
  try {
    if (typeof window === "undefined") return false;
    const trimmed = records.slice(0, MAX_HISTORY_RECORDS);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    return false;
  }
}

/** Изчиства цялата история. */
export function clearHistory(): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Генерира уникален ID на база timestamp + random. */
export function generateRecordId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Форматира timestamp като четим низ (dd.mm.yyyy HH:MM). */
export function formatTimestamp(ts: number, lang: "bg" | "en" = "bg"): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  const date = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return lang === "bg" ? `${date} ${time}` : `${date} ${time}`;
}
