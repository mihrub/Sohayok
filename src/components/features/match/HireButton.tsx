'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button, type ButtonVariant } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { ContractView } from '@/types/api'

type Props = { bookingId: string; workerId: string; children: ReactNode; size?: 'md' | 'lg'; variant?: ButtonVariant; className?: string; 'aria-label'?: string }

/** Drafts the contract for this helper (asking twice returns the same draft), then opens it. */
export function HireButton({ bookingId, workerId, children, ...button }: Props) {
  const router = useRouter()
  const { t, lang } = useLang()
  const [busy, setBusy] = useState(false)
  return (
    <Button
      {...button}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const c = await api.post<ContractView>(`/bookings/${encodeURIComponent(bookingId)}/contracts`, { workerId })
          router.push(`/app/contract/${encodeURIComponent(c.key)}`)
        } catch (err) {
          toast.error(errorText(err, t, lang))
          setBusy(false)
        }
      }}
    >
      {children}
    </Button>
  )
}
