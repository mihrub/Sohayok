import { getCases, getIvrScenarios } from '@/data'
import type { IvrLine, IvrScenario, Localized } from '@/data'
import { bn } from '@/i18n/messages/bn'
import { en } from '@/i18n/messages/en'
import type { Lang } from '@/i18n/types'

/**
 * The hotline call as one reducer. The phone goes idle → ringing (or dialing)
 * → connected → handoff | ended. While connected the hotline plays lines into
 * the transcript one by one (a queue drained by a 500ms timer that the screen
 * owns), then waits for a key, or for the worker to speak after the beep.
 * Keys pressed while a prompt is still playing barge in: the rest of the
 * prompt is shown at once and the key is taken, as on a real IVR.
 */

export type ScenarioId = IvrScenario['id']
export type Key = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '*' | '0' | '#'
export const KEYS: Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']
export const isKey = (k: string): k is Key => (KEYS as string[]).includes(k)

export type Speaker = IvrLine['speaker']
export type Sentiment = NonNullable<IvrLine['sentiment']>
export type Outcome = 'confirmed' | 'flagged' | 'handoff' | 'checkin' | 'sos'
export type Phase = 'idle' | 'ringing' | 'dialing' | 'connected' | 'missed' | 'handoff' | 'ended'

/** One row of the transcript. */
export type Entry =
  | { kind: 'line'; id: number; speaker: Speaker; text: Localized; key?: string; voice?: boolean; silent?: boolean }
  | { kind: 'analysis'; id: number; sentiment: Sentiment }
  | { kind: 'transfer'; id: number; ms: number }

/** Something the call will play next; `delay` is the beat before it (500ms by default). */
type Item = { delay?: number } & (
  | { t: 'line'; speaker: Speaker; text: Localized; key?: string; voice?: boolean }
  | { t: 'analysis'; sentiment: Sentiment }
  | { t: 'transfer'; ms: number }
  | { t: 'agent'; text: Localized }
  | { t: 'outcome'; outcome: Outcome; end: boolean }
)

/** Where the call is waiting: which prompt, the keys it takes, and whether speech is allowed. */
type At = 'confirm.menu' | 'confirm.paid' | 'confirm.safe' | 'problem.menu' | 'problem.speak' | 'sos.menu'
export type Wait = { at: At; keys: Key[]; speech: boolean }

export type CallState = {
  scenario: ScenarioId
  phase: Phase
  entries: Entry[]
  queue: Item[]
  wait: Wait | null
  agent: { id: number; text: Localized; silent?: boolean }[]
  /** Call seconds when the worker finished reporting (speech, or 9), and when a person answered. */
  reportAt: number | null
  agentAt: number | null
  outcome: Outcome | null
  recording: boolean
  /** Keys pressed during this call, shown on the phone's screen. */
  dtmf: string
  /** Seconds since the call connected. */
  elapsed: number
  /** A key the current step does not take, so the hint can say which keys it does. */
  nudge: { key: Key; n: number } | null
  /** Welfare answers in the shift-end call: false once the worker presses 2. */
  welfare: { paid: boolean; safe: boolean }
  seq: number
}

export type Action =
  | { type: 'scenario'; id: ScenarioId }
  | { type: 'restart' }
  | { type: 'start' }
  | { type: 'green' }
  | { type: 'red' }
  | { type: 'connect' }
  | { type: 'missed' }
  | { type: 'tick' }
  | { type: 'key'; key: Key }
  | { type: 'speak' }
  | { type: 'recorded' }
  | { type: 'second' }

/** The scripts read the data's lines by position; the screen-only lines come from the dictionaries. */
const SCENARIOS = Object.fromEntries(getIvrScenarios().map((s) => [s.id, s])) as Record<ScenarioId, IvrScenario>
const L = (id: ScenarioId, i: number) => SCENARIOS[id].lines[i]
const say = (pick: (d: typeof en) => string): Localized => ({ bn: pick(bn as unknown as typeof en), en: pick(en) })

export const SCENARIO_IDS: ScenarioId[] = ['confirm', 'problem', 'checkin', 'sos']
export const scenarioTitle = (id: ScenarioId) => SCENARIOS[id].title
export const scenarioOutcome = (id: ScenarioId) => SCENARIOS[id].outcome
/** The hotline calls the worker for these; for the others she calls the hotline. */
export const isIncoming = (id: ScenarioId) => id === 'confirm' || id === 'problem'

/**
 * The case the problem call opens is owned by the support data (the grievance
 * linked to this scenario). In Bangla it keeps its Latin "C-" with Bangla digits.
 */
export const CASE_ID = getCases().find((c) => c.ivrScenario === 'problem')!.id
const CASE_ID_BN = CASE_ID.replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])

export const DIAL_MS = 1400
export const RECORD_MS = 1500
export const TRANSFER_MS = 1400

