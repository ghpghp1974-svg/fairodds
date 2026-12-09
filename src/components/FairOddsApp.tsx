import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Calculator, TrendingUp, Info, Sparkles, Trophy, Share2, Check, Copy, RotateCcw, ShieldAlert, Sun, Moon, Languages, Layers, AlertTriangle, HelpCircle, History as HistoryIcon, Target, BarChart3, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OddsCalculator } from "@/components/OddsCalculator";
import { ValueFinder } from "@/components/ValueFinder";
import { BookCompare } from "@/components/BookCompare";
import { Accumulator } from "@/components/Accumulator";
import { HistoryPanel } from "@/components/HistoryPanel";
import { BetTracker } from "@/components/BetTracker";
import { PoissonModel } from "@/components/PoissonModel";
import { DailySheet } from "@/components/DailySheet";
import { usePersistentState } from "@/hooks/usePersistentState";
import { buildShareUrl, readStateFromUrl, SHARE_PARAM, STORAGE_KEY } from "@/lib/persist";
import {
  alignBooks,
  cloneDefaultState,
  MAX_BOOKS,
  MAX_OUTCOMES,
  MAX_ACC_LEGS,
  sanitizeState,
  sharePayload,
  type AppActions,
  type AppState,
} from "@/lib/state";
import { LANGS, makeT, saveLang, type Lang } from "@/lib/i18n";
import {
  loadHistory,
  saveHistory,
  clearHistory as clearHistoryStorage,
  generateRecordId,
  type AnalysisRecord,
  type AnalysisMode,
  type AnalysisSummary,
} from "@/lib/history";
import {
  loadBets,
  saveBets,
  clearBets as clearBetsStorage,
  generateBetId,
  computeReturn,
  mergeBets,
  type BetRecord,
  type BetStatus,
} from "@/lib/bet";

type TabId = "calc" | "value" | "compare" | "acc" | "bets" | "poisson" | "sheet";

export interface FairOddsAppProps {
  dataAttribution?: string | null;
}

