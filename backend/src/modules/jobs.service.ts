import { Inject, Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common'
import { CONFIG, type AppConfig } from '../config/env.js'
import { Clock } from '../common/clock.js'
import { PrismaService } from '../common/prisma.service.js'
import { addDays, dateOnly, dhakaDate, dhakaInstant, isoDate } from '../common/time.js'
import { OVERTIME_GRACE_MIN } from '../ai/attendance.js'
import { CallsService } from './calls.service.js'
import { ContractsService } from './contracts.service.js'
import { ShiftsService } from './shifts.service.js'

/**
 * Background checks: overtime past the contract (Guide Step 6) every five minutes,
 * the rolling shift schedule, and phone calls nobody is watching. Each run is safe to repeat.
 */
@Injectable()
export class JobsService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger('Jobs')
  private timer: NodeJS.Timeout | null = null

  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
    private readonly contracts: ContractsService,
    private readonly calls: CallsService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.config.jobsEnabled) return
    this.timer = setInterval(() => void this.tick().catch((e: unknown) => this.log.error(e instanceof Error ? e.message : String(e))), 5 * 60_000)
    this.timer.unref()
    void this.tick().catch(() => undefined)
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer)
  }

  async tick(): Promise<{ overtime: number; scheduled: number; calls: number }> {
    return { overtime: await this.overtimeSweep(), scheduled: await this.extendSchedules(), calls: await this.calls.sweep() }
  }

  /** Shifts still open 20 minutes past their end raise an overtime alert, once. */
  async overtimeSweep(): Promise<number> {
    const now = this.clock.now()
    const today = dhakaDate(now)
    const open = await this.prisma.shift.findMany({ where: { date: { gte: dateOnly(addDays(today, -1)), lte: dateOnly(today) }, checkInAt: { not: null }, checkOutAt: null, overtimeAlertAt: null } })
    let raised = 0
    for (const s of open) {
      if (now.getTime() <= dhakaInstant(isoDate(s.date), s.end).getTime() + OVERTIME_GRACE_MIN * 60_000) continue
      const kinds = await this.shifts.raiseAnomalies(s)
      if (kinds.length) raised += 1
    }
    return raised
  }

  async extendSchedules(): Promise<number> {
    const today = dhakaDate(this.clock.now())
    const active = await this.prisma.contract.findMany({ where: { status: 'active' }, select: { id: true, workerId: true, startTime: true, endTime: true, startDate: true } })
    let n = 0
    for (const c of active) {
      const from = c.startDate && isoDate(c.startDate) > today ? isoDate(c.startDate) : today
      n += await this.contracts.scheduleShifts(this.prisma, c, from)
    }
    return n
  }
}
