import { Injectable } from '@nestjs/common'
import type { Booking } from '../../generated/prisma/client.js'
import { Clock } from '../common/clock.js'
import { PrismaService } from '../common/prisma.service.js'
import { dhakaDate, isoDate } from '../common/time.js'
import type { AreaId } from '../domain/catalog.js'
import { rank, type Candidate, type Ranked } from '../domain/ranker.js'
import { WorkersService } from './workers.service.js'

/** The AI shortlist (Guide Step 5), shared by the matches page and the phone calls, so both mean the same people. */
@Injectable()
export class MatchingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workers: WorkersService,
    private readonly clock: Clock,
  ) {}

  async shortlist(b: Booking, exclude: string[] = []): Promise<Ranked[]> {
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
    return rank(
      candidates,
      { services: b.services, area: b.areaId as AreaId, language: b.language as 'bn' | 'en' | 'any', genderPreference: b.genderPreference as 'female' | 'male' | 'any', startTime: b.startTime, hoursPerDay: b.hoursPerDay },
      dhakaDate(this.clock.now()),
      3,
      exclude,
    )
  }
}