export function FairOddsApp({ dataAttribution = null }: FairOddsAppProps) {
  const [activeTab, setActiveTab] = useState<TabId>("calc");
  const [state, setState] = usePersistentState<AppState>(
    STORAGE_KEY,
    cloneDefaultState(),
    (raw) => sanitizeState(raw),
  );
  // History state (v2.0) — отделно от AppState, в собствен localStorage ключ
  const [history, setHistory] = useState<AnalysisRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyToast, setHistoryToast] = useState<string | null>(null);
  // Bets state (v2.0) — bet tracker
  const [bets, setBets] = useState<BetRecord[]>([]);

  const t = useMemo(() => makeT(state.lang), [state.lang]);

  // Табовете зависят от езика — мемоизирам
  const TABS: { id: TabId; label: string; icon: typeof Calculator }[] = useMemo(
    () => [
      { id: "calc", label: t("tab.calculator"), icon: Calculator },
      { id: "value", label: t("tab.value"), icon: Sparkles },
      { id: "compare", label: t("tab.compare"), icon: Trophy },
      { id: "acc", label: t("tab.accumulator"), icon: Layers },
      { id: "bets", label: t("bet.tab"), icon: Target },
      { id: "poisson", label: t("poisson.tab"), icon: BarChart3 },
      { id: "sheet", label: "Дневен лист", icon: CalendarDays },
    ],
    [t],
  );

  const idCounter = useRef(1000);
  const nextId = useCallback(() => ++idCounter.current, []);

  // Прилагане на тема върху <html>
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (state.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [state.theme]);

  // Запазване на езика отделно + обновяване на DOM (Б3: html lang + title)
  useEffect(() => {
    saveLang(state.lang);
    if (typeof document !== "undefined") {
      document.documentElement.lang = state.lang;
      const titleBg = "FairOdds — Калкулатор за марж, EV и fair odds";
      const titleEn = "FairOdds — Margin, EV & fair odds calculator";
      document.title = state.lang === "bg" ? titleBg : titleEn;
      // Update meta description
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        const descBg = "Премахнете маржа от спортните коефициенти, сравнете букмейкъри и изчислете потенциална стойност и Kelly залог. Инструмент за дисциплиниран анализ на коефициенти, пазарна вероятност и стойност.";
        const descEn = "Remove the margin from sports odds, compare bookmakers and calculate potential value and Kelly stake. A disciplined odds analysis tool.";
        metaDesc.setAttribute("content", state.lang === "bg" ? descBg : descEn);
      }
    }
  }, [state.lang]);

  // History: зареждане от localStorage при mount
  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  // History: запазване в localStorage при промяна
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  // Bets: зареждане от localStorage при mount
  useEffect(() => {
    setBets(loadBets());
  }, []);

  // Bets: запазване в localStorage при промяна
  useEffect(() => {
    saveBets(bets);
  }, [bets]);

  // History toast auto-dismiss
  useEffect(() => {
    if (historyToast) {
      const timer = setTimeout(() => setHistoryToast(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [historyToast]);

  // Споделен линк -> преимущество над записа в localStorage.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromUrl = readStateFromUrl(window.location.href);
    const clean = fromUrl ? sanitizeState(fromUrl) : null;
    if (clean) {
      setState(clean);
      const url = new URL(window.location.href);
      url.searchParams.delete(SHARE_PARAM);
      window.history.replaceState({}, "", url.toString());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const actions: AppActions = useMemo(
    () => ({
      setMethod: (method) => setState((s) => ({ ...s, method })),
      setOutcomeName: (id, name) =>
        setState((s) => ({
          ...s,
          outcomes: s.outcomes.map((o) => (o.id === id ? { ...o, name } : o)),
        })),
      addOutcome: () =>
        setState((s) => {
          if (s.outcomes.length >= MAX_OUTCOMES) return s;
          const id = nextId();
          return {
            ...s,
            outcomes: [...s.outcomes, { id, name: `Изход ${s.outcomes.length + 1}` }],
            books: alignBooks(
              s.books.map((b) => ({ ...b, odds: [...b.odds, ""] })),
              s.outcomes.length + 1,
            ),
            userProbs: [...s.userProbs, ""],
          };
        }),
      removeOutcome: (id) =>
        setState((s) => {
          if (s.outcomes.length <= 2) return s;
          const index = s.outcomes.findIndex((o) => o.id === id);
          if (index < 0) return s;
          return {
            ...s,
            outcomes: s.outcomes.filter((o) => o.id !== id),
            books: s.books.map((b) => ({ ...b, odds: b.odds.filter((_, i) => i !== index) })),
            userProbs: s.userProbs.filter((_, i) => i !== index),
          };
        }),
      setBookName: (bookId, name) =>
        setState((s) => ({
          ...s,
          books: s.books.map((b) => (b.id === bookId ? { ...b, name } : b)),
        })),
      setBookOdds: (bookId, index, value) =>
        setState((s) => ({
          ...s,
          books: s.books.map((b) =>
            b.id === bookId
              ? { ...b, odds: b.odds.map((o, i) => (i === index ? value : o)) }
              : b,
          ),
        })),
      addBook: () =>
        setState((s) => {
          if (s.books.length >= MAX_BOOKS) return s;
          const id = nextId();
          const book = {
            id,
            name: `Книга ${s.books.length + 1}`,
            odds: s.outcomes.map(() => ""),
          };
          return { ...s, books: [...s.books, book] };
        }),
      removeBook: (id) =>
        setState((s) => {
          if (s.books.length <= 1) return s;
          const books = s.books.filter((b) => b.id !== id);
          const activeBookId = books.some((b) => b.id === s.activeBookId)
            ? s.activeBookId
            : books[0].id;
          return { ...s, books, activeBookId };
        }),
      setActiveBook: (id) => setState((s) => ({ ...s, activeBookId: id })),
      setUserProb: (index, value) =>
        setState((s) => ({
          ...s,
          userProbs: s.userProbs.map((p, i) => (i === index ? value : p)),
        })),
      normalizeUserProbs: () =>
        setState((s) => {
          // Нормализира потребителските вероятности до сбор 100%
          const parsed = s.userProbs
            .map((p) => {
              const v = parseFloat(p.replace(",", "."));
              return Number.isFinite(v) && v >= 0 ? v : null;
            });
          // Ако няма валидни стойности, не правим нищо
          if (!parsed.some((v) => v !== null)) return s;
          const sum = parsed.reduce<number>((acc, v) => acc + (v ?? 0), 0);
          if (sum <= 0) return s;
          const normalized = parsed.map((v) =>
            v === null ? "" : ((v / sum) * 100).toFixed(2),
          );
          return { ...s, userProbs: normalized };
        }),
      setBankroll: (bankroll) => setState((s) => ({ ...s, bankroll })),
      setKellyFraction: (kellyFraction) => setState((s) => ({ ...s, kellyFraction })),
      setCommissionPct: (commissionPct) => setState((s) => ({ ...s, commissionPct })),
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setLegName: (id, name) =>
        setState((s) => ({
          ...s,
          accLegs: s.accLegs.map((l) => (l.id === id ? { ...l, name } : l)),
        })),
      setLegOdds: (id, value) =>
        setState((s) => ({
          ...s,
          accLegs: s.accLegs.map((l) => (l.id === id ? { ...l, odds: value } : l)),
        })),
      setLegUserProb: (id, value) =>
        setState((s) => ({
          ...s,
          accLegs: s.accLegs.map((l) => (l.id === id ? { ...l, userProb: value } : l)),
        })),
      addLeg: () =>
        setState((s) => {
          if (s.accLegs.length >= MAX_ACC_LEGS) return s;
          const id = nextId();
          return {
            ...s,
            accLegs: [...s.accLegs, { id, name: `Селекция ${s.accLegs.length + 1}`, odds: "", userProb: "" }],
          };
        }),
      removeLeg: (id) =>
        setState((s) => {
          if (s.accLegs.length <= 2) return s;
          return { ...s, accLegs: s.accLegs.filter((l) => l.id !== id) };
        }),
      setAccStake: (value) => setState((s) => ({ ...s, accStake: value })),
      setEventName: (value) => setState((s) => ({ ...s, eventName: value })),
      setOddsTime: (value) => setState((s) => ({ ...s, oddsTime: value })),
      setCompareView: (view) => setState((s) => ({ ...s, compareView: view })),
      setNotes: (value) => setState((s) => ({ ...s, notes: value })),
      setEvThreshold: (value) => setState((s) => ({ ...s, evThreshold: value })),
      // History actions (v2.0)
      saveAnalysis: (mode: AnalysisMode, summary: AnalysisSummary) => {
        setState((s) => {
          const record: AnalysisRecord = {
            id: generateRecordId(),
            timestamp: Date.now(),
            mode,
            eventName: s.eventName,
            notes: s.notes,
            snapshot: {
              outcomes: s.outcomes.map((o) => ({ ...o })),
              books: s.books.map((b) => ({ ...b, odds: [...b.odds] })),
              activeBookId: s.activeBookId,
              method: s.method,
              userProbs: [...s.userProbs],
              bankroll: s.bankroll,
              kellyFraction: s.kellyFraction,
              commissionPct: s.commissionPct,
              accLegs: s.accLegs.map((l) => ({ ...l })),
              accStake: s.accStake,
              evThreshold: s.evThreshold,
              eventName: s.eventName,
              oddsTime: s.oddsTime,
              notes: s.notes,
            },
            summary,
          };
          setHistory((prev) => [record, ...prev].slice(0, 50));
          setHistoryToast("saved");
          return s;
        });
      },
      deleteAnalysis: (id: string) => {
        setHistory((prev) => prev.filter((r) => r.id !== id));
      },
      clearHistory: () => {
        clearHistoryStorage();
        setHistory([]);
        setHistoryToast("cleared");
      },
      loadAnalysis: (id: string) => {
        const record = history.find((r) => r.id === id);
        if (!record) return;
        setState((s) => ({
          ...s,
          outcomes: record.snapshot.outcomes.map((o) => ({ ...o })),
          books: record.snapshot.books.map((b) => ({ ...b, odds: [...b.odds] })),
          activeBookId: record.snapshot.activeBookId,
          method: record.snapshot.method,
          userProbs: [...record.snapshot.userProbs],
          bankroll: record.snapshot.bankroll,
          kellyFraction: record.snapshot.kellyFraction,
          commissionPct: record.snapshot.commissionPct,
          accLegs: record.snapshot.accLegs.map((l) => ({ ...l })),
          accStake: record.snapshot.accStake,
          evThreshold: record.snapshot.evThreshold,
          eventName: record.snapshot.eventName,
          oddsTime: record.snapshot.oddsTime,
          notes: record.snapshot.notes,
        }));
        setHistoryToast("loaded");
      },
      reset: () => setState(cloneDefaultState()),
    }),
    [setState, nextId],
  );

  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState<"success" | "failure" | null>(null);

  const handleShare = useCallback(async () => {
    if (typeof window === "undefined") return;
    const url = buildShareUrl(window.location.href, sharePayload(state));
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied("success");
      setTimeout(() => setCopied(null), 3500);
    } catch {
      setCopied("failure");
      setTimeout(() => setCopied(null), 5000);
    }
  }, [state]);

  const handleCopy = useCallback(async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied("success");
      setTimeout(() => setCopied(null), 3500);
    } catch {
      setCopied("failure");
      setTimeout(() => setCopied(null), 5000);
    }
  }, [shareUrl]);

  const shareButtonLabel = () => {
    if (copied === "success") return t("share.success");
    if (copied === "failure") return t("share.failure");
    return t("app.share");
  };

  const toggleTheme = () => {
    setState((s) => ({ ...s, theme: s.theme === "dark" ? "light" : "dark" }));
  };

  const toggleLang = () => {
    setState((s) => ({ ...s, lang: s.lang === "bg" ? "en" : "bg" }));
  };

  const isDark = state.theme === "dark";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-emerald-900/10 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 dark:from-slate-900 dark:via-emerald-950 dark:to-slate-900">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/20 ring-1 ring-emerald-300/30">
              <TrendingUp className="h-6 w-6 text-emerald-300" />
            </div>
            <Badge className="border-emerald-300/30 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/10">
              {t("app.badge.tool")}
            </Badge>
            <Badge className="border-amber-300/30 bg-amber-400/10 text-amber-200 hover:bg-amber-400/10">
              18+
            </Badge>
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHistory(true)}
                aria-label={t("history.button")}
                className="border-emerald-400/30 bg-transparent text-emerald-100 hover:bg-emerald-400/10 hover:text-emerald-50"
              >
                <HistoryIcon className="mr-2 h-4 w-4" />
                {t("history.button")}
                {history.length > 0 && (
                  <Badge className="ml-1.5 bg-emerald-400/20 text-emerald-200">
                    {history.length}
                  </Badge>
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleLang}
                aria-label={t("app.aria_toggle_lang")}
                aria-pressed={state.lang === "en"}
                className="border-emerald-400/30 bg-transparent text-emerald-100 hover:bg-emerald-400/10 hover:text-emerald-50"
              >
                <Languages className="mr-2 h-4 w-4" />
                {state.lang === "bg" ? "БГ" : "EN"}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={t("app.aria_toggle_theme")}
                aria-pressed={isDark}
                className="border-emerald-400/30 bg-transparent text-emerald-100 hover:bg-emerald-400/10 hover:text-emerald-50"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <h1 className="mt-6 font-serif text-4xl font-bold tracking-tight text-white md:text-5xl">
            FairOdds
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-emerald-100/80">
            {t("app.subtitle")}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              onClick={handleShare}
              className={
                copied === "success"
                  ? "bg-emerald-600 text-white hover:bg-emerald-500"
                  : copied === "failure"
                  ? "bg-rose-500 text-white hover:bg-rose-400"
                  : "bg-emerald-500 text-emerald-950 hover:bg-emerald-400"
              }
              size="sm"
            >
              {copied === "success" ? (
                <Check className="mr-2 h-4 w-4" />
              ) : copied === "failure" ? (
                <AlertTriangle className="mr-2 h-4 w-4" />
              ) : (
                <Share2 className="mr-2 h-4 w-4" />
              )}
              {shareButtonLabel()}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setState(cloneDefaultState())}
              className="border-emerald-400/30 bg-transparent text-emerald-100 hover:bg-emerald-400/10 hover:text-emerald-50"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              {t("app.clear")}
            </Button>
          </div>
          <p className="mt-3 max-w-2xl text-xs leading-relaxed text-emerald-100/60">
            {t("share.description")} {t("share.includes")}
          </p>

          {shareUrl && (
            <div className="mt-4 flex max-w-2xl items-center gap-2">
              <Input
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={t("app.shared_link")}
                className="border-emerald-400/30 bg-emerald-950/40 text-emerald-100"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="shrink-0 border-emerald-400/30 bg-transparent text-emerald-100 hover:bg-emerald-400/10 hover:text-emerald-50"
              >
                <Copy className="mr-2 h-4 w-4" />
                {t("app.copy")}
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Раздели на инструмента">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "calc" && <OddsCalculator state={state} actions={actions} />}
        {activeTab === "value" && <ValueFinder state={state} actions={actions} />}
        {activeTab === "compare" && <BookCompare state={state} actions={actions} />}
        {activeTab === "acc" && <Accumulator state={state} actions={actions} />}
        {activeTab === "bets" && (
          <BetTracker
            lang={state.lang as Lang}
            bets={bets}
            onAdd={(betData) => {
              const newBet: BetRecord = {
                ...betData,
                id: generateBetId(),
                createdAt: Date.now(),
                returnedAmount: computeReturn(betData),
              };
              setBets((prev) => [newBet, ...prev].slice(0, 200));
            }}
            onUpdate={(id, changes) => {
              setBets((prev) =>
                prev.map((b) => {
                  if (b.id !== id) return b;
                  const updated = { ...b, ...changes };
                  // Преизчисляваме returnedAmount при промяна на odds/stake/status
                  updated.returnedAmount = computeReturn({
                    odds: updated.odds,
                    stake: updated.stake,
                    status: updated.status,
                  });
                  return updated;
                }),
              );
            }}
            onUpdateStatus={(id, status) => {
              setBets((prev) =>
                prev.map((b) =>
                  b.id === id
                    ? { ...b, status, returnedAmount: computeReturn({ odds: b.odds, stake: b.stake, status }) }
                    : b,
                ),
              );
            }}
            onDelete={(id) => setBets((prev) => prev.filter((b) => b.id !== id))}
            onClearAll={() => {
              clearBetsStorage();
              setBets([]);
            }}
            onMergeImport={(imported) => {
              setBets((prev) => mergeBets(prev, imported));
            }}
          />
        )}
        {activeTab === "sheet" && <DailySheet />}
        {activeTab === "poisson" && (
          <PoissonModel
            lang={state.lang as Lang}
            onAddBet={(betData) => {
              const newBet: BetRecord = {
                ...betData,
                id: generateBetId(),
                createdAt: Date.now(),
                returnedAmount: computeReturn(betData),
              };
              setBets((prev) => [newBet, ...prev].slice(0, 200));
            }}
          />
        )}

        <Card className="mt-8 border-emerald-100 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <CardTitle className="text-base text-emerald-900 dark:text-emerald-200">
                {t("footer.how_works")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-emerald-900/80 dark:text-emerald-200/80">
            <p>{t("footer.how_1")}</p>
            <p>{t("footer.how_2")}</p>
            <p>{t("footer.how_3")}</p>
            <p>{t("footer.how_4")}</p>
          </CardContent>
        </Card>

        {/* FAQ секция (отчет раздел 15) */}
        <Card className="mt-6 border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <CardHeader>
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              <CardTitle className="text-base dark:text-slate-100">
                {t("faq.title")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed">
            {[
              { q: t("faq.q1"), a: t("faq.a1") },
              { q: t("faq.q2"), a: t("faq.a2") },
              { q: t("faq.q3"), a: t("faq.a3") },
              { q: t("faq.q4"), a: t("faq.a4") },
              { q: t("faq.q5"), a: t("faq.a5") },
              { q: t("faq.q6"), a: t("faq.a6") },
            ].map((item, i) => (
              <div key={i} className="border-l-2 border-emerald-200 pl-4 dark:border-emerald-800">
                <p className="font-semibold text-slate-800 dark:text-slate-200">{item.q}</p>
                <p className="mt-1 text-slate-600 dark:text-slate-400">{item.a}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Отговорно залагане (отчет раздел 16) */}
        <Card className="mt-6 border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <CardTitle className="text-base text-amber-900 dark:text-amber-200">
                {t("resp.title")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-relaxed text-amber-900/90 dark:text-amber-200/90">
            <p>{t("resp.text")}</p>
            <p className="text-xs">
              <a
                href="https://www.begambleaware.org"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-amber-700 underline hover:text-amber-800 dark:text-amber-400"
              >
                begambleaware.org →
              </a>
            </p>
          </CardContent>
        </Card>
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl space-y-2 px-6 py-6 text-xs text-slate-500 dark:text-slate-400">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{t("footer.tagline")}</span>
            <Badge className="border-amber-300/50 bg-amber-50 text-amber-700 hover:bg-amber-50 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400">
              <ShieldAlert className="mr-1 h-3 w-3" />
              18+
            </Badge>
            {dataAttribution && <span>{dataAttribution}</span>}
          </p>
          <p>{t("footer.disclaimer")}</p>
        </div>
      </footer>

      {/* History panel (v2.0) */}
      {showHistory && (
        <HistoryPanel
          state={state}
          actions={actions}
          history={history}
          onClose={() => setShowHistory(false)}
        />
      )}

      {/* History toast notification */}
      {historyToast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {historyToast === "saved"
            ? t("history.saved")
            : historyToast === "cleared"
            ? t("history.clear_done")
            : historyToast === "loaded"
            ? t("history.loaded")
            : ""}
        </div>
      )}
    </div>
  );
}
