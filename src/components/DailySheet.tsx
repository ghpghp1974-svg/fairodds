import { useEffect, useMemo, useState } from "react";
import { RefreshCw, AlertTriangle, CalendarDays } from "lucide-react";

interface MatchRow {
  id: number | string;
  league: string;
  home: string;
  away: string;
  kickoff_utc: string;
  fair_odds: { home: number; draw: number; away: number };
  fair_probabilities: { home: number; draw: number; away: number };
  status: string;
  readAt?: string;
}

interface SheetResponse {
  ok: boolean;
  rows: MatchRow[];
  generatedAt?: string;
  readAt?: string;
  ageMinutes?: number;
  source?: string;
  stale?: boolean;
  error?: string;
}

const statusStyles: Record<string, string> = {
  actionable: "bg-emerald-100 text-emerald-800",
  monitor: "bg-yellow-100 text-yellow-800",
  unconfirmed: "bg-gray-100 text-gray-700",
  expired: "bg-gray-200 text-gray-500 line-through",
  none: "bg-gray-50 text-gray-500",
};

function formatLocalTime(value: string) {
  return new Date(value).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" });
}

function formatAge(minutes?: number) {
  if (minutes === undefined) return "—";
  if (minutes < 10) return "live";
  const hours = Math.floor(minutes / 60);
  return hours ? `преди ${hours} ч ${minutes % 60} м` : `преди ${minutes} м`;
}

export function DailySheet() {
  const [data, setData] = useState<SheetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [onlyActionable, setOnlyActionable] = useState(false);
  const [showExpired, setShowExpired] = useState(false);
  const [maxHours, setMaxHours] = useState<number | null>(null);
  const [league, setLeague] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/sheet");
      const payload = (await response.json()) as SheetResponse;
      if (!response.ok || !payload.ok) throw new Error(payload.error || "API грешка");
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Дневният лист не може да се зареди.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const leagues = useMemo(
    () => [...new Set((data?.rows || []).map((row) => row.league))].sort(),
    [data],
  );

  const rows = useMemo(() => {
    const query = search.toLowerCase().trim();
    return (data?.rows || []).filter((row) => {
      const text = `${row.league} ${row.home} ${row.away}`.toLowerCase();
      if (query && !text.includes(query)) return false;
      if (onlyActionable && row.status !== "actionable") return false;
      if (!showExpired && row.status === "expired") return false;
      if (league && row.league !== league) return false;
      if (maxHours !== null) {
        const hours = (new Date(row.kickoff_utc).getTime() - Date.now()) / 3_600_000;
        if (hours > maxHours || hours < 0) return false;
      }
      return true;
    });
  }, [data, search, onlyActionable, showExpired, maxHours, league]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-emerald-600" />
            <h2 className="text-2xl font-bold">Мачове днес</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">Fair (no-vig) коефициенти от TipsAudit.</p>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-500">
          {data && <span>Обновено: {formatAge(data.ageMinutes)}</span>}
          <button onClick={() => void load()} disabled={loading} className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Обнови
          </button>
        </div>
      </div>

      {data?.stale && (
        <div className="flex items-center gap-2 rounded-lg border-l-4 border-yellow-400 bg-yellow-50 p-3 text-sm text-yellow-800">
          <AlertTriangle className="h-4 w-4" /> Използват се по-стари данни, защото източникът временно не отговаря.
        </div>
      )}

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Търси отбор или лига..." className="rounded-md border border-slate-300 px-3 py-2 text-sm" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyActionable} onChange={(event) => setOnlyActionable(event.target.checked)} /> Само actionable</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showExpired} onChange={(event) => setShowExpired(event.target.checked)} /> Покажи изтеклите</label>
        <select value={maxHours ?? ""} onChange={(event) => setMaxHours(event.target.value ? Number(event.target.value) : null)} className="rounded-md border border-slate-300 px-3 py-2 text-sm">
          <option value="">Всички часове</option><option value="6">До 6 часа</option><option value="24">До 24 часа</option>
        </select>
        <select value={league} onChange={(event) => setLeague(event.target.value)} className="rounded-md border border-slate-300 px-3 py-2 text-sm">
          <option value="">Всички лиги</option>{leagues.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading && !data ? <div className="p-10 text-center text-slate-500">Зареждане на дневния лист...</div> : rows.length === 0 ? <div className="p-10 text-center text-slate-500">Няма мачове по избраните филтри.</div> : (
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-slate-50"><tr>{["Лига / Мач", "Fair 1X2", "Implied %", "Статус", "Възраст", "Действие"].map((title) => <th key={title} className="px-4 py-3 text-left font-medium text-slate-500">{title}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="font-medium text-slate-900">{row.home} – {row.away}</div><div className="text-xs text-slate-500">{row.league} · {formatLocalTime(row.kickoff_utc)}</div></td>
                <td className="px-4 py-3 font-mono">{row.fair_odds.home.toFixed(2)} · {row.fair_odds.draw.toFixed(2)} · {row.fair_odds.away.toFixed(2)}</td>
                <td className="px-4 py-3 font-mono">{(row.fair_probabilities.home * 100).toFixed(1)}% · {(row.fair_probabilities.draw * 100).toFixed(1)}% · {(row.fair_probabilities.away * 100).toFixed(1)}%</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyles[row.status] || statusStyles.none}`}>{row.status}</span></td>
                <td className="px-4 py-3 text-slate-500">{formatAge(data?.ageMinutes)}</td>
                <td className="px-4 py-3"><button onClick={() => { const params = new URLSearchParams({ h: row.home, a: row.away, oh: String(row.fair_odds.home), od: String(row.fair_odds.draw), oa: String(row.fair_odds.away) }); window.location.href = `calc.html?${params.toString()}`; }} className="rounded-md bg-emerald-50 px-3 py-1 font-medium text-emerald-700 hover:bg-emerald-100">В калкулатора</button></td>
              </tr>)}
            </tbody>
          </table>
        )}
        <div className="border-t bg-slate-50 px-4 py-3 text-xs text-slate-500">fair (no-vig) котировки · <a href="https://tipsaudit.com" target="_blank" rel="noreferrer" className="underline">Data: TipsAudit</a></div>
      </div>
    </section>
  );
}
