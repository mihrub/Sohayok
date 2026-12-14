import { Injectable } from '@nestjs/common'
import type { Contract, Prisma } from '../../generated/prisma/client.js'
import { Clock } from '../common/clock.js'
import { nextNumber } from '../common/counters.js'
import { L, type Localized } from '../common/localized.js'
import { PrismaService, type Tx } from '../common/prisma.service.js'
import { addDays, dateOnly, dhakaDate, isoDate, weekday } from '../common/time.js'
import { AREA_NAMES, CONTRACT_LEAVE, CONTRACT_NOTICE, DUTIES, TASK_LABELS, type AreaId, type TaskId } from '../domain/catalog.js'
import { WorkersService, type WorkerView } from './workers.service.js'

export const FRIDAY = 5
export const SHIFT_HORIZON_DAYS = 14

export type ContractView = {
  key: string
  id: string
  status: Contract['status']
  worker: WorkerView
  household: { name: Localized; area: Localized }
  wage: number
  range: { low: number; mid: number; high: number; floor: number }
  hours: { start: string; end: string }
  duties: Localized[]
  leave: Localized
  notice: Localized
  trialDay: boolean
  replacementGuarantee: boolean
  stepneyAddOn: { price: number; perMonth: boolean; comingNext: boolean }
  startDate: string | null
  acceptance: { household: string | null; worker: string | null }
  subscription: { status: string; startsAt: string | null; endsAt: string | null; pricePerQuarter: number } | null
  bookingId: string
}

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workers: WorkersService,
    private readonly clock: Clock,
  ) {}

  duties(tasks: string[]): Localized[] {
    return tasks.map((t) => DUTIES[t as TaskId] ?? TASK_LABELS[t as TaskId] ?? L(t, t))
  }

  async nextCode(db: Tx): Promise<string> {
    const year = dhakaDate(this.clock.now()).slice(0, 4)
    const n = await nextNumber(db, `contract:${year}`, 400)
    return `SH-${year}-${String(n).padStart(4, '0')}`
  }

  async view(c: Contract & { household: { nameBn: string; nameEn: string; areaId: string }; subscription: { status: string; startsAt: Date | null; endsAt: Date | null; pricePerQuarter: number } | null }, audience: 'household' | 'self'): Promise<ContractView> {
    const worker = (await this.workers.view(c.workerId, audience))!
    return {
      key: c.id,
      id: c.code,
      status: c.status,
      worker,
      household: { name: L(c.household.nameBn || 'একটি পরিবার', c.household.nameEn || 'A household'), area: AREA_NAMES[c.household.areaId as AreaId] },
      wage: c.wage,
      range: { low: c.rangeLow, mid: Math.max(c.floor, Math.round((c.rangeLow + c.rangeHigh) / 2 / 100) * 100), high: c.rangeHigh, floor: c.floor },
      hours: { start: c.startTime, end: c.endTime },
      duties: c.duties as Localized[],
      leave: (c.leave as Localized) ?? CONTRACT_LEAVE,
      notice: (c.notice as Localized) ?? CONTRACT_NOTICE,
      trialDay: c.trialDay,
      replacementGuarantee: c.replacementGuarantee,
      stepneyAddOn: { price: 500, perMonth: true, comingNext: true },
      startDate: c.startDate ? isoDate(c.startDate) : null,
      acceptance: { household: c.householdAcceptedAt?.toISOString() ?? null, worker: c.workerAcceptedAt?.toISOString() ?? null },
      subscription: c.subscription ? { status: c.subscription.status, startsAt: c.subscription.startsAt?.toISOString() ?? null, endsAt: c.subscription.endsAt?.toISOString() ?? null, pricePerQuarter: c.subscription.pricePerQuarter } : null,
      bookingId: c.bookingId,
    }
  }

  /**
   * A contract goes live once both sides have accepted and the quarter is paid.
   * Idempotent: calling it again changes nothing.
   */
  async activateIfReady(db: Tx, contractId: string): Promise<boolean> {
    const c = await db.contract.findUnique({ where: { id: contractId }, include: { subscription: true } })
    if (!c || c.status !== 'signed' || !c.householdAcceptedAt || !c.workerAcceptedAt || c.subscription?.status !== 'active') return false
    const now = this.clock.now()
    const today = dhakaDate(now)
    const start = c.startDate && isoDate(c.startDate) > today ? isoDate(c.startDate) : addDays(today, 1)
    const done = await db.contract.updateMany({ where: { id: c.id, status: 'signed' }, data: { status: 'active', activatedAt: now, startDate: dateOnly(start) } })
    if (done.count !== 1) return false
    await db.booking.update({ where: { id: c.bookingId }, data: { status: 'contracted' } })
    await this.scheduleShifts(db, { id: c.id, workerId: c.workerId, startTime: c.startTime, endTime: c.endTime }, start)
    return true
  }

  /** Rolling schedule: every day but Friday (the weekly day off), up to two weeks ahead. */
  async scheduleShifts(db: Tx, c: { id: string; workerId: string; startTime: string; endTime: string }, from: string, days = SHIFT_HORIZON_DAYS): Promise<number> {
    const rows: Prisma.ShiftCreateManyInput[] = []
    for (let i = 0; i < days; i++) {
      const date = addDays(from, i)
      if (weekday(date) === FRIDAY) continue
      rows.push({ contractId: c.id, workerId: c.workerId, date: dateOnly(date), start: c.startTime, end: c.endTime })
    }
    const res = await db.shift.createMany({ data: rows, skipDuplicates: true })
    return res.count
  }
}
