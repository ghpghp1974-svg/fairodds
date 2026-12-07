/**
 * state.ts — общ модел на състоянието на FairOdds.
 *
 * Тук са типовете, настройките по подразбиране и "санитайзър", който валидира
 * данни, идващи от URL или от localStorage (на тях не се вярва сляпо).
 */

import type { DevigMethod } from "./odds";
import type { Lang } from "./i18n";
import type { AnalysisMode, AnalysisSnapshot, AnalysisSummary } from "./history";

export interface OutcomeDef {
  id: number;
  name: string;
}

export interface BookDef {
  id: number;
  name: string;
  /** Коефициенти по изходи, подредени съответно на outcomes. */
  odds: string[];
}

export interface AccLeg {
  id: number;
  name: string;
  /** Коефициент на селекцията (низ, подлежи на parseOddsInput). */
  odds: string;
  /** Потребителска оценка на вероятността в проценти (низ, "" = не е зададена). */
  userProb: string;
}

export type Theme = "light" | "dark";

export interface AppState {
  outcomes: OutcomeDef[];
  books: BookDef[];
  /** Изход на изчислението в момента (използва се от всички табове). */
  activeBookId: number;
  method: DevigMethod;
  /** Потребителска оценка на вероятността за всеки изход, в проценти ("" = не е зададена). */
  userProbs: string[];
  /** Банка за Kelly, в €. */
  bankroll: string;
  /** Дял от пълния Kelly (0.25 = четвърт Kelly). */
  kellyFraction: number;
  /** Комисия на обмена в проценти (0 = без комисия). */
  commissionPct: string;
  /** Език на интерфейса (bg/en). */
  lang: Lang;
  /** Тема (light/dark). */
  theme: Theme;
  /** Селекции за Accumulator таба. */
  accLegs: AccLeg[];
  /** Залог за Accumulator, в €. */
  accStake: string;
  /** Име на събитието (отчет раздел 7). */
  eventName: string;
  /** Час на коефициентите за сравнението (отчет раздел 8). */
  oddsTime: string;
  /** Вид на изгледа за сравнението: 'table' или 'cards' (отчет раздел 13). */
  compareView: "table" | "cards";
  /** Бележка към текущия анализ (v1.2). */
  notes: string;
  /** Минимален EV праг за "положителен" сигнал, в проценти (2, 5, 10). */
  evThreshold: number;
}

export const MAX_OUTCOMES = 12;
export const MAX_BOOKS = 8;
export const MAX_ACC_LEGS = 12;
export const MAX_NAME_LENGTH = 60;

export const METHOD_IDS: DevigMethod[] = ["multiplicative", "power", "shin"];

export const DEFAULT_STATE: AppState = {
  outcomes: [
    { id: 1, name: "Домакин" },
    { id: 2, name: "Равен" },
    { id: 3, name: "Гост" },
  ],
  books: [
    { id: 1, name: "Букмейкър 1", odds: ["2.10", "3.40", "3.60"] },
    { id: 2, name: "Букмейкър 2", odds: ["2.15", "3.50", "3.50"] },
    { id: 3, name: "Букмейкър 3", odds: ["2.05", "3.45", "3.70"] },
  ],
  activeBookId: 1,
  method: "shin",
  userProbs: ["", "", ""],
  bankroll: "1000",
  kellyFraction: 0.25,
  commissionPct: "0",
  lang: "bg",
  theme: "light",
  accLegs: [
    { id: 1, name: "Селекция 1", odds: "1.90", userProb: "" },
    { id: 2, name: "Селекция 2", odds: "2.10", userProb: "" },
    { id: 3, name: "Селекция 3", odds: "1.75", userProb: "" },
  ],
  accStake: "10",
  eventName: "",
  oddsTime: "",
  compareView: "table",
  notes: "",
  evThreshold: 2,
};

