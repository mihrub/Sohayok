'use client'

import { useCallback, useEffect, useState } from 'react'
import { api } from '@/lib/api'
import type { CallStatus, CallsView } from '@/types/api'

const POLL_MS = 3000

/** Still ringing, so the page keeps asking. */
export const isOpen = (s: CallStatus) => s === 'queued' || s === 'calling'

/** The phone calls of one booking: asks for them, then follows each until it has an answer. */
export function useCalls(bookingId: string, initial: CallsView) {
  const [view, setView] = useState(initial)
  const path = `/bookings/${encodeURIComponent(bookingId)}/calls`
  const waiting = view.calls.some((c) => isOpen(c.status))

  useEffect(() => {
    if (!waiting) return
    let live = true
    const id = window.setInterval(async () => {
      if (document.hidden) return
      try {
        const next = await api.get<CallsView>(path)
        if (live) setView(next)
      } catch {
        // A missed look is harmless: the next one tries again.
      }
    }, POLL_MS)
    return () => {
      live = false
      window.clearInterval(id)
    }
  }, [waiting, path])

  const ask = useCallback(async () => setView(await api.post<CallsView>(path)), [path])
  return { view, waiting, ask, statusOf: (workerId: string) => view.calls.find((c) => c.workerId === workerId)?.status ?? null }
}
