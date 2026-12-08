import { useMemo, useState } from "react";
import { Calculator, TrendingUp, AlertTriangle, Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { computePoisson, computeMarketEv, parsePositiveNumber, type PoissonResult } from "@/lib/poisson";
import { num, pctRaw, signedPctRaw } from "@/lib/format";
import { makeT, type Lang } from "@/lib/i18n";
import type { BetRecord } from "@/lib/bet";
import type { Sport } from "@/lib/bet";

interface PoissonModelProps {
  lang: Lang;
  onAddBet: (bet: Omit<BetRecord, "id" | "createdAt" | "returnedAmount">) => void;
}

interface LeaguePreset {
  key: string;
  home: number;
  away: number;
}

const LEAGUE_PRESETS: LeaguePreset[] = [
  { key: "poisson.league_bulgaria", home: 1.35, away: 1.10 },
  { key: "poisson.league_england", home: 1.55, away: 1.20 },
  { key: "poisson.league_spain", home: 1.45, away: 1.15 },
  { key: "poisson.league_italy", home: 1.30, away: 1.10 },
  { key: "poisson.league_germany", home: 1.60, away: 1.25 },
];

interface MarketRow {
  labelKey: string;
  probability: number;
  fairOdds: number;
}

export function PoissonModel({ lang, onAddBet }: PoissonModelProps) {
  const t = makeT(lang);
  const [inputs, setInputs] = useState({
    homeScored: "",
    homeConceded: "",
    awayScored: "",
    awayConceded: "",
    leagueAvgHome: "1.50",
    leagueAvgAway: "1.20",
    homeAdvantage: "0",
  });
  // Market odds inputs (user-entered)
  const [marketOdds, setMarketOdds] = useState<Record<string, string>>({});
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const parsed = useMemo(() => ({
    homeScored: parsePositiveNumber(inputs.homeScored),
    homeConceded: parsePositiveNumber(inputs.homeConceded),
    awayScored: parsePositiveNumber(inputs.awayScored),
    awayConceded: parsePositiveNumber(inputs.awayConceded),
    leagueAvgHome: parsePositiveNumber(inputs.leagueAvgHome),
    leagueAvgAway: parsePositiveNumber(inputs.leagueAvgAway),
    homeAdvantage: parsePositiveNumber(inputs.homeAdvantage) ?? 0,
  }), [inputs]);

  const hasAllData = parsed.homeScored !== null && parsed.homeConceded !== null &&
    parsed.awayScored !== null && parsed.awayConceded !== null &&
    parsed.leagueAvgHome !== null && parsed.leagueAvgAway !== null;

  const result = useMemo<PoissonResult | null>(() => {
    if (!hasAllData) return null;
    return computePoisson({
      homeScored: parsed.homeScored!,
      homeConceded: parsed.homeConceded!,
      awayScored: parsed.awayScored!,
      awayConceded: parsed.awayConceded!,
      leagueAvgHome: parsed.leagueAvgHome!,
      leagueAvgAway: parsed.leagueAvgAway!,
      homeAdvantage: parsed.homeAdvantage ?? 0,
    });
  }, [hasAllData, parsed]);

  const applyLeaguePreset = (preset: LeaguePreset) => {
    setInputs({ ...inputs, leagueAvgHome: String(preset.home), leagueAvgAway: String(preset.away) });
  };

  const markets: MarketRow[] = result ? [
    { labelKey: "poisson.market_home", probability: result.pHome, fairOdds: result.fairOdds.home },
    { labelKey: "poisson.market_draw", probability: result.pDraw, fairOdds: result.fairOdds.draw },
    { labelKey: "poisson.market_away", probability: result.pAway, fairOdds: result.fairOdds.away },
    { labelKey: "poisson.market_over15", probability: result.over15, fairOdds: result.fairOdds.over15 },
    { labelKey: "poisson.market_under15", probability: result.under15, fairOdds: result.fairOdds.under15 },
    { labelKey: "poisson.market_over25", probability: result.over25, fairOdds: result.fairOdds.over25 },
    { labelKey: "poisson.market_under25", probability: result.under25, fairOdds: result.fairOdds.under25 },
    { labelKey: "poisson.market_over35", probability: result.over35, fairOdds: result.fairOdds.over35 },
    { labelKey: "poisson.market_under35", probability: result.under35, fairOdds: result.fairOdds.under35 },
    { labelKey: "poisson.market_btts_yes", probability: result.bttsYes, fairOdds: result.fairOdds.bttsYes },
    { labelKey: "poisson.market_btts_no", probability: result.bttsNo, fairOdds: result.fairOdds.bttsNo },
  ] : [];

  const handleAddToTracker = (labelKey: string, probability: number, odds: number) => {
    if (odds <= 1) return;
    onAddBet({
      date: new Date().toISOString().slice(0, 10),
      eventName: "",
      sport: "football" as Sport,
      market: t(labelKey),
      selection: t(labelKey),
      odds,
      stake: 0,
      status: "pending",
      notes: `Poisson: P=${pctRaw(probability * 100, 1)}, λ=${result?.lambdaHome.toFixed(2)}/${result?.lambdaAway.toFixed(2)}`,
      myProbability: probability * 100,
    });
    setAddedToast(t("poisson.added_to_tracker"));
    setTimeout(() => setAddedToast(null), 2500);
  };

  // Heatmap color for score matrix
  const heatColor = (p: number, max: number): string => {
    if (max <= 0) return "bg-slate-50 dark:bg-slate-800/30";
    const ratio = p / max;
    if (ratio > 0.75) return "bg-emerald-600 text-white";
    if (ratio > 0.5) return "bg-emerald-400 text-white";
    if (ratio > 0.25) return "bg-emerald-200 text-emerald-900 dark:text-emerald-100";
    if (ratio > 0.1) return "bg-emerald-100 text-slate-700 dark:bg-emerald-900/30 dark:text-slate-300";
    return "bg-slate-50 text-slate-400 dark:bg-slate-800/30 dark:text-slate-500";
  };

  const maxProb = result ? Math.max(...result.scoreMatrix.flat()) : 0;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {addedToast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {addedToast}
        </div>
      )}

      {/* Input card */}
      <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <CardTitle className="text-lg dark:text-slate-100">{t("poisson.title")}</CardTitle>
          </div>
          <CardDescription className="dark:text-slate-400">{t("poisson.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* League presets */}
          <div className="space-y-2">
            <Label className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.league_presets")}</Label>
            <div className="flex flex-wrap gap-2">
              {LEAGUE_PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyLeaguePreset(p)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors ${
                    inputs.leagueAvgHome === String(p.home) && inputs.leagueAvgAway === String(p.away)
                      ? "bg-emerald-600 text-white ring-emerald-600"
                      : "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                  }`}
                >
                  {t(p.key)}
                </button>
              ))}
            </div>
          </div>

          {/* Inputs grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="home-scored" className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.home_scored")}</Label>
              <Input id="home-scored" value={inputs.homeScored} onChange={(e) => setInputs({ ...inputs, homeScored: e.target.value })} inputMode="decimal" placeholder="1.80" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="home-conceded" className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.home_conceded")}</Label>
              <Input id="home-conceded" value={inputs.homeConceded} onChange={(e) => setInputs({ ...inputs, homeConceded: e.target.value })} inputMode="decimal" placeholder="1.00" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="away-scored" className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.away_scored")}</Label>
              <Input id="away-scored" value={inputs.awayScored} onChange={(e) => setInputs({ ...inputs, awayScored: e.target.value })} inputMode="decimal" placeholder="1.20" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="away-conceded" className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.away_conceded")}</Label>
              <Input id="away-conceded" value={inputs.awayConceded} onChange={(e) => setInputs({ ...inputs, awayConceded: e.target.value })} inputMode="decimal" placeholder="1.30" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="league-home" className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.league_avg_home")}</Label>
              <Input id="league-home" value={inputs.leagueAvgHome} onChange={(e) => setInputs({ ...inputs, leagueAvgHome: e.target.value })} inputMode="decimal" placeholder="1.50" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="league-away" className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.league_avg_away")}</Label>
              <Input id="league-away" value={inputs.leagueAvgAway} onChange={(e) => setInputs({ ...inputs, leagueAvgAway: e.target.value })} inputMode="decimal" placeholder="1.20" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="home-adv" className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.home_advantage")}</Label>
              <Input id="home-adv" value={inputs.homeAdvantage} onChange={(e) => setInputs({ ...inputs, homeAdvantage: e.target.value })} inputMode="decimal" placeholder="0" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
            </div>
          </div>
        </CardContent>
      </Card>

      {result && (
        <>
          {/* Strengths + expected goals */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <CardHeader>
                <CardTitle className="text-base dark:text-slate-100">{t("poisson.strengths")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.home_attack")}</p>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{num(result.homeAttack, 3)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.home_defense")}</p>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{num(result.homeDefense, 3)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.away_attack")}</p>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{num(result.awayAttack, 3)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("poisson.away_defense")}</p>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{num(result.awayDefense, 3)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-900 dark:from-emerald-950/60 dark:to-teal-950/60">
              <CardHeader>
                <CardTitle className="text-base text-emerald-900 dark:text-emerald-200">{t("poisson.expected_goals")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-emerald-700/70 dark:text-emerald-300/70">{t("poisson.lambda_home")}</p>
                    <p className="text-3xl font-bold text-emerald-800 dark:text-emerald-300">{num(result.lambdaHome, 2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-emerald-700/70 dark:text-emerald-300/70">{t("poisson.lambda_away")}</p>
                    <p className="text-3xl font-bold text-emerald-800 dark:text-emerald-300">{num(result.lambdaAway, 2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Score matrix heatmap */}
          <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base dark:text-slate-100">{t("poisson.score_matrix")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="py-1 pr-1 text-left text-slate-400"></th>
                      {Array.from({ length: 8 }, (_, a) => (
                        <th key={a} className="px-1 py-1 text-center text-slate-400">{a}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.scoreMatrix.map((row, h) => (
                      <tr key={h}>
                        <td className="pr-1 text-right font-medium text-slate-400">{h}</td>
                        {row.map((p, a) => (
                          <td key={a} className="p-0.5">
                            <div
                              className={`flex h-10 min-w-[2.5rem] items-center justify-center rounded text-[10px] font-medium ${heatColor(p, maxProb)}`}
                              title={`${h}:${a} = ${pctRaw(p * 100, 2)}`}
                            >
                              {p > 0.001 ? pctRaw(p * 100, 1) : ""}
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Probabilities + market comparison */}
          <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base dark:text-slate-100">{t("poisson.probabilities")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {markets.map((m) => {
                const oddsStr = marketOdds[m.labelKey] || "";
                const odds = parsePositiveNumber(oddsStr);
                const ev = odds !== null && odds > 1 ? computeMarketEv(m.probability, odds) : null;
                return (
                  <div key={m.labelKey} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-100 p-2.5 dark:border-slate-700">
                    {/* Label + probability + fair odds */}
                    <div className="min-w-[8rem] flex-1">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{t(m.labelKey)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {pctRaw(m.probability * 100, 1)} · {t("poisson.fair_odds")}: {num(m.fairOdds, 2)}
                      </p>
                    </div>
                    {/* Market odds input */}
                    <div className="w-24">
                      <Input
                        value={oddsStr}
                        onChange={(e) => setMarketOdds({ ...marketOdds, [m.labelKey]: e.target.value })}
                        inputMode="decimal"
                        placeholder={t("poisson.market_odds")}
                        className="h-8 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    {/* EV */}
                    {ev !== null && (
                      <div className="w-16 text-right">
                        <p className="text-xs text-slate-400">{t("poisson.ev")}</p>
                        <p className={`text-xs font-bold ${ev > 0 ? "text-emerald-600 dark:text-emerald-400" : ev < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-400"}`}>
                          {signedPctRaw(ev, 1)}
                        </p>
                      </div>
                    )}
                    {/* Add to tracker */}
                    {odds !== null && odds > 1 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddToTracker(m.labelKey, m.probability, odds)}
                        className="h-7 px-2 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300"
                      >
                        <Plus className="mr-1 h-3 w-3" />
                        {t("poisson.add_to_tracker")}
                      </Button>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Top 5 scores */}
          <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="text-base dark:text-slate-100">{t("poisson.top_scores")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {result.topScores.map((s, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <Badge className={i === 0 ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300"}>
                        {i + 1}
                      </Badge>
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{s.score}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">{t("poisson.probability")}: <strong className="text-slate-700 dark:text-slate-200">{pctRaw(s.probability * 100, 2)}</strong></span>
                      <span className="text-slate-500 dark:text-slate-400">{t("poisson.fair_odds")}: <strong className="text-emerald-700 dark:text-emerald-400">{num(s.fairOdds, 2)}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Warning */}
          <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-4 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              {t("poisson.warning")}
            </p>
          </div>
        </>
      )}

      {!result && (
        <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <CardContent className="py-12 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
              <TrendingUp className="h-8 w-8 text-slate-400 dark:text-slate-500" />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t("poisson.no_data")}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