export function cloneDefaultState(): AppState {
  return {
    ...DEFAULT_STATE,
    outcomes: DEFAULT_STATE.outcomes.map((o) => ({ ...o })),
    books: DEFAULT_STATE.books.map((b) => ({ ...b, odds: [...b.odds] })),
    userProbs: [...DEFAULT_STATE.userProbs],
    accLegs: DEFAULT_STATE.accLegs.map((l) => ({ ...l })),
  };
}

const asString = (v: unknown, fallback: string, maxLen: number): string =>
  typeof v === "string" ? v.slice(0, maxLen) : fallback;

/**
 * Привежда произволен вход към валиден AppState.
 * Връща null само ако входът изобщо не прилича на състояние.
 */
export function sanitizeState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const rawOutcomes = Array.isArray(obj.outcomes) ? obj.outcomes : [];
  const outcomes: OutcomeDef[] = rawOutcomes
    .slice(0, MAX_OUTCOMES)
    .map((o, i) => {
      const item = (o ?? {}) as Record<string, unknown>;
      const id = typeof item.id === "number" && Number.isFinite(item.id) ? item.id : i + 1;
      return { id, name: asString(item.name, `Изход ${i + 1}`, MAX_NAME_LENGTH) };
    });
  if (outcomes.length < 2) return null;

  const rawBooks = Array.isArray(obj.books) ? obj.books : [];
  const books: BookDef[] = rawBooks
    .slice(0, MAX_BOOKS)
    .map((b, i) => {
      const item = (b ?? {}) as Record<string, unknown>;
      const id = typeof item.id === "number" && Number.isFinite(item.id) ? item.id : i + 1;
      const odds = Array.isArray(item.odds)
        ? item.odds.map((o) => asString(o, "", 16)).slice(0, MAX_OUTCOMES)
        : [];
      // подравнявам дължината с броя изходи
      while (odds.length < outcomes.length) odds.push("");
      return { id, name: asString(item.name, `Книга ${i + 1}`, MAX_NAME_LENGTH), odds };
    });
  if (books.length === 0) books.push({ id: 1, name: "Книга 1", odds: outcomes.map(() => "") });

  const userProbs = outcomes.map((_, i) => {
    const arr = Array.isArray(obj.userProbs) ? obj.userProbs : [];
    return asString(arr[i], "", 8);
  });

  const method = METHOD_IDS.includes(obj.method as DevigMethod)
    ? (obj.method as DevigMethod)
    : DEFAULT_STATE.method;

  const fracRaw = typeof obj.kellyFraction === "number" ? obj.kellyFraction : DEFAULT_STATE.kellyFraction;
  const kellyFraction = Math.min(Math.max(Number.isFinite(fracRaw) ? fracRaw : 0.25, 0), 1);

  const activeBookId =
    typeof obj.activeBookId === "number" && books.some((b) => b.id === obj.activeBookId)
      ? obj.activeBookId
      : books[0].id;

  // Accumulator селекции
  const rawLegs = Array.isArray(obj.accLegs) ? obj.accLegs : [];
  const accLegs: AccLeg[] = rawLegs
    .slice(0, MAX_ACC_LEGS)
    .map((l, i) => {
      const item = (l ?? {}) as Record<string, unknown>;
      const id = typeof item.id === "number" && Number.isFinite(item.id) ? item.id : i + 1;
      return {
        id,
        name: asString(item.name, `Селекция ${i + 1}`, MAX_NAME_LENGTH),
        odds: asString(item.odds, "", 16),
        userProb: asString(item.userProb, "", 8),
      };
    });
  if (accLegs.length < 2) {
    accLegs.push(
      { id: 1, name: "Селекция 1", odds: "", userProb: "" },
      { id: 2, name: "Селекция 2", odds: "", userProb: "" },
    );
  }

  // Език и тема
  const lang: Lang = obj.lang === "en" ? "en" : "bg";
  const theme: Theme = obj.theme === "dark" ? "dark" : "light";
  const compareView: "table" | "cards" = obj.compareView === "cards" ? "cards" : "table";

  return {
    outcomes,
    books,
    activeBookId,
    method,
    userProbs,
    bankroll: asString(obj.bankroll, DEFAULT_STATE.bankroll, 16),
    kellyFraction,
    commissionPct: asString(obj.commissionPct, DEFAULT_STATE.commissionPct, 8),
    lang,
    theme,
    accLegs,
    accStake: asString(obj.accStake, DEFAULT_STATE.accStake, 16),
    eventName: asString(obj.eventName, DEFAULT_STATE.eventName, MAX_NAME_LENGTH),
    oddsTime: asString(obj.oddsTime, DEFAULT_STATE.oddsTime, 16),
    compareView,
    notes: asString(obj.notes, DEFAULT_STATE.notes, 500),
    evThreshold: typeof obj.evThreshold === "number" && [2, 5, 10].includes(obj.evThreshold)
      ? obj.evThreshold
      : DEFAULT_STATE.evThreshold,
  };
}

