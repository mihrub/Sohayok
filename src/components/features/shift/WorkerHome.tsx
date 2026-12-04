'use client'

import Link from 'next/link'
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { Award, Check, ChevronRight, CircleCheck, ClipboardCheck, LifeBuoy, LoaderCircle, MapPin, Mic, PhoneCall, SlidersHorizontal, Wallet } from 'lucide-react'
import { BenefitsLink } from '@/components/features/benefits/BenefitsLink'
import { ActionDock, Col, DEMO_TODAY, SectionTitle, dateLabel, screenRoot, tierLabel } from '@/components/features/booking/parts'
import { clock, fill, possessive } from '@/components/features/landing/parts'
import { Panel, ResultChip, ResultRow, WaitBar, smallText } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { getDemoWorkerId, getWallet, getWorker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import type { CheckPhase } from './CheckInCard'
import { OvertimeBanner } from './OvertimeBanner'
import { SosButton } from './SosButton'
import { ConfirmOutcome, TaskConfirm, type Outcome } from './TaskConfirm'
import { WorkerBasicInfoCard } from './WorkerBasicInfoCard'
import { CHECKIN_TIME, CHECKOUT_TIME, CONTRACT, TODAY } from './today'

const worker = getWorker(getDemoWorkerId())!
const wallet = getWallet(worker.id)

/** Simulated hotline verification wait, then a beat to read the verified tick. */
const VERIFY_MS = 1000
const OK_MS = 700
const RECORD_MS = 1600

type Phase = 'before' | 'working' | 'confirm' | Outcome

type State = {
  phase: Phase
  checkIn: CheckPhase
  checkOut: CheckPhase
  recording: boolean
  overtime: boolean
}

type Action =
  | { type: 'checkInStart' }
  | { type: 'checkInVerified' }
  | { type: 'in' }
  | { type: 'checkOutStart' }
  | { type: 'checkOutVerified' }
  | { type: 'out' }
  | { type: 'green' }
  | { type: 'yellow' }
  | { type: 'record' }
  | { type: 'recorded' }
  | { type: 'overtime' }

const INITIAL: State = { phase: 'before', checkIn: 'idle', checkOut: 'idle', recording: false, overtime: false }

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'checkInStart':
      return s.phase === 'before' && s.checkIn === 'idle' ? { ...s, checkIn: 'busy' } : s
    case 'checkInVerified':
      return s.phase === 'before' && s.checkIn === 'busy' ? { ...s, checkIn: 'ok' } : s
    case 'in':
      return { ...s, phase: 'working' }
    case 'checkOutStart':
      return s.phase === 'working' && s.checkOut === 'idle' ? { ...s, checkOut: 'busy' } : s
    case 'checkOutVerified':
      return s.phase === 'working' && s.checkOut === 'busy' ? { ...s, checkOut: 'ok' } : s
    case 'out':
      return { ...s, phase: 'confirm' }
    case 'green':
      return s.recording ? s : { ...s, phase: 'green' }
    case 'yellow':
      return s.recording ? s : { ...s, phase: 'yellow' }
    case 'record':
      return { ...s, recording: true }
    case 'recorded':
      return { ...s, recording: false, phase: 'voice' }
    case 'overtime':
      return { ...s, overtime: !s.overtime }
  }
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Worker home: today's shift, hotline-verified check in and check out, confirm the work, SOS and the overtime alert. */
export function WorkerHome() {
  const { t, lang, pick, fmt } = useLang()
  const sh = t.shift
  const [s, dispatch] = useReducer(reducer, INITIAL)
  const sectionRef = useRef<HTMLHeadingElement>(null)
  const bannerRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [headerH, setHeaderH] = useState(72)
  const [stuck, setStuck] = useState(false)

  // The SOS band sticks right under the shell header, whatever its height in either language.
  useEffect(() => {
    const header = document.getElementById('content')?.previousElementSibling
    if (!(header instanceof HTMLElement)) return
    const measure = () => setHeaderH(header.offsetHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(header)
    return () => ro.disconnect()
  }, [])
  // Once the band is stuck, a hairline and a soft shadow separate it from the content under it.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: `-${headerH}px 0px 0px 0px` })
    io.observe(el)
    return () => io.disconnect()
  }, [headerH])
  const firstPhase = useRef(true)

  // Simulated hotline verification waits live here, so leaving the screen cancels them.
  useEffect(() => {
    if (s.phase === 'before' && s.checkIn === 'busy') {
      const id = window.setTimeout(() => dispatch({ type: 'checkInVerified' }), VERIFY_MS)
      return () => window.clearTimeout(id)
    }
    if (s.phase === 'before' && s.checkIn === 'ok') {
      const id = window.setTimeout(() => dispatch({ type: 'in' }), OK_MS)
      return () => window.clearTimeout(id)
    }
    if (s.phase === 'working' && s.checkOut === 'busy') {
      const id = window.setTimeout(() => dispatch({ type: 'checkOutVerified' }), VERIFY_MS)
      return () => window.clearTimeout(id)
    }
    if (s.phase === 'working' && s.checkOut === 'ok') {
      const id = window.setTimeout(() => dispatch({ type: 'out' }), OK_MS)
      return () => window.clearTimeout(id)
    }
  }, [s.phase, s.checkIn, s.checkOut])

  useEffect(() => {
    if (!s.recording) return
    const id = window.setTimeout(() => dispatch({ type: 'recorded' }), RECORD_MS)
    return () => window.clearTimeout(id)
  }, [s.recording])

  // Each new stage brings its heading into view and takes focus (not on first load).
  useEffect(() => {
    if (firstPhase.current) {
      firstPhase.current = false
      return
    }
    const el = sectionRef.current
    if (!el) return
    const behavior = reducedMotion() ? 'auto' : 'smooth'
    // The confirmation needs its colour buttons in view; the outcome sits under the shift card, with the SOS above it.
    // Scroll just far enough that the two colour buttons clear the dock.
    if (s.phase === 'confirm') document.getElementById('confirm-choices')?.scrollIntoView({ block: 'end', behavior })
    else window.scrollTo({ top: 0, behavior })
    el.focus({ preventScroll: true })
  }, [s.phase])

  // The banner appears at the top, next to the SOS: bring the top into view.
  useEffect(() => {
    if (s.overtime) window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [s.overtime])

  const checkedIn = s.phase !== 'before'
  const checkedOut = s.phase !== 'before' && s.phase !== 'working'
  const confirmed = s.phase === 'green' || s.phase === 'yellow' || s.phase === 'voice'
  const firstName = pick(worker.name).split(' ')[0]
  const place = fill(sh.card.place, { area: pick(CONTRACT.household.area), of: possessive(pick(CONTRACT.household.name), lang) })
  const status = s.phase === 'before' ? 'before' : s.phase === 'working' ? 'working' : s.phase === 'confirm' ? 'confirm' : s.phase === 'green' ? 'done' : 'issue'

  const dock = (() => {
    const h = sh.checkIn.hotline
    if (s.phase === 'before') {
      const label = s.checkIn === 'idle' ? h.inAction : s.checkIn === 'busy' ? h.inVerifying : h.inOk.replace(/\s*✓$/, '')
      const Icon = s.checkIn === 'idle' ? PhoneCall : s.checkIn === 'busy' ? LoaderCircle : Check
      return (
        <Button
          size="lg"
          className={`w-full ${s.checkIn === 'ok' ? 'border-ok-700! bg-ok-700! text-tin-50! opacity-100!' : ''}`}
          disabled={s.checkIn !== 'idle'}
          onClick={() => dispatch({ type: 'checkInStart' })}
        >
          <Icon aria-hidden className={s.checkIn === 'busy' ? 'animate-spin' : undefined} />
          {label}
        </Button>
      )
    }
    if (s.phase === 'working') {
      const label = s.checkOut === 'idle' ? h.outAction : s.checkOut === 'busy' ? h.outVerifying : h.outOk.replace(/\s*✓$/, '')
      const Icon = s.checkOut === 'idle' ? PhoneCall : s.checkOut === 'busy' ? LoaderCircle : Check
      return (
        <Button
          size="lg"
          className={`w-full ${s.checkOut === 'ok' ? 'border-ok-700! bg-ok-700! text-tin-50! opacity-100!' : ''}`}
          disabled={s.checkOut !== 'idle'}
          onClick={() => dispatch({ type: 'checkOutStart' })}
        >
          <Icon aria-hidden className={s.checkOut === 'busy' ? 'animate-spin' : undefined} />
          {label}
        </Button>
      )
    }
    if (s.phase === 'confirm') {
      return (
        <Button size="lg" variant="secondary" className="w-full" disabled={s.recording} onClick={() => dispatch({ type: 'record' })}>
          {s.recording ? (
            <span aria-hidden className="flex h-5 items-center gap-[3px]">
              {[0, 180, 90, 260].map((d) => (
                <span key={d} className="voice-bar h-5 w-[3px] rounded-full bg-marigold" style={{ animationDelay: `${d}ms` }} />
              ))}
            </span>
          ) : (
            <Mic aria-hidden />
          )}
          {s.recording ? sh.confirm.recording : sh.confirm.voice}
        </Button>
      )
    }
    if (s.phase === 'green') {
      return (
        <Button href="/partner/score" size="lg" className="w-full">
          <Award aria-hidden />
          {sh.done.green.next}
        </Button>
      )
    }
    return (
      <Button href="/support" size="lg" className="w-full">
        <LifeBuoy aria-hidden />
        {sh.done[s.phase].next}
      </Button>
    )
  })()

  return (
    <div className={`${screenRoot} gap-5`}>
      {/* Greeting and the SOS: a band that sticks under the header, so the SOS is one tap away at every scroll position */}
      <div ref={sentinelRef} aria-hidden className="-mb-5 h-0" />
      <div
        data-sos-band
        style={{ top: headerH }}
        className={`sticky z-20 -mx-4 -my-2 flex items-center justify-between gap-3 border-b bg-tin px-4 py-2 md:-mx-8 md:px-8 lg:mx-0 lg:my-0 lg:px-0 lg:py-3 transition-[border-color,box-shadow] duration-200 ease-out ${
          stuck ? 'border-tin-300 shadow-[0_8px_14px_-12px_color-mix(in_srgb,var(--color-ink)_40%,transparent)]' : 'border-transparent'
        }`}
      >
        <div className="grid min-w-0 gap-0.5">
          <h1 className="text-[1.35rem] leading-snug font-bold lg:text-[2.4rem] lg:leading-[1.1] lg:tracking-[-0.03em] [&:lang(bn)]:text-[1.45rem] lg:[&:lang(bn)]:text-[2.3rem] lg:[&:lang(bn)]:tracking-normal">{fill(sh.greeting, { name: firstName })}</h1>
          <p className={`${smallText} text-ink-muted`}>{dateLabel(DEMO_TODAY, lang, { weekday: true, year: false })}</p>
        </div>
        <SosButton />
      </div>

      <Col>
      {s.overtime ? <OvertimeBanner bannerRef={bannerRef} /> : null}

      <ShiftCard status={status} place={place} checkedIn={checkedIn} checkedOut={checkedOut} confirmed={confirmed} />

      {s.phase === 'before' && s.checkIn !== 'idle' ? (
        <Panel className="grid gap-2">
          <div role="status">
            {s.checkIn === 'ok' ? (
              <ResultChip>{sh.checkIn.hotline.inOk}</ResultChip>
            ) : (
              <div className="grid gap-2">
                <p className={`${smallText} font-semibold text-sky-700`}>{sh.checkIn.hotline.inVerifying}</p>
                <WaitBar ms={VERIFY_MS} />
              </div>
            )}
          </div>
        </Panel>
      ) : null}

      {s.phase === 'working' ? (
        <section aria-labelledby="working-title" className="grid scroll-mt-24 gap-4">
          <h2 id="working-title" ref={sectionRef} tabIndex={-1} className="sr-only">
            {sh.working.title}
          </h2>
          <Panel className="grid gap-3">
            <ResultRow
              state="done"
              title={fill(sh.working.checkedIn, { time: clock(CHECKIN_TIME, lang) })}
              chip={sh.checkIn.hotline.inOk}
            >
              <p className={`${smallText} text-ink`}>{fill(sh.working.endsAt, { time: clock(CHECKOUT_TIME, lang) })}</p>
            </ResultRow>
            <div role="status" className="empty:hidden">
              {s.checkOut === 'ok' ? (
                <ResultChip>{sh.checkIn.hotline.outOk}</ResultChip>
              ) : s.checkOut === 'busy' ? (
                <div className="grid gap-2">
                  <p className={`${smallText} font-semibold text-sky-700`}>{sh.checkIn.hotline.outVerifying}</p>
                  <WaitBar ms={VERIFY_MS} />
                </div>
              ) : null}
            </div>
          </Panel>
        </section>
      ) : null}

      {s.phase === 'confirm' ? (
        <TaskConfirm headingRef={sectionRef} disabled={s.recording} onGreen={() => dispatch({ type: 'green' })} onYellow={() => dispatch({ type: 'yellow' })} />
      ) : null}

      {confirmed ? <ConfirmOutcome outcome={s.phase as Outcome} headingRef={sectionRef} /> : null}

      <WorkerBasicInfoCard />

      </Col>

      <Col side>
      <section aria-labelledby="duties-title" className="grid gap-3">
        <SectionTitle id="duties-title">{sh.overview.title}</SectionTitle>
        <Panel className="grid gap-3.5">
          <ul className="grid gap-2">
            {CONTRACT.duties.map((duty) => (
              <li key={duty.en} className="flex items-start gap-2.5 text-[15.5px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[16.5px]">
                <ClipboardCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-green-700" />
                <span>{pick(duty)}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-baseline justify-between gap-2 border-t border-tin-200 pt-3">
            <span className={`${smallText} text-ink-muted`}>{sh.overview.wage}</span>
            <span className="tabular text-[19px] font-bold text-green-700">{fmt.taka(CONTRACT.wage)}</span>
          </div>

          <Link
            href="/partner/hotline"
            className="press flex items-center gap-3 rounded-xl border border-tin-300 bg-tin/55 px-3.5 py-2.5 text-ink no-underline hover:border-green-700/45"
          >
            <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-900 text-marigold">
              <PhoneCall className="size-5" />
            </span>
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-[15.5px] leading-snug font-bold [&:lang(bn)]:text-[16.5px]">{sh.overview.hotlineTitle}</span>
              <span className={`${smallText} text-ink-muted`}>{sh.overview.hotlineSub}</span>
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
          </Link>
        </Panel>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/partner/score"
          className="press grid gap-1.5 rounded-2xl border border-tin-300 bg-tin-50 p-3.5 text-ink no-underline shadow-card hover:border-green-700/50"
        >
          <span className={`${smallText} flex items-center gap-1.5 font-semibold text-ink-muted`}>
            <Award aria-hidden className="size-4 shrink-0 text-green-700" />
            {sh.overview.scoreLabel}
          </span>
          <span className="tabular text-[1.4rem] leading-tight font-bold text-green-700">
            {fmt.num(worker.trustScore)}/{fmt.num(100)}
          </span>
          <span className={`${smallText} truncate font-semibold text-ink-muted`}>{tierLabel(worker, t, pick, fmt.num)}</span>
        </Link>

        <Link
          href="/partner/wallet"
          className="press grid gap-1.5 rounded-2xl border border-tin-300 bg-tin-50 p-3.5 text-ink no-underline shadow-card hover:border-green-700/50"
        >
          <span className={`${smallText} flex items-center gap-1.5 font-semibold text-ink-muted`}>
            <Wallet aria-hidden className="size-4 shrink-0 text-green-700" />
            {sh.overview.walletLabel}
          </span>
          <span className="tabular text-[1.4rem] leading-tight font-bold text-green-700">{fmt.taka(wallet.balance)}</span>
          <span className={`${smallText} truncate font-semibold text-ok-700`}>{sh.overview.noDeduction}</span>
        </Link>
      </div>

      <BenefitsLink />

      <DemoControls on={s.overtime} onToggle={() => dispatch({ type: 'overtime' })} />

      </Col>

      <ActionDock>{dock}</ActionDock>
    </div>
  )
}

type CardProps = {
  status: 'before' | 'working' | 'confirm' | 'done' | 'issue'
  place: string
  checkedIn: boolean
  checkedOut: boolean
  confirmed: boolean
}

/** Today's shift on painted green: the hours, the place, and three steps that fill as the day goes. */
function ShiftCard({ status, place, checkedIn, checkedOut, confirmed }: CardProps) {
  const { t, lang } = useLang()
  const c = t.shift.card
  const chip =
    status === 'done'
      ? 'border-ok bg-ok text-tin-50'
      : status === 'issue' || status === 'confirm'
        ? 'border-marigold bg-marigold text-ink'
        : status === 'working'
          ? 'border-sky/60 bg-sky/20 text-tin-50'
          : 'border-tin/30 bg-tin/10 text-tin/90'
  const steps: { label: string; done: boolean; meta?: string }[] = [
    { label: c.steps.in, done: checkedIn, meta: checkedIn ? clock(CHECKIN_TIME, lang) : undefined },
    { label: c.steps.out, done: checkedOut, meta: checkedOut ? clock(CHECKOUT_TIME, lang) : undefined },
    { label: c.steps.confirm, done: confirmed },
  ]
  const current = steps.findIndex((x) => !x.done)

  return (
    <section
      aria-labelledby="today-title"
      className="surface-dark grid gap-3.5 rounded-2xl bg-green-900 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-green-800),var(--color-green-900)_70%)] p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="today-title" className="text-[15px] font-semibold text-tin/85 [&:lang(bn)]:text-[16px]">
          {c.title}
        </h2>
        <span role="status" className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-[13px] font-bold [&:lang(bn)]:text-[14px] ${chip}`}>
          {c.status[status]}
        </span>
      </div>
      <div className="grid gap-1">
        <p className="tabular text-[1.65rem] leading-tight font-bold text-tin-50">
          {clock(TODAY.start, lang)} – {clock(TODAY.end, lang)}
        </p>
        <p className="flex items-center gap-1.5 text-[16px] leading-snug text-tin/90 [&:lang(bn)]:text-[17px]">
          <MapPin aria-hidden className="size-[18px] shrink-0 text-marigold" />
          {place}
        </p>
      </div>
      <ol aria-label={c.progress} className="grid grid-cols-3 gap-2 border-t border-tin/15 pt-3.5">
        {steps.map((x, i) => (
          <li key={x.label} className="relative grid justify-items-center gap-1 text-center">
            {i > 0 ? (
              <span aria-hidden className={`absolute top-[13px] right-[calc(50%+18px)] h-0.5 w-[calc(100%-28px)] rounded-full ${x.done ? 'bg-marigold' : 'bg-tin/20'}`} />
            ) : null}
            <span
              aria-hidden
              className={`relative inline-flex size-7 items-center justify-center rounded-full border-2 ${
                x.done ? 'border-marigold bg-marigold text-ink' : i === current ? 'border-marigold bg-green-900' : 'border-tin/30 bg-green-900'
              }`}
            >
              {x.done ? <CircleCheck className="size-4" strokeWidth={2.6} /> : null}
            </span>
            <span className={`text-[14px] leading-tight font-semibold [&:lang(bn)]:text-[15px] ${x.done || i === current ? 'text-tin-50' : 'text-tin/75'}`}>
              {x.label}
              <span className="sr-only">{x.done ? ` ✓ ${x.meta ?? ''}` : ''}</span>
            </span>
            {x.meta ? (
              <span aria-hidden className="tabular text-[13px] leading-tight text-tin/80 [&:lang(bn)]:text-[14px]">
                {x.meta}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Presenter-only switches, folded away and labelled as demo controls. */
function DemoControls({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const { t } = useLang()
  const d = t.shift.demo
  return (
    <details className="group rounded-2xl border border-dashed border-ink/25 bg-tin-200/60">
      <summary className="press flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-2xl px-4 text-[15px] font-semibold text-ink-muted [&::-webkit-details-marker]:hidden [&:lang(bn)]:text-[16px]">
        <SlidersHorizontal aria-hidden className="size-[18px]" />
        {d.title}
        <span aria-hidden className="ml-auto text-[18px] transition-transform duration-200 ease-out group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="grid gap-2 px-4 pb-4">
        <Switch on={on} onToggle={onToggle}>
          {d.overtime}
        </Switch>
        <p className={`${smallText} text-ink-muted`}>{d.note}</p>
      </div>
    </details>
  )
}

function Switch({ on, onToggle, children }: { on: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="press flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-tin-300 bg-tin-50 px-3.5 text-left text-[16px] font-semibold text-ink [&:lang(bn)]:text-[17px]"
    >
      {children}
      <span aria-hidden className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ease-out ${on ? 'bg-green-700' : 'bg-tin-300'}`}>
        <span
          className={`absolute top-1 left-1 size-5 rounded-full bg-tin-50 shadow-[0_1px_2px_color-mix(in_srgb,var(--color-ink)_30%,transparent)] transition-transform duration-200 ease-out ${on ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  )
}
