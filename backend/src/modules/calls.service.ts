import { Inject, Injectable, Logger } from '@nestjs/common'
import type { Booking, Prisma, WorkerCall } from '../../generated/prisma/client.js'
import { CONFIG, type AppConfig } from '../config/env.js'
import { Clock } from '../common/clock.js'
import { randomToken, sha256 } from '../common/crypto.js'
import { conflict, notFound, tooMany } from '../common/errors.js'
import { PrismaService } from '../common/prisma.service.js'
import { dhakaDate, dhakaInstant, dhakaMinutes } from '../common/time.js'
import { CALL_PROVIDER, type CallProvider } from '../telephony/call.provider.js'

export const CALL_POLICY = {
  perBatch: 3,
  perWorkerPerDay: 3,
  perHouseholdPerDay: 15,
  /** Dhaka time, in minutes: 9 AM to 8 PM. */
  opens: 9 * 60,
  closes: 20 * 60,
  /** How often one call may be looked up at the provider while a page is watching. */
  checkEveryMs: 4_000,
  /** With no answer from the provider by then, the call is closed. */
  giveUpMs: 20 * 60_000,
} as const

const OPEN = ['queued', 'calling'] as const
/** These rang nobody, so they do not count and may be asked again. */
const REASKABLE = ['failed', 'skipped'] as const

export type CallsView = {
  /** False when no provider is set up: the page then hides the button. */
  enabled: boolean
  /** Demo calls: no phone rings. */
  simulated: boolean
  calls: { workerId: string; status: WorkerCall['status']; askedAt: string }[]
}

type Asked = { row: WorkerCall; phone: string; token: string; index: number }

/** Asks the shortlisted helpers, by phone and all at once, whether they are free for a booking. */
@Injectable()
export class CallsService {
  private readonly log = new Logger('Calls')
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    @Inject(CALL_PROVIDER) private readonly provider: CallProvider,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  get enabled(): boolean {
    return this.provider.live || this.config.DEMO_MODE
  }

  async view(bookingId: string): Promise<CallsView> {
    const open = await this.prisma.workerCall.findMany({ where: { bookingId, status: 'calling' } })
    await Promise.all(open.map((c) => this.refresh(c)))
    const rows = await this.prisma.workerCall.findMany({ where: { bookingId }, orderBy: { askedAt: 'asc' } })
    return { enabled: this.enabled, simulated: !this.provider.live, calls: rows.map((c) => ({ workerId: c.workerId, status: c.status, askedAt: c.askedAt.toISOString() })) }
  }

  /** `workerIds` comes from our own ranking, never from the browser. */
  async ask(booking: Booking, workerIds: string[]): Promise<CallsView> {
    if (!this.enabled) throw notFound()
    if (booking.status !== 'open') throw conflict('booking_closed', 'This booking already has a contract.')
    const now = this.clock.now()
    const minutes = dhakaMinutes(now)
    if (this.provider.live && (minutes < CALL_POLICY.opens || minutes >= CALL_POLICY.closes)) throw conflict('call_hours', 'We call helpers between 9 AM and 8 PM. Please try again then.')

    const asked = await this.claim(booking, workerIds.slice(0, CALL_POLICY.perBatch), now)
    // Placed after the commit: a slow provider must not hold locks, and a crash leaves a row the job closes.
    await Promise.all(asked.map((a) => this.place(booking, a)))
    return this.view(booking.id)
  }

