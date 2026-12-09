import { useEffect, useState } from 'react'

const STORAGE_KEY = 'fairodds:sheet:client'

interface SheetResponse {
  ok: boolean
  rows: any[]
  generatedAt: string
  readAt: string
  ageMinutes: number
  source: string
  stale: boolean
  cachedAt?: string
  error?: string
}

interface LocalCache {
  payload: SheetResponse
  fetchedAt: number
}

export function useCachedSheet() {
  const [data, setData] = useState<SheetResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasNewUpdate, setHasNewUpdate] = useState(false)

  useEffect(() => {
    let cancelled = false
    let previousPayload: SheetResponse | null = null

    const loadLocal = () => {
      const localRaw = localStorage.getItem(STORAGE_KEY)
      if (!localRaw) return

      try {
        const local: LocalCache = JSON.parse(localRaw)
        previousPayload = local.payload
        if (!cancelled) setData(local.payload)
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    }

    loadLocal()
    setIsLoading(false)

    fetch('/api/sheet')
      .then(res => res.json())
      .then((freshData: SheetResponse) => {
        if (!freshData.ok) throw new Error(freshData.error || 'Грешка при зареждане')

        if (
          previousPayload &&
          JSON.stringify(previousPayload.rows) !== JSON.stringify(freshData.rows)
        ) {
          setHasNewUpdate(true)
        }

        const newLocalCache: LocalCache = {
          payload: freshData,
          fetchedAt: Date.now(),
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newLocalCache))

        if (!cancelled) setData(freshData)
      })
      .catch(() => {
        // При проблем със сървъра запазваме локалните данни.
      })

    return () => {
      cancelled = true
    }
  }, [])

  return {
    data,
    isLoading,
    hasNewUpdate,
    refresh: () => setHasNewUpdate(false),
  }
}