/**
 * Подравнява броя на коефициенти на всяка книга с броя на изходи.
 * Използва се при добавяне/премахване на изход.
 */
export function alignBooks(books: BookDef[], outcomeCount: number): BookDef[] {
  return books.map((b) => {
    const odds = b.odds.slice(0, outcomeCount);
    while (odds.length < outcomeCount) odds.push("");
    return { ...b, odds };
  });
}

/** Действия, които компонентите могат да извършват върху състоянието. */
export interface AppActions {
  setMethod: (method: DevigMethod) => void;
  setOutcomeName: (id: number, name: string) => void;
  addOutcome: () => void;
  removeOutcome: (id: number) => void;
  setBookName: (bookId: number, name: string) => void;
  setBookOdds: (bookId: number, index: number, value: string) => void;
  addBook: () => void;
  removeBook: (id: number) => void;
  setActiveBook: (id: number) => void;
  setUserProb: (index: number, value: string) => void;
  normalizeUserProbs: () => void;
  setBankroll: (value: string) => void;
  setKellyFraction: (value: number) => void;
  setCommissionPct: (value: string) => void;
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
  setLegName: (id: number, name: string) => void;
  setLegOdds: (id: number, value: string) => void;
  setLegUserProb: (id: number, value: string) => void;
  addLeg: () => void;
  removeLeg: (id: number) => void;
  setAccStake: (value: string) => void;
  setEventName: (value: string) => void;
  setOddsTime: (value: string) => void;
  setCompareView: (view: "table" | "cards") => void;
  setNotes: (value: string) => void;
  setEvThreshold: (value: number) => void;
  // History actions (v2.0) — history state се пази отделно в FairOddsApp
  saveAnalysis: (mode: AnalysisMode, summary: AnalysisSummary) => void;
  deleteAnalysis: (id: string) => void;
  clearHistory: () => void;
  loadAnalysis: (id: string) => void;
  reset: () => void;
}

/** Само онези полета от състоянието, които има смисъл да се споделят. */
export function sharePayload(state: AppState): AppState {
  return {
    outcomes: state.outcomes.map((o) => ({ id: o.id, name: o.name })),
    books: state.books.map((b) => ({ id: b.id, name: b.name, odds: [...b.odds] })),
    activeBookId: state.activeBookId,
    method: state.method,
    userProbs: [...state.userProbs],
    bankroll: state.bankroll,
    kellyFraction: state.kellyFraction,
    commissionPct: state.commissionPct,
    lang: state.lang,
    theme: state.theme,
    accLegs: state.accLegs.map((l) => ({ ...l })),
    accStake: state.accStake,
    eventName: state.eventName,
    oddsTime: state.oddsTime,
    compareView: state.compareView,
    notes: state.notes,
    evThreshold: state.evThreshold,
  };
}
