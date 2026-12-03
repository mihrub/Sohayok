'use client'

import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  AudioLines,
  Headset,
  Keyboard,
  Languages,
  Mic,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react'
import { ActionDock, ScreenHeading, screenRoot } from '@/components/features/booking/parts'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { smallText } from '@/components/features/verify/parts'
import { Button } from '@/components/ui/Button'
import { useLang } from '@/i18n/LanguageProvider'
import { AgentPanel } from './AgentPanel'
import { beep, dtmf, hush, ring, speak } from './audio'
import { ButtonPhone } from './ButtonPhone'
import { CallOutcome } from './CallOutcome'
import { CallTranscript } from './CallTranscript'
import { DIAL_MS, RECORD_MS, SCENARIO_IDS, fresh, isIncoming, isLive, nextDelay, reducer, toSpeak, waiting, type Key, type ScenarioId } from './call'
import { CallBar } from './CallBar'
import { ScenarioPicker } from './ScenarioPicker'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const behavior = (): ScrollBehavior => (reducedMotion() ? 'auto' : 'smooth')

/** The transcript's live window: 12rem, never under 9rem while there is room, ~6rem at the very least. */
const LOG_MAX = 192
const LOG_MIN = 144
const LOG_FLOOR = 96
/** The sticky call bar that stands in for the LCD when the LCD has scrolled away. */
const BAR_H = 56

export type Fit = { logH: number; tier: 'whole' | 'bar' | 'compact' }

/**
 * /partner/hotline: the button-phone IVR simulator. One reducer drives the
 * call (see call.ts); this screen owns its timers, so restarting, changing the
 * call or leaving the page cancels every pending line.
 */
