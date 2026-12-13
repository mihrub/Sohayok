'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { Award, CalendarClock, Check, ChevronRight, CircleCheck, ClipboardCheck, KeyRound, LifeBuoy, LoaderCircle, MapPin, Mic, PhoneCall, Wallet } from 'lucide-react'
import { BenefitsLink } from '@/components/features/benefits/BenefitsLink'
import { ActionDock, Col, SectionTitle, dateLabel, screenRoot, tierLabel } from '@/components/features/booking/parts'
import { clock, fill, possessive } from '@/components/features/landing/parts'
import { Panel, ResultChip, ResultRow, WaitBar, smallText } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'
import { useLang } from '@/i18n/LanguageProvider'
import { ApiError, api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import type { ContractView, WorkerMe, WorkerShift, WorkerToday, WorkerWallet } from '@/types/api'
import type { Localized } from '@/types/domain'
import { OfferCard } from './OfferCard'
import { OvertimeBanner } from './OvertimeBanner'
import { SosButton } from './SosButton'
import { ConfirmOutcome, TaskConfirm, type Outcome } from './TaskConfirm'
import { WorkerBasicInfoCard } from './WorkerBasicInfoCard'
import { currentShift } from './current'

/** How long the hotline "verifying" bar runs while the call is checked. */
const VERIFY_MS = 1000

type Phase = 'none' | 'before' | 'working' | 'confirm' | Outcome
type Busy = { kind: 'hotline' | 'code' | 'confirm'; ok?: boolean } | null

type Props = {
  me: WorkerMe
  today: WorkerToday
  offers: ContractView[]
  wallet: WorkerWallet
  /** The contract behind today's (or the next) shift, for its duties and wage. */
  contract: ContractView | null
  benefits: { insured: boolean; eligible: number }
}

function phaseOf(s: WorkerShift | null): Phase {
  if (!s) return 'none'
  if (s.confirmation) return s.confirmation.result
  if (s.checkOut) return 'confirm'
  if (s.checkIn) return 'working'
  return 'before'
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Worker home: job offers, today's shift, check in and out (hotline or door code), confirm the work, SOS. */
export function WorkerHome({ me, today, offers, wallet, contract, benefits }: Props) {
  const { t, lang, pick, fmt } = useLang()
  const sh = t.shift
  const router = useRouter()
  const shift = currentShift(today.shifts)
  const phase = phaseOf(shift)

  const [busy, setBusy] = useState<Busy>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [opened, setOpened] = useState<{ id: string; owner: Localized } | null>(null)
  // A new stage of the day (from fresh server data) clears the last action's state.
  const [seen, setSeen] = useState(phase)
  if (seen !== phase) {
    setSeen(phase)
    setBusy(null)
    setError(null)
  }

  const sectionRef = useRef<HTMLHeadingElement>(null)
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

  // Each new stage brings its heading into view and takes focus (not on first load).
  const firstPhase = useRef(true)
  useEffect(() => {
    if (firstPhase.current) {
      firstPhase.current = false
      return
    }
    const el = sectionRef.current
    if (!el) return
    const behavior = reducedMotion() ? 'auto' : 'smooth'
    // The confirmation needs its colour buttons in view; the outcome sits under the shift card, with the SOS above it.
    if (phase === 'confirm') document.getElementById('confirm-choices')?.scrollIntoView({ block: 'end', behavior })
    else window.scrollTo({ top: 0, behavior })
    el.focus({ preventScroll: true })
  }, [phase])

  const shiftPath = shift ? `/shifts/${encodeURIComponent(shift.id)}` : null

  /** The hotline: in the demo, the call is simulated through the same server path a real missed call takes. */
  async function hotline() {
    if (busy) return
    setError(null)
    setBusy({ kind: 'hotline' })
    try {
      await api.post('/ivr/simulate', { scenario: 'checkin', keys: [] })
      setBusy({ kind: 'hotline', ok: true })
      router.refresh()
    } catch (e) {
      setBusy(null)
      setError(e instanceof ApiError && e.status === 404 && e.code === 'not_found' ? sh.checkIn.hotline.callForReal : errorText(e, t, lang))
    }
  }

  async function doorCode(code: string) {
    if (!shiftPath || busy) return
    setError(null)
    setBusy({ kind: 'code' })
    try {
      await api.post(`${shiftPath}/${phase === 'before' ? 'check-in' : 'check-out'}`, { method: 'otp', code })
      setBusy({ kind: 'code', ok: true })
      router.refresh()
    } catch (e) {
      setBusy(null)
      setError(errorText(e, t, lang))
    }
  }

  async function confirm(result: Outcome) {
    if (!shiftPath || busy) return
    setError(null)
    setBusy({ kind: 'confirm' })
    const text = note.trim()
    try {
      const r = await api.post<{ case: { id: string; owner: Localized } | null }>(`${shiftPath}/confirm`, { result, ...(text ? { note: text } : {}) })
      setOpened(r.case)
      router.refresh()
    } catch (e) {
      setBusy(null)
      setError(errorText(e, t, lang))
    }
  }

  const firstName = pick(me.name).split(' ')[0]
  const household = shift?.contract.household ?? contract?.household ?? null
  const place = household ? fill(sh.card.place, { area: pick(household.area), of: possessive(pick(household.name), lang) }) : null
  const h = sh.checkIn.hotline
  const checking = phase === 'before' || phase === 'working'

  const dock = (() => {
    if (checking) {
      const going = busy?.kind === 'hotline'
      const ok = going && busy.ok
      const label = phase === 'before' ? (ok ? h.inOk : going ? h.inVerifying : h.inAction) : ok ? h.outOk : going ? h.outVerifying : h.outAction
      const Icon = ok ? Check : going ? LoaderCircle : PhoneCall
      return (
        <Button
          size="lg"
          className={`w-full ${ok ? 'border-ok-700! bg-ok-700! text-tin-50! opacity-100!' : ''}`}
          disabled={busy !== null}
          onClick={() => void hotline()}
        >
          <Icon aria-hidden className={going && !ok ? 'animate-spin' : undefined} />
          {label.replace(/\s*✓$/, '')}
        </Button>
      )
    }
    if (phase === 'confirm') {
      return (
        <Button href="/partner/hotline" size="lg" variant="secondary" className="w-full">
          <Mic aria-hidden />
          {sh.confirm.voice}
        </Button>
      )
    }
    if (phase === 'green') {
      return (
        <Button href="/partner/score" size="lg" className="w-full">
          <Award aria-hidden />
          {sh.done.green.next}
        </Button>
      )
    }
    if (phase === 'yellow') {
      return (
        <Button href="/support" size="lg" className="w-full">
          <LifeBuoy aria-hidden />
          {sh.done.yellow.next}
        </Button>
      )
    }
    return (
      <Button href="/partner/hotline" size="lg" variant="secondary" className="w-full">
        <PhoneCall aria-hidden />
        {sh.overview.hotlineTitle}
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
          <p className={`${smallText} text-ink-muted`}>{dateLabel(today.today, lang, { weekday: true, year: false })}</p>
        </div>
        <SosButton shiftId={shift?.id ?? null} place={shift?.checkIn ? place : null} contact={me.private.emergencyContact} />
      </div>

      <Col>
        {shift?.overtimeAlert ? <OvertimeBanner /> : null}

        {offers.map((o) => (
          <OfferCard key={o.key} offer={o} />
        ))}

        {shift ? (
          <ShiftCard shift={shift} phase={phase} place={place ?? ''} />
        ) : (
          <NoShift next={today.next} place={place} hasWork={contract !== null} verified={me.verification.nid !== null} />
        )}

        {phase === 'working' && shift?.checkIn ? (
          <section aria-labelledby="working-title" className="grid scroll-mt-24 gap-4">
            <h2 id="working-title" ref={sectionRef} tabIndex={-1} className="sr-only">
              {sh.working.title}
            </h2>
            <Panel className="grid gap-3">
              <ResultRow state="done" title={fill(sh.working.checkedIn, { time: clock(shift.checkIn.time, lang) })} chip={sh.checkIn.verified[shift.checkIn.method]}>
                <p className={`${smallText} text-ink`}>{fill(sh.working.endsAt, { time: clock(shift.end, lang) })}</p>
              </ResultRow>
            </Panel>
          </section>
        ) : null}

        {checking && busy?.kind === 'hotline' ? (
          <Panel className="grid gap-2">
            <div role="status">
              {busy.ok ? (
                <ResultChip>{phase === 'before' ? h.inOk : h.outOk}</ResultChip>
              ) : (
                <div className="grid gap-2">
                  <p className={`${smallText} font-semibold text-sky-700`}>{phase === 'before' ? h.inVerifying : h.outVerifying}</p>
                  <WaitBar ms={VERIFY_MS} />
                </div>
              )}
            </div>
          </Panel>
        ) : null}

        {checking ? <DoorCode checkIn={phase === 'before'} busy={busy?.kind === 'code'} disabled={busy !== null} onSubmit={(c) => void doorCode(c)} /> : null}

        {phase === 'confirm' && shift ? (
          <TaskConfirm
            headingRef={sectionRef}
            checkedOutAt={shift.checkOut?.time ?? null}
            note={note}
            onNote={setNote}
            disabled={busy !== null}
            onChoose={(r) => void confirm(r)}
          />
        ) : null}

        {(phase === 'green' || phase === 'yellow') && shift ? (
          <ConfirmOutcome
            outcome={phase}
            headingRef={sectionRef}
            opened={opened}
            times={shift.checkIn && shift.checkOut ? { in: shift.checkIn.time, out: shift.checkOut.time } : null}
          />
        ) : null}

        <WorkerBasicInfoCard me={me} />
      </Col>

      <Col side>
        {contract ? (
          <section aria-labelledby="duties-title" className="grid gap-3">
            <SectionTitle id="duties-title">{sh.overview.title}</SectionTitle>
            <Panel className="grid gap-3.5">
              <ul className="grid gap-2">
                {contract.duties.map((duty) => (
                  <li key={duty.en} className="flex items-start gap-2.5 text-[15.5px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[16.5px]">
                    <ClipboardCheck aria-hidden className="mt-0.5 size-[18px] shrink-0 text-green-700" />
                    <span>{pick(duty)}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-baseline justify-between gap-2 border-t border-tin-200 pt-3">
                <span className={`${smallText} text-ink-muted`}>{sh.overview.wage}</span>
                <span className="tabular text-[19px] font-bold text-green-700">{fmt.taka(contract.wage)}</span>
              </div>

              <HotlineLink />
            </Panel>
          </section>
        ) : (
          <HotlineLink />
        )}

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
              {fmt.num(me.trustScore)}/{fmt.num(100)}
            </span>
            <span className={`${smallText} truncate font-semibold text-ink-muted`}>{tierLabel(me, t, pick, fmt.num)}</span>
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

        <BenefitsLink insured={benefits.insured} eligible={benefits.eligible} />
      </Col>

      <ActionDock>
        {error ? (
          <p role="alert" className={`${smallText} mb-2 font-semibold text-alert-700 lg:mb-0 lg:basis-full lg:text-right`}>
            {error}
          </p>
        ) : null}
        {dock}
      </ActionDock>
    </div>
  )
}

function HotlineLink() {
  const { t } = useLang()
  const o = t.shift.overview
  return (
    <Link
      href="/partner/hotline"
      className="press flex items-center gap-3 rounded-xl border border-tin-300 bg-tin/55 px-3.5 py-2.5 text-ink no-underline hover:border-green-700/45"
    >
      <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-900 text-marigold">
        <PhoneCall className="size-5" />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-[15.5px] leading-snug font-bold [&:lang(bn)]:text-[16.5px]">{o.hotlineTitle}</span>
        <span className={`${smallText} text-ink-muted`}>{o.hotlineSub}</span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
    </Link>
  )
}

/** The household's 4-digit door code: the app's way to check in or out without the hotline. */
function DoorCode({ checkIn, busy, disabled, onSubmit }: { checkIn: boolean; busy: boolean; disabled: boolean; onSubmit: (code: string) => void }) {
  const { t } = useLang()
  const d = t.shift.checkIn.door
  const [code, setCode] = useState('')
  const id = useId()
  return (
    <details className="group rounded-2xl border border-tin-300 bg-tin-50">
      <summary className="press flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-2xl px-4 text-[15.5px] font-semibold text-ink [&::-webkit-details-marker]:hidden [&:lang(bn)]:text-[16.5px]">
        <KeyRound aria-hidden className="size-[18px] shrink-0 text-green-700" />
        {d.title}
        <ChevronRight aria-hidden className="ml-auto size-4 shrink-0 text-ink-muted transition-transform duration-200 ease-out group-open:rotate-90" />
      </summary>
      <form
        className="grid gap-2.5 px-4 pb-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (/^\d{4}$/.test(code)) onSubmit(code)
        }}
      >
        <p id={`${id}-hint`} className={`${smallText} text-ink-muted`}>
          {d.body}
        </p>
        <label htmlFor={id} className="text-[15px] font-semibold [&:lang(bn)]:text-[16px]">
          {d.label}
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id={id}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{4}"
            maxLength={4}
            required
            aria-describedby={`${id}-hint`}
            className={`${inputClass} tabular w-32! text-center text-[20px]! font-bold tracking-[0.3em]`}
          />
          <Button type="submit" disabled={disabled || code.length !== 4} className="min-w-40 flex-1">
            {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <KeyRound aria-hidden />}
            {checkIn ? d.in : d.out}
          </Button>
        </div>
      </form>
    </details>
  )
}

/** No shift today: the next one if there is work, else what she is waiting for. */
function NoShift({ next, place, hasWork, verified }: { next: WorkerToday['next']; place: string | null; hasWork: boolean; verified: boolean }) {
  const { t, lang } = useLang()
  const n = t.shift.none
  return (
    <section aria-labelledby="today-title" className="grid gap-2 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card">
      <h2 id="today-title" className="flex items-center gap-2 text-[1.15rem] leading-snug font-bold [&:lang(bn)]:text-[1.25rem]">
        <CalendarClock aria-hidden className="size-5 shrink-0 text-green-700" />
        {hasWork ? n.title : n.idle}
      </h2>
      {next ? (
        <p className="tabular text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">
          {fill(n.next, { date: dateLabel(next.date, lang, { weekday: true, year: false }), time: `${clock(next.start, lang)} – ${clock(next.end, lang)}` })}
        </p>
      ) : null}
      {next && place ? (
        <p className={`${smallText} flex items-center gap-1.5 text-ink-muted`}>
          <MapPin aria-hidden className="size-4 shrink-0 text-green-700" />
          {place}
        </p>
      ) : null}
      {!hasWork ? (
        <p className={`${smallText} text-ink-muted`}>
          {verified ? n.waiting : n.verifyFirst}
        </p>
      ) : null}
    </section>
  )
}

/** Today's shift on painted green: the hours, the place, and three steps that fill as the day goes. */
function ShiftCard({ shift, phase, place }: { shift: WorkerShift; phase: Phase; place: string }) {
  const { t, lang } = useLang()
  const c = t.shift.card
  const status = phase === 'before' ? 'before' : phase === 'working' ? 'working' : phase === 'confirm' ? 'confirm' : phase === 'green' ? 'done' : 'issue'
  const chip =
    status === 'done'
      ? 'border-ok bg-ok text-tin-50'
      : status === 'issue' || status === 'confirm'
        ? 'border-marigold bg-marigold text-ink'
        : status === 'working'
          ? 'border-sky/60 bg-sky/20 text-tin-50'
          : 'border-tin/30 bg-tin/10 text-tin/90'
  const steps: { label: string; done: boolean; meta?: string }[] = [
    { label: c.steps.in, done: Boolean(shift.checkIn), meta: shift.checkIn ? clock(shift.checkIn.time, lang) : undefined },
    { label: c.steps.out, done: Boolean(shift.checkOut), meta: shift.checkOut ? clock(shift.checkOut.time, lang) : undefined },
    { label: c.steps.confirm, done: Boolean(shift.confirmation) },
  ]
  const current = steps.findIndex((x) => !x.done)

  return (
    <section
      aria-labelledby="today-title"
      data-testid="today-shift"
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
          {clock(shift.start, lang)} – {clock(shift.end, lang)}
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
