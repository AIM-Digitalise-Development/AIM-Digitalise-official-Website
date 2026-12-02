import { useState, useEffect } from 'react'
import client from '../api/client'

/**
 * Debounced live availability check for school_short_name (GitHub repo-style).
 * Returns { status: 'idle' | 'checking' | 'available' | 'taken' | 'invalid', message: string }
 */
export function useShortNameAvailability(shortName) {
  const [result, setResult] = useState({ status: 'idle', message: '' })

  useEffect(() => {
    const trimmed = (shortName || '').trim().toLowerCase()
    if (!trimmed) {
      setResult({ status: 'idle', message: '' })
      return
    }

    if (!/^[a-z0-9_-]{1,50}$/.test(trimmed)) {
      setResult({ status: 'invalid', message: 'Use lowercase letters, numbers, _ or - only' })
      return
    }

    let cancelled = false
    setResult({ status: 'checking', message: 'Checking availability...' })

    const timer = setTimeout(async () => {
      try {
        const res = await client.get('/public/check-short-name', {
          params: { short_name: trimmed },
        })
        if (cancelled) return
        if (res.data?.available) {
          setResult({ status: 'available', message: `${trimmed} is available` })
        } else {
          setResult({
            status: res.data?.reason === 'invalid' ? 'invalid' : 'taken',
            message: res.data?.message || `${trimmed} is already taken`,
          })
        }
      } catch {
        if (!cancelled) {
          setResult({ status: 'idle', message: '' })
        }
      }
    }, 350)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [shortName])

  return result
}

