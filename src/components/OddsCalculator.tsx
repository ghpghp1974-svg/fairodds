import { useMemo, useState, useRef } from "react";
import { Plus, Trash2, Percent, Target, AlertTriangle, Info, Layers, Download, Copy, Check, FileJson, Bookmark, Upload } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  DEVIG_METHODS,
  devig,
  validateOutcomes,
  netOddsAfterCommission,
  methodSpread,
  type DevigMethod,
} from "@/lib/odds";
import type { AppActions, AppState } from "@/lib/state";
import { num, pct, pctRaw, signedPctRaw } from "@/lib/format";
import { downloadCsv, downloadJson, copyToClipboard, parseCsvText, readFileAsText } from "@/lib/csv";
import { makeT, localizeDefaultName, type Lang } from "@/lib/i18n";

interface OddsCalculatorProps {
  state: AppState;
  actions: AppActions;
}

interface Preset {
  labelKey: string;
  outcomes: string[];
  odds: string[];
}

const PRESETS: Preset[] = [
  // === Футбол ===
  { labelKey: "preset.1x2", outcomes: ["Домакин", "Равен", "Гост"], odds: ["2.10", "3.40", "3.60"] },
  { labelKey: "preset.double_chance", outcomes: ["Домакин или равен", "Гост"], odds: ["1.45", "2.60"] },
  { labelKey: "preset.asian_handicap", outcomes: ["Домакин -0.5", "Гост +0.5"], odds: ["1.95", "1.95"] },
  { labelKey: "preset.ou25", outcomes: ["Над 2.5", "Под 2.5"], odds: ["1.85", "2.00"] },
  { labelKey: "preset.btts", outcomes: ["Да", "Не"], odds: ["1.70", "2.10"] },
  { labelKey: "preset.strong_favorite", outcomes: ["Фаворит", "Аутсайдер 1", "Аутсайдер 2"], odds: ["1.35", "4.20", "8.50"] },
  // === Тенис ===
  { labelKey: "preset.tennis", outcomes: ["Играч 1", "Играч 2"], odds: ["1.55", "2.45"] },
  { labelKey: "preset.tennis_set", outcomes: ["Играч 1", "Играч 2"], odds: ["1.80", "2.00"] },
  { labelKey: "preset.tennis_games", outcomes: ["Над 22.5", "Под 22.5"], odds: ["1.90", "1.90"] },
  // === Баскетбол ===
  { labelKey: "preset.basketball_ml", outcomes: ["Домакин", "Гост"], odds: ["1.85", "1.95"] },
  { labelKey: "preset.basketball_spread", outcomes: ["Домакин -5.5", "Гост +5.5"], odds: ["1.90", "1.90"] },
  { labelKey: "preset.basketball_total", outcomes: ["Над 185.5", "Под 185.5"], odds: ["1.85", "1.95"] },
  // === Хандбал ===
  { labelKey: "preset.handball_ml", outcomes: ["Домакин", "Равен", "Гост"], odds: ["1.70", "8.50", "2.10"] },
  { labelKey: "preset.handball_hcp", outcomes: ["Домакин -3.5", "Гост +3.5"], odds: ["1.90", "1.90"] },
  { labelKey: "preset.handball_total", outcomes: ["Над 55.5", "Под 55.5"], odds: ["1.85", "1.95"] },
];

