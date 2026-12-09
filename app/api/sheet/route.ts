import { NextResponse } from 'next/server'
import { kv } from '@vercel/kv'

const TIPSAUDIT_URL = 'https://tipsaudit.com/api/v1/predictions'
const CACHE_KEY = 'fairodds:sheet:v1'
const CACHE_TTL = 600 // 10 минути
const STALE_ACCEPT_WINDOW = 120 // 2 часа за маркиране на забавен лист

// Типове
interface RawPrediction {
  id: number
  league: string
  home: string
  away: string
  kickoff_utc: string
  fair_odds?: { home: number; draw: number; away: number }
  fair_probabilities?: { home: number; draw: number; away: number }
  fair_source: string
  fair_read_at: string
  status: 'actionable' | 'monitor' | 'expired' | 'unconfirmed' | 'none'
  value: number | null
  detected: number | null
}

interface TipsAuditResponse {
  source: string
  generated_at: string
  methodology_version: string
  count: number
  counts_by_status: Record<string, number>
  predictions: RawPrediction[]
}

interface CachedData {
  payload: TipsAuditResponse
  etag: string
  fetchedAt: number
}

interface MatchRow {
  id: number
  league: string
  home: string
  away: string
  kickoff_utc: string
  fair_odds: { home: number; draw: number; away: number }
  fair_probabilities: { home: number; draw: number; away: number }
  fair_source: string
  readAt: string
  status: string
  source: 'TipsAudit'
}

// Нормализираща функция - точно по готовата логика от auto.ts
function normalizeSheet(payload: TipsAuditResponse): MatchRow[] {
  return payload.predictions
    .filter(p => {
      // Отхвърля записи без пълни данни
      if (!p.fair_odds || !p.fair_probabilities) return false
      const { home, draw, away } = p.fair_probabilities
      const sum = home + draw + away
      // Отхвърля суми извън допустимия диапазон 0.99-1.01
      if (sum < 0.99 || sum > 1.01) return false
      // Отхвърля записи без полето draw
      if (draw === undefined || draw === null) return false
      return true
    })
    .map(p => ({
      id: p.id,
      league: p.league,
      home: p.home,
      away: p.away,
      kickoff_utc: p.kickoff_utc,
      fair_odds: p.fair_odds!,
      fair_probabilities: p.fair_probabilities!,
      fair_source: p.fair_source,
      readAt: p.fair_read_at,
      status: p.status,
      source: 'TipsAudit' as const
    }))
}

// Помощна функция за изчисляване на минути до сега
function getAgeMinutes(timestampIso: string): number {
  return Math.floor((Date.now() - new Date(timestampIso).getTime()) / 60_000)
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams
  const filterLeague = searchParams.get('league')
  const filterStatus = searchParams.get('status')

  let cached: CachedData | null = null
  try {
    cached = await kv.get<CachedData>(CACHE_KEY)
  } catch (kvErr) {
    // Ако KV е недостъпен, продължаваме с опит за заявка към източника
  }

  // Правим заявка към TipsAudit с ETag поддръжка
  const headers = new Headers()
  headers.set('Accept', 'application/json')
  if (cached?.etag) {
    headers.set('If-None-Match', cached.etag)
  }

  let freshResponse: Response | null = null
  let useStaleCache = false
  try {
    freshResponse = await fetch(TIPSAUDIT_URL, { headers, next: { revalidate: CACHE_TTL } })

    if (freshResponse.status === 304) {
      // Данните не са променени, използваме кеша и не обновяваме TTL напълно (добавяме малко jitter + 2 мин)
      if (cached) {
        await kv.set(CACHE_KEY, cached, { ex: CACHE_TTL + 120 })
      }
    } else if (freshResponse.ok) {
      const newPayload: TipsAuditResponse = await freshResponse.json()
      const newEtag = freshResponse.headers.get('ETag') || ''
      cached = {
        payload: newPayload,
        etag: newEtag,
        fetchedAt: Date.now()
      }
      await kv.set(CACHE_KEY, cached, { ex: CACHE_TTL })
    } else {
      // При грешка от източника използваме стария кеш
      useStaleCache = true
    }
  } catch (fetchErr) {
    // При мрежова грешка използваме стария кеш
    useStaleCache = true
  }

  // Ако нямаме нито кеш, нито нови данни - връщаме грешка
  if (!cached) {
    return NextResponse.json({
      ok: false,
      error: 'Няма налични данни за днешния лист'
    }, { status: 503 })
  }

  let rows = normalizeSheet(cached.payload)

  // Прилагаме филтри от заявката
  if (filterLeague) {
    rows = rows.filter(r => r.league === filterLeague)
  }
  if (filterStatus) {
    rows = rows.filter(r => r.status === filterStatus)
  }

  const readAt = cached.payload.generated_at
  const ageMinutes = getAgeMinutes(readAt)

  return NextResponse.json({
    ok: true,
    rows,
    generatedAt: cached.payload.generated_at,
    readAt,
    ageMinutes,
    source: cached.payload.source,
    stale: useStaleCache || ageMinutes > STALE_ACCEPT_WINDOW
  }, {
    status: useStaleCache ? 200 : 200
  })
}
