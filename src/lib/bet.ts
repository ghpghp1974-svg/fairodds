/**
 * bet.ts — проследяване на залози (bet tracker) с localStorage.
 *
 * Потребителят записва залози (дата, събитие, спорт, селекция, коефициент,
 * залог, статус, затварящ коефициент, букмейкър, лична вероятност) и може
 * да маркира резултата (печалба/загуба/върнат) и да редактира записите.
 * Dashboard-ът пресмята ROI, yield, win rate, CLV и среден EV.
 *
 * localStorage ключ: fairodds.bets.v1
 * Лимит: 200 записа.
 */

export type BetStatus = "pending" | "won" | "lost" | "void";

export type Sport = "football" | "basketball" | "tennis" | "handball" | "volleyball" | "esports" | "horse" | "other";

export interface BetRecord {
  /** Уникален идентификатор. */
  id: string;
  /** Дата на залога (ISO формат: yyyy-mm-dd). */
  date: string;
  /** Име на събитието. */
  eventName: string;
  /** Спорт. */
  sport: Sport;
  /** Пазар (напр. "1X2", "Over/Under 2.5", "Moneyline"). */
  market: string;
  /** Селекция (напр. "Домакин", "Над 2.5"). */
  selection: string;
  /** Коефициент. */
  odds: number;
  /** Залог в €. */
  stake: number;
  /** Статус на залога. */
  status: BetStatus;
  /** Върната сума в € (за won: stake * odds; за void: stake; за lost: 0). */
  returnedAmount: number;
  /** Бележка. */
  notes: string;
  /** Unix timestamp на създаване. */
  createdAt: number;
  /** Затварящ коефициент (closing odds) — за CLV изчисление. */
  closingOdds?: number;
  /** Име на букмейкъра. */
  bookmaker?: string;
  /** Лична вероятност в % (0-100). По желание. За EV изчисление. */
  myProbability?: number;
}

export const BETS_STORAGE_KEY = "fairodds.bets.v1";
export const MAX_BET_RECORDS = 200;

/** Зарежда залозите от localStorage. */
export function loadBets(): BetRecord[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(BETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((b: unknown): b is BetRecord => {
        if (!b || typeof b !== "object") return false;
        const rec = b as Record<string, unknown>;
        return (
          typeof rec.id === "string" &&
          typeof rec.date === "string" &&
          typeof rec.odds === "number" &&
          typeof rec.stake === "number" &&
          typeof rec.status === "string"
        );
      })
      .slice(0, MAX_BET_RECORDS);
  } catch {
    return [];
  }
}

