import { useMemo } from "react";
import { Plus, Trash2, Layers, Target, TrendingUp, Download, Bookmark } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { parseOddsInput } from "@/lib/odds";
import type { AppActions, AppState } from "@/lib/state";
import { MAX_ACC_LEGS } from "@/lib/state";
import { num, pct, pctRaw, signed } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";
import type { Lang } from "@/lib/i18n";
import { makeT, localizeDefaultName } from "@/lib/i18n";

interface AccumulatorProps {
  state: AppState;
  actions: AppActions;
}

/** Парсва потребителска оценка в проценти (напр. "55" -> 0.55). */
function parseUserProb(raw: string): number | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d*\.?\d+$/.test(cleaned)) return null;
  const v = Number(cleaned);
  if (!Number.isFinite(v) || v < 0 || v > 100) return null;
  return v / 100;
}

export function Accumulator({ state, actions }: AccumulatorProps) {
  const t = makeT(state.lang as Lang);
  const currency = t("common.currency");

  const legs = state.accLegs;

  const parsed = useMemo(
    () => legs.map((l) => ({ ...l, parsedOdds: parseOddsInput(l.odds), parsedProb: parseUserProb(l.userProb) })),
    [legs],
  );
  const validLegs = parsed.filter((l) => l.parsedOdds !== null);

  const totalOdds = useMemo(() => {
    if (validLegs.length < 2) return null;
    const product = validLegs.reduce((acc, l) => acc * (l.parsedOdds as number), 1);
    return Math.round(product * 1000) / 1000;
  }, [validLegs]);

  const impliedProb = useMemo(() => {
    if (validLegs.length < 2) return null;
    // 1 / totalOdds
    return totalOdds !== null ? 1 / totalOdds : null;
  }, [totalOdds, validLegs.length]);

  const userProb = useMemo(() => {
    const withProb = validLegs.filter((l) => l.parsedProb !== null);
    if (withProb.length !== validLegs.length || validLegs.length < 2) return null;
    const product = withProb.reduce((acc, l) => acc * (l.parsedProb as number), 1);
    return product;
  }, [validLegs]);

  const evPerUnit = useMemo(() => {
    if (totalOdds === null || userProb === null) return null;
    return userProb * totalOdds - 1;
  }, [totalOdds, userProb]);

  const stake = useMemo(() => {
    const s = Number(state.accStake.replace(",", "."));
    return Number.isFinite(s) && s > 0 ? s : 0;
  }, [state.accStake]);

  const potentialReturn = totalOdds !== null ? totalOdds * stake : null;
  const profit = potentialReturn !== null ? potentialReturn - stake : null;

  const handleSave = () => {
    actions.saveAnalysis("acc", {
      totalOdds: totalOdds ?? undefined,
      potentialReturn: potentialReturn ?? undefined,
    });
  };

  const handleExportCsv = () => {
    const headers = ["#", t("acc.selection_name"), t("common.odds"), t("value.user_prob")];
    const rows = legs.map((l, i) => [
      i + 1,
      l.name,
      l.odds,
      l.userProb,
    ]);
    if (totalOdds !== null) {
      rows.push([t("acc.total_odds"), "", totalOdds, ""]);
    }
    if (impliedProb !== null) {
      rows.push([t("acc.implied_prob"), "", pctRaw(impliedProb * 100, 2), ""]);
    }
    if (potentialReturn !== null) {
      rows.push([t("acc.potential_return"), "", potentialReturn.toFixed(2) + " " + currency, ""]);
    }
    if (profit !== null) {
      rows.push([t("acc.profit"), "", signed(profit) + " " + currency, ""]);
    }
    downloadCsv(`fairodds-accumulator-${Date.now()}`, headers, rows);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3 bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-800">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg">{t("acc.title")}</CardTitle>
              <CardDescription className="mt-1.5 dark:text-slate-400">
                {t("acc.subtitle")}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                disabled={validLegs.length < 2}
                className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <Bookmark className="mr-1.5 h-4 w-4" />
                {t("history.save")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                disabled={validLegs.length < 2}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="mr-2 h-4 w-4" />
                {t("common.export_csv")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {parsed.map((l, i) => {
            const inputId = `acc-leg-${l.id}`;
            const probId = `acc-prob-${l.id}`;
            const oddsError = l.odds.trim() && l.parsedOdds === null ? t("common.invalid") : "";
            return (
              <div key={l.id} className="flex items-end gap-3">
                <div className="w-8 text-right text-xs text-slate-400 dark:text-slate-500">
                  {i + 1}
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor={`${inputId}-name`} className="text-xs text-slate-500 dark:text-slate-400">
                    {t("acc.selection_name")}
                  </Label>
                  <Input
                    id={`${inputId}-name`}
                    value={localizeDefaultName(l.name, state.lang as Lang)}
                    onChange={(e) => actions.setLegName(l.id, e.target.value)}
                    placeholder={t("acc.selection_name")}
                    className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="w-28 space-y-1.5">
                  <Label htmlFor={inputId} className="text-xs text-slate-500 dark:text-slate-400">
                    {t("common.odds")}
                  </Label>
                  <Input
                    id={inputId}
                    value={l.odds}
                    onChange={(e) => actions.setLegOdds(l.id, e.target.value)}
                    inputMode="decimal"
                    placeholder="1.90"
                    aria-invalid={oddsError ? true : undefined}
                    className={`dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${
                      oddsError ? "border-rose-400 focus-visible:ring-rose-300" : ""
                    }`}
                  />
                </div>
                <div className="w-24 space-y-1.5">
                  <Label htmlFor={probId} className="text-xs text-slate-500 dark:text-slate-400">
                    {t("value.user_prob")}
                  </Label>
                  <Input
                    id={probId}
                    value={l.userProb}
                    onChange={(e) => actions.setLegUserProb(l.id, e.target.value)}
                    inputMode="decimal"
                    placeholder="—"
                    className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => actions.removeLeg(l.id)}
                  disabled={legs.length <= 2}
                  aria-label={`${t("common.remove")} ${l.name}`}
                  className="text-slate-400 hover:text-rose-600 dark:text-slate-500"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}

          <Button
            variant="outline"
            onClick={actions.addLeg}
            disabled={legs.length >= MAX_ACC_LEGS}
            className="border-dashed border-slate-300 text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-emerald-600"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t("acc.add_leg")}
          </Button>

          {/* Предупреждение за независимост (отчет раздел 4.4) */}
          <div className="rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900">
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              <strong>⚠ {t("acc.title")}: </strong>
              {t("acc.warning_independence")}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="acc-stake" className="text-xs text-slate-500 dark:text-slate-400">
                {t("common.stake")} ({currency})
              </Label>
              <Input
                id="acc-stake"
                value={state.accStake}
                onChange={(e) => actions.setAccStake(e.target.value)}
                inputMode="decimal"
                placeholder="10"
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-500 dark:text-slate-400">
                {t("acc.combined_implied")}
              </Label>
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {validLegs.length >= 2
                  ? pctRaw((validLegs.reduce((a, l) => a + 1 / (l.parsedOdds as number), 0)) * 100, 2)
                  : "—"}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6 lg:col-span-2">
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-900 dark:from-emerald-950 dark:to-teal-950 dark:bg-slate-900">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <CardTitle className="text-base text-emerald-900 dark:text-emerald-200">
                {t("acc.total_odds")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {totalOdds !== null ? (
              <div className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-emerald-800 dark:text-emerald-300">
                    {num(totalOdds, 2)}
                  </span>
                  <span className="text-sm text-emerald-700/70 dark:text-emerald-400/70">
                    {validLegs.length} {t("acc.leg").toLowerCase()}
                  </span>
                </div>
                <Separator className="bg-emerald-200 dark:bg-emerald-800" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-emerald-800/70 dark:text-emerald-300/70">
                    {t("acc.implied_prob")}
                  </span>
                  <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                    {impliedProb !== null ? pct(impliedProb, 3) : "—"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-emerald-800/60 dark:text-emerald-300/60">
                {t("acc.no_legs")}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 dark:border-slate-800">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              <CardTitle className="text-base dark:text-slate-100">
                {t("acc.total_payout")}
              </CardTitle>
            </div>
            <CardDescription className="dark:text-slate-400">
              {t("acc.total_payout_desc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {potentialReturn !== null && profit !== null ? (
              <>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
                  <span className="text-sm text-slate-600 dark:text-slate-300">
                    {t("acc.total_payout")}
                  </span>
                  <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    {num(potentialReturn)} {currency}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2.5 ring-1 ring-emerald-100 dark:bg-emerald-950/50 dark:ring-emerald-900">
                  <span className="text-sm text-emerald-700 dark:text-emerald-300">
                    {t("acc.profit")} <span className="text-xs text-emerald-600/70 dark:text-emerald-400/70">({t("acc.net_profit_desc")})</span>
                  </span>
                  <span className={`text-lg font-bold ${
                    profit > 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}>
                    {signed(profit)} {currency}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.no_data")}</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 dark:border-slate-800">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              <CardTitle className="text-base dark:text-slate-100">
                {t("value.ev_unit")}
              </CardTitle>
            </div>
            <CardDescription className="dark:text-slate-400">
              {t("value.no_value_yet")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {evPerUnit !== null ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-300">{t("acc.combined_fair")}</span>
                  <span className="font-semibold tabular-nums dark:text-slate-100">
                    {userProb !== null ? pct(userProb, 2) : "—"}
                  </span>
                </div>
                <Separator className="bg-slate-100 dark:bg-slate-700" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-300">{t("value.ev_unit")}</span>
                  <Badge
                    className={
                      evPerUnit > 0
                        ? "bg-emerald-600 text-white hover:bg-emerald-600"
                        : "bg-rose-600 text-white hover:bg-rose-600"
                    }
                  >
                    {signed(evPerUnit * 100)}%
                  </Badge>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t("acc.enter_provs_for_ev")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