const line = (l: IvrLine, extra: Partial<Item> = {}): Item => ({ t: 'line', speaker: l.speaker, text: l.text, key: l.key, ...extra }) as Item

export function fresh(scenario: ScenarioId): CallState {
  return {
    scenario,
    phase: 'idle',
    entries: [],
    queue: [],
    wait: null,
    agent: [],
    outcome: null,
    recording: false,
    dtmf: '',
    elapsed: 0,
    nudge: null,
    reportAt: null,
    agentAt: null,
    welfare: { paid: true, safe: true },
    seq: 0,
  }
}

/** What the call plays once it connects. */
function opening(s: CallState): CallState {
  switch (s.scenario) {
    case 'confirm':
      return { ...s, phase: 'connected', queue: [line(L('confirm', 0), { delay: 450 })], wait: { at: 'confirm.menu', keys: ['1'], speech: false } }
    case 'problem':
      return { ...s, phase: 'connected', queue: [line(L('problem', 0), { delay: 450 })], wait: { at: 'problem.menu', keys: ['2'], speech: true } }
    case 'sos':
      return {
        ...s,
        phase: 'connected',
        queue: [{ t: 'line', speaker: 'ivr', text: say((d) => d.ivr.lines.sosPrompt), delay: 450 }],
        wait: { at: 'sos.menu', keys: ['9'], speech: false },
      }
    case 'checkin':
      return {
        ...s,
        phase: 'missed',
        queue: [line(L('checkin', 0), { delay: 300 }), line(L('checkin', 1)), line(L('checkin', 2)), { t: 'outcome', outcome: 'checkin', end: true }],
      }
  }
}

/**
 * Appends items straight to the transcript (a key press shows at once).
 * `silent` lines are shown but never read aloud: the prompt a key cut short.
 */
function show(s: CallState, items: Item[], silent = false): CallState {
  let next = s
  for (const it of items) next = apply(next, it, silent)
  return next
}

function apply(s: CallState, it: Item, silent = false): CallState {
  const id = s.seq + 1
  switch (it.t) {
    case 'line':
      return {
        ...s,
        seq: id,
        entries: [...s.entries, { kind: 'line', id, speaker: it.speaker, text: it.text, key: it.key, voice: it.voice, silent: silent || undefined }],
      }
    case 'analysis':
      return { ...s, seq: id, entries: [...s.entries, { kind: 'analysis', id, sentiment: it.sentiment }] }
    case 'transfer':
      return { ...s, seq: id, entries: [...s.entries, { kind: 'transfer', id, ms: it.ms }] }
    case 'agent':
      return {
        ...s,
        seq: id,
        phase: s.phase === 'connected' ? 'handoff' : s.phase,
        agent: [...s.agent, { id, text: it.text, silent: silent || undefined }],
        agentAt: s.agentAt ?? s.elapsed,
      }
    case 'outcome':
      return { ...s, outcome: it.outcome, phase: it.end ? 'ended' : s.phase }
  }
}

/** Shows whatever is still queued, so a key can be taken mid-prompt. */
const flush = (s: CallState): CallState => show({ ...s, queue: [] }, s.queue, true)

/** The emergency branch: 9 works at any key prompt, in any call. */
function sos(s: CallState): CallState {
  const shown = show(flush(s), [line(L('sos', 0))])
  return {
    ...shown,
    reportAt: shown.reportAt ?? s.elapsed,
    wait: null,
    queue: [line(L('sos', 1)), { t: 'agent', text: L('sos', 2).text, delay: 900 }, { t: 'outcome', outcome: 'sos', end: false }],
  }
}

/** The worker spoke after the beep: her words, the AI's read of them, then a person. */
function spoken(s: CallState): CallState {
  const words = L('problem', 3)
  const shown = show({ ...s, recording: false, reportAt: s.reportAt ?? s.elapsed }, [{ t: 'line', speaker: 'worker', text: words.text, voice: true }])
  return {
    ...shown,
    wait: null,
    queue: [
      { t: 'analysis', sentiment: words.sentiment!, delay: 700 },
      line(L('problem', 5), { delay: 900 }),
      { t: 'transfer', ms: TRANSFER_MS },
      { t: 'agent', text: L('problem', 6).text, delay: TRANSFER_MS + 200 },
      { t: 'agent', text: { bn: bn.ivr.agent.close.replace('{id}', CASE_ID_BN), en: en.ivr.agent.close.replace('{id}', CASE_ID) }, delay: 1100 },
      { t: 'outcome', outcome: 'handoff', end: false, delay: 600 },
    ],
  }
}