/** Запазва залозите в localStorage. */
export function saveBets(bets: BetRecord[]): boolean {
  try {
    if (typeof window === "undefined") return false;
    const trimmed = bets.slice(0, MAX_BET_RECORDS);
    window.localStorage.setItem(BETS_STORAGE_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    return false;
  }
}

/** Изчиства всички залози. */
export function clearBets(): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.removeItem(BETS_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Генерира уникален ID. */
export function generateBetId(): string {
  return `bet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Пресмята върнатата сума според статус. */
export function computeReturn(bet: Pick<BetRecord, "odds" | "stake" | "status">): number {
  switch (bet.status) {
    case "won":
      return bet.odds * bet.stake;
    case "void":
      return bet.stake;
    case "lost":
      return 0;
    default:
      return 0; // pending
  }
}

/** Пресмята EV в % = (вероятност × коефициент − 1) × 100. Връща null ако няма myProbability. */
export function computeEv(bet: Pick<BetRecord, "odds" | "myProbability">): number | null {
  if (typeof bet.myProbability !== "number" || bet.myProbability <= 0 || bet.myProbability > 100) return null;
  const p = bet.myProbability / 100;
  return (p * bet.odds - 1) * 100;
}

/** Пресмята CLV в % = (oddsTaken / oddsClosing − 1) × 100. Връща null ако няма closingOdds. */
export function computeClv(bet: Pick<BetRecord, "odds" | "closingOdds">): number | null {
  if (typeof bet.closingOdds !== "number" || bet.closingOdds <= 1) return null;
  return (bet.odds / bet.closingOdds - 1) * 100;
}

/** Статистика за набор от залози. */
export interface BetStats {
  /** Брой залози (всички). */
  total: number;
  /** Брой settle-нати (won + lost + void). */
  settled: number;
  /** Брой pending. */
  pending: number;
  /** Брой печеливши. */
  won: number;
  /** Брой загубени. */
  lost: number;
  /** Брой върнати. */
  void: number;
  /** Общо заложено в €. */
  totalStaked: number;
  /** Общо върнато в €. */
  totalReturned: number;
  /** Печалба/загуба в € (totalReturned - totalStaked за settled). */
  profit: number;
  /** ROI в % (profit / totalStaked * 100 за settled). */
  roi: number;
  /** Win rate в % (won / settled * 100). */
  winRate: number;
  /** Yield в % (profit / totalStaked * 100 — същото като ROI, но традиционно се нарича yield). */
  yieldPct: number;
  /** Средна печалба на залог в €. */
  meanProfit: number;
  /** Среден коефициент. */
  avgOdds: number;
  /** Среден залог в €. */
  avgStake: number;
  /** Среден CLV (Closing Line Value) в % — само за залози с closingOdds. */
  avgClv: number;
  /** % положителен CLV (залози с CLV > 0). */
  positiveClvRate: number;
  /** Брой залози с closingOdds (за CLV статистика). */
  clvCount: number;
  /** Среден EV в % — само за залози с myProbability. */
  avgEv: number;
  /** Брой залози с myProbability (за EV статистика). */
  evCount: number;
}

/** Пресмята статистика за даден списък от залози. */
export function computeStats(bets: BetRecord[]): BetStats {
  const total = bets.length;
  const settled_bets = bets.filter((b) => b.status !== "pending");
  const settled = settled_bets.length;
  const pending = total - settled;
  const won = bets.filter((b) => b.status === "won").length;
  const lost = bets.filter((b) => b.status === "lost").length;
  const void_count = bets.filter((b) => b.status === "void").length;

  // За staked/returned смятаме само settled (pending не се броят)
  const settledStaked = settled_bets.reduce((sum, b) => sum + b.stake, 0);
  const settledReturned = settled_bets.reduce((sum, b) => sum + b.returnedAmount, 0);
  const profit = settledReturned - settledStaked;
  const roi = settledStaked > 0 ? (profit / settledStaked) * 100 : 0;
  const winRate = settled > 0 ? (won / settled) * 100 : 0;
  // Yield = profit / totalStaked × 100 (в %) — традиционна формула
  const yieldPct = settledStaked > 0 ? (profit / settledStaked) * 100 : 0;
  // Средна печалба на залог в €
  const meanProfit = settled > 0 ? profit / settled : 0;
  const allOdds = bets.map((b) => b.odds);
  const avgOdds = allOdds.length > 0 ? allOdds.reduce((a, b) => a + b, 0) / allOdds.length : 0;
  const allStakes = bets.map((b) => b.stake);
  const avgStake = allStakes.length > 0 ? allStakes.reduce((a, b) => a + b, 0) / allStakes.length : 0;

  // CLV computation — only for bets with closingOdds
  // Формула: (oddsTaken / oddsClosing - 1) * 100
  // Положителен CLV = ти си получил по-добра цена от пазара при затваряне
  const clvBets = bets.filter((b) => typeof b.closingOdds === "number" && b.closingOdds! > 1);
  const clvCount = clvBets.length;
  const clvValues = clvBets.map((b) => (b.odds / b.closingOdds! - 1) * 100);
  const avgClv = clvValues.length > 0 ? clvValues.reduce((a, b) => a + b, 0) / clvValues.length : 0;
  const positiveClvRate = clvValues.length > 0 ? (clvValues.filter((v) => v > 0).length / clvValues.length) * 100 : 0;

  // EV computation — only for bets with myProbability
  // EV = (probability × odds − 1) × 100
  const evBets = bets.filter((b) => typeof b.myProbability === "number" && b.myProbability! > 0 && b.myProbability! <= 100);
  const evCount = evBets.length;
  const evValues = evBets.map((b) => (b.myProbability! / 100 * b.odds - 1) * 100);
  const avgEv = evValues.length > 0 ? evValues.reduce((a, b) => a + b, 0) / evValues.length : 0;

  return {
    total,
    settled,
    pending,
    won,
    lost,
    void: void_count,
    totalStaked: settledStaked,
    totalReturned: settledReturned,
    profit,
    roi,
    winRate,
    yieldPct,
    meanProfit,
    avgOdds,
    avgStake,
    avgClv,
    positiveClvRate,
    clvCount,
    avgEv,
    evCount,
  };
}

/** Форматира дата (yyyy-mm-dd → dd.mm.yyyy). */
export function formatDate(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

/**
 * Валидира и обединяне импортирани залози по id без дубликати.
 * Връща нов масив с уникални записи.
 */
export function mergeBets(existing: BetRecord[], imported: BetRecord[]): BetRecord[] {
  const byId = new Map<string, BetRecord>();
  // Добавяме първо съществуващите
  for (const b of existing) {
    byId.set(b.id, b);
  }
  // След това импортираните (презаписват ако същият id)
  for (const b of imported) {
    if (byId.has(b.id)) {
      // Merge: импортираният презаписва полетата, но запазва createdAt ако не е зададено
      const existing_ = byId.get(b.id)!;
      byId.set(b.id, {
        ...existing_,
        ...b,
        createdAt: b.createdAt || existing_.createdAt,
        returnedAmount: computeReturn(b),
      });
    } else {
      byId.set(b.id, {
        ...b,
        returnedAmount: computeReturn(b),
      });
    }
  }
  return Array.from(byId.values()).slice(0, MAX_BET_RECORDS);
}

/** Базова валидация на импортиран запис. */
export function isValidBetRecord(raw: unknown): raw is BetRecord {
  if (!raw || typeof raw !== "object") return false;
  const rec = raw as Record<string, unknown>;
  return (
    typeof rec.id === "string" &&
    typeof rec.date === "string" &&
    typeof rec.odds === "number" &&
    typeof rec.stake === "number" &&
    typeof rec.status === "string" &&
    ["pending", "won", "lost", "void"].includes(rec.status as string)
  );
}
