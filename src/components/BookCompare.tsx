import { useMemo } from "react";
import { Plus, Trash2, Trophy, Scale, AlertTriangle, Layers, Download, FileJson, Zap, LayoutGrid, Table as TableIcon, Bookmark } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { compareBooks, devig, parseOddsInput, DEVIG_METHODS } from "@/lib/odds";
import type { AppActions, AppState } from "@/lib/state";
import { num, pctRaw, signedPctRaw } from "@/lib/format";
import { downloadCsv, downloadJson } from "@/lib/csv";
import { makeT, localizeDefaultName, type Lang } from "@/lib/i18n";

interface BookCompareProps {
  state: AppState;
  actions: AppActions;
}

interface ArbitrageResult {
  detected: boolean;
  /** Сбор от 1/best за всеки изход. < 1.0 = arbitrage. */
  sumImplied: number;
  /** Печалба на 100 € общ залог, ако sumImplied < 1. */
  profitPer100: number;
  /** За всеки изход: best odds + име на книга + дял от залога. */
  legs: { outcomeName: string; bestOdds: number; bookName: string; stakeFraction: number }[];
}

export function BookCompare({ state, actions }: BookCompareProps) {
  const t = makeT(state.lang as Lang);
  const currency = t("common.currency");
  const outcomeNames = state.outcomes.map((o) => o.name);

  const comparison = useMemo(() => {
    const books = state.books.map((b) => ({
      name: b.name || t("calc.book_no_name"),
      odds: b.odds.map((o) => parseOddsInput(o) ?? NaN),
    }));
    return compareBooks(books, outcomeNames, state.method);
  }, [state.books, state.outcomes, state.method, t]);

  /** no-vig вероятност на всяка книга, пресметната отделно. */
  const perBook = useMemo(
    () =>
      state.books.map((b) => {
        const odds = b.odds.map((o) => parseOddsInput(o));
        const ok = odds.every((o): o is number => o !== null) && odds.length >= 2;
        if (!ok) return { book: b, valid: false, margin: NaN, probs: [] as number[] };
        const r = devig(odds, outcomeNames, state.method);
        return { book: b, valid: true, margin: r.margin, probs: r.rows.map((x) => x.fairProb) };
      }),
    [state.books, state.outcomes, state.method],
  );

  /** Арбитражна проверка (v1.2): сумата от 1/best трябва да е под 1.0 */
  const arbitrage = useMemo<ArbitrageResult>(() => {
    const legs: ArbitrageResult["legs"] = [];
    let allValid = true;
    let sumImplied = 0;
    for (let i = 0; i < state.outcomes.length; i++) {
      let best = -1;
      let bestBook = "";
      for (const b of state.books) {
        const o = parseOddsInput(b.odds[i] ?? "");
        if (o !== null && o > best) {
          best = o;
          bestBook = b.name || `${t("compare.bookmaker")} ${state.books.indexOf(b) + 1}`;
        }
      }
      if (best <= 1) {
        allValid = false;
        break;
      }
      sumImplied += 1 / best;
      legs.push({
        outcomeName: state.outcomes[i].name || `${t("common.outcome")} ${i + 1}`,
        bestOdds: best,
        bookName: bestBook,
        stakeFraction: 0, // изчислява се по-долу
      });
    }
    if (!allValid || legs.length !== state.outcomes.length) {
      return { detected: false, sumImplied: 0, profitPer100: 0, legs: [] };
    }
    const detected = sumImplied < 1.0;
    // Дял от залога за всеки изход = (1/best) / sumImplied
    if (detected) {
      legs.forEach((l) => {
        l.stakeFraction = (1 / l.bestOdds) / sumImplied;
      });
    }
    const profitPer100 = detected ? (1 / sumImplied - 1) * 100 : 0;
    return { detected: sumImplied < 1.0, sumImplied, profitPer100, legs };
  }, [state.books, state.outcomes, t]);

  const best = state.outcomes.map((_, i) => ({
    outcome: state.outcomes[i],
    price: comparison.bestPrice[i],
    book: comparison.bestPriceBook[i],
    deviation: comparison.deviation[i],
  }));

  const handleSave = () => {
    // Compute average margin across valid books
    const validBooks = perBook.filter((pb) => pb.valid);
    const avgMargin = validBooks.length > 0
      ? validBooks.reduce((sum, pb) => sum + pb.margin, 0) / validBooks.length * 100
      : undefined;
    actions.saveAnalysis("compare", {
      margin: avgMargin,
      arbitrageProfit: arbitrage.detected ? arbitrage.profitPer100 : undefined,
    });
  };

  const handleExportCsv = () => {
    const headers = [t("compare.bookmaker"), ...outcomeNames, t("compare.margin")];
    const rows = perBook.map((pb) => [
      pb.book.name || t("calc.book_no_name"),
      ...outcomeNames.map((_, i) => (pb.valid ? pctRaw(pb.probs[i] * 100, 2) : "")),
      pb.valid ? pctRaw(pb.margin * 100, 2) : "",
    ]);
    downloadCsv(`fairodds-compare-${Date.now()}`, headers, rows);
  };

  const handleExportJson = () => {
    const payload = {
      eventName: state.eventName,
      oddsTime: state.oddsTime,
      method: state.method,
      outcomes: outcomeNames,
      books: state.books.map((b, i) => ({
        name: b.name || `${t("compare.bookmaker")} ${i + 1}`,
        odds: b.odds,
        margin: perBook[i].valid ? perBook[i].margin : null,
        noVigProbs: perBook[i].valid ? perBook[i].probs : null,
      })),
      consensus: comparison.consensus,
      bestPrice: comparison.bestPrice,
      bestPriceBook: comparison.bestPriceBook,
      deviation: comparison.deviation,
      arbitrage: arbitrage.detected
        ? {
            sumImplied: arbitrage.sumImplied,
            profitPer100: arbitrage.profitPer100,
            legs: arbitrage.legs,
          }
        : null,
      notes: state.notes,
      exportedAt: new Date().toISOString(),
    };
    downloadJson(`fairodds-compare-${Date.now()}`, payload);
  };

  const isCards = state.compareView === "cards";

  return (
    <div className="space-y-6">
      {/* Арбитражна възможност (v1.2) — показва се само ако е открита */}
      {arbitrage.detected && (
        <Card className="border-2 border-emerald-400 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-700 dark:from-emerald-950/60 dark:to-teal-950/60">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-200 dark:bg-emerald-800">
                <Zap className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
              </div>
              <CardTitle className="text-base text-emerald-900 dark:text-emerald-200">
                {t("arb.detected")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-xs text-emerald-700/70 dark:text-emerald-300/70">
                  {t("arb.profit_per_100")}
                </p>
                <p className="text-xl font-bold text-emerald-800 dark:text-emerald-300">
                  +{num(arbitrage.profitPer100, 2)} {currency}
                </p>
              </div>
              <div>
                <p className="text-xs text-emerald-700/70 dark:text-emerald-300/70">
                  Σ 1/best
                </p>
                <p className="text-xl font-bold text-emerald-800 dark:text-emerald-300">
                  {arbitrage.sumImplied.toFixed(4)}
                </p>
              </div>
            </div>

            <Separator className="bg-emerald-200 dark:bg-emerald-800" />

            <div>
              <p className="mb-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                {t("arb.stake_distribution")} (за общ залог 100 {currency}):
              </p>
              <div className="space-y-2">
                {arbitrage.legs.map((leg, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-white/70 px-3 py-2 dark:bg-slate-900/40"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {leg.outcomeName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        @ {num(leg.bestOdds, 2)} · {leg.bookName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {num(leg.stakeFraction * 100, 2)} {currency}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {(leg.stakeFraction * 100).toFixed(1)}% от залога
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded bg-amber-100 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              <strong>⚠ {t("arb.warning")}</strong>
              <p className="mt-1 text-emerald-800 dark:text-emerald-200">{t("arb.explanation")}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg dark:text-slate-100">{t("compare.title")}</CardTitle>
              <CardDescription className="mt-1.5 dark:text-slate-400">
                {t("compare.subtitle")}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <Bookmark className="mr-1.5 h-4 w-4" />
                {t("history.save")}
              </Button>
              {/* View toggle: table/cards */}
              <div className="flex rounded-md border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => actions.setCompareView("table")}
                  className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    !isCards
                      ? "bg-emerald-600 text-white"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                  aria-label={t("mobile.view_as_table")}
                  title={t("mobile.view_as_table")}
                >
                  <TableIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => actions.setCompareView("cards")}
                  className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isCards
                      ? "bg-emerald-600 text-white"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                  aria-label={t("mobile.view_as_cards")}
                  title={t("mobile.view_as_cards")}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportJson}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <FileJson className="mr-2 h-4 w-4" />
                {t("common.export_json")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="mr-2 h-4 w-4" />
                {t("common.export_csv")}
              </Button>
              {DEVIG_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  title={m.hint}
                  onClick={() => actions.setMethod(m.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors ${
                    m.id === state.method
                      ? "bg-emerald-600 text-white ring-emerald-600"
                      : "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Име на събитието + час на коефициентите */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="compare-event" className="text-xs text-slate-500 dark:text-slate-400">
                {t("calc.event_name")}
              </Label>
              <Input
                id="compare-event"
                value={state.eventName}
                onChange={(e) => actions.setEventName(e.target.value)}
                placeholder={t("calc.event_placeholder")}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="odds-time" className="text-xs text-slate-500 dark:text-slate-400">
                {t("compare.time_label")}
              </Label>
              <Input
                id="odds-time"
                value={state.oddsTime}
                onChange={(e) => actions.setOddsTime(e.target.value)}
                placeholder={t("compare.time_placeholder")}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Изглед: таблица (desktop-default) или карти (mobile-friendly) */}
          {isCards ? (
            <div className="space-y-3">
              {state.books.map((b, bookIndex) => {
                const row = perBook[bookIndex];
                return (
                  <div
                    key={b.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <Input
                        value={localizeDefaultName(b.name, state.lang as Lang)}
                        onChange={(e) => actions.setBookName(b.id, e.target.value)}
                        placeholder={`${t("compare.bookmaker_default_prefix")} ${bookIndex + 1}`}
                        className="h-8 border-none bg-white px-2 text-sm font-medium dark:bg-slate-700 dark:text-slate-100"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => actions.removeBook(b.id)}
                        disabled={state.books.length <= 1}
                        className="h-8 w-8 text-slate-400 hover:text-rose-600"
                        aria-label={t("common.remove")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {state.outcomes.map((o, i) => {
                        const raw = b.odds[i] ?? "";
                        const invalid = raw.trim() !== "" && parseOddsInput(raw) === null;
                        const prob = row.valid ? row.probs[i] : undefined;
                        return (
                          <div key={o.id} className="space-y-1">
                            <Label className="text-xs text-slate-500 dark:text-slate-400">
                              {o.name || `${t("common.outcome")} ${i + 1}`}
                            </Label>
                            <Input
                              value={raw}
                              onChange={(e) => actions.setBookOdds(b.id, i, e.target.value)}
                              inputMode="decimal"
                              placeholder="—"
                              aria-invalid={invalid ? true : undefined}
                              className={`h-9 text-sm dark:border-slate-700 dark:bg-slate-700 dark:text-slate-100 ${
                                invalid ? "border-rose-400" : ""
                              }`}
                            />
                            {prob !== undefined && (
                              <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                                {t("value.market")}: {pctRaw(prob * 100, 1)}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {row.valid && (
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">{t("compare.margin")}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {pctRaw(row.margin * 100, 2)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Консенсус + най-добра цена в cards format */}
              <div className="grid grid-cols-2 gap-2">
                {state.outcomes.map((o, i) => (
                  <div
                    key={o.id}
                    className="rounded-lg bg-teal-50 p-3 ring-1 ring-teal-100 dark:bg-teal-950/30 dark:ring-teal-900"
                  >
                    <p className="text-xs text-slate-600 dark:text-slate-300">{o.name}</p>
                    <p className="text-lg font-bold text-teal-700 dark:text-teal-400">
                      {comparison.bestPrice[i] > 0 ? num(comparison.bestPrice[i]) : "—"}
                    </p>
                    <p className="text-xs text-teal-600 dark:text-teal-500">
                      {comparison.bestPriceBook[i]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left dark:border-slate-700">
                    <th className="w-44 py-2 pr-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t("compare.bookmaker")}
                    </th>
                    {state.outcomes.map((o, i) => (
                      <th key={o.id} className="py-2 pr-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {o.name || `${t("common.outcome")} ${i + 1}`}
                      </th>
                    ))}
                    <th className="w-24 py-2 pr-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t("compare.margin")}
                    </th>
                    <th className="w-10 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {state.books.map((b, bookIndex) => {
                    const row = perBook[bookIndex];
                    return (
                      <tr key={b.id} className="border-b border-slate-100 align-top dark:border-slate-800">
                        <td className="py-2 pr-3">
                          <Input
                            value={localizeDefaultName(b.name, state.lang as Lang)}
                            onChange={(e) => actions.setBookName(b.id, e.target.value)}
                            placeholder={`${t("compare.bookmaker_default_prefix")} ${bookIndex + 1}`}
                            className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </td>
                        {state.outcomes.map((o, i) => {
                          const raw = b.odds[i] ?? "";
                          const invalid = raw.trim() !== "" && parseOddsInput(raw) === null;
                          const prob = row.valid ? row.probs[i] : undefined;
                          const isBest =
                            comparison.bestPriceBook[i] === (b.name || `${t("compare.bookmaker_default_prefix")} ${bookIndex + 1}`)
                            && comparison.bestPrice[i] > 0;
                          return (
                            <td key={o.id} className="py-2 pr-3">
                              <Input
                                value={raw}
                                onChange={(e) => actions.setBookOdds(b.id, i, e.target.value)}
                                inputMode="decimal"
                                placeholder="—"
                                aria-invalid={invalid ? true : undefined}
                                className={`dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${
                                  invalid ? "border-rose-400 focus-visible:ring-rose-300" : ""
                                } ${isBest ? "ring-2 ring-teal-400" : ""}`}
                              />
                              {prob !== undefined && (
                                <p className="mt-1 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">
                                  {pctRaw(prob * 100, 1)}
                                </p>
                              )}
                              {invalid && (
                                <p className="mt-1 text-right text-xs text-rose-600 dark:text-rose-400">
                                  {t("calc.error_odds_low")}
                                </p>
                              )}
                              {isBest && (
                                <p className="mt-1 text-right text-xs text-teal-600 dark:text-teal-400">
                                  ★ {t("compare.mark_best")}
                                </p>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-2 pr-3 text-right text-xs tabular-nums text-slate-600 dark:text-slate-300">
                          {row.valid ? pctRaw(row.margin * 100, 2) : "—"}
                        </td>
                        <td className="py-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => actions.removeBook(b.id)}
                            disabled={state.books.length <= 1}
                            className="text-slate-400 hover:text-rose-600"
                            aria-label={t("common.remove")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-emerald-50/60 dark:bg-emerald-950/30">
                    <td className="py-2 pr-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                      {t("compare.consensus")}
                    </td>
                    {state.outcomes.map((o, i) => (
                      <td
                        key={o.id}
                        className="py-2 pr-3 text-right text-xs font-semibold tabular-nums text-emerald-800 dark:text-emerald-300"
                      >
                        {comparison.books.length > 0 ? (
                          <>
                            {pctRaw(comparison.consensus[i] * 100, 1)}
                            {comparison.consensus[i] > 0 && (
                              <span className="block font-normal text-emerald-700 dark:text-emerald-400">
                                {num(1 / comparison.consensus[i])}
                              </span>
                            )}
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                    ))}
                    <td className="py-2 pr-3" />
                    <td className="py-2" />
                  </tr>
                  <tr className="bg-teal-50/60 dark:bg-teal-950/30">
                    <td className="py-2 pr-3 text-xs font-semibold text-teal-900 dark:text-teal-200">
                      {t("compare.best_price")}
                    </td>
                    {state.outcomes.map((o, i) => (
                      <td
                        key={o.id}
                        className="py-2 pr-3 text-right text-xs font-semibold tabular-nums text-teal-800 dark:text-teal-300"
                      >
                        {comparison.bestPrice[i] > 0 ? num(comparison.bestPrice[i]) : "—"}
                        {comparison.bestPriceBook[i] && (
                          <span className="block font-normal text-teal-700 dark:text-teal-400">
                            {comparison.bestPriceBook[i]}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="py-2 pr-3" />
                    <td className="py-2" />
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <Button
            variant="outline"
            onClick={actions.addBook}
            disabled={state.books.length >= 8}
            className="border-dashed border-slate-300 text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-emerald-600"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t("compare.add_bookmaker")}
          </Button>

          {/* Consensus warning (отчет раздел 8) */}
          {state.books.length >= 2 && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
              <strong>⚠ {t("compare.consensus_warning")}</strong>
            </div>
          )}

          {comparison.skipped.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                <p className="font-medium">{t("compare.skipped")}:</p>
                <ul className="mt-1 list-inside list-disc">
                  {comparison.skipped.map((s) => (
                    <li key={s.name}>
                      {s.name} — {s.reason}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Notes (v1.2) */}
          <div className="space-y-1.5">
            <Label htmlFor="compare-notes" className="text-xs text-slate-500 dark:text-slate-400">
              {t("notes.label")}
            </Label>
            <textarea
              id="compare-notes"
              value={state.notes}
              onChange={(e) => actions.setNotes(e.target.value)}
              placeholder={t("notes.placeholder")}
              rows={2}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:ring-offset-slate-900"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              <CardTitle className="text-base dark:text-slate-100">{t("compare.best_price")}</CardTitle>
            </div>
            <CardDescription className="dark:text-slate-400">
              {t("compare.diff_vs_consensus")}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {best.map((b) => (
              <div
                key={b.outcome.id}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                    {b.outcome.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{b.book}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-teal-700 dark:text-teal-400">{num(b.price)}</p>
                  <p
                    className={`text-xs ${
                      b.deviation >= 1
                        ? "text-emerald-600 dark:text-emerald-400"
                        : b.deviation <= -1
                        ? "text-rose-500 dark:text-rose-400"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {signedPctRaw(b.deviation, 2)} {" "}({b.deviation >= 0 ? (state.lang === "bg" ? "над" : "above") : (state.lang === "bg" ? "под" : "below")} {(state.lang === "bg" ? "консенсуса" : "consensus")})
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              <CardTitle className="text-base dark:text-slate-100">
                {state.lang === "bg" ? "Как се чете" : "How to read"}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              {state.lang === "bg"
                ? "Всяка книга се оценява самостоятелно: първо се сваля нейният марж, после се сравняват no-vig вероятностите."
                : "Each book is evaluated independently: first its margin is removed, then the no-vig probabilities are compared."}
            </p>
            <ul className="list-inside list-disc space-y-1">
              <li>
                <strong>{state.lang === "bg" ? "отрицателно отклонение" : "negative deviation"}</strong>
                {" → "}
                {state.lang === "bg"
                  ? "най-добрата цена е под справедливата — маржът е вграден."
                  : "best price is below fair — margin is baked in."}
              </li>
              <li>
                <strong>{state.lang === "bg" ? "положително отклонение" : "positive deviation"}</strong>
                {" → "}
                {state.lang === "bg"
                  ? "най-добрата цена е над консенсуса — потенциална стойност."
                  : "best price is above consensus — potential value."}
              </li>
            </ul>
            <Separator className="bg-slate-100 dark:bg-slate-700" />
            <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Layers className="mt-0.5 h-4 w-4 shrink-0" />
              {state.lang === "bg" ? "Метод" : "Method"}:{" "}
              <strong>{DEVIG_METHODS.find((m) => m.id === state.method)?.label}</strong>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
