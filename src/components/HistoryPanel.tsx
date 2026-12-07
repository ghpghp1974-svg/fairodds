import { useMemo, useEffect, useRef } from "react";
import { X, Trash2, Upload, History, AlertTriangle, Clock, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { AnalysisRecord, AnalysisMode } from "@/lib/history";
import { formatTimestamp } from "@/lib/history";
import { num, pctRaw, signedPctRaw } from "@/lib/format";
import { makeT, type Lang } from "@/lib/i18n";
import type { AppActions, AppState } from "@/lib/state";

interface HistoryPanelProps {
  state: AppState;
  actions: AppActions;
  history: AnalysisRecord[];
  onClose: () => void;
}

const MODE_LABELS_BG: Record<AnalysisMode, string> = {
  calc: "Калкулатор за марж",
  value: "Търсач на стойност",
  compare: "Сравнение на книги",
  acc: "Комбиниран залог",
};

const MODE_LABELS_EN: Record<AnalysisMode, string> = {
  calc: "Margin Calculator",
  value: "Value Finder",
  compare: "Book Comparison",
  acc: "Accumulator",
};

const MODE_COLORS: Record<AnalysisMode, string> = {
  calc: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  value: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
  compare: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  acc: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
};

export function HistoryPanel({ state, actions, history, onClose }: HistoryPanelProps) {
  const t = makeT(state.lang as Lang);
  const lang = state.lang as Lang;
  const modeLabels = lang === "bg" ? MODE_LABELS_BG : MODE_LABELS_EN;
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = "history-panel-title";

  // Б4: Escape key + focus trap
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      // Focus trap: Tab cycles within modal
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    // Focus the modal container on mount
    if (dialogRef.current) {
      dialogRef.current.focus();
    }
    // Return focus to trigger button on unmount
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const sortedHistory = useMemo(
    () => [...history].sort((a, b) => b.timestamp - a.timestamp),
    [history],
  );

  const handleClearAll = () => {
    if (window.confirm(t("history.clear_confirm"))) {
      actions.clearHistory();
    }
  };

  const handleLoad = (record: AnalysisRecord) => {
    actions.loadAnalysis(record.id);
    onClose();
  };

  const handleDelete = (id: string) => {
    if (window.confirm(t("history.delete_confirm"))) {
      actions.deleteAnalysis(id);
    }
  };

  const renderMetrics = (record: AnalysisRecord): string => {
    const s = record.summary;
    const parts: string[] = [];
    if (s.margin !== undefined) {
      parts.push(`Марж: ${pctRaw(s.margin, 2)}`);
    }
    if (s.bestEv !== undefined) {
      parts.push(`EV: ${signedPctRaw(s.bestEv, 1)}`);
    }
    if (s.bestEvOutcome) {
      parts.push(s.bestEvOutcome);
    }
    if (s.kellyStake !== undefined && s.kellyStake > 0) {
      parts.push(`Kelly: ${num(s.kellyStake)} €`);
    }
    if (s.totalOdds !== undefined) {
      parts.push(`Общ коеф.: ${num(s.totalOdds, 2)}`);
    }
    if (s.potentialReturn !== undefined) {
      parts.push(`Възвръщаемост: ${num(s.potentialReturn)} €`);
    }
    if (s.arbitrageProfit !== undefined && s.arbitrageProfit > 0) {
      parts.push(`Арбитраж: +${num(s.arbitrageProfit, 2)}%`);
    }
    return parts.length > 0 ? parts.join(" · ") : "—";
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="mt-8 max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl focus:outline-none dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 id={titleId} className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t("history.title")}
            </h2>
            {history.length > 0 && (
              <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                {history.length}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearAll}
                className="text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-slate-700"
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                {t("history.clear_all")}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label={t("history.close")}
              className="text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="max-h-[calc(85vh-8rem)] overflow-y-auto p-4">
          {sortedHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                <Clock className="h-8 w-8 text-slate-400 dark:text-slate-500" />
              </div>
              <p className="max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {t("history.empty")}
              </p>
            </div>
          ) : (
            <>
              {history.length >= 50 && (
                <div className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    {t("history.max_reached")}
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {sortedHistory.map((record) => (
                  <Card
                    key={record.id}
                    className="border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
                  >
                    <CardContent className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge className={MODE_COLORS[record.mode]}>
                              {modeLabels[record.mode]}
                            </Badge>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {formatTimestamp(record.timestamp, lang)}
                            </span>
                          </div>
                          <h3 className="mt-2 truncate font-medium text-slate-900 dark:text-slate-100">
                            {record.eventName || t("history.no_event")}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            {renderMetrics(record)}
                          </p>
                          {record.notes && (
                            <p className="mt-2 flex items-start gap-1 text-xs italic text-slate-500 dark:text-slate-400">
                              <FileText className="mt-0.5 h-3 w-3 shrink-0" />
                              {record.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleLoad(record)}
                            className="dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                          >
                            <Upload className="mr-1 h-3.5 w-3.5" />
                            {t("history.load")}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(record.id)}
                            aria-label={t("history.delete")}
                            className="h-8 w-8 text-slate-400 hover:text-rose-600 dark:text-slate-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