export function HotlineScreen() {
  const { t, lang } = useLang()
  const h = t.ivr
  const [s, dispatch] = useReducer(reducer, 'confirm', fresh)
  const [sound, setSound] = useState(true)
  /** Speech starts only after a press on the phone or the dock (a user gesture). */
  const gestured = useRef(false)
  const spokenUpTo = useRef(0)
  const phoneRef = useRef<HTMLDivElement>(null)
  const agentRef = useRef<HTMLElement>(null)
  const outcomeRef = useRef<HTMLElement>(null)
  const outcomeHeadingRef = useRef<HTMLHeadingElement>(null)

  const live = isLive(s.phase)
  const delay = nextDelay(s)
  const [fit, setFit] = useState<Fit | null>(null)
  const [headerH, setHeaderH] = useState(64)
  const [lcdInView, setLcdInView] = useState(true)

  // The hotline plays its queued lines one by one, 500ms apart.
  useEffect(() => {
    if (s.queue.length === 0 || s.recording) return
    const id = window.setTimeout(() => dispatch({ type: 'tick' }), delay)
    return () => window.clearTimeout(id)
  }, [s.queue, s.recording, delay])

  // An outgoing call rings out, then connects (or, for a missed call, cuts off by itself).
  useEffect(() => {
    if (s.phase !== 'dialing') return
    const id = window.setTimeout(() => dispatch({ type: s.scenario === 'checkin' ? 'missed' : 'connect' }), DIAL_MS)
    return () => window.clearTimeout(id)
  }, [s.phase, s.scenario])

  // Speaking after the beep records for 1.5 seconds.
  useEffect(() => {
    if (!s.recording) return
    const id = window.setTimeout(() => dispatch({ type: 'recorded' }), RECORD_MS)
    return () => window.clearTimeout(id)
  }, [s.recording])

  // The call clock on the phone's screen.
  useEffect(() => {
    if (!live) return
    const id = window.setInterval(() => dispatch({ type: 'second' }), 1000)
    return () => window.clearInterval(id)
  }, [live])

  // A soft ring while the phone rings.
  useEffect(() => {
    if (s.phase !== 'ringing' || !sound) return
    ring()
    const id = window.setInterval(ring, 2400)
    return () => window.clearInterval(id)
  }, [s.phase, sound])

  // The hotline and the agent speak their new lines in Bangla (bn-BD); never before a press.
  useEffect(() => {
    if (s.seq < spokenUpTo.current) spokenUpTo.current = 0
    const from = spokenUpTo.current
    spokenUpTo.current = s.seq
    if (!sound || !gestured.current) return
    // Lines a barge-in or a hang-up flushed are marked silent in the reducer and skipped here.
    for (const l of toSpeak(s, from)) speak(l.text, { agent: l.agent })
  }, [s, sound])

  // Leaving the screen silences the call.
  useEffect(() => () => hush(), [])

  // No scroll anchoring on this screen: lines arriving in the log would otherwise nudge the
  // settled page (the browser keeps the footer still and pushes the phone up).
  useEffect(() => {
    const root = document.documentElement
    const before = root.style.overflowAnchor
    root.style.overflowAnchor = 'none'
    return () => {
      root.style.overflowAnchor = before
    }
  }, [])

  // A person joins: bring Shirin's panel into view.
  const agentShown = s.agent.length > 0
  useEffect(() => {
    if (agentShown) agentRef.current?.scrollIntoView({ block: 'nearest', behavior: behavior() })
  }, [agentShown])

  // The call's result: into view, and focus on its heading.
  useEffect(() => {
    if (!s.outcome) return
    // After a handoff, Shirin's panel leads (its heading under the call bar) with the case card below it.
    // Never past where the dock rests, so it stays docked above the tab bar.
    const agent = agentRef.current
    const root = phoneRef.current?.parentElement
    if (agent && root) {
      const tabs = document.querySelector('nav[aria-label]')?.getBoundingClientRect().height ?? 57
      const y = window.scrollY
      const want = agent.getBoundingClientRect().top + y - headerH - BAR_H - 16
      const rest = root.getBoundingClientRect().bottom + y - (window.innerHeight - tabs)
      window.scrollTo({ top: Math.max(0, Math.min(want, rest)), behavior: behavior() })
    } else outcomeRef.current?.scrollIntoView({ block: 'nearest', behavior: behavior() })
    outcomeHeadingRef.current?.focus({ preventScroll: true })
  }, [s.outcome, headerH])

  // The shell header's height (it wraps in some languages): the call bar sticks right under it.
  useEffect(() => {
    const header = document.getElementById('content')?.previousElementSibling
    if (!(header instanceof HTMLElement)) return
    const ro = new ResizeObserver(() => setHeaderH(header.offsetHeight))
    ro.observe(header)
    return () => ro.disconnect()
  }, [])

  // Has the phone's screen slid under the header? Then the call bar carries caller, status and clock.
  useEffect(() => {
    const lcd = phoneRef.current?.querySelector('[data-lcd]')
    if (!lcd) return
    // Only "scrolled up under the header" counts: below the fold the phone is simply further down.
    const io = new IntersectionObserver(([e]) => setLcdInView(e.intersectionRatio > 0.98 || e.boundingClientRect.top > headerH), {
      rootMargin: `-${headerH}px 0px 0px 0px`,
      threshold: [0, 0.5, 0.98, 1],
    })
    io.observe(lcd)
    return () => io.disconnect()
  }, [headerH])

  // Once the call is on, the page settles so the keypad and the transcript share the screen,
  // and the phone's screen is never cut. In order of preference:
  //   whole:   the whole LCD and keypad, the log gets 9–12rem;
  //   bar:     the LCD slides under the header and the call bar shows instead, call keys kept;
  //   compact: the call keys go under the bar too (it has its own hang-up), the log gets what is left.
  const settled = s.phase === 'connected' || s.phase === 'missed'
  useEffect(() => {
    if (!settled) return
    const raf = window.requestAnimationFrame(() => {
      const phone = phoneRef.current
      const card = document.getElementById('transcript-title')?.closest('section')
      const q = (sel: string) => phone?.querySelector(sel)?.getBoundingClientRect().top
      if (!phone || !card) return
      const tabs = document.querySelector('nav[aria-label]')?.getBoundingClientRect().height ?? 57
      const dockH = document.querySelector('[data-action-dock]')?.getBoundingClientRect().height ?? 77
      const y = window.scrollY
      const at = (v: number | undefined) => (v ?? 0) + y
      const lcdTop = at(q('[data-lcd]'))
      const callTop = at(q('[data-callrow]'))
      const padTop = at(q('[data-keypad]'))
      const cardTop = card.getBoundingClientRect().top + y
      const cardHead = card.firstElementChild?.getBoundingClientRect().height ?? 57
      const dockTop = window.innerHeight - tabs - dockH - 12
      const room = (top: number) => dockTop - (cardTop - top) - cardHead
      const tiers: [Fit['tier'], number][] = [
        ['whole', lcdTop - headerH - 8],
        ['bar', callTop - headerH - BAR_H - 8],
        ['compact', padTop - headerH - BAR_H - 8],
      ]
      const pick = tiers.find(([, top]) => room(top) >= LOG_MIN) ?? tiers[2]
      const [tier, want] = pick
      const logH = Math.max(LOG_FLOOR, Math.min(LOG_MAX, room(want)))
      // Never scroll past where the dock rests (count the log's coming growth).
      const root = phone.parentElement
      const growth = Math.max(0, cardHead + logH - card.getBoundingClientRect().height)
      const rest = root ? root.getBoundingClientRect().bottom + y + growth - (window.innerHeight - tabs) : want
      window.scrollTo({ top: Math.max(0, Math.min(want, rest)), behavior: behavior() })
      setFit({ tier, logH })
    })
    return () => window.cancelAnimationFrame(raf)
  }, [settled, headerH])

  const bringPhone = () => phoneRef.current?.scrollIntoView({ block: 'start', behavior: behavior() })

  const start = () => {
    gestured.current = true
    bringPhone()
    dispatch({ type: 'start' })
  }
  const onGreen = () => {
    gestured.current = true
    if (s.phase === 'idle') bringPhone()
    dispatch({ type: 'green' })
  }
  const onRed = () => {
    hush()
    dispatch({ type: 'red' })
  }
  const hasWait = s.wait !== null
  const onKey = useCallback(
    (k: Key) => {
      if (live) {
        if (sound) dtmf(k)
        // Barge-in: a key cuts the prompt short, as on a real IVR.
        if (hasWait) hush()
      }
      dispatch({ type: 'key', key: k })
    },
    [live, sound, hasWait],
  )
  const onSpeak = () => {
    gestured.current = true
    hush()
    if (sound) beep()
    dispatch({ type: 'speak' })
  }
  const reset = (id?: ScenarioId) => {
    hush()
    dispatch(id ? { type: 'scenario', id } : { type: 'restart' })
  }
  const onNext = () => {
    const next = SCENARIO_IDS[(SCENARIO_IDS.indexOf(s.scenario) + 1) % SCENARIO_IDS.length]
    reset(next)
    window.scrollTo({ top: 0, behavior: behavior() })
  }
  const onSound = () => {
    if (sound) hush()
    setSound(!sound)
  }

  const expected: Key[] = live && waiting(s) ? s.wait!.keys : []

  return (
    <div className={`${screenRoot} gap-5`}>
      <ScreenHeading title={h.title} lede={h.lede} />
      <p className={`${smallText} -mt-2 flex flex-wrap items-center gap-2 text-ink-muted`}>
        <Tag>{h.demoHotline}</Tag>
        <span className="tabular text-[17px] font-bold tracking-[0.04em] text-ink">{h.number}</span>
      </p>

      <div className="grid gap-2.5">
        <ScenarioPicker value={s.scenario} onChange={(id) => reset(id)} />
        <p className={`${smallText} flex items-start gap-2 text-ink-muted`}>
          <Languages aria-hidden className="mt-0.5 size-4 shrink-0 text-green-700" strokeWidth={2.3} />
          {h.note}
        </p>
      </div>

      <CallBar
        top={headerH}
        show={!lcdInView && (live || s.phase === 'dialing' || s.phase === 'missed' || s.phase === 'ringing')}
        phase={s.phase}
        elapsed={s.elapsed}
        dtmf={s.dtmf}
        onRed={onRed}
      />

      <div ref={phoneRef} className="grid scroll-mt-[4.75rem] justify-items-center">
        <ButtonPhone
          phase={s.phase}
          elapsed={s.elapsed}
          dtmf={s.dtmf}
          expected={expected}
          onKey={onKey}
          onGreen={onGreen}
          onRed={onRed}
        />
      </div>

      <CallTranscript
        entries={s.entries}
        live={live || s.phase === 'missed'}
        bounded={live && (s.wait !== null || s.recording)}
        logH={fit?.logH}
        clock={live || (s.phase === 'ended' && s.elapsed > 0) ? s.elapsed : null}
        started={s.phase !== 'idle'}
        sound={sound}
        onSound={onSound}
        onRestart={() => reset()}
      />

      {agentShown ? (
        <AgentPanel
          panelRef={agentRef}
          lines={s.agent}
          live={s.phase === 'handoff'}
          seconds={s.reportAt !== null && s.agentAt !== null ? Math.max(1, s.agentAt - s.reportAt) : null}
        />
      ) : null}

      {s.outcome ? <CallOutcome outcome={s.outcome} cardRef={outcomeRef} headingRef={outcomeHeadingRef} /> : null}

      <ActionDock>{dock()}</ActionDock>
    </div>
  )

  /** The dock carries the one thing to do next, or says what the phone is doing. */
  function dock() {
    if (s.outcome) {
      const next = SCENARIO_IDS[(SCENARIO_IDS.indexOf(s.scenario) + 1) % SCENARIO_IDS.length]
      return (
        <Button size="lg" className="w-full" onClick={onNext}>
          {fill(h.next, { name: h.scenarios[next] })}
          <ArrowRight aria-hidden />
        </Button>
      )
    }
    switch (s.phase) {
      case 'idle': {
        const Icon = isIncoming(s.scenario) ? PhoneIncoming : s.scenario === 'checkin' ? PhoneMissed : Phone
        const label = isIncoming(s.scenario) ? h.start.ring : s.scenario === 'checkin' ? h.start.missed : fill(h.start.dial, { n: h.number })
        return (
          <Button size="lg" className="w-full" onClick={start}>
            <Icon aria-hidden />
            {label}
          </Button>
        )
      }
      case 'ringing':
        return <Status icon={PhoneIncoming} tone="ok">{h.hint.ringing}</Status>
      case 'dialing':
        return <Status icon={PhoneOutgoing}>{h.hint.dialing}</Status>
      case 'missed':
        return <Status icon={PhoneMissed}>{h.hint.missed}</Status>
      case 'handoff':
        return <Status icon={Headset} tone="pink">{h.hint.handoff}</Status>
      case 'ended':
        return (
          <Button size="lg" className="w-full" onClick={() => reset()}>
            <RotateCcw aria-hidden />
            {h.again}
          </Button>
        )
      case 'connected': {
        if (s.recording) {
          return (
            <Button size="lg" variant="secondary" className="w-full" aria-disabled onClick={() => undefined}>
              <span aria-hidden className="flex h-5 items-center gap-[3px]">
                {[0, 180, 90, 260].map((d) => (
                  <span key={d} className="voice-bar h-5 w-[3px] rounded-full bg-marigold" style={{ animationDelay: `${d}ms` }} />
                ))}
              </span>
              {h.hint.recording}
            </Button>
          )
        }
        if (s.wait?.speech) {
          return (
            <Button size="lg" variant="secondary" className="w-full" onClick={onSpeak}>
              <Mic aria-hidden />
              {h.hint.speak}
            </Button>
          )
        }
        if (s.wait && s.wait.keys.length > 0) {
          const caps = keycaps(s.wait.keys)
          const [before, after] = (s.nudge ? h.hint.wrong : h.hint.press).split('{keys}')
          return (
            <Status icon={Keyboard} tone={s.nudge ? 'gold' : 'sky'} key={s.nudge?.n}>
              {before}
              {caps}
              {after}
            </Status>
          )
        }
        return <Status icon={AudioLines} tone="sky">{h.hint.listen}</Status>
      }
    }
  }

  function keycaps(keys: Key[]) {
    return (
      <>
        {keys.map((k, i) => (
          <span key={k} className="inline-flex items-center">
            {i > 0 ? <span className="px-1">{h.hint.or}</span> : null}
            <span className="tabular mx-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-tin-50 px-1.5 align-middle text-[15px] font-bold text-ink shadow-[0_2px_0_var(--color-tin-300),0_0_0_1px_var(--color-tin-300)]">
              {digits(k, lang)}
            </span>
          </span>
        ))}
      </>
    )
  }
}

const STATUS_TONES = {
  ink: 'bg-ink text-tin-50',
  ok: 'bg-ok-700 text-tin-50',
  sky: 'bg-sky-700 text-tin-50',
  gold: 'bg-marigold text-ink',
  pink: 'bg-pink-700 text-tin-50',
}

/** What the phone is doing right now, in the dock where the action would be. */
function Status({ icon: Icon, tone = 'ink', children }: { icon: LucideIcon; tone?: keyof typeof STATUS_TONES; children: ReactNode }) {
  return (
    <p role="status" className="flex min-h-13 items-center gap-2.5 text-[16px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[17px]">
      <span aria-hidden className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full ${STATUS_TONES[tone]}`}>
        <Icon className="size-[18px]" strokeWidth={2.4} />
      </span>
      <span className="flex min-w-0 flex-wrap items-center">{children}</span>
    </p>
  )
}
