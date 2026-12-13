import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { z } from 'zod'
import { CurrentAuth, Roles } from '../auth/access.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { badRequest, conflict, notFound } from '../common/errors.js'
import type { AuthContext } from '../common/http.js'
import { L } from '../common/localized.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { dhakaDate, fromMinutes, isoDate, toMinutes } from '../common/time.js'
import { IdPipe, IdSchema, ZodPipe } from '../common/zod.pipe.js'
import { AREA_IDS, AREA_NAMES, FLATS, SCHEDULES, SERVICE_IDS, TASK_IDS, type AreaId, type FlatSize, type TaskId } from '../domain/catalog.js'
import { fairWage } from '../domain/fair-wage.js'
import { rank, type Candidate } from '../domain/ranker.js'
import { Parties } from './parties.js'
import { WorkersService } from './workers.service.js'

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')
const Text = z.string().trim().max(300)

export const BookingInput = z
  .object({
    services: z.array(z.enum(SERVICE_IDS)).min(1).max(SERVICE_IDS.length).refine((a) => new Set(a).size === a.length, 'Each service once'),
    schedule: z.enum(SCHEDULES),
    area: z.enum(AREA_IDS),
    flat: z.enum(FLATS),
    tasks: z.array(z.enum(TASK_IDS)).max(TASK_IDS.length).refine((a) => new Set(a).size === a.length, 'Each task once'),
    hoursPerDay: z.number().int().min(1).max(12),
    startTime: HHMM,
    specialNeeds: z.union([Text, z.object({ bn: Text, en: Text }).strict()]).nullable(),
    language: z.enum(['bn', 'en', 'any']),
    genderPreference: z.enum(['female', 'male', 'any']),
  })
  .strict()
  .superRefine((b, ctx) => {
    const start = toMinutes(b.startTime)
    // No shift before 6 AM or past 10 PM: a safety rule, not a preference.
    if (start < 6 * 60 || start + b.hoursPerDay * 60 > 22 * 60) ctx.addIssue({ code: 'custom', path: ['startTime'], message: 'Work must fall between 6 AM and 10 PM' })
  })

const Household = z
  .object({ nameBn: z.string().trim().min(1).max(80), nameEn: z.string().trim().min(1).max(80), area: z.enum(AREA_IDS), address: z.string().trim().min(5).max(200) })
  .partial()
  .strict()
const ExcludeQuery = z.object({ exclude: z.string().max(400).optional() }).strict()

type BookingRow = Awaited<ReturnType<PrismaService['booking']['findUniqueOrThrow']>>

export function bookingView(b: BookingRow) {
  const special = b.specialNeeds ? (JSON.parse(b.specialNeeds) as { bn: string; en: string }) : null
  return {
    id: b.id,
    status: b.status,
    services: b.services,
    schedule: b.schedule,
    area: b.areaId,
    flat: b.flat,
    tasks: b.tasks,
    hoursPerDay: b.hoursPerDay,
    startTime: b.startTime,
    endTime: fromMinutes(toMinutes(b.startTime) + b.hoursPerDay * 60),
    specialNeeds: special,
    language: b.language,
    genderPreference: b.genderPreference,
    fairWage: { salary: { low: b.fairLow, mid: b.fairMid, high: b.fairHigh }, floor: b.floor, subscriptionPerQuarter: 1800, subscriptionPerMonthEquivalent: 600, welfareFundPerQuarter: 450 },
    createdAt: b.createdAt.toISOString(),
  }
}