  /** Writes the calls down before any phone rings. The locks make two clicks, or two bookings, count together. */
  private claim(booking: Booking, workerIds: string[], now: Date): Promise<Asked[]> {
    const dayStart = dhakaInstant(dhakaDate(now), '00:00')
    const rang: Prisma.WorkerCallWhereInput = { askedAt: { gte: dayStart }, status: { notIn: [...REASKABLE] } }
    return this.prisma.$transaction(async (tx) => {
      for (const key of [`calls:h:${booking.householdId}`, ...[...workerIds].sort().map((id) => `calls:w:${id}`)]) await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`
      const [workers, existing] = await Promise.all([
        tx.worker.findMany({ where: { id: { in: workerIds } }, include: { user: { select: { phone: true, status: true } } } }),
        tx.workerCall.findMany({ where: { bookingId: booking.id } }),
      ])
      // Daily limits protect people from ringing phones, and the bill. A simulated call does neither.
      let budget = this.provider.live ? CALL_POLICY.perHouseholdPerDay - (await tx.workerCall.count({ where: { ...rang, booking: { householdId: booking.householdId } } })) : Infinity
      const out: Asked[] = []
      let wanted = 0
      for (const id of workerIds) {
        const w = workers.find((x) => x.id === id)
        const before = existing.find((c) => c.workerId === id)
        if (!w || (before && !REASKABLE.some((s) => s === before.status))) continue
        wanted += 1
        const callable =
          w.callsAllowedAt !== null &&
          w.status === 'ACTIVE' &&
          w.user.status === 'ACTIVE' &&
          // Made-up people have made-up numbers, which may belong to someone.
          !(this.provider.live && w.synthetic) &&
          (!this.provider.live || (await tx.workerCall.count({ where: { ...rang, workerId: id } })) < CALL_POLICY.perWorkerPerDay)
        if (callable && budget <= 0) continue
        const token = randomToken(32)
        const data = { status: callable ? ('queued' as const) : ('skipped' as const), provider: this.provider.name, hookTokenHash: sha256(token), providerRef: null, pressedKey: null, durationSec: null, askedAt: now, checkedAt: null, endedAt: callable ? null : now }
        const row = before
          ? await tx.workerCall.update({ where: { id: before.id }, data })
          : await tx.workerCall.create({ data: { ...data, bookingId: booking.id, workerId: id, requestId: randomToken(24), createdAt: now } })
        if (!callable) continue
        budget -= 1
        out.push({ row, phone: w.user.phone, token, index: out.length })
      }
      if (wanted > 0 && out.length === 0 && budget <= 0) throw tooMany('You have asked many helpers today. Please try again tomorrow.')
      return out
    })
  }

  private async place(booking: Booking, a: Asked): Promise<void> {
    try {
      const { ref } = await this.provider.place({ callId: a.row.id, requestId: a.row.requestId, phone: a.phone, job: booking, index: a.index, hookUrl: `${this.config.PUBLIC_API_URL}/api/webhooks/awaj/${a.token}` })
      await this.prisma.workerCall.updateMany({ where: { id: a.row.id, status: 'queued' }, data: { status: 'calling', providerRef: ref } })
    } catch (err) {
      this.log.error(`call ${a.row.id} not placed: ${err instanceof Error ? err.message : 'unknown error'}`)
      await this.prisma.workerCall.updateMany({ where: { id: a.row.id, status: 'queued' }, data: { status: 'failed', endedAt: this.clock.now() } })
    }
  }

  /** Asks the provider how one call went. Safe to run many times, and at the same time. */
  private async refresh(c: WorkerCall, hintedRef?: string): Promise<void> {
    const ref = c.providerRef ?? hintedRef
    if (!ref) return
    const now = this.clock.now()
    if (this.provider.live) {
      // One look per call per few seconds, however many pages and webhooks ask.
      const mine = await this.prisma.workerCall.updateMany({ where: { id: c.id, OR: [{ checkedAt: null }, { checkedAt: { lt: new Date(now.getTime() - CALL_POLICY.checkEveryMs) } }] }, data: { checkedAt: now } })
      if (mine.count !== 1) return
    }
    try {
      const r = await this.provider.report(ref)
      // The report must be about this very call. Without that proof a reference from outside is worth nothing.
      if (r.callId !== c.id && (r.callId !== null || !c.providerRef)) {
        this.log.warn(`report for call ${c.id} names another call`)
        return
      }
      if (r.state !== 'calling') {
        const status = r.state === 'answered' ? (r.key === '1' ? 'available' : 'unavailable') : r.state
        await this.prisma.workerCall.updateMany({
          // 'failed' too: a request that timed out may still have rung her phone.
          where: { id: c.id, askedAt: c.askedAt, status: { in: [...OPEN, 'failed'] } },
          data: { status, providerRef: ref, pressedKey: r.state === 'answered' ? r.key : null, durationSec: 'durationSec' in r ? r.durationSec : null, endedAt: now },
        })
        return
      }
    } catch (err) {
      this.log.warn(`call ${c.id} not checked: ${err instanceof Error ? err.message : 'unknown error'}`)
    }
    if (now.getTime() - c.askedAt.getTime() > CALL_POLICY.giveUpMs) await this.prisma.workerCall.updateMany({ where: { id: c.id, askedAt: c.askedAt, status: { in: [...OPEN] } }, data: { status: 'no_answer', endedAt: now } })
  }

  /** The provider says a call ended. The token finds the call; nothing else in the message is believed. */
  async nudge(token: string, surveyId: number | null): Promise<void> {
    const c = await this.prisma.workerCall.findUnique({ where: { hookTokenHash: sha256(token) } })
    if (!c || c.provider !== this.provider.name || !['queued', 'calling', 'failed'].includes(c.status)) return
    // The nudge means there is news, so it does not wait for the few seconds between looks.
    await this.refresh({ ...(await this.prisma.workerCall.update({ where: { id: c.id }, data: { checkedAt: null } })) }, surveyId === null ? undefined : String(surveyId))
  }

  /** Background: closes calls nobody is watching and any left over from a crash. */
  async sweep(): Promise<number> {
    const now = this.clock.now()
    const lost = await this.prisma.workerCall.updateMany({ where: { status: 'queued', askedAt: { lt: new Date(now.getTime() - 5 * 60_000) } }, data: { status: 'failed', endedAt: now } })
    const open = await this.prisma.workerCall.findMany({ where: { status: 'calling', askedAt: { lt: new Date(now.getTime() - 60_000) } }, orderBy: { askedAt: 'asc' }, take: 50 })
    for (const c of open) await this.refresh(c)
    return lost.count + open.length
  }
}
