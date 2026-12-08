/**
 * poisson.ts — Поасонов модел за футболни прогнози.
 *
 * Чиста логика без React — може да се заключи зад абонамент без да се пипа.
 *
 * Изчислява:
 *  - атакуваща сила и защитна слабост за домакин и гост
 *  - очаквани голове λ (домакин и гост)
 *  - матрица на точни резултати 0–0 до 7–7
 *  - вероятности: 1/X/2, Over/Under 1.5/2.5/3.5, BTTS, топ 5 резултата
 *  - fair коефициенти = 1 / вероятност
 */

/** Факториел (0! = 1). */
export function factorial(n: number): number {
  if (n <= 0) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** Поасонова вероятност P(k; λ) = e^(-λ) × λ^k / k!. */
export function poissonPMF(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return (Math.exp(-lambda) * Math.pow(lambda, k)) / factorial(k);
}

export interface PoissonInput {
  /** Средни вкарани голове на домакина у дома. */
  homeScored: number;
  /** Средни допуснати голове на домакина у дома. */
  homeConceded: number;
  /** Средни вкарани голове на госта като гост. */
  awayScored: number;
  /** Средни допуснати голове на госта като гост. */
  awayConceded: number;
  /** Средни вкарани голове в лигата у дома. */
  leagueAvgHome: number;
  /** Средни вкарани голове в лигата като гост. */
  leagueAvgAway: number;
  /** Корекция за домакинско предимство (по подразбиране 0). */
  homeAdvantage: number;
}

export interface PoissonResult {
  /** Атакуваща сила на домакина. */
  homeAttack: number;
  /** Защитна слабост на домакина. */
  homeDefense: number;
  /** Атакуваща сила на госта. */
  awayAttack: number;
  /** Защитна слабост на госта. */
  awayDefense: number;
  /** Очаквани голове на домакина. */
  lambdaHome: number;
  /** Очаквани голове на госта. */
  lambdaAway: number;
  /** Матрица 8×8 на вероятностите за точен резултат [home][away]. */
  scoreMatrix: number[][];
  /** P(домакин печели). */
  pHome: number;
  /** P(равен). */
  pDraw: number;
  /** P(гост печели). */
  pAway: number;
  /** P(над N гола). */
  over15: number;
  under15: number;
  over25: number;
  under25: number;
  over35: number;
  under35: number;
  /** P(и двата отбора вкарват). */
  bttsYes: number;
  bttsNo: number;
  /** Топ 5 най-вероятни точни резултата. */
  topScores: { score: string; homeGoals: number; awayGoals: number; probability: number; fairOdds: number }[];
  /** Fair коефициенти за основните пазари. */
  fairOdds: {
    home: number;
    draw: number;
    away: number;
    over15: number;
    under15: number;
    over25: number;
    under25: number;
    over35: number;
    under35: number;
    bttsYes: number;
    bttsNo: number;
  };
}

/** Смята fair коефициент = 1 / вероятност (минимум 1.01). */
function fairOdds(p: number): number {
  return p > 0 ? Math.max(1.01, 1 / p) : 999;
}

/**
 * Основна функция — пресмята всичко от входните данни.
 * Не хвърля грешки — при невалиден вход връща нули.
 */
export function computePoisson(input: PoissonInput): PoissonResult {
  const {
    homeScored,
    homeConceded,
    awayScored,
    awayConceded,
    leagueAvgHome,
    leagueAvgAway,
    homeAdvantage = 0,
  } = input;

  // Защита от деление на 0
  const lh = leagueAvgHome > 0 ? leagueAvgHome : 1.35;
  const la = leagueAvgAway > 0 ? leagueAvgAway : 1.15;

  // Атакуваща сила = вкарани / средно за лигата
  const homeAttack = homeScored / lh;
  const awayAttack = awayScored / la;
  // Защитна слабост = допуснати / средно за лигата
  const homeDefense = homeConceded / la;
  const awayDefense = awayConceded / lh;

  // Очаквани голове
  let lambdaHome = homeAttack * awayDefense * lh + homeAdvantage;
  let lambdaAway = awayAttack * homeDefense * la;

  // Защита от отрицателни или NaN
  if (!Number.isFinite(lambdaHome) || lambdaHome < 0) lambdaHome = 0;
  if (!Number.isFinite(lambdaAway) || lambdaAway < 0) lambdaAway = 0;

  // Матрица 0–7 × 0–7
  const maxGoals = 7;
  const scoreMatrix: number[][] = [];
  for (let h = 0; h <= maxGoals; h++) {
    const row: number[] = [];
    for (let a = 0; a <= maxGoals; a++) {
      row.push(poissonPMF(h, lambdaHome) * poissonPMF(a, lambdaAway));
    }
    scoreMatrix.push(row);
  }

  // 1X2
  let pHome = 0, pDraw = 0, pAway = 0;
  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      const p = scoreMatrix[h][a];
      if (h > a) pHome += p;
      else if (h === a) pDraw += p;
      else pAway += p;
    }
  }

  // Over/Under
  let over15 = 0, over25 = 0, over35 = 0;
  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      const total = h + a;
      const p = scoreMatrix[h][a];
      if (total > 1) over15 += p;
      if (total > 2) over25 += p;
      if (total > 3) over35 += p;
    }
  }

  // BTTS
  let bttsYes = 0;
  for (let h = 1; h <= maxGoals; h++) {
    for (let a = 1; a <= maxGoals; a++) {
      bttsYes += scoreMatrix[h][a];
    }
  }

  // Топ 5 точни резултата
  const allScores: { score: string; homeGoals: number; awayGoals: number; probability: number; fairOdds: number }[] = [];
  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      const p = scoreMatrix[h][a];
      allScores.push({
        score: `${h}:${a}`,
        homeGoals: h,
        awayGoals: a,
        probability: p,
        fairOdds: fairOdds(p),
      });
    }
  }
  allScores.sort((a, b) => b.probability - a.probability);
  const topScores = allScores.slice(0, 5);

  return {
    homeAttack,
    homeDefense,
    awayAttack,
    awayDefense,
    lambdaHome,
    lambdaAway,
    scoreMatrix,
    pHome,
    pDraw,
    pAway,
    over15,
    under15: 1 - over15,
    over25,
    under25: 1 - over25,
    over35,
    under35: 1 - over35,
    bttsYes,
    bttsNo: 1 - bttsYes,
    topScores,
    fairOdds: {
      home: fairOdds(pHome),
      draw: fairOdds(pDraw),
      away: fairOdds(pAway),
      over15: fairOdds(over15),
      under15: fairOdds(1 - over15),
      over25: fairOdds(over25),
      under25: fairOdds(1 - over25),
      over35: fairOdds(over35),
      under35: fairOdds(1 - over35),
      bttsYes: fairOdds(bttsYes),
      bttsNo: fairOdds(1 - bttsYes),
    },
  };
}

/**
 * Пресмята EV % = (вероятност × коефициент − 1) × 100.
 */
export function computeMarketEv(probability: number, odds: number): number {
  if (odds <= 1 || probability <= 0) return 0;
  return (probability * odds - 1) * 100;
}

/**
 * Парсва число от стринг (приема и точка, и запетая).
 */
export function parsePositiveNumber(s: string): number | null {
  if (!s || !s.trim()) return null;
  const cleaned = s.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d*\.?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}
