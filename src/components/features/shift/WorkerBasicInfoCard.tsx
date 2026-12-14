'use client'

import Link from 'next/link'
import { CircleCheck, Clock, IdCard, MapPin, Phone, PhoneCall, ShieldCheck, Wallet } from 'lucide-react'
import { SectionTitle } from '@/components/features/booking/parts'
import { clock, digits, fill } from '@/components/features/landing/parts'
import { Panel, smallText } from '@/components/features/verify/parts'
import { useLang } from '@/i18n/LanguageProvider'
import type { WorkerMe } from '@/types/api'

const CHANNELS = { bkash: 'bKash', nagad: 'Nagad', dbbl: 'DBBL' } as const

/**
 * The worker's own details on `/partner`: what households see (name, worker ID,
 * area) and what only she sees, masked (phone, emergency contact, payout account).
 */
export function WorkerBasicInfoCard({ me }: { me: WorkerMe }) {
  const { t, lang, pick } = useLang()
  const info = t.shift.workerInfo
  const contact = me.private.emergencyContact
  const payout = me.private.payout
  const idState = me.verification.nid ? 'done' : me.status === 'PENDING_VERIFICATION' ? 'pending' : 'missing'

  const rows = [
    { icon: Phone, label: info.phone, value: digits(me.phoneMasked, lang), extra: null, ok: false },
    {
      icon: ShieldCheck,
      label: info.id,
      value: idState === 'done' ? info.idDone : idState === 'pending' ? info.idPending : info.idMissing,
      extra: null,
      ok: idState === 'done',
    },
    {
      icon: PhoneCall,
      label: info.emergencyContact,
      value: contact ? fill(t.shift.sos.contactValue, { name: contact.name, relation: contact.relation }) : info.noContact,
      extra: contact ? digits(contact.phoneMasked, lang) : null,
      ok: false,
    },
    { icon: MapPin, label: info.area, value: pick(me.area), extra: null, ok: false },
    {
      icon: Wallet,
      label: info.payout,
      value: payout ? CHANNELS[payout.channel] : info.noContact,
      extra: payout?.accountMasked ? digits(payout.accountMasked, lang) : null,
      ok: false,
    },
    { icon: Clock, label: info.hours, value: `${clock(me.private.preferredStart, lang)} – ${clock(me.private.preferredEnd, lang)}`, extra: null, ok: false },
  ]

  return (
    <section aria-labelledby="worker-info-title" data-testid="worker-basic-info" className="grid gap-3">
      <SectionTitle id="worker-info-title">{info.title}</SectionTitle>
      <Panel className="grid gap-4">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden
            className="inline-flex size-[64px] shrink-0 items-center justify-center rounded-2xl border-2 border-green-700/25 bg-green-900 text-[22px] font-bold text-marigold shadow-card"
          >
            {me.initials}
          </span>
          <div className="grid min-w-0 gap-1.5">
            <p className="text-[19px] leading-snug font-bold text-ink [&:lang(bn)]:text-[20px]">{pick(me.name)}</p>
            <span className="tabular inline-flex min-h-7 w-fit items-center gap-1.5 rounded-full border border-green-700/25 bg-green-700/8 px-2.5 text-[13px] font-bold text-green-700 [&:lang(bn)]:text-[14px]">
              <IdCard aria-hidden className="size-3.5 shrink-0" />
              {info.workerId}: {pick(me.plateId)}
            </span>
          </div>
        </div>
        <dl className="grid gap-2.5 border-t border-tin-200 pt-3.5 sm:grid-cols-2">
          {rows.map(({ icon: Icon, label, value, extra, ok }) => (
            <div key={label} className="flex items-start gap-2.5 rounded-xl border border-tin-200 bg-tin/45 px-3.5 py-2.5">
              <Icon aria-hidden className="mt-0.5 size-[18px] shrink-0 text-green-700" />
              <div className="grid min-w-0 flex-1 gap-0.5">
                <dt className={`${smallText} text-ink-muted`}>{label}</dt>
                <dd className="tabular text-[15.5px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[16.5px]">
                  {value}
                  {extra ? <span className="mt-0.5 block font-medium text-ink-muted">{extra}</span> : null}
                </dd>
              </div>
              {ok ? <CircleCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-ok-700" /> : null}
            </div>
          ))}
        </dl>
        {idState === 'missing' ? (
          <Link href="/partner/verify" className={`${smallText} font-semibold text-green-700 underline underline-offset-4`}>
            {info.verify}
          </Link>
        ) : null}
      </Panel>
    </section>
  )
}
