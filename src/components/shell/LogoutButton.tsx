'use client'

import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'

/** Ends the session on the server, then reloads the home page so nothing signed-in stays on screen. */
export function LogoutButton({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useLang()
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        await api.post('/auth/logout').catch(() => undefined)
        // A full load, not router.push: it drops the client router cache, so no signed-in page can be shown from it.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign('/')
      }}
      className={className}
    >
      <LogOut aria-hidden className={compact ? 'size-[18px]' : 'size-5 shrink-0'} />
      <span className={compact ? 'sr-only' : undefined}>{t.common.nav.logout}</span>
    </button>
  )
}
