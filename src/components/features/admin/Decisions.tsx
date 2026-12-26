'use client'

import { useState } from 'react'
import { BadgeCheck, Check, Flag, HandCoins, MessageSquareQuote, PhoneCall, X } from 'lucide-react'
import { dateLabel } from '@/components/features/booking/parts'
import { digits, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { dhakaDay } from '@/lib/time'
import type { AdminCallback, AdminFinanceRequest, AdminPayment, AdminReview } from '@/types/api'
import { Count, Empty, Panel, useAction } from './parts'
import { whenLabel } from './queue'

const small = 'text-[14px] leading-snug [&:lang(bn)]:text-[15px]'

/** Reviews the AI held out of a worker's score: a person publishes or removes each one. */
export function ReviewsPanel({ reviews }: { reviews: AdminReview[] }) {
  const { t, lang, pick, fmt } = useLang()
  const r = t.admin.overview.reviews
  const { busy, run } = useAction()
  const decide = (id: string, decision: 'publish' | 'remove') =>
    run(`review:${id}`, () => api.post(`/admin/reviews/${encodeURIComponent(id)}/decision`, { decision }), decision === 'publish' ? r.published : r.removed)

  return (
    <Panel id="reviews-title" title={r.title} icon={<MessageSquareQuote className="text-sky-700" />} aside={<Count n={reviews.length} />}>
      {reviews.length === 0 ? (
        <Empty>{r.none}</Empty>
      ) : (
        <>
          <p className={`${small} border-b border-tin-300 px-4 py-2.5 text-ink-muted md:px-5`}>{r.lede}</p>
          <ul className="divide-y divide-tin-300">
            {reviews.map((x) => (
              <li key={x.id} data-testid="flagged-review-row" className="grid gap-2 px-4 py-3.5 md:px-5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="text-[15px] leading-snug font-bold [&:lang(bn)]:text-[16px]">{pick(x.worker)}</p>
                  <span className={`${small} tabular text-ink-muted`}>
                    {fill(r.stars, { n: fmt.num(x.rating) })} · {dateLabel(x.date, lang, { year: false })}
                  </span>
                </div>
                <blockquote className={`${small} text-ink`}>“{pick(x.text)}”</blockquote>
                {x.reasons.length ? (
                  <ul className="grid gap-1">
                    {x.reasons.map((reason) => (
                      <li key={reason.en} className={`${small} flex items-start gap-2 text-ink-muted`}>
                        <Flag aria-hidden className="mt-0.5 size-4 shrink-0 text-marigold-700" />
                        {pick(reason)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {x.appeal ? (
                  <p className={`${small} rounded-lg border border-tin-300 bg-tin px-3 py-2`}>
                    <span className="font-semibold">{r.appeal}:</span> {x.appeal}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="secondary" disabled={busy !== null} onClick={() => void decide(x.id, 'publish')}>
                    <Check aria-hidden />
                    {r.publish}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy !== null}
                    className="border-alert/40! text-alert-700 hover:bg-alert/8"
                    onClick={() => void decide(x.id, 'remove')}
                  >
                    <X aria-hidden />
                    {r.remove}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  )
}

/** Salary advances and interest-free loans waiting for a person. Approving pays it out at once. */
export function RequestsPanel({ requests }: { requests: AdminFinanceRequest[] }) {
  const { t, lang, pick, fmt } = useLang()
  const q = t.admin.overview.requests
  const { busy, run } = useAction()
  const decide = (x: AdminFinanceRequest, decision: 'approve' | 'reject') =>
    run(`finance:${x.id}`, () => api.post(`/admin/finance/${encodeURIComponent(x.id)}/decision`, { decision }), fill(decision === 'approve' ? q.approved : q.declined, { name: pick(x.worker) }))

  return (
    <Panel id="requests-title" title={q.title} icon={<HandCoins className="text-green-700" />} aside={<Count n={requests.length} />}>
      {requests.length === 0 ? (
        <Empty>{q.none}</Empty>
      ) : (
        <ul className="divide-y divide-tin-300">
          {requests.map((x) => (
            <li key={x.id} data-testid="finance-request" className="grid gap-2 px-4 py-3.5 md:px-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-[15px] leading-snug font-bold [&:lang(bn)]:text-[16px]">{pick(x.worker)}</p>
                <span className="tabular text-[16px] font-bold [&:lang(bn)]:text-[17px]">{fmt.taka(x.amount)}</span>
              </div>
              <p className={`${small} tabular text-ink-muted`}>
                {q.kinds[x.kind]} · {fill(q.meta, { score: fmt.num(x.trustScore), date: dateLabel(dhakaDay(x.createdAt), lang, { year: false }) })}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="secondary" disabled={busy !== null} onClick={() => void decide(x, 'approve')}>
                  <Check aria-hidden />
                  {q.approve}
                </Button>
                <Button variant="ghost" disabled={busy !== null} className="border-ink/25! bg-tin-50 hover:bg-tin-200" onClick={() => void decide(x, 'reject')}>
                  {q.decline}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/** People who asked the public site for a call. The number is a tap-to-call link; once called, a person marks it done. */
export function CallbacksPanel({ callbacks }: { callbacks: AdminCallback[] }) {
  const { t, lang } = useLang()
  const c = t.admin.overview.callbacks
  const { busy, run } = useAction()
  const done = (x: AdminCallback) =>
    run(`callback:${x.id}`, () => api.post(`/admin/callbacks/${encodeURIComponent(x.id)}/done`), fill(c.marked, { phone: digits(x.phone, lang) }))

  return (
    <Panel id="callbacks-title" title={c.title} icon={<PhoneCall className="text-green-700" />} aside={<Count n={callbacks.length} />}>
      {callbacks.length === 0 ? (
        <Empty>{c.none}</Empty>
      ) : (
        <ul className="divide-y divide-tin-300">
          {callbacks.map((x) => (
            <li key={x.id} data-testid="callback-request" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5 md:px-5">
              <div className="grid min-w-0 gap-0.5">
                <a href={`tel:${x.phone}`} className="tabular text-[16px] font-bold text-green-700 underline-offset-4 hover:underline [&:lang(bn)]:text-[17px]">
                  {digits(x.phone, lang)}
                </a>
                <p className={`${small} tabular text-ink-muted`}>{fill(c.meta, { time: c.times[x.preferredTime], when: whenLabel(x.createdAt, lang) })}</p>
              </div>
              <Button variant="secondary" disabled={busy !== null} onClick={() => void done(x)}>
                <Check aria-hidden />
                {c.done}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/** Money that came outside a gateway. A person confirms each payment, with its reference, once it has arrived. */
export function PaymentsPanel({ payments }: { payments: AdminPayment[] }) {
  const { t } = useLang()
  const p = t.admin.overview.payments
  return (
    <Panel id="payments-title" title={p.title} icon={<BadgeCheck className="text-green-700" />} aside={<Count n={payments.length} />}>
      {payments.length === 0 ? (
        <Empty>{p.none}</Empty>
      ) : (
        <>
          <p className={`${small} border-b border-tin-300 px-4 py-2.5 text-ink-muted md:px-5`}>{p.lede}</p>
          <ul className="divide-y divide-tin-300">
            {payments.map((x) => (
              <PaymentRow key={x.id} payment={x} />
            ))}
          </ul>
        </>
      )}
    </Panel>
  )
}

function PaymentRow({ payment: x }: { payment: AdminPayment }) {
  const { t, lang, pick, fmt } = useLang()
  const p = t.admin.overview.payments
  const { busy, run } = useAction()
  const [reference, setReference] = useState('')
  const ok = reference.trim().length >= 4
  return (
    <li data-testid="payment-row" className="grid gap-2 px-4 py-3.5 md:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[15px] leading-snug font-bold [&:lang(bn)]:text-[16px]">{pick(x.household)}</p>
        <span className="tabular text-[16px] font-bold [&:lang(bn)]:text-[17px]">{fmt.taka(x.amount)}</span>
      </div>
      <p className={`${small} tabular text-ink-muted`}>
        {p.kinds[x.kind]}
        {x.contract ? ` · ${x.contract}` : ''} · {whenLabel(x.createdAt, lang)} ·{' '}
        <a href={`tel:${x.phone}`} className="font-bold text-green-700 underline-offset-4 hover:underline">
          {digits(x.phone, lang)}
        </a>
      </p>
      <form
        className="flex flex-wrap items-end gap-2 pt-1"
        onSubmit={(e) => {
          e.preventDefault()
          if (ok) void run(`payment:${x.id}`, () => api.post(`/admin/payments/${encodeURIComponent(x.id)}/confirm`, { reference: reference.trim() }), fill(p.confirmed, { amount: fmt.taka(x.amount) }))
        }}
      >
        <label className="grid min-w-0 flex-1 basis-48 gap-1">
          <span className={`${small} font-semibold`}>{p.reference}</span>
          <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={60} autoComplete="off" className={inputClass} />
        </label>
        <Button type="submit" variant="secondary" disabled={!ok || busy !== null}>
          <Check aria-hidden />
          {p.confirm}
        </Button>
      </form>
    </li>
  )
}
