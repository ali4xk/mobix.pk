import { useEffect, useState } from 'react'
import api from './api'

export default function useListings(query) {
  const [data, setData] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (query == null) return
    const controller = new AbortController()
    const { signal } = controller
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/listings?' + query, { signal })
        if (!Array.isArray(res.data.listings)) throw new Error()
        if (!signal.aborted) setData({ query, ...res.data })
      } catch (err) {
        if (!signal.aborted) setData({ query, error: err.response?.data?.error || 'Could not load listings. Check your connection and try again.' })
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, attempt])

  return {
    listings: [], ...data, loading: data?.query !== query,
    retry() {
      setData(null)
      setAttempt(n => n + 1)
    },
  }
}
