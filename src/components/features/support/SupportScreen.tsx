'use client'

import { useCallback, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowDown, Landmark, PhoneCall, Scale, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { Col, ScreenHeading, dateLabel } from '@/components/features/booking/parts'
import { digits, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { SupportCase, SupportFacts } from '@/types/api'
import { useSupportChat } from './chat'
import { ChatPanel } from './ChatPanel'
import { CaseTracker, type TrackedCase } from './CaseTracker'
import { GrievanceForm, type GrievanceType } from './GrievanceForm'

const CASE_ID = /^[A-Z]{1,4}-\d{1,6}$/

/** The case to ring: `?case=C-1042` or `#C-1042`. It is only ringed if it is one of hers. */
function caseFromUrl(): string | null {
  const q = new URLSearchParams(window.location.search).get('case') ?? decodeURIComponent(window.location.hash.slice(1)).replace(/^case-/, '')
  return CASE_ID.test(q) ? q : null
}
const onHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

/**
 * Help and support: the scripted chat, a complaint form, her cases with a
 * person and a deadline each, and free legal aid. A person is one tap away
 * throughout: the dock keeps "Talk to a person" and the hotline in reach.
 */
export function SupportScreen({ facts, cases: initial }: { facts: SupportFacts; cases: SupportCase[] }) {
  const { t, lang, pick } = useLang()
  const s = t.support
  const [cases, setCases] = useState<TrackedCase[]>(initial)
  const focus = useSyncExternalStore(onHash, caseFromUrl, () => null)
  const [type, setType] = useState<GrievanceType | null>(null)
  const [referral, setReferral] = useState<SupportCase | null>(null)
  const [referring, setReferring] = useState(false)
  const [referralError, setReferralError] = useState<string | null>(null)
  const formHeading = useRef<HTMLHeadingElement>(null)

  /** Opens a case, puts it first in her list, and returns it. Throws when the API says no. */
  const openCase = useCallback(async (kind: GrievanceType, details: string, anonymous = false) => {
    const c = await api.post<SupportCase>('/support/cases', { type: kind, details, anonymous })
    setCases((all) => [{ ...c, fresh: true }, ...all.map((x) => ({ ...x, fresh: false }))])
    return c
  }, [])

  const openForm = useCallback(() => {
    setType('unpaid')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    formHeading.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    formHeading.current?.focus({ preventScroll: true })
  }, [])

  const chat = useSupportChat({ facts, onOpenForm: openForm, openCase })

  const talk = () => {
    chat.human()
    document.getElementById('chat-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const create = async ({ type: kind, details, anonymous }: { type: GrievanceType; details: string; anonymous: boolean }) => {
    let c: SupportCase
    try {
      c = await openCase(kind, details, anonymous)
    } catch (err) {
      return errorText(err, t, lang)
    }
    setType(null)
    toast.success(fill(s.form.sent, { id: digits(c.id, lang) }), {
      description: fill(s.form.sentDetail, { owner: pick(c.owner), date: dateLabel(c.deadline, lang, { year: false }) }),
    })
    requestAnimationFrame(() => {
      const row = document.getElementById(`case-${c.id}`)
      row?.scrollIntoView({ block: 'center' })
      row?.focus({ preventScroll: true })
    })
    return null
  }

  const refer = async () => {
    setReferring(true)
    setReferralError(null)
    try {
      setReferral(await openCase('other', s.legal.details))
    } catch (err) {
      setReferralError(errorText(err, t, lang))
    } finally {
      setReferring(false)
    }
  }

  const focused = cases.find((c) => c.id === focus)

  return (
    <div className="app-screen flex min-h-[calc(100dvh-124px)] flex-col gap-6 lg:min-h-0">
      <ScreenHeading title={s.title} lede={s.lede} />

      {focused ? (
        <section
          aria-labelledby="case-banner"
          className="surface-dark grid gap-2 rounded-2xl bg-green-900 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-green-800),var(--color-green-900)_70%)] p-4 shadow-card"
        >
          {focused.ivrScenario ? (
            <p className="flex items-center gap-1.5 text-[14px] font-semibold text-tin/85 [&:lang(bn)]:text-[15px]">
              <PhoneCall aria-hidden className="size-4 text-marigold" />
              {s.caseBanner.from}
            </p>
          ) : null}
          <h2 id="case-banner" className="text-[1.25rem] leading-snug font-bold text-tin-50">
            {fill(s.caseBanner.title, { id: digits(focused.id, lang) })}
            <span className="block text-[16px] font-semibold text-marigold [&:lang(bn)]:text-[17px]">{pick(focused.type)}</span>
          </h2>
          <p className="tabular text-[15px] leading-snug text-tin/90 [&:lang(bn)]:text-[16px]">
            {fill(s.caseBanner.body, { owner: pick(focused.owner), date: dateLabel(focused.deadline, lang, { year: false }) })}
          </p>
          <a
            href="#cases"
            className="press inline-flex min-h-11 items-center gap-1.5 justify-self-start text-[15px] font-semibold text-tin-50 underline underline-offset-4 [&:lang(bn)]:text-[16px]"
          >
            <ArrowDown aria-hidden className="size-4" />
            {s.caseBanner.see}
          </a>
        </section>
      ) : null}

      <Col>
      <ChatPanel agent={facts.agent} turns={chat.turns} chips={chat.chips} typing={chat.typing} onTap={chat.tap} />

      </Col>

      <Col side>
      <GrievanceForm type={type} onType={setType} onSubmit={create} headingRef={formHeading} />

      <CaseTracker cases={cases} highlight={focus} />

      <section aria-labelledby="legal-title" className="grid gap-3 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card">
        <div className="flex items-start gap-3">
          <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-green-700 text-marigold">
            <Scale className="size-5" />
          </span>
          <div className="grid gap-1">
            <h2 id="legal-title" className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">
              {s.legal.title}
            </h2>
            <p className="text-[15px] leading-relaxed text-ink [&:lang(bn)]:text-[16px]">{s.legal.body}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-tin-300 bg-tin px-3.5 py-3">
          <Landmark aria-hidden className="size-5 shrink-0 text-ink-muted" />
          <div className="grid">
            <span className="text-[15px] font-semibold [&:lang(bn)]:text-[16px]">{s.legal.partner}</span>
            <span className="text-[13.5px] text-ink-muted [&:lang(bn)]:text-[14.5px]">{s.legal.partnerNote}</span>
          </div>
        </div>
        {referral ? (
          <p role="status" className="rounded-xl bg-ok/10 px-3.5 py-3 text-[15px] leading-snug font-semibold text-ok-700 [&:lang(bn)]:text-[16px]">
            {fill(s.legal.sent, { id: digits(referral.id, lang), owner: pick(referral.owner), date: dateLabel(referral.deadline, lang, { year: false }) })}
          </p>
        ) : (
          <>
            {referralError ? (
              <p role="alert" className="text-[15px] leading-snug font-semibold text-alert-700 [&:lang(bn)]:text-[16px]">
                {referralError}
              </p>
            ) : null}
            <Button variant="secondary" disabled={referring} onClick={() => void refer()}>
              {s.legal.ask}
            </Button>
          </>
        )}
      </section>

      </Col>

      {/*
        The dock rests at the screen's foot. Under 768px the global Demo pill
        floats 76–120px above the bottom at the left, so the top row starts
        right of it and the full-width hotline row sits below the pill.
      */}
      <div
        data-action-dock
        className="sticky bottom-0 z-20 -mx-4 mt-auto grid gap-2 border-t border-tin-300 bg-tin pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:-top-[13px] before:h-3 before:bg-[linear-gradient(to_top,var(--color-tin),transparent)] md:-mx-8 lg:mx-0 lg:flex lg:flex-row-reverse lg:items-center lg:justify-start lg:gap-3 lg:pb-4"
      >
        <div className="pr-4 pl-[7.5rem] md:pl-8 lg:p-0">
          <Button className="w-full lg:w-auto lg:min-w-[16rem]" onClick={talk}>
            <UsersRound aria-hidden />
            {chat.joined ? s.dock.joined : s.dock.human}
          </Button>
        </div>
        <div className="px-4 md:px-8 lg:p-0">
          <Button href="/partner/hotline" variant="ghost" className="w-full text-green-700 hover:bg-green-700/8 lg:w-auto">
            <PhoneCall aria-hidden />
            {fill(s.dock.call, { n: t.ivr.number })}
            <span className="font-medium text-ink-muted">· {s.dock.callNote}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
