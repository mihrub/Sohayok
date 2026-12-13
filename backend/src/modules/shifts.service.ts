import { Inject, Injectable } from '@nestjs/common'
import type { Prisma, Shift } from '../../generated/prisma/client.js'
import { shiftAnomalies } from '../ai/attendance.js'
import { caseTypeFor, classify } from '../ai/distress.js'
import { CONFIG, type AppConfig } from '../config/env.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { badRequest, conflict, tooMany } from '../common/errors.js'
import { PrismaService, type Tx } from '../common/prisma.service.js'
import { addDays, dateOnly, dhakaDate, dhakaInstant, dhakaTime, isoDate, weekday } from '../common/time.js'
import { qrRows } from './gate-pass.service.js'
import { ReputationService } from './reputation.service.js'
import { SupportService } from './support.service.js'

export type CheckMethod = 'qr' | 'otp' | 'missed-call'
export type ShiftView = {
  id: string
  contractId: string
  date: string
  start: string
  end: string
  checkIn?: { time: string; method: CheckMethod }
  checkOut?: { time: string; method: CheckMethod }
  confirmation?: { channel: 'app' | 'hotline'; result: 'green' | 'yellow'; time: string }
  overtimeAlert?: boolean
  rating?: number
}

/** Which desk a worker's problem goes to: safety first, then what her words are about, then pay. */
export function caseKindFor(i: { safe?: boolean; paid?: boolean; topics: string[] }): string {
  return i.safe === false ? 'safety' : i.topics.length ? caseTypeFor(i.topics as Parameters<typeof caseTypeFor>[0]).type : i.paid === false ? 'wage' : 'other'
}

/** A day can be confirmed once she has checked in, or once its hours are over; and only once. */
export function canConfirm(s: Shift, now: Date): boolean {
  return !s.confirmationAt && (!!s.checkInAt || now >= dhakaInstant(isoDate(s.date), s.end))
}

export const MAX_CODE_ATTEMPTS = 5
const EARLY_MIN = 60

export function shiftView(s: Shift): ShiftView {
  return {
    id: s.id,
    contractId: s.contractId,
    date: isoDate(s.date),
    start: s.start,
    end: s.end,
    ...(s.checkInAt ? { checkIn: { time: dhakaTime(s.checkInAt), method: (s.checkInMethod ?? 'otp') as CheckMethod } } : {}),
    ...(s.checkOutAt ? { checkOut: { time: dhakaTime(s.checkOutAt), method: (s.checkOutMethod ?? 'otp') as CheckMethod } } : {}),
    ...(s.confirmationAt ? { confirmation: { channel: (s.confirmationChannel ?? 'app') as 'app' | 'hotline', result: (s.confirmationResult ?? 'green') as 'green' | 'yellow', time: dhakaTime(s.confirmationAt) } } : {}),
    ...(s.overtimeAlertAt ? { overtimeAlert: true } : {}),
    ...(s.householdRating ? { rating: s.householdRating } : {}),
  }
}

/** Saturday of the working week (Saturday to Thursday) that holds `today`. */
export function weekStart(today: string): string {
  return addDays(today, -((weekday(today) + 1) % 7))
}

type Proof = { method: CheckMethod; code?: string; token?: string; location?: { lat: number; lng: number } }

