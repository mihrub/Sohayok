import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common'
import { z } from 'zod'
import { checkReview } from '../ai/review-anomaly.js'
import { CurrentAuth, Roles } from '../auth/access.js'
import { AuditService } from '../common/audit.service.js'
import { Clock } from '../common/clock.js'
import { conflict, notFound } from '../common/errors.js'
import type { AuthContext } from '../common/http.js'
import { L } from '../common/localized.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { dateOnly, dhakaDate, isoDate } from '../common/time.js'
import { IdPipe, ZodPipe } from '../common/zod.pipe.js'
import { AREA_NAMES, type AreaId } from '../domain/catalog.js'
import { ContractsService } from './contracts.service.js'
import { Parties } from './parties.js'
import { ReputationService } from './reputation.service.js'
import { ShiftsService, shiftView } from './shifts.service.js'
import { SosService } from './sos.service.js'

const Location = z.object({ lat: z.number().min(20).max(27), lng: z.number().min(88).max(93) }).strict()
const Check = z
  .object({ method: z.enum(['qr', 'otp']), code: z.string().regex(/^\d{4}$/).optional(), token: z.string().max(600).optional(), location: Location.optional() })
  .strict()
  .refine((b) => (b.method === 'otp' ? !!b.code : !!b.token), 'Send the door code or the scanned QR')
const Confirm = z.object({ result: z.enum(['green', 'yellow']), paid: z.boolean().optional(), safe: z.boolean().optional(), note: z.string().trim().max(1000).optional() }).strict()
const Rating = z.object({ rating: z.number().int().min(1).max(5) }).strict()
const ReviewInput = z.object({ rating: z.number().int().min(1).max(5), text: z.string().trim().min(3).max(600) }).strict()
const Sos = z.object({ shiftId: z.string().max(40).optional(), location: Location.optional() }).strict()

