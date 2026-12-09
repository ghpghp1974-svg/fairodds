'use client'
import { useCachedSheet } from '@/hooks/useCachedSheet'
import { useState, useMemo } from 'react'

// Помощна функция за форматиране на възрастта
function formatAgeLabel(ageMinutes: number): string {
  if (ageMinutes < 10) return 'live'
  const h = Math.floor(ageMinutes / 60)
  const m = ageMinutes % 60
  return h > 0 ? `преди ${h} ч ${m} м` : `преди ${m} м`
}

// Помощна функция за локално време от UTC низ
function formatLocalTime(utcIso: string): string {
  return new Date(utcIso).toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' })
}

// Компонент за статус бейдж
const StatusBadge = ({ status }: { status: string }) => {
  const config: Record<string, { className: string; label: string }> = {
    actionable: { className: 'bg-emerald-100 text-emerald-800', label: 'actionable' },
    monitor: { className: 'bg-yellow-100 text-yellow-800', label: 'monitor' },
    unconfirmed: { className: 'bg-gray-100 text-gray-700', label: 'unconfirmed' },
    expired: { className: 'bg-gray-200 text-gray-500 line-through', label: 'expired' },
    none: { className: 'bg-gray-50 text-gray-500', label: 'none' },
  }
  const current = config[status] || config.none
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${current.className}`}>{current.label}</span>
}

export default function DailySheetPage() {
  const { data, isLoading, hasNewUpdate, refresh } = useCachedSheet()
  
  // Състояние на филтрите
  const [searchQ, setSearchQ] = useState('')
  const [onlyActionable, setOnlyActionable] = useState(false)
  const [showExpired, setShowExpired] = useState(false)
  const [maxHoursToKickoff, setMaxHoursToKickoff] = useState<number | null>(null)
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([])

  // Изчисляваме времето до началото на мача в часове
  const getHoursToKickoff = (kickoffUtc: string) => {
    return (new Date(kickoffUtc).getTime() - Date.now()) / (1000 * 60 * 60)
  }

  // Филтрираме редовете
  const filteredRows = useMemo(() => {
    if (!data?.rows) return []
    let rows = [...data.rows]

    // Филтър за търсене по отбор/лига
    const q = searchQ.toLowerCase()
    if (q) rows = rows.filter(r => `${r.league} ${r.home} ${r.away}`.toLowerCase().includes(q))

    // Филтър за статус actionable
    if (onlyActionable) rows = rows.filter(r => r.status === 'actionable')

    // Филтър за изтекли мачове
    if (!showExpired) rows = rows.filter(r => r.status !== 'expired')

    // Филтър за часове до начало
    if (maxHoursToKickoff !== null) {
      rows = rows.filter(r => getHoursToKickoff(r.kickoff_utc) <= maxHoursToKickoff)
    }

    // Филтър за избрани лиги
    if (selectedLeagues.length > 0) {
      rows = rows.filter(r => selectedLeagues.includes(r.league))
    }

    return rows
  }, [data, searchQ, onlyActionable, showExpired, maxHoursToKickoff, selectedLeagues])

  // Извличаме всички уникални лиги за мулти-селект
  const allLeagues = useMemo(() => {
    if (!data?.rows) return []
    return [...new Set(data.rows.map(r => r.league))].sort()
  }, [data])

  // Празни състояния
  if (isLoading) return <div className="p-8 text-center">Зареждане на дневен лист...</div>
  if (!data?.ok) return <div className="p-8 text-center text-red-600">{data?.error}</div>
  if (data.rows.length === 0) return <div className="p-8 text-center">Днешният лист още не е готов. Опитай след 10:00.</div>

  return (
    <div className="container mx-auto p-4 max-w-7xl">
      {/* Индикатор за ново и за забавени данни */}
      <div className="mb-4 flex flex-wrap gap-3 items-center justify-between">
        <h1 className="text-2xl font-bold">Мачове днес</h1>
        <div className="flex items-center gap-3">
          {hasNewUpdate && (
            <button onClick={refresh} className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm animate-pulse">
              ↻ Показване на новите данни
            </button>
          )}
          {data.stale && (
            <div className="p-2 bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800 text-sm">
              ⚠ Данните са от {new Date(data.readAt).toLocaleTimeString('bg-BG')}, източникът е временно недостъпен
            </div>
          )}
          <div className="text-sm text-gray-600">
            Обновено: {formatAgeLabel(data.ageMinutes)}
          </div>
        </div>
      </div>

      {/* Панел с филтри */}
      <div className="mb-6 p-4 bg-white border rounded-lg shadow-sm grid md:grid-cols-5 gap-3">
        <input
          type="text"
          placeholder="Търси отбор или лига..."
          value={searchQ}
          onChange={e => setSearchQ(e.target.value)}
          className="px-3 py-2 border rounded-md text-sm"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyActionable} onChange={e => setOnlyActionable(e.target.checked)} />
          Само actionable
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showExpired} onChange={e => setShowExpired(e.target.checked)} />
          Покажи изтикналите
        </label>
        <select
          className="px-3 py-2 border rounded-md text-sm"
          value={maxHoursToKickoff ?? ''}
          onChange={e => setMaxHoursToKickoff(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Всички часове до начало</option>
          <option value="6">До 6 часа до началото</option>
          <option value="24">До 24 часа до началото</option>
        </select>
        <select
          multiple
          className="px-3 py-2 border rounded-md text-sm"
          value={selectedLeagues}
          onChange={e => setSelectedLeagues([...e.target.selectedOptions].map(o => o.value))}
        >
          {allLeagues.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {/* Таблица с мачове */}
      <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-gray-500 mb-3">Няма мачове по тези филтри</p>
            <button onClick={() => {
              setSearchQ(''); setOnlyActionable(false); setShowExpired(false); setMaxHoursToKickoff(null); setSelectedLeagues([])
            }} className="text-emerald-600 hover:underline">
              Изчисти филтрите
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Лига</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Събитие</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-600">Fair 1X2</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-600">Implied %</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-600">Статус</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-600">Възраст</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredRows.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-500">{r.league}</td>
                    <td className="px-4 py-3">
                      <div>{r.home} - {r.away}</div>
                      <div className="text-xs text-gray-500">{formatLocalTime(r.kickoff_utc)}</div>
                    </td>
                    <td className="px-4 py-3 text-center font-mono">
                      {r.fair_odds.home.toFixed(2)} · {r.fair_odds.draw.toFixed(2)} · {r.fair_odds.away.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-center font-mono">
                      {(r.fair_probabilities.home * 100).toFixed(1)} · {(r.fair_probabilities.draw * 100).toFixed(1)} · {(r.fair_probabilities.away * 100).toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-center"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-center text-gray-600">{formatAgeLabel(data.ageMinutes)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md text-sm font-medium transition-colors"
                        onClick={() => {
                          window.location.href = `/calc?h=${encodeURIComponent(r.home)}&a=${encodeURIComponent(r.away)}&oh=${r.fair_odds.home}&od=${r.fair_odds.draw}&oa=${r.fair_odds.away}`
                        }}
                      >
                        В отборите
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Задължителна атрибуция точно под таблицата */}
        <div className="px-4 py-3 border-t bg-gray-50 text-xs text-gray-600">
          fair (no-vig) котировки. <a href="https://tipsaudit.com" target="_blank" rel="nofollow noopener" className="underline">Data: TipsAudit</a>
        </div>
      </div>
    </div>
  )
}
