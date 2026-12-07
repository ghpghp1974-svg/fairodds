/**
 * odds.ts — математическо ядро за FairOdds.
 *
 * Съдържа:
 *  - разбиране на въведените коефициенти (вкл. българска десетична запетая);
 *  - премахване на маржа на букмейкъра по три метода (мултипликативен, power, Shin);
 *  - очаквана печалба (EV) и Kelly за размер на залога;
 *  - азиатски линии с push / half-win / half-push (0.25 и 0.75);
 *  - сравнение на няколко букмейкъра по no-vig цени и отклонение от консенсуса.
 *
 * Без външни зависимости — чист TypeScript, готов за vitest.
 */

export type DevigMethod = "multiplicative" | "power" | "shin";

export const DEVIG_METHODS: { id: DevigMethod; label: string; hint: string }[] = [
  {
    id: "multiplicative",
    label: "Мултипликативен",
    hint: "Маржът се разпределя пропорционално на имплицитните вероятности. Прост, но леко надценява аутсайдерите. Не е универсално най-точен — емпирична проверка върху конкретни пазари е нужна.",
  },
  {
    id: "power",
    label: "Power",
    hint: "Търси се степен k, при която сумата от (1/коефициент)^k = 1. Коригира bias-а към фаворитите. Един от подходите — не абсолютна истина.",
  },
  {
    id: "shin",
    label: "Shin",
    hint: "Shin е един от подходите за премахване на маржа, предназначен да отчете различно разпределение на маржа при пазари с три изхода. Не е универсално най-точен без емпирична проверка.",
  },
];

export interface OddsRow {
  id: number;
  name: string;
  odds: string;
}

export interface ValidatedRow {
  index: number;
  id: number;
  name: string;
  odds: number;
}

export interface RowError {
  index: number;
  id: number;
  name: string;
  raw: string;
  reason: string;
}

export interface ValidationResult {
  valid: ValidatedRow[];
  errors: RowError[];
}

export interface DevigRow {
  name: string;
  odds: number;
  impliedProb: number;
  fairProb: number;
  fairOdds: number;
  marginPoints: number; // колко п.п. марж носи този изход
}

export interface DevigResult {
  method: DevigMethod;
  rows: DevigRow[];
  totalImplied: number;
  margin: number; // overround в дробно (0.0526 = 5.26%)
  param?: { k?: number; z?: number };
}

/** Разбира число, записано с точка или запетая. Върна null при невалиден вход. */
export function parseOddsInput(raw: string): number | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!cleaned) return null;
  if (!/^\d*\.?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n <= 1.001 || n > 10000) return null;
  return Math.round(n * 1000) / 1000;
}

/** Проверява всички редове и връща валидните + списък с грешките (за показване на потребителя). */
export function validateOutcomes(rows: OddsRow[]): ValidationResult {
  const valid: ValidatedRow[] = [];
  const errors: RowError[] = [];
  rows.forEach((row, index) => {
    const raw = row.odds ?? "";
    if (!raw.trim()) {
      errors.push({ index, id: row.id, name: row.name, raw, reason: "празно поле" });
      return;
    }
    const odds = parseOddsInput(raw);
    if (odds === null) {
      errors.push({
        index,
        id: row.id,
        name: row.name,
        raw,
        reason: "невалиден коефициент (трябва да е число > 1.00)",
      });
      return;
    }
    valid.push({ index, id: row.id, name: row.name || `Изход ${index + 1}`, odds });
  });
  return { valid, errors };
}

export function impliedProbabilities(odds: number[]): number[] {
  return odds.map((o) => 1 / o);
}

/** Мултипликативно (пропорционално) премахване на маржа. */
export function devigMultiplicative(odds: number[]): { probs: number[]; total: number } {
  const q = impliedProbabilities(odds);
  const total = q.reduce((a, b) => a + b, 0);
  return { probs: q.map((x) => x / total), total };
}