@Controller()
export class ShiftsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parties: Parties,
    private readonly shifts: ShiftsService,
    private readonly contracts: ContractsService,
    private readonly reputation: ReputationService,
    private readonly sos: SosService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** The household's attendance page: this week, today's door code, and what is due. */
  @Roles('HOUSEHOLD')
  @Get('household/attendance')
  async attendance(@CurrentAuth() auth: AuthContext) {
    const h = await this.parties.household(auth)
    const c = await this.prisma.contract.findFirst({ where: { householdId: h.id, status: 'active' }, orderBy: { activatedAt: 'desc' }, include: { household: true, subscription: true } })
    if (!c) return { contract: null, week: null, today: null, door: null, salary: null, review: null }
    const today = dhakaDate(this.clock.now())
    const month = today.slice(0, 7)
    const [week, todayShift, paid, confirmedDays, reviewed, slips] = await Promise.all([
      this.shifts.week(c.id),
      this.prisma.shift.findFirst({ where: { contractId: c.id, date: dateOnly(today) } }),
      this.prisma.payment.findFirst({ where: { contractId: c.id, kind: 'salary', period: month, status: 'succeeded' }, select: { id: true, completedAt: true } }),
      this.prisma.shift.count({ where: { contractId: c.id, confirmationAt: { not: null }, date: { gte: dateOnly(`${month}-01`) } } }),
      this.prisma.review.findFirst({ where: { contractId: c.id, date: { gte: dateOnly(`${month}-01`) } }, select: { id: true } }),
      // The same pay slips the worker sees, for this contract only. Where her pay lands stays hers.
      this.prisma.payslip.findMany({ where: { contractId: c.id }, orderBy: { month: 'desc' }, take: 6 }),
    ])
    return {
      contract: await this.contracts.view(c, 'household'),
      week,
      today: todayShift ? shiftView(todayShift) : null,
      door: todayShift && !todayShift.checkOutAt ? this.shifts.door(todayShift) : null,
      salary: {
        month,
        wage: c.wage,
        confirmedDays,
        paid: !!paid,
        paidAt: paid?.completedAt?.toISOString() ?? null,
        slips: slips.map((p) => ({ month: p.month, gross: p.gross, deductions: p.deductions, net: p.net, confirmedDays: p.confirmedDays, paidAt: p.createdAt.toISOString(), synthetic: p.synthetic })),
      },
      review: { month, given: !!reviewed },
    }
  }

  /** The worker's day: today's shifts with where and when, and offers waiting for her. */
  @Roles('WORKER')
  @Get('worker/today')
  async today(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const today = dhakaDate(this.clock.now())
    const rows = await this.prisma.shift.findMany({
      where: { workerId: w.id, date: dateOnly(today), contract: { status: 'active' } },
      orderBy: { start: 'asc' },
      include: { contract: { include: { household: true } } },
    })
    const next = await this.prisma.shift.findFirst({ where: { workerId: w.id, date: { gt: dateOnly(today) }, contract: { status: 'active' } }, orderBy: [{ date: 'asc' }, { start: 'asc' }] })
    return {
      today,
      shifts: rows.map((s) => ({
        ...shiftView(s),
        contract: { key: s.contract.id, id: s.contract.code, wage: s.contract.wage, household: { name: L(s.contract.household.nameBn || 'একটি পরিবার', s.contract.household.nameEn || 'A household'), area: AREA_NAMES[s.contract.household.areaId as AreaId] } },
      })),
      next: next ? shiftView(next) : null,
    }
  }

  @Roles('WORKER')
  @Post('shifts/:id/check-in')
  @HttpCode(200)
  @RateLimit({ name: 'check', limit: 20, windowSec: 600, by: 'user' })
  async checkIn(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Check)) body: z.infer<typeof Check>) {
    const s = await this.ownShift(auth, id)
    return shiftView(await this.shifts.checkIn(s, body, 'app'))
  }

  @Roles('WORKER')
  @Post('shifts/:id/check-out')
  @HttpCode(200)
  @RateLimit({ name: 'check', limit: 20, windowSec: 600, by: 'user' })
  async checkOut(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Check)) body: z.infer<typeof Check>) {
    const s = await this.ownShift(auth, id)
    const r = await this.shifts.checkOut(s, body, 'app')
    return { ...shiftView(r.shift), alerts: r.alerts }
  }

  @Roles('WORKER')
  @Post('shifts/:id/confirm')
  @HttpCode(200)
  async confirm(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Confirm)) body: z.infer<typeof Confirm>) {
    const s = await this.ownShift(auth, id)
    return this.shifts.confirm(s, { ...body, channel: 'app' }, auth.userId)
  }

  /** The household's one-tap rating of the day. */
  @Roles('HOUSEHOLD')
  @Post('shifts/:id/rating')
  @HttpCode(200)
  async rate(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Rating)) body: z.infer<typeof Rating>) {
    const h = await this.parties.household(auth)
    const s = await this.prisma.shift.findFirst({ where: { id, contract: { householdId: h.id } } })
    if (!s) throw notFound()
    if (!s.checkInAt) throw conflict('not_worked', 'You can rate a day once the work has started.')
    const updated = await this.prisma.shift.update({ where: { id: s.id }, data: { householdRating: body.rating, ratedAt: this.clock.now() } })
    await this.reputation.recompute(s.workerId)
    return shiftView(updated)
  }

  /**
   * The monthly review (Guide Step 9). The anomaly check runs first: a review that
   * contradicts the record is held for the review panel instead of being published.
   */
  @Roles('HOUSEHOLD')
  @Post('contracts/:id/reviews')
  @RateLimit({ name: 'review', limit: 5, windowSec: 3600, by: 'user' })
  async review(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(ReviewInput)) body: z.infer<typeof ReviewInput>) {
    const { contract } = await this.parties.contract(auth, id)
    if (!['active', 'ended', 'replaced'].includes(contract.status)) throw conflict('not_active', 'You can review once the work has started.')
    const now = this.clock.now()
    const month = dhakaDate(now).slice(0, 7)
    const dup = await this.prisma.review.findFirst({ where: { contractId: contract.id, date: { gte: dateOnly(`${month}-01`) } }, select: { id: true } })
    if (dup) throw conflict('already_reviewed', 'You already reviewed this month.')
    const [others, shifts, lowToday] = await Promise.all([
      this.prisma.review.findMany({ where: { workerId: contract.workerId, status: 'published' }, select: { rating: true } }),
      this.prisma.shift.findMany({ where: { contractId: contract.id, checkInAt: { not: null } }, select: { date: true, start: true, checkInAt: true, confirmationAt: true } }),
      this.prisma.review.count({ where: { householdId: contract.householdId, rating: { lte: 2 }, createdAt: { gte: new Date(now.getTime() - 86_400_000) } } }),
    ])
    const onTime = shifts.filter((s) => s.checkInAt!.getTime() - new Date(`${isoDate(s.date)}T${s.start}:00+06:00`).getTime() <= 10 * 60_000).length
    const check = checkReview({
      rating: body.rating,
      text: body.text,
      workerMean: others.length ? others.reduce((a, r) => a + r.rating, 0) / others.length : null,
      workerRatingCount: others.length,
      shiftsConfirmed: shifts.filter((s) => s.confirmationAt).length,
      shiftsOnTimeRate: shifts.length ? onTime / shifts.length : null,
      householdLowRatings24h: lowToday,
    })
    const area = AREA_NAMES[contract.household.areaId as AreaId]
    const row = await this.prisma.review.create({
      data: {
        workerId: contract.workerId,
        contractId: contract.id,
        householdId: contract.householdId,
        authorBn: `${area.bn}ের একটি পরিবার`,
        authorEn: `A family in ${area.en}`,
        rating: body.rating,
        textBn: body.text,
        textEn: body.text,
        date: dateOnly(dhakaDate(now)),
        status: check.flagged ? 'flagged' : 'published',
        flagReason: check.flagged ? (check.reasons as never) : undefined,
        createdAt: now,
      },
    })
    if (!check.flagged) await this.reputation.recompute(contract.workerId)
    await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: check.flagged ? 'review.flagged' : 'review.published', targetType: 'review', targetId: row.id })
    return { id: row.id, status: check.flagged ? 'under-review' : 'published', reasons: check.reasons }
  }

  /** SOS (Guide Step 7): alerts the safety desk and her emergency contact at once. */
  @Roles('WORKER')
  @Post('sos')
  @RateLimit({ name: 'sos', limit: 10, windowSec: 600, by: 'user' })
  async raiseSos(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Sos)) body: z.infer<typeof Sos>) {
    const w = await this.parties.worker(auth)
    let shiftId: string | null = null
    if (body.shiftId) {
      const s = await this.prisma.shift.findFirst({ where: { id: body.shiftId, workerId: w.id }, select: { id: true } })
      shiftId = s?.id ?? null
    }
    return this.sos.raise({ workerId: w.id, source: 'app', shiftId, location: body.location ?? null, actorUserId: auth.userId })
  }

  private async ownShift(auth: AuthContext, id: string) {
    const w = await this.parties.worker(auth)
    const s = await this.prisma.shift.findFirst({ where: { id, workerId: w.id, contract: { status: 'active' } } })
    if (!s) throw notFound()
    return s
  }
}
