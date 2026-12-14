import { Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common'
import { z } from 'zod'
import { CurrentAuth, Roles } from '../auth/access.js'
import { OtpService } from '../auth/otp.service.js'
import { AuditService } from '../common/audit.service.js'
import { Clock } from '../common/clock.js'
import { badRequest, conflict, notFound } from '../common/errors.js'
import type { AuthContext } from '../common/http.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { addDays, dateOnly, dhakaDate, fromMinutes, isoDate, toMinutes } from '../common/time.js'
import { IdPipe, IdSchema, ZodPipe } from '../common/zod.pipe.js'
import { CONTRACT_LEAVE, CONTRACT_NOTICE } from '../domain/catalog.js'
import { fairWage, wageAllowed } from '../domain/fair-wage.js'
import { bookingWindow } from '../domain/ranker.js'
import { ContractsService } from './contracts.service.js'
import { Parties } from './parties.js'

const Draft = z.object({ workerId: IdSchema }).strict()
const Wage = z.object({ wage: z.number().int().min(1).max(200_000) }).strict()
const Accept = z.object({ code: z.string().regex(/^\d{6}$/) }).strict()
const End = z.object({ reason: z.enum(['replacement', 'moved', 'not_needed', 'other']) }).strict()

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end

@Controller()
export class ContractsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parties: Parties,
    private readonly contracts: ContractsService,
    private readonly otp: OtpService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** Draft the digital contract for a shortlisted worker. Asking twice returns the same draft. */
  @Roles('HOUSEHOLD')
  @Post('bookings/:id/contracts')
  @RateLimit({ name: 'contract-draft', limit: 30, windowSec: 3600, by: 'user' })
  async draft(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) bookingId: string, @Body(new ZodPipe(Draft)) body: z.infer<typeof Draft>) {
    const h = await this.parties.household(auth)
    const booking = await this.prisma.booking.findFirst({ where: { id: bookingId, householdId: h.id } })
    if (!booking) throw notFound()
    const existing = await this.prisma.contract.findUnique({ where: { bookingId_workerId: { bookingId, workerId: body.workerId } }, include: { household: true, subscription: true } })
    if (existing) return this.contracts.view(existing, 'household')
    if (booking.status !== 'open') throw conflict('booking_closed', 'This booking already has a contract.')

    const worker = await this.prisma.worker.findFirst({
      where: { id: body.workerId, status: 'ACTIVE', badge: { not: null } },
      include: { contracts: { where: { status: { in: ['active', 'signed'] } }, select: { startTime: true, endTime: true } } },
    })
    if (!worker) throw notFound('worker_not_found', 'This helper is not available.')
    if (booking.genderPreference !== 'any' && worker.gender !== booking.genderPreference) throw conflict('preference_mismatch', 'This helper does not match your preference.')
    if (!booking.services.some((s) => worker.services.includes(s))) throw conflict('service_mismatch', 'This helper does not offer the service you booked.')
    const win = bookingWindow(booking)
    if (worker.contracts.some((c) => overlaps(win, { start: toMinutes(c.startTime), end: toMinutes(c.endTime) }))) throw conflict('worker_busy', 'This helper already works during these hours.')

    const today = dhakaDate(this.clock.now())
    const from = isoDate(worker.availableFrom) > today ? isoDate(worker.availableFrom) : addDays(today, 1)
    const created = await this.prisma.$transaction(async (tx) => {
      const code = await this.contracts.nextCode(tx)
      return tx.contract.create({
        data: {
          code,
          bookingId,
          householdId: h.id,
          workerId: worker.id,
          wage: booking.fairMid,
          floor: booking.floor,
          rangeLow: booking.fairLow,
          rangeHigh: booking.fairHigh,
          startTime: booking.startTime,
          endTime: fromMinutes(win.end),
          duties: this.contracts.duties(booking.tasks),
          leave: CONTRACT_LEAVE,
          notice: CONTRACT_NOTICE,
          startDate: dateOnly(from),
          createdAt: this.clock.now(),
        },
        include: { household: true, subscription: true },
      })
    })
    return this.contracts.view(created, 'household')
  }

  @Roles('HOUSEHOLD', 'WORKER')
  @Get('contracts/:id')
  async get(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string) {
    const { contract, side } = await this.parties.contract(auth, id)
    // A worker sees an offer only after the household has signed it.
    if (side === 'worker' && !contract.householdAcceptedAt) throw notFound()
    return this.contracts.view(contract, side === 'household' ? 'household' : 'self')
  }

  /** The household may set the wage anywhere from the floor up, before anyone signs. */
  @Roles('HOUSEHOLD')
  @Patch('contracts/:id')
  async setWage(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Wage)) body: z.infer<typeof Wage>) {
    const { contract } = await this.parties.contract(auth, id)
    if (contract.status !== 'draft' || contract.householdAcceptedAt) throw conflict('contract_locked', 'The contract is already signed.')
    const b = contract.booking
    const band = fairWage({ area: b.areaId as never, flat: b.flat as never, tasks: b.tasks as never, hoursPerDay: b.hoursPerDay })
    const ok = wageAllowed(body.wage, band)
    if (!ok.ok) throw badRequest(ok.reason, ok.reason === 'below_floor' ? `The wage cannot be below the fair floor of Tk ${band.floor}.` : 'That wage is far above the fair range.')
    const updated = await this.prisma.contract.update({ where: { id: contract.id }, data: { wage: body.wage }, include: { household: true, subscription: true } })
    return this.contracts.view(updated, 'household')
  }

  /** Sends a one-time code to the caller's own phone, to sign this contract. */
  @Roles('HOUSEHOLD', 'WORKER')
  @Post('contracts/:id/otp')
  @HttpCode(202)
  @RateLimit({ name: 'contract-otp', limit: 6, windowSec: 3600, by: 'user' })
  async requestOtp(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string) {
    const { contract, side } = await this.parties.contract(auth, id)
    this.assertCanAccept(contract, side)
    const r = await this.otp.issue(auth.phone, 'CONTRACT_ACCEPT', {
      contextId: contract.id,
      allowDemo: true,
      message: (code) => `Shohayok: code ${code} signs contract ${contract.code} (Tk ${contract.wage}/month). / চুক্তি ${contract.code} সই করতে কোড ${code}।`,
    })
    return { sent: true, ...r }
  }

  /** Signing: each side accepts the same terms with a code sent to its own phone. */
  @Roles('HOUSEHOLD', 'WORKER')
  @Post('contracts/:id/accept')
  @HttpCode(200)
  @RateLimit({ name: 'contract-accept', limit: 10, windowSec: 600, by: 'user' })
  async accept(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Accept)) body: z.infer<typeof Accept>) {
    const { contract, side } = await this.parties.contract(auth, id)
    this.assertCanAccept(contract, side)
    if (!(await this.otp.verify(auth.phone, 'CONTRACT_ACCEPT', body.code, contract.id))) throw badRequest('otp_invalid', 'That code is wrong or has expired.')
    const now = this.clock.now()
    const updated = await this.prisma.$transaction(async (tx) => {
      if (side === 'household') {
        const n = await tx.contract.updateMany({ where: { id: contract.id, status: 'draft', householdAcceptedAt: null }, data: { householdAcceptedAt: now, status: 'signed' } })
        if (n.count !== 1) throw conflict('already_signed', 'Already signed.')
      } else {
        const n = await tx.contract.updateMany({ where: { id: contract.id, status: 'signed', workerAcceptedAt: null }, data: { workerAcceptedAt: now } })
        if (n.count !== 1) throw conflict('already_signed', 'Already accepted.')
      }
      await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: `contract.accept.${side}`, targetType: 'contract', targetId: contract.id, meta: { wage: contract.wage } }, tx)
      await this.contracts.activateIfReady(tx, contract.id)
      return tx.contract.findUniqueOrThrow({ where: { id: contract.id }, include: { household: true, subscription: true } })
    })
    return this.contracts.view(updated, side === 'household' ? 'household' : 'self')
  }

  /** Contract offers waiting for this worker. */
  @Roles('WORKER')
  @Get('worker/offers')
  async offers(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const rows = await this.prisma.contract.findMany({ where: { workerId: w.id, status: 'signed', workerAcceptedAt: null }, include: { household: true, subscription: true }, orderBy: { createdAt: 'desc' }, take: 5 })
    return Promise.all(rows.map((c) => this.contracts.view(c, 'self')))
  }

  /**
   * Ending a contract. With reason "replacement" the household gets a fresh booking for the
   * same need, with this worker left out of the shortlist (the replacement guarantee).
   */
  @Roles('HOUSEHOLD')
  @Post('contracts/:id/end')
  @HttpCode(200)
  async end(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(End)) body: z.infer<typeof End>) {
    const { contract } = await this.parties.contract(auth, id)
    if (!['draft', 'signed', 'active'].includes(contract.status)) throw conflict('contract_closed', 'This contract has already ended.')
    const now = this.clock.now()
    const status = contract.status === 'active' ? (body.reason === 'replacement' ? 'replaced' : 'ended') : 'cancelled'
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.contract.update({ where: { id: contract.id }, data: { status, endedAt: now, endReason: body.reason } })
      // Future shifts go; the record of past ones stays.
      await tx.shift.deleteMany({ where: { contractId: contract.id, date: { gt: dateOnly(dhakaDate(now)) }, checkInAt: null } })
      let replacementBookingId: string | null = null
      if (body.reason === 'replacement') {
        const b = contract.booking
        const fresh = await tx.booking.create({
          data: { householdId: b.householdId, services: b.services, schedule: b.schedule, areaId: b.areaId, flat: b.flat, tasks: b.tasks, hoursPerDay: b.hoursPerDay, startTime: b.startTime, specialNeeds: b.specialNeeds, language: b.language, genderPreference: b.genderPreference, fairLow: b.fairLow, fairMid: b.fairMid, fairHigh: b.fairHigh, floor: b.floor, createdAt: now },
        })
        replacementBookingId = fresh.id
        // The paid quarter carries over to the replacement.
        if (contract.subscription?.status === 'active') await tx.subscription.update({ where: { id: contract.subscription.id }, data: { contractId: null } })
      } else if (contract.status !== 'active') {
        await tx.booking.update({ where: { id: contract.bookingId }, data: { status: 'open' } })
      }
      await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: 'contract.end', targetType: 'contract', targetId: contract.id, meta: { reason: body.reason, status } }, tx)
      return { status, replacementBookingId, excludeWorkerId: contract.workerId }
    })
    return result
  }

  private assertCanAccept(c: { status: string; householdAcceptedAt: Date | null; workerAcceptedAt: Date | null }, side: 'household' | 'worker') {
    if (side === 'household' && (c.status !== 'draft' || c.householdAcceptedAt)) throw conflict('already_signed', 'Already signed.')
    if (side === 'worker' && (c.status !== 'signed' || c.workerAcceptedAt)) throw c.householdAcceptedAt ? conflict('already_signed', 'Already accepted.') : notFound()
  }
}
