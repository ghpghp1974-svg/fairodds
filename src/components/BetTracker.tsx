import { useMemo, useState, useRef } from "react";
import { Plus, Trash2, TrendingUp, TrendingDown, Target, Trophy, Download, Upload, Pencil, FileJson } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { BetRecord, BetStatus, Sport } from "@/lib/bet";
import { computeStats, computeReturn, computeEv, computeClv, formatDate, isValidBetRecord, mergeBets } from "@/lib/bet";
import { num, pctRaw, signed } from "@/lib/format";
import { downloadCsv, downloadJson, readFileAsText } from "@/lib/csv";
import { makeT, type Lang } from "@/lib/i18n";

interface BetTrackerProps {
  lang: Lang;
  bets: BetRecord[];
  onAdd: (bet: Omit<BetRecord, "id" | "createdAt" | "returnedAmount">) => void;
  onUpdate: (id: string, changes: Partial<Omit<BetRecord, "id" | "createdAt">>) => void;
  onUpdateStatus: (id: string, status: BetStatus) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onMergeImport: (imported: BetRecord[]) => void;
}

const SPORTS: Sport[] = ["football", "basketball", "tennis", "handball", "volleyball", "esports", "horse", "other"];
const STATUSES: BetStatus[] = ["pending", "won", "lost", "void"];

const STATUS_COLORS: Record<BetStatus, string> = {
  pending: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
  won: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  lost: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200",
  void: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
};

interface FormState {
  date: string;
  eventName: string;
  sport: Sport;
  market: string;
  selection: string;
  odds: string;
  stake: string;
  status: BetStatus;
  notes: string;
  closingOdds: string;
  bookmaker: string;
  myProbability: string;
}

