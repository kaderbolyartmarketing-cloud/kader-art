'use client'

import { useCallback, useEffect, useState } from 'react'

export type AnalyticsResource<T> = {
  data: T | null
  fetching: boolean
  error: string | null
  reload: () => void
}

/**
 * Fetches a JSON resource whenever `url` changes. Pass `null` to pause
 * (for inactive tabs) — previously loaded data is kept so re-activating
 * a tab shows cached data instantly while it refreshes in place.
 */
export function useAnalyticsResource<T>(url: string | null, label = 'data'): AnalyticsResource<T> {
  const [data, setData] = useState<T | null>(null)
  const [fetching, setFetching] = useState(url !== null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    if (!url) return
    let cancelled = false
    setFetching(true)
    setError(null)

    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Couldn't load ${label} (${res.status})`)
        return (await res.json()) as T
      })
      .then((json) => {
        if (cancelled) return
        setData(json)
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : `Couldn't load ${label}`)
      })
      .finally(() => {
        if (!cancelled) setFetching(false)
      })

    return () => {
      cancelled = true
    }
  }, [url, label, attempt])

  return { data, fetching, error, reload }
}
