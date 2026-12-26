import type { AppConfig } from '../config/env.js'
import type { Clock } from '../common/clock.js'
import { AwajClient, AwajError } from './awaj.client.js'
import { jobClips, type CallJob } from './call-script.js'

export const CALL_PROVIDER = Symbol('CALL_PROVIDER')

export type PlaceCall = {
  /** Our WorkerCall id: sent along, and checked when the answer comes back. */
  callId: string
  requestId: string
  phone: string
  job: CallJob
  hookUrl: string
  /** Position in the batch (0-2). Only the simulator uses it. */
  index: number
}

export type CallReport =
  | { state: 'calling'; callId: string | null }
  | { state: 'answered'; callId: string | null; key: '1' | '2'; durationSec: number | null }
  | { state: 'no_answer'; callId: string | null; durationSec: number | null }
  | { state: 'failed'; callId: string | null }

export interface CallProvider {
  readonly name: 'simulated' | 'awaj'
  /** Rings a real phone. */
  readonly live: boolean
  place(c: PlaceCall): Promise<{ ref: string }>
  report(ref: string): Promise<CallReport>
}

/** Rings nobody. The three calls of a batch end as yes, no and no answer, a few seconds apart, so every state can be shown. */
export class SimulatedCalls implements CallProvider {
  readonly name = 'simulated'
  readonly live = false
  static readonly ENDS = [
    { afterMs: 4_000, key: '1' },
    { afterMs: 7_000, key: '2' },
    { afterMs: 10_000, key: null },
  ] as const

  constructor(private readonly clock: Clock) {}

  async place(c: PlaceCall): Promise<{ ref: string }> {
    return { ref: `sim:${this.clock.now().getTime()}:${c.index % SimulatedCalls.ENDS.length}:${c.callId}` }
  }

  async report(ref: string): Promise<CallReport> {
    const [, at, i, callId] = ref.split(':')
    const end = SimulatedCalls.ENDS[Number(i)]
    const seconds = Math.round(end.afterMs / 1000)
    if (this.clock.now().getTime() - Number(at) < end.afterMs) return { state: 'calling', callId }
    return end.key ? { state: 'answered', callId, key: end.key, durationSec: seconds } : { state: 'no_answer', callId, durationSec: null }
  }
}

const voice = (name: string) => ({ type: 'voice', name })

type SurveyCreated = { survey?: { id?: unknown } }
type SurveyResult = {
  isComplete?: boolean
  survey?: { metadata?: { call_id?: unknown } | null }
  numbers?: { status?: string; duration?: number | null; pressedKeys?: unknown[] }[]
}

/**
 * AwajDigital: one "direct survey" per call, so each helper's answer arrives on its own.
 * https://awajdigital.com/api-docs/surveys/direct
 */
export class AwajCalls implements CallProvider {
  readonly name = 'awaj'
  readonly live = true
  constructor(
    private readonly awaj: AwajClient,
    private readonly config: Pick<AppConfig, 'AWAJ_CALL_SENDER'>,
  ) {}

  async place(c: PlaceCall): Promise<{ ref: string }> {
    const r = await this.awaj.request<SurveyCreated>('POST', '/v1/surveys/direct-order', {
      request_id: c.requestId,
      sender: this.config.AWAJ_CALL_SENDER,
      phone_numbers: [c.phone],
      start_voices: jobClips(c.job).map(voice),
      question_voices: [voice('sohayok-question')],
      invalid_voice: voice('sohayok-invalid'),
      dtmf_options: [
        { key: '1', voices: [voice('sohayok-yes')] },
        { key: '2', voices: [voice('sohayok-no')] },
      ],
      metadata: { call_id: c.callId },
      webhook_url: c.hookUrl,
      config: { retry_count: 1 },
    })
    const id = r.survey?.id
    if (!Number.isSafeInteger(id)) throw new AwajError(200, 'bad_response')
    return { ref: String(id) }
  }

  async report(ref: string): Promise<CallReport> {
    if (!/^\d{1,16}$/.test(ref)) throw new AwajError(0, 'bad_ref')
    const r = await this.awaj.request<SurveyResult>('GET', `/surveys/${ref}/result`)
    const callId = typeof r.survey?.metadata?.call_id === 'string' ? r.survey.metadata.call_id : null
    const n = r.numbers?.[0]
    const durationSec = typeof n?.duration === 'number' ? Math.max(0, Math.round(n.duration)) : null
    // A wrong key first and then 1 or 2 is still an answer: the last valid key counts.
    const key = (n?.pressedKeys ?? []).map(String).filter((k): k is '1' | '2' => k === '1' || k === '2').at(-1)
    if (n?.status === 'answered' && key) return { state: 'answered', callId, key, durationSec }
    if (!r.isComplete) return { state: 'calling', callId }
    return n?.status === 'failed' ? { state: 'failed', callId } : { state: 'no_answer', callId, durationSec }
  }
}

export function callProvider(config: AppConfig, clock: Clock): CallProvider {
  return config.CALL_PROVIDER === 'awaj' ? new AwajCalls(new AwajClient(config), config) : new SimulatedCalls(clock)
}