export function BetTracker({ lang, bets, onAdd, onUpdate, onUpdateStatus, onDelete, onClearAll, onMergeImport }: BetTrackerProps) {
  const t = makeT(lang);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importToast, setImportToast] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const currency = "€";

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSport, setFilterSport] = useState<string>("all");
  const [filterBookmaker, setFilterBookmaker] = useState<string>("all");

  // Form state
  const today = new Date().toISOString().slice(0, 10);
  const emptyForm: FormState = {
    date: today,
    eventName: "",
    sport: "football",
    market: "",
    selection: "",
    odds: "",
    stake: "",
    status: "pending",
    notes: "",
    closingOdds: "",
    bookmaker: "",
    myProbability: "",
  };
  const [form, setForm] = useState<FormState>(emptyForm);

  // Unique bookmakers for filter
  const bookmakers = useMemo(() => {
    const set = new Set<string>();
    bets.forEach((b) => { if (b.bookmaker) set.add(b.bookmaker); });
    return Array.from(set).sort();
  }, [bets]);

  // Filtered bets
  const filteredBets = useMemo(() => {
    return bets.filter((b) => {
      if (filterStatus !== "all" && b.status !== filterStatus) return false;
      if (filterSport !== "all" && b.sport !== filterSport) return false;
      if (filterBookmaker !== "all" && (b.bookmaker || "") !== filterBookmaker) return false;
      return true;
    });
  }, [bets, filterStatus, filterSport, filterBookmaker]);

  // Stats computed from filtered bets
  const stats = useMemo(() => computeStats(filteredBets), [filteredBets]);
  const sortedBets = useMemo(
    () => [...filteredBets].sort((a, b) => b.createdAt - a.createdAt),
    [filteredBets],
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = () => {
    const odds = parseFloat(form.odds.replace(",", "."));
    const stake = parseFloat(form.stake.replace(",", "."));
    if (!Number.isFinite(odds) || odds <= 1 || !Number.isFinite(stake) || stake <= 0) return;

    const data = {
      date: form.date,
      eventName: form.eventName,
      sport: form.sport,
      market: form.market,
      selection: form.selection,
      odds,
      stake,
      status: form.status,
      notes: form.notes,
      closingOdds: form.closingOdds ? parseFloat(form.closingOdds.replace(",", ".")) : undefined,
      bookmaker: form.bookmaker.trim() || undefined,
      myProbability: form.myProbability ? parseFloat(form.myProbability.replace(",", ".")) : undefined,
    };

    if (editingId) {
      onUpdate(editingId, data);
    } else {
      onAdd(data);
    }
    resetForm();
  };

  const handleEdit = (bet: BetRecord) => {
    setForm({
      date: bet.date,
      eventName: bet.eventName,
      sport: bet.sport,
      market: bet.market,
      selection: bet.selection,
      odds: String(bet.odds),
      stake: String(bet.stake),
      status: bet.status,
      notes: bet.notes,
      closingOdds: bet.closingOdds ? String(bet.closingOdds) : "",
      bookmaker: bet.bookmaker || "",
      myProbability: bet.myProbability ? String(bet.myProbability) : "",
    });
    setEditingId(bet.id);
    setShowForm(true);
  };

  const handleClearAll = () => {
    if (window.confirm(t("bet.clear_confirm"))) {
      onClearAll();
    }
  };

  const handleExportCsv = () => {
    const headers = [
      t("bet.date"),
      t("bet.event"),
      t("bet.bookmaker"),
      t("bet.sport"),
      t("bet.market"),
      t("bet.selection"),
      t("bet.odds"),
      t("bet.stake"),
      t("bet.status"),
      t("bet.returned"),
      t("bet.profit"),
      t("bet.closing_odds"),
      t("bet.clv"),
      t("bet.my_probability"),
      t("bet.ev_label"),
      t("bet.notes"),
    ];
    const rows = sortedBets.map((b) => {
      const clv = computeClv(b);
      const ev = computeEv(b);
      return [
        b.date,
        b.eventName,
        b.bookmaker || "",
        t(`bet.sport.${b.sport}`),
        b.market,
        b.selection,
        b.odds,
        b.stake,
        t(`bet.status.${b.status}`),
        b.returnedAmount,
        b.returnedAmount - b.stake,
        b.closingOdds ?? "",
        clv !== null ? clv.toFixed(2) + "%" : "",
        b.myProbability ?? "",
        ev !== null ? ev.toFixed(2) + "%" : "",
        b.notes,
      ];
    });
    downloadCsv(`fairodds-bets-${Date.now()}`, headers, rows);
  };

  const handleExportJson = () => {
    downloadJson(`fairodds-bets-${Date.now()}`, sortedBets);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error("not array");
      const valid = parsed.filter(isValidBetRecord);
      if (valid.length === 0) throw new Error("no valid records");
      onMergeImport(valid);
      setImportToast(t("bet.import_json_success").replace("{n}", String(valid.length)));
    } catch {
      setImportToast(t("bet.import_json_error"));
    }
    setTimeout(() => setImportToast(null), 3500);
    if (jsonInputRef.current) jsonInputRef.current.value = "";
  };

  const profitClass = stats.profit > 0
    ? "text-emerald-600 dark:text-emerald-400"
    : stats.profit < 0
    ? "text-rose-600 dark:text-rose-400"
    : "text-slate-600 dark:text-slate-300";

  const isEditing = editingId !== null;

  return (
    <div className="space-y-6">
      {/* Import toast */}
      {importToast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {importToast}
        </div>
      )}

      {/* Dashboard */}
      {stats.settled > 0 && (
        <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <CardTitle className="text-base dark:text-slate-100">{t("bet.dashboard")}</CardTitle>
              </div>
              <div className="flex gap-1.5">
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => jsonInputRef.current?.click()}
                  className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Upload className="mr-1.5 h-4 w-4" />
                  {t("bet.import_json")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportJson}
                  disabled={bets.length === 0}
                  className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <FileJson className="mr-1.5 h-4 w-4" />
                  {t("bet.export_json")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCsv}
                  disabled={bets.length === 0}
                  className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Download className="mr-2 h-4 w-4" />
                  {t("common.export_csv")}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {/* Total bets */}
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("bet.total_bets")}</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.total}</p>
                <p className="text-xs text-slate-400">
                  {stats.settled} {t("bet.settled").toLowerCase()} · {stats.pending} {t("bet.pending_count").toLowerCase()}
                </p>
              </div>
              {/* Win rate */}
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("bet.win_rate")}</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {pctRaw(stats.winRate, 1)}
                </p>
                <p className="text-xs text-slate-400">
                  {stats.won} {t("bet.won_count").toLowerCase()} / {stats.lost} {t("bet.lost_count").toLowerCase()}
                </p>
              </div>
              {/* ROI */}
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("bet.roi")}</p>
                <p className={`text-2xl font-bold ${profitClass}`}>
                  {signed(stats.roi)}%
                </p>
                <p className="text-xs text-slate-400">
                  {num(stats.totalStaked)} → {num(stats.totalReturned)} {currency}
                </p>
              </div>
              {/* Profit/Loss */}
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("bet.profit_loss")}</p>
                <p className={`text-2xl font-bold ${profitClass}`}>
                  {signed(stats.profit)} {currency}
                </p>
                <p className="text-xs text-slate-400">
                  {t("bet.mean_profit")}: {signed(stats.meanProfit)} {currency}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{t("bet.avg_odds")}: <strong className="text-slate-700 dark:text-slate-200">{num(stats.avgOdds, 2)}</strong></span>
              <span>{t("bet.avg_stake")}: <strong className="text-slate-700 dark:text-slate-200">{num(stats.avgStake)} {currency}</strong></span>
              <span>{t("bet.yield_pct")}: <strong className={profitClass}>{signed(stats.yieldPct)}%</strong></span>
              <span>{t("bet.void_count_label")}: {stats.void}</span>
            </div>

            {/* EV stats — show only if there are bets with myProbability */}
            {stats.evCount > 0 && (
              <>
                <Separator className="my-3 bg-slate-100 dark:bg-slate-700" />
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("bet.avg_ev")}</p>
                    <p className={`text-lg font-bold ${stats.avgEv > 0 ? "text-emerald-600 dark:text-emerald-400" : stats.avgEv < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-600 dark:text-slate-300"}`}>
                      {signed(stats.avgEv)}%
                    </p>
                    <p className="text-xs text-slate-400">{stats.evCount} {lang === "bg" ? "залога с EV" : "bets with EV"}</p>
                  </div>
                </div>
              </>
            )}

            {/* CLV stats — show only if there are bets with closingOdds */}
            {stats.clvCount > 0 && (
              <>
                <Separator className="my-3 bg-slate-100 dark:bg-slate-700" />
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("bet.clv")}</p>
                    <p className={`text-lg font-bold ${stats.avgClv > 0 ? "text-emerald-600 dark:text-emerald-400" : stats.avgClv < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-600 dark:text-slate-300"}`}>
                      {signed(stats.avgClv)}%
                    </p>
                    <p className="text-xs text-slate-400">{stats.clvCount} {lang === "bg" ? "залога" : "bets"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t("bet.positive_clv_rate")}</p>
                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      {pctRaw(stats.positiveClvRate, 0)}
                    </p>
                  </div>
                  <div className="col-span-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{lang === "bg" ? "Описание" : "Description"}</p>
                    <p className="text-xs leading-tight text-slate-400 dark:text-slate-500">
                      {t("bet.clv_desc")}
                    </p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add/Edit bet button + form */}
      <Card className="border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg dark:text-slate-100">
                {isEditing ? t("bet.edit_bet") : t("bet.title")}
              </CardTitle>
              {!isEditing && (
                <CardDescription className="mt-1.5 dark:text-slate-400">
                  {t("bet.subtitle")}
                </CardDescription>
              )}
            </div>
            <div className="flex gap-2">
              {bets.length > 0 && !isEditing && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearAll}
                  className="text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  {t("bet.clear_all")}
                </Button>
              )}
              {!showForm && (
                <Button
                  size="sm"
                  onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(true); }}
                  className="bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  {t("bet.add")}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        {showForm && (
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="bet-date" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.date")}</Label>
                <Input id="bet-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-event" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.event")}</Label>
                <Input id="bet-event" value={form.eventName} onChange={(e) => setForm({ ...form, eventName: e.target.value })} placeholder={lang === "bg" ? "напр. Реал — Барса" : "e.g. Real — Barca"} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-bookmaker" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.bookmaker")}</Label>
                <Input id="bet-bookmaker" value={form.bookmaker} onChange={(e) => setForm({ ...form, bookmaker: e.target.value })} placeholder={lang === "bg" ? "напр. Bet365" : "e.g. Bet365"} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-sport" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.sport")}</Label>
                <select id="bet-sport" value={form.sport} onChange={(e) => setForm({ ...form, sport: e.target.value as Sport })} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  {SPORTS.map((s) => (<option key={s} value={s}>{t(`bet.sport.${s}`)}</option>))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-market" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.market")}</Label>
                <Input id="bet-market" value={form.market} onChange={(e) => setForm({ ...form, market: e.target.value })} placeholder={lang === "bg" ? "напр. 1X2, Over/Under" : "e.g. 1X2, Over/Under"} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-selection" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.selection")}</Label>
                <Input id="bet-selection" value={form.selection} onChange={(e) => setForm({ ...form, selection: e.target.value })} placeholder={lang === "bg" ? "напр. Домакин, Над 2.5" : "e.g. Home, Over 2.5"} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-odds" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.odds")}</Label>
                <Input id="bet-odds" value={form.odds} onChange={(e) => setForm({ ...form, odds: e.target.value })} inputMode="decimal" placeholder="1.90" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-stake" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.stake")}</Label>
                <Input id="bet-stake" value={form.stake} onChange={(e) => setForm({ ...form, stake: e.target.value })} inputMode="decimal" placeholder="10" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-status" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.status")}</Label>
                <select id="bet-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as BetStatus })} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  {STATUSES.map((s) => (<option key={s} value={s}>{t(`bet.status.${s}`)}</option>))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-closing-odds" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.closing_odds")}</Label>
                <Input id="bet-closing-odds" value={form.closingOdds} onChange={(e) => setForm({ ...form, closingOdds: e.target.value })} inputMode="decimal" placeholder={t("bet.closing_odds_placeholder")} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-my-prob" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.my_probability")}</Label>
                <Input id="bet-my-prob" value={form.myProbability} onChange={(e) => setForm({ ...form, myProbability: e.target.value })} inputMode="decimal" placeholder={t("bet.my_probability_placeholder")} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bet-notes" className="text-xs text-slate-500 dark:text-slate-400">{t("bet.notes")}</Label>
                <Input id="bet-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder={lang === "bg" ? "по желание..." : "optional..."} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSubmit} disabled={!form.odds || !form.stake} className="bg-emerald-600 text-white hover:bg-emerald-500">
                {isEditing ? t("bet.update") : t("bet.save")}
              </Button>
              <Button variant="outline" onClick={resetForm} className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {t("bet.cancel")}
              </Button>
            </div>
          </CardContent>
        )}

        {/* Filters */}
        {bets.length > 0 && !showForm && (
          <CardContent className="pb-2">
            <div className="flex flex-wrap gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="h-8 rounded border border-slate-200 bg-white px-2 text-xs dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
              >
                <option value="all">{t("bet.filter_status")}: {t("bet.filter_all")}</option>
                {STATUSES.map((s) => (<option key={s} value={s}>{t("bet.filter_status")}: {t(`bet.status.${s}`)}</option>))}
              </select>
              <select
                value={filterSport}
                onChange={(e) => setFilterSport(e.target.value)}
                className="h-8 rounded border border-slate-200 bg-white px-2 text-xs dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
              >
                <option value="all">{t("bet.filter_sport")}: {t("bet.filter_all")}</option>
                {SPORTS.map((s) => (<option key={s} value={s}>{t("bet.filter_sport")}: {t(`bet.sport.${s}`)}</option>))}
              </select>
              <select
                value={filterBookmaker}
                onChange={(e) => setFilterBookmaker(e.target.value)}
                className="h-8 rounded border border-slate-200 bg-white px-2 text-xs dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
              >
                <option value="all">{t("bet.filter_bookmaker")}: {t("bet.filter_all")}</option>
                {bookmakers.map((bm) => (<option key={bm} value={bm}>{t("bet.filter_bookmaker")}: {bm}</option>))}
              </select>
              {(filterStatus !== "all" || filterSport !== "all" || filterBookmaker !== "all") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setFilterStatus("all"); setFilterSport("all"); setFilterBookmaker("all"); }}
                  className="h-8 px-2 text-xs text-slate-500"
                >
                  ✕ {lang === "bg" ? "Изчисти филтрите" : "Clear filters"}
                </Button>
              )}
            </div>
          </CardContent>
        )}

        {/* Bets list */}
        <CardContent className={showForm ? "pt-0" : ""}>
          {sortedBets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                <Target className="h-8 w-8 text-slate-400 dark:text-slate-500" />
              </div>
              <p className="max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {bets.length === 0 ? t("bet.empty") : (lang === "bg" ? "Няма залози, отговарящи на филтрите." : "No bets match the filters.")}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {sortedBets.map((bet) => {
                const profit = bet.returnedAmount - bet.stake;
                const ev = computeEv(bet);
                const clv = computeClv(bet);
                return (
                  <div key={bet.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                    {/* Date + event */}
                    <div className="min-w-[12rem] flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 dark:text-slate-500">{formatDate(bet.date)}</span>
                        <Badge className={STATUS_COLORS[bet.status]}>{t(`bet.status.${bet.status}`)}</Badge>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                        {bet.eventName || t("history.no_event")}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {bet.bookmaker && <><strong>{bet.bookmaker}</strong> · </>}
                        {t(`bet.sport.${bet.sport}`)} · {bet.market || "—"} · {bet.selection || "—"}
                      </p>
                    </div>
                    {/* Odds + stake */}
                    <div className="text-right">
                      <p className="text-xs text-slate-400">{t("bet.odds")}</p>
                      <p className="font-semibold text-slate-700 dark:text-slate-200">{num(bet.odds, 2)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">{t("bet.stake")}</p>
                      <p className="font-semibold text-slate-700 dark:text-slate-200">{num(bet.stake)} {currency}</p>
                    </div>
                    {/* EV */}
                    {ev !== null && (
                      <div className="text-right">
                        <p className="text-xs text-slate-400">{t("bet.ev_label")}</p>
                        <p className={`text-xs font-semibold ${ev > 0 ? "text-emerald-600 dark:text-emerald-400" : ev < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-400"}`}>
                          {signed(ev)}%
                        </p>
                      </div>
                    )}
                    {/* Returned + profit */}
                    {bet.status !== "pending" && (
                      <div className="text-right">
                        <p className="text-xs text-slate-400">{t("bet.returned")}</p>
                        <p className="font-semibold text-slate-700 dark:text-slate-200">{num(bet.returnedAmount)} {currency}</p>
                        <p className={`text-xs font-medium ${profit > 0 ? "text-emerald-600 dark:text-emerald-400" : profit < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-400"}`}>
                          {signed(profit)} {currency}
                        </p>
                      </div>
                    )}
                    {/* CLV indicator */}
                    {clv !== null && (
                      <div className="text-right">
                        <p className="text-xs text-slate-400">{t("bet.clv")}</p>
                        <p className={`text-xs font-semibold ${clv > 0 ? "text-emerald-600 dark:text-emerald-400" : clv < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-400"}`}>
                          {signed(clv)}%
                        </p>
                        <p className="text-xs text-slate-400">{num(bet.closingOdds!, 2)}</p>
                      </div>
                    )}
                    {/* Status changer */}
                    <select
                      value={bet.status}
                      onChange={(e) => onUpdateStatus(bet.id, e.target.value as BetStatus)}
                      className="h-8 rounded border border-slate-200 bg-white px-2 text-xs dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                      aria-label={t("bet.status")}
                    >
                      {STATUSES.map((s) => (<option key={s} value={s}>{t(`bet.status.${s}`)}</option>))}
                    </select>
                    {/* Edit */}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(bet)}
                      className="h-8 w-8 text-slate-400 hover:text-emerald-600"
                      aria-label={t("bet.edit")}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {/* Delete */}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => { if (window.confirm(t("bet.delete_confirm"))) onDelete(bet.id); }}
                      className="h-8 w-8 text-slate-400 hover:text-rose-600"
                      aria-label={t("bet.delete")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
