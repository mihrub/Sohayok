'use client'

import { Check, CreditCard, LoaderCircle, ShieldCheck } from 'lucide-react'
import { fill } from '@/components/features/landing/parts'
import { WaitBar } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { useLang } from '@/i18n/LanguageProvider'
import { smallText } from '@/components/features/booking/parts'

export type PayMethod = 'bkash' | 'nagad' | 'card'
export const PAY_METHODS: PayMethod[] = ['bkash', 'nagad', 'card']
export const PAY_MS = 1200

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  amount: number
  workerName: string
  /** Replaces the subscription line under the title (the salary uses the same sheet). */
  description?: string
  method: PayMethod | null
  onMethod: (m: PayMethod) => void
  paying: boolean
  /** Why the last try failed, already in the reader's language. */
  error?: string | null
  onPay: () => void
  /** Demo checkout. Off: our team takes the payment, and a person confirms it. */
  sandbox: boolean
  /** What happens after the tap, when there is no sandbox. */
  manualNote?: string
  manualAction?: string
}

/** Text wordmarks in each wallet's own colour, painted from our tokens (no logo images). */
export function Wordmark({ method }: { method: PayMethod }) {
  const { t } = useLang()
  if (method === 'bkash') {
    return (
      <span className="inline-flex h-9 w-[84px] shrink-0 items-center justify-center rounded-lg bg-pink-700 text-[19px] font-bold tracking-[-0.01em] text-tin-50 italic" lang="en">
        bKash
      </span>
    )
  }
  if (method === 'nagad') {
    return (
      <span className="inline-flex h-9 w-[84px] shrink-0 items-center justify-center rounded-lg bg-marigold-600 text-[19px] font-bold tracking-[-0.01em] text-ink" lang="en">
        Nagad
      </span>
    )
  }
  return (
    <span className="inline-flex h-9 w-[84px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-green-900 text-[16px] font-bold text-tin-50">
      <CreditCard aria-hidden className="size-[18px] text-marigold" />
      {t.contract.pay.card}
    </span>
  )
}

/** Choose how to pay. In the demo it is a sandbox and no real money moves. */
export function PaymentSheet({ open, onOpenChange, amount, workerName, description, method, onMethod, paying, error, onPay, sandbox, manualNote, manualAction }: Props) {
  const { t, fmt } = useLang()
  const p = t.contract.pay
  const total = fmt.taka(amount)
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => (paying ? undefined : onOpenChange(o))}
      title={fill(p.sheetTitle, { amount: total })}
      description={description ?? fill(p.sheetBody, { name: workerName })}
    >
      <div className="grid gap-4 pb-2">
        {/* Sandbox ribbon: hazard stripes either side of the label */}
        {sandbox ? (
        <div className="relative -mx-5 overflow-hidden border-y border-ink/20 bg-marigold/16">
          <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(135deg,var(--color-ink)_0_8px,var(--color-marigold)_8px_16px)]" />
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-[repeating-linear-gradient(135deg,var(--color-ink)_0_8px,var(--color-marigold)_8px_16px)]" />
          <p className="flex items-center justify-center gap-2.5 px-5 py-3.5">
            <span lang="en" className="rounded-md bg-ink px-2 py-0.5 text-[13px] leading-5 font-bold tracking-[0.14em] text-marigold">
              {p.sandbox}
            </span>
            <span className={`${smallText} font-semibold text-ink`}>{p.sandboxNote}</span>
          </p>
        </div>
        ) : (
          <p className={`${smallText} text-ink`}>{manualNote ?? p.manualNote}</p>
        )}

        <fieldset disabled={paying} className="grid gap-2">
          <legend className="mb-2 text-[15px] font-semibold text-ink [&:lang(bn)]:text-[16px]">{p.methodsLabel}</legend>
          {PAY_METHODS.filter((m) => sandbox || m !== 'card').map((m) => {
            const on = method === m
            return (
              <label
                key={m}
                className={`press relative flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2.5 has-[:disabled]:cursor-not-allowed has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                  on ? 'border-green-700 bg-green-700/6' : 'border-tin-300 bg-tin-50 hover:border-green-700/50'
                }`}
              >
                <input type="radio" name="pay-method" value={m} checked={on} onChange={() => onMethod(m)} className="absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-2xl outline-none disabled:cursor-not-allowed" />
                <Wordmark method={m} />
                <span className="flex-1 text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">{p.methods[m]}</span>
                <span
                  aria-hidden
                  className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150 ease-out ${
                    on ? 'border-green-700 bg-green-700 text-tin-50' : 'border-ink-muted/50 bg-tin-50'
                  }`}
                >
                  {on ? <Check className="size-4" strokeWidth={3} /> : null}
                </span>
              </label>
            )
          })}
        </fieldset>

        <div className="grid gap-2">
          {error ? (
            <p role="alert" className={`${smallText} font-semibold text-alert-700`}>
              {error}
            </p>
          ) : null}
          <Button size="lg" className="w-full" disabled={!method || paying} onClick={onPay}>
            {paying ? <LoaderCircle aria-hidden className="animate-spin" /> : <ShieldCheck aria-hidden />}
            {paying ? p.paying : sandbox ? fill(p.pay, { amount: total }) : (manualAction ?? p.request)}
          </Button>
          {paying ? <WaitBar ms={PAY_MS} tone="green" /> : null}
        </div>
      </div>
    </Sheet>
  )
}
