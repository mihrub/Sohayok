'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { Check, LoaderCircle, Minus, Plus, Send } from 'lucide-react'
import { bodyText, smallText } from '@/components/features/booking/parts'
import { RollingNumber, fill } from '@/components/features/landing/parts'
import { WaitBar } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { useLang } from '@/i18n/LanguageProvider'

const STEP = 500
const START = 1000
const SEND_MS = 900

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  limit: number
  /** Called when she closes the sheet after the request went through. */
  onSent: (amount: number) => void
}

/** The advance: a big amount with − and + in ৳500 steps up to her limit, then send for a person's approval. */
export function AdvanceSheet({ open, onOpenChange, limit, onSent }: Props) {
  const { t, lang, fmt } = useLang()
  const a = t.wallet.sheet
  const [amount, setAmount] = useState(START)
  const [phase, setPhase] = useState<'choose' | 'sending' | 'sent'>('choose')

  useEffect(() => {
    if (phase !== 'sending') return
    const id = window.setTimeout(() => setPhase('sent'), SEND_MS)
    return () => window.clearTimeout(id)
  }, [phase])

  const close = (o: boolean) => {
    if (phase === 'sending') return
    if (!o && phase === 'sent') onSent(amount)
    onOpenChange(o)
  }
  const step = (d: number) => setAmount((n) => Math.min(limit, Math.max(STEP, n + d)))
  const stepper =
    'press inline-flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-green-700 bg-tin-50 text-green-700 hover:bg-green-700/8 disabled:cursor-not-allowed disabled:border-tin-300 disabled:text-ink-muted/60'

  return (
    <Sheet open={open} onOpenChange={close} title={a.title} description={phase === 'sent' ? undefined : fill(a.body, { limit: fmt.taka(limit) })}>
      {phase === 'sent' ? (
        <div className="grid justify-items-center gap-2.5 pt-2 pb-3 text-center">
          <span
            data-reveal
            aria-hidden
            className="badge-pop inline-flex size-16 items-center justify-center rounded-full border-[3px] border-ink bg-sky-700 text-tin-50 shadow-[0_3px_0_var(--color-sky-900)]"
            style={{ '--reveal-delay': '20ms' } as CSSProperties}
          >
            <Check className="size-8" strokeWidth={3} />
          </span>
          <p role="status" className="text-[1.3rem] leading-snug font-bold text-sky-900 [&:lang(bn)]:text-[1.4rem]">
            {a.sent}
          </p>
          <p className="tabular text-[2rem] leading-tight font-bold text-green-700">{fmt.taka(amount)}</p>
          <p className={`${bodyText} max-w-[34ch] text-ink`}>{fill(a.sentBody, { amount: fmt.taka(amount) })}</p>
          <Button size="lg" className="mt-2 w-full" onClick={() => close(false)}>
            {a.close}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 pb-2">
          <div role="group" aria-labelledby="advance-amount" className="grid gap-3 rounded-2xl border border-tin-300 bg-tin p-4">
            <p id="advance-amount" className="text-center text-[15px] font-semibold text-ink-muted [&:lang(bn)]:text-[16px]">
              {a.amount}
            </p>
            <div className="flex items-center justify-between gap-3">
              <button type="button" aria-label={a.less} disabled={phase !== 'choose' || amount <= STEP} onClick={() => step(-STEP)} className={stepper}>
                <Minus aria-hidden className="size-6" strokeWidth={2.6} />
              </button>
              <p aria-live="polite" className="text-[2.6rem] leading-none font-bold text-green-700">
                <RollingNumber text={fmt.taka(amount)} lang={lang} />
              </p>
              <button type="button" aria-label={a.more} disabled={phase !== 'choose' || amount >= limit} onClick={() => step(STEP)} className={stepper}>
                <Plus aria-hidden className="size-6" strokeWidth={2.6} />
              </button>
            </div>
            {/* How much of the limit this uses */}
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-tin-200">
              <div className="h-full origin-left rounded-full bg-green-700 transition-transform duration-200 ease-out" style={{ transform: `scaleX(${amount / limit})` }} />
            </div>
            <p className={`${smallText} tabular text-center text-ink-muted`}>{fill(a.limit, { limit: fmt.taka(limit) })}</p>
          </div>
          <p className={`${smallText} text-ink`}>{t.wallet.help.advance.repay}</p>
          <div className="grid gap-2">
            <Button size="lg" className="w-full" disabled={phase === 'sending'} onClick={() => setPhase('sending')}>
              {phase === 'sending' ? <LoaderCircle aria-hidden className="animate-spin" /> : <Send aria-hidden />}
              {phase === 'sending' ? a.sending : a.send}
            </Button>
            {phase === 'sending' ? <WaitBar ms={SEND_MS} tone="green" /> : null}
          </div>
        </div>
      )}
    </Sheet>
  )
}