/** Power: намира k, така че сумата (1/o)^k = 1. */
export function devigPower(odds: number[]): { probs: number[]; k: number; total: number } {
  const q = impliedProbabilities(odds);
  const total = q.reduce((a, b) => a + b, 0);
  if (total <= 1.0000001) {
    // Няма марж (арбитраж) — power няма смисъл, падаме назад към нормализация.
    const { probs } = devigMultiplicative(odds);
    return { probs, k: 1, total };
  }
  let lo = 0.2;
  let hi = 5;
  for (let i = 0; i < 200; i++) {
    const k = (lo + hi) / 2;
    const s = q.reduce((acc, x) => acc + Math.pow(x, k), 0);
    if (s > 1) lo = k;
    else hi = k;
  }
  const k = (lo + hi) / 2;
  const probs = q.map((x) => Math.pow(x, k));
  const s = probs.reduce((a, b) => a + b, 0);
  return { probs: probs.map((p) => p / s), k, total };
}

/** Shin: моделира част от маржа като инсайдерска пари (z). */
export function devigShin(odds: number[]): { probs: number[]; z: number; total: number } {
  const q = impliedProbabilities(odds);
  const S = q.reduce((a, b) => a + b, 0);
  if (S <= 1.0000001) {
    const { probs } = devigMultiplicative(odds);
    return { probs, z: 0, total: S };
  }
  const probsAt = (z: number) =>
    q.map((qi) => {
      const v = Math.sqrt(z * z + (4 * (1 - z) * qi * qi) / S);
      return (v - z) / (2 * (1 - z));
    });
  let lo = 0;
  let hi = 0.9;
  for (let i = 0; i < 200; i++) {
    const z = (lo + hi) / 2;
    const s = probsAt(z).reduce((a, b) => a + b, 0);
    if (s > 1) lo = z;
    else hi = z;
  }
  const z = (lo + hi) / 2;
  const probs = probsAt(z);
  const s = probs.reduce((a, b) => a + b, 0);
  return { probs: probs.map((p) => p / s), z, total: S };
}

/** Премахва маржа по избрания метод и връща подробности за всеки изход. */
export function devig(odds: number[], names: string[], method: DevigMethod = "shin"): DevigResult {
  const q = impliedProbabilities(odds);
  const total = q.reduce((a, b) => a + b, 0);
  let probs: number[];
  let param: DevigResult["param"];
  if (method === "multiplicative") {
    probs = devigMultiplicative(odds).probs;
  } else if (method === "power") {
    const r = devigPower(odds);
    probs = r.probs;
    param = { k: r.k };
  } else {
    const r = devigShin(odds);
    probs = r.probs;
    param = { z: r.z };
  }
  const rows: DevigRow[] = odds.map((o, i) => ({
    name: names[i] ?? `Изход ${i + 1}`,
    odds: o,
    impliedProb: q[i],
    fairProb: probs[i],
    fairOdds: 1 / probs[i],
    marginPoints: (q[i] - probs[i]) * 100,
  }));
  return { method, rows, totalImplied: total, margin: total - 1, param };
}

/* -------------------------------------------------------------------------- */
/*  Очаквана печалба и Kelly                                                   */
/* -------------------------------------------------------------------------- */

export function evPerUnit(p: number, odds: number): number {
  return p * odds - 1;
}

export function expectedProfit(p: number, odds: number, stake: number): number {
  return evPerUnit(p, odds) * stake;
}

export function breakEvenProb(odds: number): number {
  return 1 / odds;
}

/** Пълна Kelly фракция (може да е 0 или отрицателна — тогава не се залага). */
export function kellyFull(p: number, odds: number): number {
  const b = odds - 1;
  if (b <= 0) return 0;
  return (p * b - (1 - p)) / b;
}

/** Препоръчителна сума: fraction от пълната Kelly (0.25 = четвърт Kelly). */
export function kellyStake(p: number, odds: number, fraction = 0.25, bankroll: number): number {
  const f = kellyFull(p, odds);
  if (f <= 0) return 0;
  return Math.max(0, f * fraction) * bankroll;
}

/* -------------------------------------------------------------------------- */
/*  Азиатски линии: push / half-win / half-push                                */
/* -------------------------------------------------------------------------- */