@Controller()
@Roles('HOUSEHOLD')
export class BookingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parties: Parties,
    private readonly workers: WorkersService,
    private readonly clock: Clock,
    private readonly crypto: CryptoService,
  ) {}

  @Get('household/me')
  async me(@CurrentAuth() auth: AuthContext) {
    const h = await this.parties.household(auth)
    const [active, latest] = await Promise.all([
      this.prisma.contract.findFirst({ where: { householdId: h.id, status: { in: ['active', 'signed'] } }, orderBy: { createdAt: 'desc' }, select: { id: true, code: true, status: true, workerId: true } }),
      this.prisma.booking.findFirst({ where: { householdId: h.id }, orderBy: { createdAt: 'desc' } }),
    ])
    return {
      name: L(h.nameBn, h.nameEn),
      area: { id: h.areaId, name: AREA_NAMES[h.areaId as AreaId] },
      addressOnFile: h.addressEnc !== null,
      activeContract: active ? { key: active.id, id: active.code, status: active.status, workerId: active.workerId } : null,
      latestBooking: latest ? bookingView(latest) : null,
    }
  }

  @Patch('household/me')
  async update(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Household)) body: z.infer<typeof Household>) {
    const h = await this.parties.household(auth)
    // The address is kept encrypted and shown to nobody: it is used only to check the
    // worker's location at check-in and for safety follow-up.
    const updated = await this.prisma.household.update({
      where: { id: h.id },
      data: { nameBn: body.nameBn, nameEn: body.nameEn, areaId: body.area, ...(body.address ? { addressEnc: this.crypto.encrypt(body.address, 'household.address'), addressVerifiedAt: null } : {}) },
    })
    return { name: L(updated.nameBn, updated.nameEn), area: { id: updated.areaId, name: AREA_NAMES[updated.areaId as AreaId] }, addressOnFile: updated.addressEnc !== null }
  }

  /** The fair-wage band is computed here and stored: the contract can never start below its floor. */
  @Post('bookings')
  @RateLimit({ name: 'bookings', limit: 30, windowSec: 3600, by: 'user' })
  async create(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(BookingInput)) body: z.infer<typeof BookingInput>) {
    const h = await this.parties.household(auth)
    const fw = fairWage({ area: body.area as AreaId, flat: body.flat as FlatSize, tasks: body.tasks as TaskId[], hoursPerDay: body.hoursPerDay })
    const special = body.specialNeeds === null ? null : typeof body.specialNeeds === 'string' ? { bn: body.specialNeeds, en: body.specialNeeds } : body.specialNeeds
    const b = await this.prisma.booking.create({
      data: {
        householdId: h.id,
        services: body.services,
        schedule: body.schedule,
        areaId: body.area,
        flat: body.flat,
        tasks: body.tasks,
        hoursPerDay: body.hoursPerDay,
        startTime: body.startTime,
        specialNeeds: special && (special.bn || special.en) ? JSON.stringify(special) : null,
        language: body.language,
        genderPreference: body.genderPreference,
        fairLow: fw.salary.low,
        fairMid: fw.salary.mid,
        fairHigh: fw.salary.high,
        floor: fw.floor,
        createdAt: this.clock.now(),
      },
    })
    if (!h.nameEn && !h.addressEnc) await this.prisma.household.update({ where: { id: h.id }, data: { areaId: body.area } })
    return bookingView(b)
  }

  @Get('bookings/:id')
  async get(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string) {
    return bookingView(await this.ownBooking(auth, id))
  }

  /** The AI shortlist (Guide Step 5): three verified helpers, each score explained. */
  @Get('bookings/:id/matches')
  @RateLimit({ name: 'matches', limit: 60, windowSec: 600, by: 'user' })
  async matches(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Query(new ZodPipe(ExcludeQuery)) q: z.infer<typeof ExcludeQuery>) {
    const b = await this.ownBooking(auth, id)
    const exclude = (q.exclude ?? '').split(',').filter((x) => IdSchema.safeParse(x).success).slice(0, 20)
    // Narrowed in SQL to people who offer at least one of the services (and match a gender
    // preference), so the shortlist stays fast as the pool grows.
    const pool = await this.prisma.worker.findMany({
      where: { status: 'ACTIVE', badge: { not: null }, services: { hasSome: b.services }, ...(b.genderPreference === 'female' || b.genderPreference === 'male' ? { gender: b.genderPreference } : {}) },
      include: { contracts: { where: { status: { in: ['active', 'signed'] } }, select: { startTime: true, endTime: true, householdId: true } } },
    })
    const stats = await this.workers.stats(pool.map((w) => w.id))
    const candidates: Candidate[] = pool.map((w) => {
      const st = stats.get(w.id)!
      return {
        id: w.id,
        gender: w.gender,
        areaId: w.areaId as AreaId,
        services: w.services,
        badge: w.badge,
        yearsExperience: w.yearsExperience,
        rating: st.ratings.length ? (4 * 5 + st.ratings.reduce((a, c) => a + c, 0)) / (5 + st.ratings.length) : 4,
        trustScore: w.trustScore,
        languages: w.languages,
        availableFrom: isoDate(w.availableFrom),
        preferredStart: w.preferredStart,
        preferredEnd: w.preferredEnd,
        busy: w.contracts.map((c) => ({ start: c.startTime, end: c.endTime })),
      }
    })
    const ranked = rank(
      candidates,
      { services: b.services, area: b.areaId as AreaId, language: b.language as 'bn' | 'en' | 'any', genderPreference: b.genderPreference as 'female' | 'male' | 'any', startTime: b.startTime, hoursPerDay: b.hoursPerDay },
      dhakaDate(this.clock.now()),
      3,
      exclude,
    )
    const views = await this.workers.views(ranked.map((r) => r.id), 'household')
    return ranked.map((r) => ({ worker: views.get(r.id)!, score: r.score, distanceKm: r.distanceKm, expectedWage: views.get(r.id)!.monthlyRate, eligible: r.eligible, reasons: r.reasons }))
  }

  /** A worker profile, as a household sees it. Only verified, active workers are visible. */
  @Get('workers/:id')
  async worker(@Param('id', IdPipe) id: string) {
    const w = await this.prisma.worker.findFirst({ where: { id, status: 'ACTIVE', badge: { not: null } }, select: { id: true } })
    if (!w) throw notFound()
    return this.workers.view(id, 'household')
  }

  @Post('bookings/:id/cancel')
  async cancel(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string) {
    const b = await this.ownBooking(auth, id)
    if (b.status !== 'open') throw conflict('booking_closed', 'This booking already has a contract.')
    const updated = await this.prisma.booking.update({ where: { id: b.id }, data: { status: 'cancelled' } })
    return bookingView(updated)
  }

  private async ownBooking(auth: AuthContext, id: string) {
    const h = await this.parties.household(auth)
    const b = await this.prisma.booking.findFirst({ where: { id, householdId: h.id } })
    if (!b) throw notFound()
    return b
  }
}

export function assertTime(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw badRequest('bad_time')
}