export function OddsCalculator({ state, actions }: OddsCalculatorProps) {
  const t = makeT(state.lang as Lang);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeBook = state.books.find((b) => b.id === state.activeBookId) ?? state.books[0];

  const validation = useMemo(
    () =>
      validateOutcomes(
        state.outcomes.map((o, i) => ({ id: o.id, name: o.name, odds: activeBook?.odds[i] ?? "" })),
      ),
    [state.outcomes, activeBook],
  );

  const errorsByIndex = useMemo(() => {
    const map = new Map<number, string>();
    validation.errors.forEach((e) => map.set(e.index, e.reason));
    return map;
  }, [validation.errors]);

  const validOdds = validation.valid.map((v) => v.odds);
  const hasAnalysis = validOdds.length >= 2 && validOdds.length === state.outcomes.length;

  const analysis = useMemo(() => {
    if (!hasAnalysis) return null;
    return devig(
      validOdds,
      state.outcomes.map((o) => o.name),
      state.method,
    );
  }, [hasAnalysis, validOdds.join(","), state.outcomes, state.method]);

  const allMethods = useMemo(() => {
    if (!hasAnalysis) return null;
    return DEVIG_METHODS.map((m) => ({
      id: m.id,
      label: m.label,
      hint: m.hint,
      result: devig(validOdds, state.outcomes.map((o) => o.name), m.id),
    }));
  }, [hasAnalysis, validOdds.join(","), state.outcomes]);

  const spread = useMemo(() => {
    if (!hasAnalysis) return null;
    return methodSpread(validOdds);
  }, [hasAnalysis, validOdds.join(",")]);

  const commission = Number(state.commissionPct.replace(",", "."));
  const commissionPct = Number.isFinite(commission) ? Math.max(0, Math.min(commission, 50)) : 0;

  const applyPreset = (preset: Preset) => {
    preset.outcomes.forEach((name, i) => {
      const outcome = state.outcomes[i];
      if (outcome) actions.setOutcomeName(outcome.id, name);
    });
    preset.odds.forEach((odds, i) => {
      if (activeBook) actions.setBookOdds(activeBook.id, i, odds);
    });
  };

  const handleExportCsv = () => {
    if (!analysis) return;
    const headers = [
      t("common.outcome"),
      t("common.odds"),
      "Implied %",
      t("calc.fair_prob"),
      t("calc.fair_title"),
      "Марж п.п.",
    ];
    const rows = analysis.rows.map((r) => [
      r.name,
      r.odds,
      pctRaw(r.impliedProb * 100, 2),
      pctRaw(r.fairProb * 100, 2),
      num(r.fairOdds, 3),
      r.marginPoints.toFixed(2),
    ]);
    rows.push(["", "", pctRaw(analysis.totalImplied * 100, 2), "", "", (analysis.margin * 100).toFixed(2)]);
    downloadCsv(`fairodds-margin-${Date.now()}`, headers, rows);
  };

  const handleExportJson = () => {
    if (!analysis) return;
    const payload = {
      eventName: state.eventName,
      bookmaker: activeBook?.name,
      method: state.method,
      commissionPct: state.commissionPct,
      outcomes: analysis.rows.map((r) => ({
        name: r.name,
        odds: r.odds,
        impliedProb: r.impliedProb,
        fairProb: r.fairProb,
        fairOdds: r.fairOdds,
        marginPoints: r.marginPoints,
      })),
      totalImplied: analysis.totalImplied,
      margin: analysis.margin,
      methodParam: analysis.param,
      notes: state.notes,
      exportedAt: new Date().toISOString(),
    };
    downloadJson(`fairodds-margin-${Date.now()}`, payload);
  };

  const handleCopyResult = async () => {
    if (!analysis) return;
    const lines: string[] = [];
    if (state.eventName) lines.push(`📊 ${state.eventName}`);
    if (activeBook?.name) lines.push(`📝 ${activeBook.name}`);
    lines.push("");
    lines.push(`Марж: ${(analysis.margin * 100).toFixed(2)}% (сума ${pctRaw(analysis.totalImplied * 100, 2)})`);
    lines.push(`Метод: ${DEVIG_METHODS.find((m) => m.id === state.method)?.label}`);
    lines.push("");
    lines.push("Изход / Коеф / Имплицитна / No-vig / Fair odds");
    for (const r of analysis.rows) {
      lines.push(
        `${r.name} | ${num(r.odds)} | ${pctRaw(r.impliedProb * 100, 1)} | ${pctRaw(r.fairProb * 100, 1)} | ${num(r.fairOdds, 2)}`,
      );
    }
    if (state.notes) {
      lines.push("");
      lines.push(`Бележка: ${state.notes}`);
    }
    lines.push("");
    lines.push("— FairOdds (https://fairodds-deploy-tal7.vercel.app)");
    const ok = await copyToClipboard(lines.join("\n"));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSave = () => {
    if (!analysis) return;
    actions.saveAnalysis("calc", {
      margin: analysis.margin * 100,
    });
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const rows = parseCsvText(text);
      if (rows.length === 0) return;

      // Detect format:
      // Format A: "Изход,Коефициент" — 2+ columns, first = name, second = odds
      // Format B: single column = just odds
      const hasTwoCols = rows[0].length >= 2;
      const dataRows = rows.slice(0, 12); // max 12 outcomes

      if (hasTwoCols) {
        // Format A: name + odds
        // Check if first row is header (contains "odds" or "коef" or similar)
        const firstRow = rows[0];
        const isHeader = /коеф|odds|коеф|coeff/i.test(firstRow[0]) || /коеф|odds|коеф|coeff/i.test(firstRow[1] ?? "");
        const dataStart = isHeader ? 1 : 0;
        const actualData = rows.slice(dataStart, dataStart + 12);

        // Update outcomes + active book odds
        actualData.forEach((row, i) => {
          const name = row[0]?.trim() || "";
          const odds = row[1]?.trim() || "";
          // Add outcome if needed
          while (state.outcomes.length <= i) {
            actions.addOutcome();
          }
          if (state.outcomes[i]) {
            if (name) actions.setOutcomeName(state.outcomes[i].id, name);
            if (activeBook) actions.setBookOdds(activeBook.id, i, odds);
          }
        });
      } else {
        // Format B: just odds (one per line)
        dataRows.forEach((row, i) => {
          const odds = row[0]?.trim() || "";
          while (state.outcomes.length <= i) {
            actions.addOutcome();
          }
          if (state.outcomes[i] && activeBook) {
            actions.setBookOdds(activeBook.id, i, odds);
          }
        });
      }
    } catch {
      // silent fail
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3 bg-white dark:bg-slate-900 dark:border-slate-800">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg dark:text-slate-100">{t("calc.title")}</CardTitle>
              <CardDescription className="mt-1.5 dark:text-slate-400">
                {t("calc.subtitle")}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleImportCsv}
                className="hidden"
                aria-label="Import CSV"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                title={t("common.import_csv")}
              >
                <Upload className="mr-1.5 h-4 w-4" />
                {t("common.import_csv_btn")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                disabled={!hasAnalysis}
                className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <Bookmark className="mr-1.5 h-4 w-4" />
                {t("history.save")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyResult}
                disabled={!hasAnalysis}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="mr-1.5 h-4 w-4 text-emerald-500" />
                    {t("common.copied_to_clipboard")}
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-4 w-4" />
                    {t("calc.copy_result")}
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportJson}
                disabled={!hasAnalysis}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <FileJson className="mr-1.5 h-4 w-4" />
                {t("common.export_json")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                disabled={!hasAnalysis}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="mr-2 h-4 w-4" />
                {t("common.export_csv")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Име на събитието + Букмейкър (отчет раздел 7) */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="event-name" className="text-xs text-slate-500 dark:text-slate-400">
                {t("calc.event_name")}
              </Label>
              <Input
                id="event-name"
                value={state.eventName}
                onChange={(e) => actions.setEventName(e.target.value)}
                placeholder={t("calc.event_placeholder")}
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            {state.books.length > 1 && (
              <div className="space-y-1.5">
                <Label htmlFor="active-book-name" className="text-xs text-slate-500 dark:text-slate-400">
                  {t("calc.bookmaker")}
                </Label>
                <Input
                  id="active-book-name"
                  value={activeBook?.name ?? ""}
                  onChange={(e) => activeBook && actions.setBookName(activeBook.id, e.target.value)}
                  placeholder={t("calc.bookmaker_placeholder")}
                  className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            )}
          </div>

          {state.books.length > 1 && (
            <div className="space-y-2">
              <Label className="text-xs text-slate-500 dark:text-slate-400">
                {t("calc.active_book")}
              </Label>
              <div className="flex flex-wrap gap-2">
                {state.books.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => actions.setActiveBook(b.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors ${
                      b.id === state.activeBookId
                        ? "bg-emerald-600 text-white ring-emerald-600"
                        : "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
                    }`}
                  >
                    {b.name || t("calc.book_no_name")}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.labelKey}
                type="button"
                onClick={() => applyPreset(p)}
                title={t(p.labelKey)}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
              >
                {t(p.labelKey)}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {state.outcomes.map((o, index) => {
              const error = errorsByIndex.get(index);
              const inputId = `odds-${o.id}`;
              const errorId = `${inputId}-error`;
              return (
                <div key={o.id} className="flex items-end gap-3">
                  <div className="flex-1 space-y-1.5">
                    <Label htmlFor={inputId + "-name"} className="text-xs text-slate-500 dark:text-slate-400">
                      {t("common.outcome")}
                    </Label>
                    <Input
                      id={inputId + "-name"}
                      value={localizeDefaultName(o.name, state.lang as Lang)}
                      onChange={(e) => actions.setOutcomeName(o.id, e.target.value)}
                      placeholder={t("common.outcome")}
                      className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div className="w-36 space-y-1.5">
                    <Label htmlFor={inputId} className="text-xs text-slate-500 dark:text-slate-400">
                      {t("common.odds")}
                    </Label>
                    <Input
                      id={inputId}
                      value={activeBook?.odds[index] ?? ""}
                      onChange={(e) => actions.setBookOdds(activeBook.id, index, e.target.value)}
                      inputMode="decimal"
                      placeholder="0.00"
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errorId : undefined}
                      className={`dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${
                        error ? "border-rose-400 focus-visible:ring-rose-300" : ""
                      }`}
                    />
                    {error && (
                      <p id={errorId} className="text-xs text-rose-600 dark:text-rose-400">
                        {error}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => actions.removeOutcome(o.id)}
                    disabled={state.outcomes.length <= 2}
                    aria-label={`${t("common.remove")} ${o.name}`}
                    className="text-slate-400 hover:text-rose-600 dark:text-slate-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Button
              variant="outline"
              onClick={actions.addOutcome}
              disabled={state.outcomes.length >= 12}
              className="border-dashed border-slate-300 text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-emerald-600"
            >
              <Plus className="mr-2 h-4 w-4" />
              {t("common.outcome")}
            </Button>
            <div className="space-y-1.5">
              <Label htmlFor="commission" className="text-xs text-slate-500 dark:text-slate-400">
                {t("calc.commission")}
              </Label>
              <Input
                id="commission"
                value={state.commissionPct}
                onChange={(e) => actions.setCommissionPct(e.target.value)}
                inputMode="decimal"
                placeholder="0"
                className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {!hasAnalysis && validation.errors.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                {validation.errors.length === 1 ? t("calc.there_are") : t("calc.there_are_plural")}{" "}
                {validation.errors.length} {t("calc.errors_count")}
              </p>
            </div>
          )}

          {/* Notes (v1.2) */}
          <div className="space-y-1.5">
            <Label htmlFor="calc-notes" className="text-xs text-slate-500 dark:text-slate-400">
              {t("notes.label")}
            </Label>
            <textarea
              id="calc-notes"
              value={state.notes}
              onChange={(e) => actions.setNotes(e.target.value)}
              placeholder={t("notes.placeholder")}
              rows={2}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:ring-offset-slate-900"
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6 lg:col-span-2">
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-900 dark:from-emerald-950 dark:to-teal-950">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <CardTitle className="text-base text-emerald-900 dark:text-emerald-200">
                {t("calc.margin_title")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {analysis ? (
              <div className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-emerald-800 dark:text-emerald-300">
                    {pctRaw(analysis.margin * 100)}
                  </span>
                  <span className="text-sm text-emerald-700/70 dark:text-emerald-400/70">
                    {t("calc.commission_label")}
                  </span>
                </div>

                {/* Margin visualization bar (v1.2 — отчет раздел 7) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-800/70 dark:text-emerald-300/70">
                      {t("calc.margin_bar_label")}
                    </span>
                    <span className="text-emerald-800/50 dark:text-emerald-300/50">
                      {analysis.margin * 100 < 5
                        ? t("calc.margin_low_zone")
                        : analysis.margin * 100 < 8
                        ? t("calc.margin_medium_zone")
                        : t("calc.margin_high_zone")}
                    </span>
                  </div>
                  <div className="relative h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    {/* Zone backgrounds: 0-5% green, 5-8% yellow, 8%+ red — total 12% range */}
                    <div className="absolute inset-0 flex">
                      <div className="h-full bg-emerald-200 dark:bg-emerald-900/50" style={{ width: "41.67%" }} />
                      <div className="h-full bg-amber-200 dark:bg-amber-900/50" style={{ width: "25%" }} />
                      <div className="h-full bg-rose-200 dark:bg-rose-900/50" style={{ width: "33.33%" }} />
                    </div>
                    {/* Margin bar — scale 0-12% to fill width */}
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(analysis.margin * 100 / 12 * 100, 100)}%`,
                        backgroundColor:
                          analysis.margin * 100 < 5
                            ? "#10b981"
                            : analysis.margin * 100 < 8
                            ? "#f59e0b"
                            : "#e11d48",
                      }}
                    />
                  </div>
                </div>

                <Separator className="bg-emerald-200 dark:bg-emerald-800" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-emerald-800/70 dark:text-emerald-300/70">
                    {t("calc.implied_sum")}
                  </span>
                  <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                    {pctRaw(analysis.totalImplied * 100)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-emerald-800/70 dark:text-emerald-300/70">
                    {t("common.method")}
                  </span>
                  <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                    {DEVIG_METHODS.find((m) => m.id === state.method)?.label}
                  </Badge>
                </div>
                <Badge
                  className={
                    analysis.margin * 100 < 5
                      ? "bg-emerald-600 text-white hover:bg-emerald-600"
                      : analysis.margin * 100 < 8
                      ? "bg-amber-500 text-white hover:bg-amber-500"
                      : "bg-rose-600 text-white hover:bg-rose-600"
                  }
                >
                  {analysis.margin * 100 < 5
                    ? t("calc.margin_low")
                    : analysis.margin * 100 < 8
                    ? t("calc.margin_medium")
                    : t("calc.margin_high")}
                </Badge>
              </div>
            ) : (
              <p className="text-sm text-emerald-800/60 dark:text-emerald-300/60">
                {t("common.enter_odds")}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 dark:border-slate-800">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              <CardTitle className="text-base dark:text-slate-100">
                {t("calc.fair_title")}
              </CardTitle>
            </div>
            <CardDescription className="dark:text-slate-400">
              {t("calc.fair_subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {analysis ? (
              <div className="space-y-3">
                {analysis.rows.map((r, i) => (
                  <div
                    key={r.name + i}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        {r.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {pct(r.fairProb, 1)} {t("calc.fair_prob")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                        {num(r.fairOdds)}
                      </p>
                      <p className="text-xs text-slate-400 line-through dark:text-slate-500">
                        {num(r.odds)}
                      </p>
                      {commissionPct > 0 && (
                        <p className="text-xs text-teal-600 dark:text-teal-400">
                          {t("calc.net")} {num(netOddsAfterCommission(r.odds, commissionPct))}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">{t("common.no_data")}</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 dark:border-slate-800">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              <CardTitle className="text-base dark:text-slate-100">
                {t("calc.three_methods_title")}
              </CardTitle>
            </div>
            <CardDescription className="dark:text-slate-400">
              {t("calc.three_methods_subtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {allMethods?.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  title={m.hint}
                  onClick={() => actions.setMethod(m.id as DevigMethod)}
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

            {allMethods && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-slate-500 dark:text-slate-400">
                      <th className="py-1.5 pr-2 font-medium">{t("common.method")}</th>
                      {state.outcomes.map((o, i) => (
                        <th key={o.id} className="py-1.5 pr-2 text-right font-medium">
                          {o.name || `${t("common.outcome")} ${i + 1}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allMethods.map((m) => (
                      <tr
                        key={m.id}
                        className={`border-t border-slate-100 dark:border-slate-700 ${
                          m.id === state.method ? "bg-emerald-50/60 dark:bg-emerald-950/30" : ""
                        }`}
                      >
                        <td className="py-1.5 pr-2 font-medium text-slate-700 dark:text-slate-200">
                          {m.label}
                        </td>
                        {m.result.rows.map((r, i) => (
                          <td
                            key={i}
                            className="py-1.5 pr-2 text-right tabular-nums text-slate-600 dark:text-slate-300"
                          >
                            {pctRaw(r.fairProb * 100, 2)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {spread && spread.max > 0.05 && (
              <div
                className={`flex items-start gap-2 rounded-lg p-3 ring-1 ${
                  spread.max > 2
                    ? "bg-amber-50 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900"
                    : "bg-slate-50 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"
                }`}
              >
                <Info
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    spread.max > 2 ? "text-amber-600 dark:text-amber-400" : "text-slate-500 dark:text-slate-400"
                  }`}
                />
                <p
                  className={`text-xs leading-relaxed ${
                    spread.max > 2 ? "text-amber-800 dark:text-amber-300" : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {t("calc.methods_diverge_at")}{" "}
                  <strong>
                    {signedPctRaw(spread.max, 2).replace("+", "").replace("%", "")} {t("calc.points_pp")}
                  </strong>{" "}
                  {t("calc.at_outcome")}{" "}
                  <strong>{state.outcomes[spread.outcomeIndex]?.name ?? t("common.outcome")}</strong>.{" "}
                  {spread.max > 2 ? t("calc.spread_warning_big") : t("calc.spread_warning_small")}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
