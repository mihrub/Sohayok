'use client'

import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'

/** Ends the session on the server, then reloads the home page so nothing signed-in stays on screen. */
export function LogoutButton({ className = '', compact = false, everywhere = false }: { className?: string; compact?: boolean; /** Ends the sessions on every other phone and computer too. */ everywhere?: boolean }) {
  const { t } = useLang()
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        if (everywhere) {
          try {
            await api.post('/auth/logout-all')
          } catch {
            // Never look logged out while the other phone still is in.
            toast.error(t.errors.generic)
            setBusy(false)
            return
          }
        } else await api.post('/auth/logout').catch(() => undefined)
        // A full load, not router.push: it drops the client router cache, so no signed-in page can be shown from it.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign('/')
      }}
      className={className}
    >
      <LogOut aria-hidden className={compact ? 'size-[18px]' : 'size-5 shrink-0'} />
      <span className={compact ? 'sr-only' : undefined}>{everywhere ? t.common.nav.logoutAll : t.common.nav.logout}</span>
    </button>
  )
}
