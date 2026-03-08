'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

export function usePolling(fetchFn, interval = 10000) {
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const timerRef = useRef(null)

  const poll = useCallback(async () => {
    try {
      const result = await fetchFn()
      setData(result)
      setError(null)
    } catch (err) {
      setError(err.message || 'Failed to fetch')
    } finally {
      setIsLoading(false)
    }
  }, [fetchFn])

  useEffect(() => {
    poll()
    timerRef.current = setInterval(poll, interval)

    function handleVisibility() {
      if (document.hidden) {
        clearInterval(timerRef.current)
      } else {
        poll()
        timerRef.current = setInterval(poll, interval)
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      clearInterval(timerRef.current)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [poll, interval])

  return { data, isLoading, error }
}
