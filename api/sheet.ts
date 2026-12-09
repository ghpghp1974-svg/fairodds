type TipsAuditPrediction = {
  id: number | string;
  league: string;
  home: string;
  away: string;
  kickoff_utc: string;
  fair_odds?: { home: number; draw: number; away: number };
  fair_probabilities?: { home: number; draw: number; away: number };
  fair_read_at?: string;
  status?: string;
};

type TipsAuditResponse = {
  source?: string;
  generated_at: string;
  predictions?: TipsAuditPrediction[];
};

type Cached = { payload: TipsAuditResponse; fetchedAt: number; etag: string };

const TIPSAUDIT_URL = "https://tipsaudit.com/api/v1/predictions";
const CACHE_TTL_MS = 10 * 60 * 1000;
let memoryCache: Cached | null = null;

function normalize(payload: TipsAuditResponse) {
  return (payload.predictions || [])
    .filter((prediction) => {
      const probabilities = prediction.fair_probabilities;
      const odds = prediction.fair_odds;
      if (!probabilities || !odds) return false;
      const sum = probabilities.home + probabilities.draw + probabilities.away;
      return sum >= 0.99 && sum <= 1.01;
    })
    .map((prediction) => ({
      id: prediction.id,
      league: prediction.league,
      home: prediction.home,
      away: prediction.away,
      kickoff_utc: prediction.kickoff_utc,
      fair_odds: prediction.fair_odds!,
      fair_probabilities: prediction.fair_probabilities!,
      status: prediction.status || "unconfirmed",
      readAt: prediction.fair_read_at || payload.generated_at,
    }));
}

export default async function handler(request: any, response: any) {
  if (request.method !== "GET") {
    response.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  const now = Date.now();
  if (memoryCache && now - memoryCache.fetchedAt < CACHE_TTL_MS) {
    const rows = normalize(memoryCache.payload);
    response.status(200).json({
      ok: true,
      rows,
      generatedAt: memoryCache.payload.generated_at,
      readAt: memoryCache.payload.generated_at,
      ageMinutes: Math.max(0, Math.floor((now - new Date(memoryCache.payload.generated_at).getTime()) / 60000)),
      source: memoryCache.payload.source || "TipsAudit",
      stale: false,
    });
    return;
  }

  try {
    const upstream = await fetch(TIPSAUDIT_URL, { headers: { Accept: "application/json" } });
    if (!upstream.ok) throw new Error(`TipsAudit returned ${upstream.status}`);
    const payload = (await upstream.json()) as TipsAuditResponse;
    memoryCache = { payload, fetchedAt: now, etag: upstream.headers.get("etag") || "" };
    const rows = normalize(payload);
    response.status(200).json({
      ok: true,
      rows,
      generatedAt: payload.generated_at,
      readAt: payload.generated_at,
      ageMinutes: Math.max(0, Math.floor((now - new Date(payload.generated_at).getTime()) / 60000)),
      source: payload.source || "TipsAudit",
      stale: false,
    });
  } catch (error) {
    if (memoryCache) {
      const rows = normalize(memoryCache.payload);
      response.status(200).json({
        ok: true,
        rows,
        generatedAt: memoryCache.payload.generated_at,
        readAt: memoryCache.payload.generated_at,
        ageMinutes: Math.max(0, Math.floor((now - new Date(memoryCache.payload.generated_at).getTime()) / 60000)),
        source: memoryCache.payload.source || "TipsAudit",
        stale: true,
      });
      return;
    }
    response.status(503).json({ ok: false, error: "Няма налични данни от TipsAudit в момента." });
  }
}