/** 2.00 -> [2.00]; 2.25 -> [2.00, 2.50]; 2.50 -> [2.50]; 2.75 -> [2.50, 3.00] */
export function splitAsianLine(line: number): number[] {
  const q = Math.round(line * 100) / 100;
  const frac = Math.round((q - Math.floor(q)) * 100);
  if (frac === 25) return [Math.floor(q), Math.floor(q) + 0.5];
  if (frac === 75) return [Math.floor(q) + 0.5, Math.floor(q) + 1];
  return [q];
}

export type SettleStatus = "win" | "half-win" | "push" | "half-push" | "lose";

export interface SettleResult {
  status: SettleStatus;
  profit: number;
  returned: number;
}

/**
 * Изплащане на азиатска линия при разлика diff (положителна = „над“ печели).
 * odds и stake са за целия залог; при .25/.75 половината се играе на всяка под-линия.
 */
export function settleAsian(
  diff: number,
  line: number,
  odds: number,
  stake: number,
): SettleResult {
  const lines = splitAsianLine(line);
  const part = stake / lines.length;
  let profit = 0;
  let returned = 0;
  const statuses: SettleStatus[] = [];
  for (const l of lines) {
    const d = diff - l;
    if (d > 0) {
      profit += part * (odds - 1);
      statuses.push("win");
    } else if (d === 0) {
      returned += part;
      statuses.push("push");
    } else {
      profit -= part;
      statuses.push("lose");
    }
  }
  const wins = statuses.filter((s) => s === "win").length;
  const pushes = statuses.filter((s) => s === "push").length;
  const status: SettleStatus =
    wins === lines.length
      ? "win"
      : pushes === lines.length
      ? "push"
      : wins === 1 && pushes === 1
      ? "half-win"
      : pushes === 1 && wins === 0
      ? "half-push"
      : "lose";
  return { status, profit, returned };
}

/* -------------------------------------------------------------------------- */
/*  Сравнение на букмейкъри                                                     */
/* -------------------------------------------------------------------------- */

export interface BookSnapshot {
  name: string;
  odds: number[];
}

export interface BookNoVig {
  name: string;
  margin: number;
  probs: number[];
  fairOdds: number[];
}

export interface ComparisonResult {
  outcomes: string[];
  books: BookNoVig[];
  consensus: number[]; // средна no-vig вероятност по изход
  bestPrice: number[]; // най-високият коефициент по изход
  bestPriceBook: string[];
  deviation: number[]; // най-добрата цена спрямо справедливата цена от консенсуса, в %
  skipped: { name: string; reason: string }[]; // книги, отпаднали заради невалидни данни
}

/**
 * Сравнява няколко букмейкъра по no-vig вероятности и намира най-добрата цена.
 *
 * Книга с невалиден коефициент или с различен брой изходи се изключва
 * (записва се в skipped), за да не се разместват индексите на изходите.
 */
export function compareBooks(
  books: BookSnapshot[],
  names: string[],
  method: DevigMethod = "shin",
): ComparisonResult {
  const skipped: { name: string; reason: string }[] = [];
  const parsed: { name: string; odds: number[] }[] = [];

  for (const b of books) {
    if (!b.odds || b.odds.length !== names.length) {
      skipped.push({
        name: b.name,
        reason: `очаквани ${names.length} коефициента, получени ${b.odds?.length ?? 0}`,
      });
      continue;
    }
    const bad = b.odds.findIndex((o) => !Number.isFinite(o) || o <= 1);
    if (bad >= 0) {
      skipped.push({
        name: b.name,
        reason: `невалиден коефициент за изход "${names[bad] ?? bad + 1}"`,
      });
      continue;
    }
    parsed.push({ name: b.name, odds: b.odds.slice() });
  }

  const withNoVig: BookNoVig[] = parsed.map((b) => {
    const r = devig(b.odds, names, method);
    return {
      name: b.name,
      margin: r.margin,
      probs: r.rows.map((x) => x.fairProb),
      fairOdds: r.rows.map((x) => x.fairOdds),
    };
  });

  const n = names.length;
  const consensus = Array.from({ length: n }, (_, i) => {
    const vals = withNoVig.map((b) => b.probs[i]).filter((v) => typeof v === "number");
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  });
  const bestPrice = Array.from({ length: n }, (_, i) =>
    parsed.reduce((max, b) => Math.max(max, b.odds[i] ?? 0), 0),
  );
  const bestPriceBook = Array.from({ length: n }, (_, i) => {
    let best = "";
    let bestOdds = -1;
    for (const b of parsed) {
      const o = b.odds[i];
      if (typeof o === "number" && o > bestOdds) {
        bestOdds = o;
        best = b.name;
      }
    }
    return best;
  });
  // consensus[i] е ВЕРОЯТНОСТ, bestPrice[i] е КОЕФИЦИЕНТ -> сравняваме цени:
  // справедливата цена от консенсуса е 1 / consensus[i].
  const deviation = consensus.map((c, i) => (c > 0 ? (bestPrice[i] * c - 1) * 100 : 0));
  return { outcomes: names, books: withNoVig, consensus, bestPrice, bestPriceBook, deviation, skipped };
}