@Injectable()
export class ShiftsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly reputation: ReputationService,
    private readonly support: SupportService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  /** The 4-digit door code a household reads out, different for every shift. */
  doorCode(shiftId: string): string {
    return String(parseInt(this.crypto.derive('door-code', shiftId).slice(0, 8), 16) % 10_000).padStart(4, '0')
  }
  doorToken(s: { id: string; date: Date }): string {
    return this.crypto.sign('door', { s: s.id, d: isoDate(s.date) })
  }
  door(s: Shift) {
    const token = this.doorToken(s)
    return { code: this.doorCode(s.id), token, qr: qrRows(`shohayok:door:${token}`) }
  }

  /** Checks the proof a worker is at the door: the household's QR, its code, or (from the IVR) her own number. */
  private async checkProof(s: Shift, p: Proof, source: 'app' | 'ivr'): Promise<void> {
    if (p.method === 'missed-call') {
      // A missed call is proven by the telephony provider's caller ID, so it only comes from the IVR.
      if (source !== 'ivr') throw badRequest('use_hotline', 'Give a missed call to the hotline to check in this way.')
      return
    }
    if (s.codeAttempts >= MAX_CODE_ATTEMPTS) throw tooMany('Too many wrong codes for this shift. Check in through the hotline.')
    let ok = false
    if (p.method === 'qr' && p.token) {
      const raw = p.token.startsWith('shohayok:door:') ? p.token.slice('shohayok:door:'.length) : p.token
      const t = this.crypto.verify<{ s?: string; d?: string }>('door', raw)
      ok = !!t && t.s === s.id && t.d === isoDate(s.date)
    } else if (p.method === 'otp' && p.code) {
      ok = /^\d{4}$/.test(p.code) && p.code === this.doorCode(s.id)
    }
    if (!ok) {
      await this.prisma.shift.update({ where: { id: s.id }, data: { codeAttempts: { increment: 1 } } })
      throw badRequest('door_code_invalid', 'That door code is not right.')
    }
  }

  async checkIn(s: Shift, p: Proof, source: 'app' | 'ivr'): Promise<Shift> {
    const now = this.clock.now()
    const today = dhakaDate(now)
    if (isoDate(s.date) !== today) throw conflict('not_today', 'This shift is not today.')
    if (s.checkInAt) throw conflict('already_checked_in', 'Already checked in.')
    const opens = dhakaInstant(today, s.start).getTime() - EARLY_MIN * 60_000
    const closes = dhakaInstant(today, s.end).getTime()
    // Demo mode keeps the window open all day, so a presentation can run at any hour.
    if (!this.config.DEMO_MODE && (now.getTime() < opens || now.getTime() > closes)) throw conflict('outside_window', 'Check-in opens an hour before the shift and closes when it ends.')
    await this.checkProof(s, p, source)
    const done = await this.prisma.shift.updateMany({
      where: { id: s.id, checkInAt: null },
      data: { checkInAt: now, checkInMethod: p.method, checkInLat: p.location?.lat ?? null, checkInLng: p.location?.lng ?? null },
    })
    if (done.count !== 1) throw conflict('already_checked_in', 'Already checked in.')
    return this.prisma.shift.findUniqueOrThrow({ where: { id: s.id } })
  }

  async checkOut(s: Shift, p: Proof, source: 'app' | 'ivr'): Promise<{ shift: Shift; alerts: string[] }> {
    if (!s.checkInAt) throw conflict('not_checked_in', 'Check in first.')
    if (s.checkOutAt) throw conflict('already_checked_out', 'Already checked out.')
    await this.checkProof(s, p, source)
    const now = this.clock.now()
    const done = await this.prisma.shift.updateMany({
      where: { id: s.id, checkOutAt: null },
      data: { checkOutAt: now, checkOutMethod: p.method, checkOutLat: p.location?.lat ?? null, checkOutLng: p.location?.lng ?? null },
    })
    if (done.count !== 1) throw conflict('already_checked_out', 'Already checked out.')
    const shift = await this.prisma.shift.findUniqueOrThrow({ where: { id: s.id } })
    const alerts = await this.raiseAnomalies(shift)
    return { shift: (await this.prisma.shift.findUniqueOrThrow({ where: { id: s.id } })), alerts }
  }

  /** Writes overtime and late-night alerts for a shift; each kind once per shift. */
  async raiseAnomalies(s: Shift, db: Tx = this.prisma): Promise<string[]> {
    const found = shiftAnomalies({ date: isoDate(s.date), start: s.start, end: s.end, checkInAt: s.checkInAt, checkOutAt: s.checkOutAt }, this.clock.now())
    if (found.length === 0) return []
    await db.safetyAlert.createMany({
      data: found.map((a) => ({ kind: a.kind, shiftId: s.id, workerId: s.workerId, severity: a.severity, detail: a.detail as unknown as Prisma.InputJsonValue, createdAt: this.clock.now() })),
      skipDuplicates: true,
    })
    if (found.some((a) => a.kind === 'overtime') && !s.overtimeAlertAt) await db.shift.update({ where: { id: s.id }, data: { overtimeAlertAt: this.clock.now() } })
    return found.map((a) => a.kind)
  }

  /**
   * The worker's end-of-day confirmation (Guide Step 7). A yellow day, an unpaid or unsafe
   * answer, or distress in her words opens a case and hands it to a person.
   */
  async confirm(s: Shift, input: { result: 'green' | 'yellow'; paid?: boolean; safe?: boolean; note?: string; channel: 'app' | 'hotline' }, openedById: string | null) {
    if (s.confirmationAt) throw conflict('already_confirmed', 'This day is already confirmed.')
    const now = this.clock.now()
    if (!s.checkInAt && now < dhakaInstant(isoDate(s.date), s.end)) throw conflict('too_early', 'Confirm the day after the work ends.')
    const tone = input.note ? classify(input.note) : null
    const unhappy = input.result === 'yellow' || input.paid === false || input.safe === false || (tone !== null && tone.distress !== 'low')
    const result = unhappy ? 'yellow' : 'green'
    const done = await this.prisma.shift.updateMany({
      where: { id: s.id, confirmationAt: null },
      data: { confirmationAt: now, confirmationChannel: input.channel, confirmationResult: result, welfarePaid: input.paid ?? null, welfareSafe: input.safe ?? null, voiceNote: input.note?.slice(0, 1000) ?? null },
    })
    if (done.count !== 1) throw conflict('already_confirmed', 'This day is already confirmed.')
    let opened: Awaited<ReturnType<SupportService['open']>> | null = null
    if (unhappy) {
      const topics = tone?.topics ?? []
      const kind = caseKindFor({ safe: input.safe, paid: input.paid, topics })
      opened = await this.support.open({
        type: kind as never,
        description: input.note ?? null,
        openedById,
        workerId: s.workerId,
        contractId: s.contractId,
        source: input.channel === 'hotline' ? 'ivr' : 'app',
        ivrScenario: input.channel === 'hotline' ? 'problem' : null,
      })
    }
    await this.reputation.recompute(s.workerId)
    return { shift: shiftView(await this.prisma.shift.findUniqueOrThrow({ where: { id: s.id } })), analysis: tone, case: opened }
  }

  async week(contractId: string) {
    const today = dhakaDate(this.clock.now())
    const from = weekStart(today)
    const rows = await this.prisma.shift.findMany({ where: { contractId, date: { gte: dateOnly(from), lte: dateOnly(addDays(from, 5)) } }, orderBy: { date: 'asc' } })
    return { from, today, shifts: rows.map(shiftView) }
  }
}