function press(s: CallState, key: Key): CallState {
  const live = s.phase === 'connected' || s.phase === 'handoff'
  if (!live) return s
  const pressed = { ...s, dtmf: (s.dtmf + key).slice(-10) }
  const w = s.wait
  if (!w || s.recording) return pressed
  if (key === '9' && !w.keys.includes('9')) return sos(pressed)
  if (!w.keys.includes(key)) return { ...pressed, nudge: { key, n: (s.nudge?.n ?? 0) + 1 } }

  const base = flush({ ...pressed, nudge: null })
  const no: Item = { t: 'line', speaker: 'worker', key: '2', text: say((d) => d.ivr.lines.no) }
  switch (w.at) {
    case 'confirm.menu':
      return {
        ...show(base, [line(L('confirm', 1))]),
        queue: [{ t: 'line', speaker: 'system', text: say((d) => d.ivr.lines.logged) }, line(L('confirm', 2), { delay: 700 })],
        wait: { at: 'confirm.paid', keys: ['1', '2'], speech: false },
      }
    case 'confirm.paid': {
      const paid = key === '1'
      return {
        ...show(base, [paid ? line(L('confirm', 3)) : no]),
        welfare: { ...base.welfare, paid },
        queue: [line(L('confirm', 4))],
        wait: { at: 'confirm.safe', keys: ['1', '2'], speech: false },
      }
    }
    case 'confirm.safe': {
      const safe = key === '1'
      const ok = safe && base.welfare.paid
      return {
        ...show(base, [safe ? line(L('confirm', 5)) : no]),
        welfare: { ...base.welfare, safe },
        wait: null,
        queue: ok
          ? [line(L('confirm', 6)), line(L('confirm', 7), { delay: 700 }), { t: 'outcome', outcome: 'confirmed', end: true, delay: 600 }]
          : [
              { t: 'line', speaker: 'system', text: say((d) => d.ivr.lines.flagged) },
              line(L('confirm', 7), { delay: 700 }),
              { t: 'outcome', outcome: 'flagged', end: true, delay: 600 },
            ],
      }
    }
    case 'problem.menu':
      return {
        ...show(base, [line(L('problem', 1))]),
        queue: [line(L('problem', 2))],
        wait: { at: 'problem.speak', keys: [], speech: true },
      }
    case 'problem.speak':
      return base
    case 'sos.menu':
      return sos(base)
  }
}

export function reducer(s: CallState, a: Action): CallState {
  switch (a.type) {
    case 'scenario':
      return fresh(a.id)
    case 'restart':
      return fresh(s.scenario)
    case 'start':
      if (s.phase !== 'idle') return s
      return { ...s, phase: isIncoming(s.scenario) ? 'ringing' : 'dialing' }
    case 'green':
      if (s.phase === 'idle') return reducer(s, { type: 'start' })
      if (s.phase === 'ringing') return opening(s)
      return s
    case 'connect':
      return s.phase === 'dialing' && s.scenario !== 'checkin' ? opening(s) : s
    case 'missed':
      return s.phase === 'dialing' && s.scenario === 'checkin' ? opening(s) : s
    case 'red':
      if (s.phase === 'ringing' || s.phase === 'dialing') return fresh(s.scenario)
      if (s.phase === 'connected' || s.phase === 'handoff') {
        const ended = show({ ...flush(s), recording: false, wait: null }, [{ t: 'line', speaker: 'system', text: say((d) => d.ivr.lines.hungUp) }])
        return { ...ended, phase: 'ended', queue: [] }
      }
      return s
    case 'tick': {
      const [head, ...rest] = s.queue
      if (!head) return s
      return apply({ ...s, queue: rest }, head)
    }
    case 'key':
      return press(s, a.key)
    case 'speak':
      if (s.phase !== 'connected' || !s.wait?.speech || s.recording) return s
      return { ...flush(s), recording: true, nudge: null }
    case 'recorded':
      return s.recording ? spoken(s) : s
    case 'second':
      return s.phase === 'connected' || s.phase === 'handoff' ? { ...s, elapsed: s.elapsed + 1 } : s
  }
}

/** The delay before the next queued item plays. */
export const nextDelay = (s: CallState) => s.queue[0]?.delay ?? 500

/** The phone is in a live call (keys and the call clock work). */
export const isLive = (p: Phase) => p === 'connected' || p === 'handoff'

/**
 * What to read aloud since entry `from`: new hotline and agent lines, in order,
 * except lines flushed by a barge-in or a hang-up (shown, never spoken).
 */
export function toSpeak(s: CallState, from: number, lang: Lang = 'bn'): { id: number; text: string; agent: boolean }[] {
  const lines = s.entries.flatMap((e) =>
    e.kind === 'line' && e.speaker === 'ivr' && e.id > from && !e.silent ? [{ id: e.id, text: e.text[lang], agent: false }] : [],
  )
  const agent = s.agent.flatMap((a) => (a.id > from && !a.silent ? [{ id: a.id, text: a.text[lang], agent: true }] : []))
  return [...lines, ...agent].sort((a, b) => a.id - b.id)
}

/** Is this the step after `wait` became active (nothing left to play)? */
export const waiting = (s: CallState) => s.queue.length === 0 && s.wait !== null && !s.recording