/* -------------------------------------------------------------------------- */
/*  Комисия на обмен и проверка за стойност                                     */
/* -------------------------------------------------------------------------- */

/**
 * Нетен коефициент след отстъпката на обменната комисия.
 * commissionPct е в проценти: 2 означава 2%.
 * Пример: 1.90 при 2% комисия -> 1.882 (1 + (1.90 - 1) * 0.98).
 */
export function netOddsAfterCommission(odds: number, commissionPct: number): number {
  const c = Math.min(Math.max(commissionPct, 0), 50) / 100;
  return 1 + (odds - 1) * (1 - c);
}

/** Разлика между най-високата и най-ниската no-vig вероятност по всички методи (в п.п.). */
export function methodSpread(odds: number[]): { max: number; outcomeIndex: number } {
  let max = 0;
  let outcomeIndex = 0;
  const methods: DevigMethod[] = ["multiplicative", "power", "shin"];
  const all = methods.map((m) => devig(odds, odds.map((_, i) => String(i + 1)), m).rows);
  for (let i = 0; i < odds.length; i++) {
    const vals = all.map((rows) => rows[i].fairProb);
    const spread = (Math.max(...vals) - Math.min(...vals)) * 100;
    if (spread > max) {
      max = spread;
      outcomeIndex = i;
    }
  }
  return { max, outcomeIndex };
}

export interface ValueCheckInput {
  /** Оценка на потребителя за вероятността (0..1). */
  fairProb: number;
  /** Коефициентът, който предлага букмейкърът (със или без марж). */
  odds: number;
  /** Залог за конкретния залог. */
  stake?: number;
  /** Банка, от която се тегли Kelly. */
  bankroll?: number;
  /** Дял от пълния Kelly (0.25 = четвърт Kelly). */
  fraction?: number;
}

export interface ValueCheckResult {
  fairProb: number;
  impliedProb: number;
  breakEvenProb: number;
  /** Разлика между оценката на потребителя и break-even вероятността (1/коефициент), в п.п. */
  edgePoints: number;
  evPerUnit: number;
  expectedProfit: number;
  kellyFull: number;
  kellyStake: number;
  hasValue: boolean;
}

/** Сравнява оценката на потребителя с пазара и пресмята EV, break-even и Kelly. */
export function valueCheck(input: ValueCheckInput): ValueCheckResult {
  const { fairProb, odds, stake = 0, bankroll = 0, fraction = 0.25 } = input;
  const impliedProb = 1 / odds;
  const ev = evPerUnit(fairProb, odds);
  const kf = kellyFull(fairProb, odds);
  return {
    fairProb,
    impliedProb,
    breakEvenProb: breakEvenProb(odds),
    edgePoints: (fairProb - impliedProb) * 100,
    evPerUnit: ev,
    expectedProfit: ev * stake,
    kellyFull: kf,
    kellyStake: kellyStake(fairProb, odds, fraction, bankroll),
    hasValue: ev > 0,
  };
}
