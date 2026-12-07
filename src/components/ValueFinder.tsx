import { useMemo, useState } from "react";
import { TrendingUp, AlertTriangle, Scale, Target, Download, Bookmark } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  compareBooks,
  devig,
  parseOddsInput,
  settleAsian,
  valueCheck,
  type SettleStatus,
} from "@/lib/odds";
import type { AppActions, AppState } from "@/lib/state";
import { num, pctRaw, signed, signedPctRaw } from "@/lib/format";
import { downloadCsv } from "@/lib/csv";
import { makeT, type Lang } from "@/lib/i18n";

interface ValueFinderProps {
  state: AppState;
  actions: AppActions;
}

/** Чете потребителска оценка на вероятност, записана в проценти ("61" или "61,5"). */
export function parseUserProb(raw: string): number | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d*\.?\d+$/.test(cleaned)) return null;
  const v = Number(cleaned);
  if (!Number.isFinite(v) || v < 0 || v > 100) return null;
  return v / 100;
}

const SETTLE_LABEL: Record<SettleStatus, string> = {
  win: "Пълна победа",
  "half-win": "Половинна победа",
  push: "Връщане (push)",
  "half-push": "Половинно връщане",
  lose: "Загуба",
};

export function ValueFinder({ state, actions }: ValueFinderProps) {
  const t = makeT(state.lang as Lang);
  const currency = t("common.currency");
  const activeBook = state.books.find((b) => b.id === state.activeBookId) ?? state.books[0];

  const parsedOdds = useMemo(
    () => (activeBook?.odds ?? []).map((o) => parseOddsInput(o)),
    [activeBook],
  );
  const validOdds = parsedOdds.filter((o): o is number => o !== null);
  const hasFullOdds = validOdds.length === state.outcomes.length && validOdds.length >= 2;

  const market = useMemo(() => {
    if (!hasFullOdds) return null;
    return devig(validOdds, state.outcomes.map((o) => o.name), state.method);
  }, [hasFullOdds, validOdds.join(","), state.outcomes, state.method]);

  const comparison = useMemo(() => {
    const books = state.books.map((b) => ({
      name: b.name || "Без име",
      odds: b.odds.map((o) => parseOddsInput(o) ?? NaN),
    }));
    return compareBooks(books, state.outcomes.map((o) => o.name), state.method);
  }, [state.books, state.outcomes, state.method]);

  const bankroll = Number(state.bankroll.replace(",", "."));
  const bankrollNum = Number.isFinite(bankroll) ? Math.max(0, bankroll) : 0;

  const rows = state.outcomes.map((outcome, index) => {
    const odds = parsedOdds[index] ?? null;
    const marketProb = market?.rows[index]?.fairProb ?? null;
    const consensusProb = comparison.consensus[index] ?? null;
    const rawProb = state.userProbs[index] ?? "";
    const userProb = parseUserProb(rawProb);
    const check =
      odds !== null && userProb !== null
        ? valueCheck({
            fairProb: userProb,
            odds,
            stake: 100,
            bankroll: bankrollNum,
            fraction: state.kellyFraction,
          })
        : null;
    return { outcome, index, odds, marketProb, consensusProb, rawProb, userProb, check };
  });

  const anyValue = rows.some((r) => r.check?.hasValue);

  const handleExportCsv = () => {
    const headers = [
      t("common.outcome"),
      t("common.odds"),
      t("value.market"),
      t("value.consensus"),
      t("value.user_prob"),
      t("value.break_even"),
      t("value.edge"),
      t("value.ev_unit"),
      t("value.kelly"),
    ];
    const rows = rows_data.map((r) => [
      r.outcome.name,
      r.odds !== null ? num(r.odds) : "",
      r.marketProb !== null ? pctRaw(r.marketProb * 100, 2) : "",
      r.consensusProb !== null ? pctRaw(r.consensusProb * 100, 2) : "",
      r.rawProb,
      r.check ? pctRaw(r.check.breakEvenProb * 100, 2) : "",
      r.check ? signedPctRaw(r.check.edgePoints, 2) : "",
      r.check ? signedPctRaw(r.check.evPerUnit * 100, 2) : "",
      r.check && r.check.kellyFull > 0 ? `${num(r.check.kellyStake, 2)} ${currency}` : "",
    ]);
    downloadCsv(`fairodds-value-${Date.now()}`, headers, rows);
  };

  const handleSave = () => {
    // Find the outcome with the highest EV
    const withChecks = rows.filter((r) => r.check !== null);
    if (withChecks.length === 0) {
      actions.saveAnalysis("value", {});
      return;
    }
    const best = withChecks.reduce((max, r) =>
      (r.check?.evPerUnit ?? -Infinity) > (max.check?.evPerUnit ?? -Infinity) ? r : max,
    );
    actions.saveAnalysis("value", {
      bestEv: (best.check?.evPerUnit ?? 0) * 100,
      bestEvOutcome: best.outcome.name,
      kellyStake: best.check?.kellyStake,
    });
  };

  // rename rows to rows_data to avoid shadowing in CSV builder
  const rows_data = rows;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3 border-slate-200 shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg dark:text-slate-100">{t("value.title")}</CardTitle>
              <CardDescription className="mt-1.5 dark:text-slate-400">
                {t("value.subtitle")}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSave}
              className="shrink-0 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
            >
              <Bookmark className="mr-1.5 h-4 w-4" />
              {t("history.save")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="mr-2 h-4 w-4" />
              {t("common.export_csv")}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="bankroll" className="text-xs text-slate-500 dark:text-slate-400">
                {t("common.bankroll")} ({currency})
              </Label>
              <Input
                id="bankroll"
                value={state.bankroll}
                onChange={(e) => actions.setBankroll(e.target.value)}
                inputMode="decimal"
                placeholder="1000"
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-500 dark:text-slate-400">
                {t("kelly.fraction_label")}
              </Label>
              <div className="flex gap-2">
                {[0.25, 0.5, 1].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => actions.setKellyFraction(f)}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium ring-1 transition-colors ${
                      state.kellyFraction === f
                        ? "bg-emerald-600 text-white ring-emerald-600"
                        : "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
                    }`}
                  >
                    {f === 1 ? t("kelly.fraction.full") : f === 0.5 ? t("kelly.fraction.half") : t("kelly.fraction.quarter")}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Минимален EV праг (отчет раздел 4.3) */}
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-500 dark:text-slate-400">
              {t("ev.threshold_label")}
            </Label>
            <div className="flex gap-2">
              {[2, 5, 10].map((thr) => (
                <button
                  key={thr}
                  type="button"
                  onClick={() => actions.setEvThreshold(thr)}
                  title={t("ev.threshold_help")}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium ring-1 transition-colors ${
                    state.evThreshold === thr
                      ? "bg-emerald-600 text-white ring-emerald-600"
                      : "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
                  }`}
                >
                  {thr}%
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t("ev.threshold_help")}
            </p>
          </div>

          <div className="space-y-3">
            {rows.map((r) => {
              const inputId = `prob-${r.outcome.id}`;
              const invalid = r.rawProb.trim() !== "" && r.userProb === null;
              return (
                <div key={r.outcome.id} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-100">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[8rem] flex-1">
                      <p className="text-sm font-medium text-slate-800">{r.outcome.name}</p>
                      <p className="text-xs text-slate-500">
                        пазар: {r.marketProb !== null ? pctRaw(r.marketProb * 100, 1) : "няма данни"}
                        {r.consensusProb !== null && (
                          <> · консенсус: {pctRaw(r.consensusProb * 100, 1)}</>
                        )}
                        {r.odds !== null && <> · коефициент {num(r.odds)}</>}
                      </p>
                    </div>
                    <div className="w-32 space-y-1.5">
                      <Label htmlFor={inputId} className="text-xs text-slate-500 dark:text-slate-400">
                        {t("value.user_prob")}
                      </Label>
                      <Input
                        id={inputId}
                        value={state.userProbs[r.index] ?? ""}
                        onChange={(e) => actions.setUserProb(r.index, e.target.value)}
                        inputMode="decimal"
                        placeholder="55"
                        aria-invalid={invalid ? true : undefined}
                        className={`dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${
                          invalid ? "border-rose-400 focus-visible:ring-rose-300" : ""
                        }`}
                      />
                    </div>
                    {r.check && (
                      <div className="text-right">
                        <p
                          className={`text-lg font-bold ${
                            r.check.hasValue ? "text-emerald-700 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          {signedPctRaw(r.check.evPerUnit * 100, 1)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{t("value.ev_unit")}</p>
                      </div>
                    )}
                  </div>

                  {r.check && (
                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                      <div className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 ring-1 ring-slate-100 sm:block">
                        <span className="text-slate-500">Break-even</span>
                        <span className="font-medium text-slate-700 sm:block">
                          {pctRaw(r.check.breakEvenProb * 100, 1)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 ring-1 ring-slate-100 sm:block">
                        <span className="text-slate-500">Превъзход</span>
                        <span
                          className={`font-medium sm:block ${
                            r.check.edgePoints >= 0 ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          {signedPctRaw(r.check.edgePoints, 1).replace("%", " п.п.")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 ring-1 ring-slate-100 sm:block">
                        <span className="text-slate-500">Kelly</span>
                        <span className="font-medium text-slate-700 sm:block">
                          {r.check.kellyFull > 0
                            ? `${num(r.check.kellyFull * 100, 1)}% -> ${num(
                                r.check.kellyStake,
                                0,
                              )} €`
                            : "не се залага"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Проверка на сумата от вероятностите + бутон Нормализирай (отчет раздел 6) */}
          {(() => {
            const parsedProbs = state.userProbs
              .map((p) => {
                if (!p.trim()) return null;
                const v = parseFloat(p.replace(",", "."));
                return Number.isFinite(v) && v >= 0 ? v : null;
              });
            const validProbs = parsedProbs.filter((v): v is number => v !== null);
            if (validProbs.length === 0) {
              return (
                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {t("prob.empty_msg")}
                </div>
              );
            }
            const sum = validProbs.reduce<number>((a, b) => a + b, 0);
            const isComplete = parsedProbs.every((v) => v !== null);
            const sumClass =
              Math.abs(sum - 100) < 0.01
                ? "text-emerald-700 dark:text-emerald-400"
                : Math.abs(sum - 100) <= 2
                ? "text-amber-700 dark:text-amber-400"
                : "text-rose-600 dark:text-rose-400";
            return (
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t("prob.sum_over")}{" "}
                  <span className={`font-bold ${sumClass}`}>{sum.toFixed(2)}%</span>
                  {Math.abs(sum - 100) < 0.01 && isComplete && (
                    <span className="ml-2 text-emerald-600 dark:text-emerald-400">✓ {t("prob.sum_ok")}</span>
                  )}
                </p>
                {Math.abs(sum - 100) >= 0.01 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={actions.normalizeUserProbs}
                    className="ml-auto h-7 px-3 text-xs dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                  >
                    {t("prob.normalize_btn")}
                  </Button>
                )}
              </div>
            );
          })()}

          {/* Kelly предупреждение (отчет раздел 5) */}
          <div className="rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900">
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              <strong>⚠ Kelly:</strong> {t("kelly.tooltip")} {t("kelly.warning")}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-200">Важно:</strong> това е{" "}
              <strong className="text-slate-700 dark:text-slate-200">относителна</strong> стойност — разлика между твоята
              оценка и оценката на пазара. Тя не доказва, че коефициентът е „загубен“; тя показва
              само къде ти и букмейкърът се разминавате. Ако сгрешиш в посоката на залога, тя
              изчезва.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6 lg:col-span-2">
        {/* Ясен EV резултатен блок (отчет раздел 3) */}
        {(() => {
          // Намери изхода с най-висок EV (ако има въведени оценки)
          const withChecks = rows.filter((r) => r.check !== null);
          if (withChecks.length === 0) {
            return (
              <Card className="border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50">
                <CardContent className="py-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700">
                    <AlertTriangle className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                  </div>
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {t("ev.no_data_title")}
                  </p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {t("ev.no_data_text")}
                  </p>
                </CardContent>
              </Card>
            );
          }
          // Find outcome with highest EV
          const best = withChecks.reduce((max, r) =>
            (r.check?.evPerUnit ?? -Infinity) > (max.check?.evPerUnit ?? -Infinity) ? r : max,
          );
          const ev = best.check!.evPerUnit;
          const edge = best.check!.edgePoints;
          const kelly = best.check!.kellyFull;
          const kellyStakeVal = best.check!.kellyStake;
          const breakEven = best.check!.breakEvenProb;

          // Determine visual state — using evThreshold from state (отчет раздел 4.3)
          const evPct = ev * 100;
          let evState: "positive" | "weak" | "negative";
          let bgClass: string;
          let titleKey: string;
          let textKey: string;
          let iconClass: string;
          if (evPct >= state.evThreshold) {
            evState = "positive";
            bgClass = "border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-700 dark:from-emerald-950/60 dark:to-teal-950/60";
            titleKey = "ev.positive_title";
            textKey = "ev.positive_text";
            iconClass = "bg-emerald-200 text-emerald-700 dark:bg-emerald-800 dark:text-emerald-200";
          } else if (ev > 0) {
            evState = "weak";
            bgClass = "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/40";
            titleKey = "ev.weak_title";
            textKey = "ev.weak_text";
            iconClass = "bg-amber-200 text-amber-700 dark:bg-amber-800 dark:text-amber-200";
          } else {
            evState = "negative";
            bgClass = "border-rose-300 bg-rose-50 dark:border-rose-700 dark:bg-rose-950/40";
            titleKey = "ev.negative_title";
            textKey = "ev.negative_text";
            iconClass = "bg-rose-200 text-rose-700 dark:bg-rose-800 dark:text-rose-200";
          }
          const TrendIcon = evState === "positive" ? TrendingUp : AlertTriangle;

          return (
            <Card className={`border-2 ${bgClass}`}>
              <CardContent className="py-5">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full ${iconClass}`}>
                    <TrendIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                      {t(titleKey)}
                    </p>
                    <p className="text-base font-semibold text-slate-900 dark:text-white">
                      {best.outcome.name}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("ev.best_odds")}</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {best.odds !== null ? num(best.odds) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("ev.your_prob")}</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {best.userProb !== null ? pctRaw(best.userProb * 100, 1) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("ev.market_prob")}</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {best.marketProb !== null ? pctRaw(best.marketProb * 100, 1) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("ev.diff_pp")}</p>
                    <p className={`font-semibold ${
                      edge >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}>
                      {signedPctRaw(edge, 1).replace("%", " п.п.").replace("pp", "п.п.")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("ev.break_even")}</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {pctRaw(breakEven * 100, 1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">EV</p>
                    <p className={`font-bold text-base ${
                      ev > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}>
                      {signedPctRaw(ev * 100, 1)}
                    </p>
                  </div>
                </div>

                {kelly > 0 && (
                  <div className="mt-3 rounded-lg bg-white/60 px-3 py-2 dark:bg-slate-900/40">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">{t("value.kelly")}</span> ({(state.lang === "bg" ? "Четвърт" : "Quarter")}):
                      <span className="ml-2 font-semibold text-slate-800 dark:text-slate-100">
                        {num(kellyStakeVal, 2)} {currency}
                      </span>
                      <span className="ml-1 text-slate-500">
                        ({num(kelly * 100, 2)}% {t("ev.kelly_fraction_label")})
                      </span>
                    </p>
                  </div>
                )}

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {t(textKey)}
                </p>

                {/* Kelly предупреждение (отчет раздел 5) */}
                {kelly > 0 && state.kellyFraction === 1 && (
                  <div className="mt-2 rounded bg-amber-100 px-2 py-1 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    ⚠ {t("kelly.full_warning")}
                  </div>
                )}
                {kelly <= 0 && state.kellyFraction > 0 && (
                  <div className="mt-2 rounded bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {t("kelly.negative_warning")}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })()}
        <Card
          className={`shadow-sm ${
            anyValue
              ? "border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50"
              : "border-slate-200"
          }`}
        >
          <CardHeader>
            <div className="flex items-center gap-2">
              {anyValue ? (
                <TrendingUp className="h-4 w-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-slate-500" />
              )}
              <CardTitle className={`text-base ${anyValue ? "text-emerald-900" : "text-slate-800"}`}>
                {anyValue ? "Има разминаване с пазара" : "Няма разминаване"}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {anyValue ? (
              <div className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-emerald-800">
                    {signedPctRaw(
                      Math.max(...rows.map((r) => r.check?.evPerUnit ?? -1)) * 100,
                      1,
                    )}
                  </span>
                  <span className="text-sm text-emerald-700/70">най-добро EV</span>
                </div>
                <Separator className="bg-emerald-200" />
                <p className="text-xs leading-relaxed text-emerald-900/80">
                  Най-големият EV сред изходите, за които си задал оценка. Препоръчителната сума е по
                  Kelly с избрания дял — това е целта, а не гаранция.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Въведи твоята вероятност за поне един изход, за да видиш резултат.
              </p>
            )}
          </CardContent>
        </Card>

        <AsianSettlementPanel />

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-slate-700" />
              <CardTitle className="text-base">Консенсус между книгите</CardTitle>
            </div>
            <CardDescription>
              Средна no-vig вероятност — ориентир, срещу който се сравняват отделните букмейкъри.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {comparison.books.length === 0 ? (
              <p className="text-sm text-slate-500">Няма валидни книги за сравнение.</p>
            ) : (
              state.outcomes.map((o, i) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100"
                >
                  <span className="truncate text-sm text-slate-700">{o.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="bg-slate-200 text-slate-700">
                      {pctRaw(comparison.consensus[i] * 100, 1)}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      най-добра {num(comparison.bestPrice[i])} ({comparison.bestPriceBook[i]})
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** Разплащане на азиатска линия: push, half-win и half-push. */
function AsianSettlementPanel() {
  const [line, setLine] = useState("2.25");
  const [odds, setOdds] = useState("1.90");
  const [diff, setDiff] = useState("2.5");
  const [stake, setStake] = useState("100");

  const parsedLine = Number(line.replace(",", "."));
  const parsedOdds = Number(odds.replace(",", "."));
  const parsedDiff = Number(diff.replace(",", "."));
  const parsedStake = Number(stake.replace(",", "."));

  const valid =
    Number.isFinite(parsedLine) &&
    Number.isFinite(parsedOdds) &&
    Number.isFinite(parsedDiff) &&
    Number.isFinite(parsedStake) &&
    parsedOdds > 1 &&
    parsedStake >= 0;

  const result = valid
    ? settleAsian(parsedDiff, parsedLine, parsedOdds, parsedStake)
    : null;

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-slate-700" />
          <CardTitle className="text-base">Азиатска линия — разплащане</CardTitle>
        </div>
        <CardDescription>
          Push, половинна победа и половинно връщане при линии .25 и .75.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="asian-line" className="text-xs text-slate-500">
              Линия (напр. 2.25)
            </Label>
            <Input
              id="asian-line"
              value={line}
              onChange={(e) => setLine(e.target.value)}
              inputMode="decimal"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asian-odds" className="text-xs text-slate-500">
              Коефициент
            </Label>
            <Input
              id="asian-odds"
              value={odds}
              onChange={(e) => setOdds(e.target.value)}
              inputMode="decimal"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asian-diff" className="text-xs text-slate-500">
              Крайна разлика
            </Label>
            <Input
              id="asian-diff"
              value={diff}
              onChange={(e) => setDiff(e.target.value)}
              inputMode="decimal"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asian-stake" className="text-xs text-slate-500">
              Залог (€)
            </Label>
            <Input
              id="asian-stake"
              value={stake}
              onChange={(e) => setStake(e.target.value)}
              inputMode="decimal"
            />
          </div>
        </div>

        {result ? (
          <div className="space-y-2 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Резултат</span>
              <Badge
                className={
                  result.status === "win" || result.status === "half-win"
                    ? "bg-emerald-600 text-white hover:bg-emerald-600"
                    : result.status === "lose"
                    ? "bg-rose-600 text-white hover:bg-rose-600"
                    : "bg-slate-500 text-white hover:bg-slate-500"
                }
              >
                {SETTLE_LABEL[result.status]}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Нетен резултат</span>
              <span
                className={`font-semibold ${
                  result.profit > 0
                    ? "text-emerald-700"
                    : result.profit < 0
                    ? "text-rose-600"
                    : "text-slate-700"
                }`}
              >
                {signed(result.profit)} €
              </span>
            </div>
            {result.returned > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Върнато обратно</span>
                <span className="font-semibold text-slate-700">{num(result.returned)} €</span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Въведи валидни стойности.</p>
        )}
      </CardContent>
    </Card>
  );
}
