import { Injectable } from '@nestjs/common'
import { lateMinutes } from '../ai/attendance.js'
import { classify } from '../ai/distress.js'
import { Clock } from '../common/clock.js'
import { PrismaService, type Tx } from '../common/prisma.service.js'
import { dhakaDate, isoDate } from '../common/time.js'
import { LESSONS } from '../domain/lessons.js'
import { badgeFor, tierFor, trustScore, type ScoreInputs } from '../domain/reputation.js'
import { round1 } from './workers.service.js'

/** Recomputes a worker's Trust Score, badge and tier from her records. */
@Injectable()
export class ReputationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async inputs(workerId: string, db: Tx = this.prisma) {
    const today = dhakaDate(this.clock.now())
    const [reviews, shifts, attempts, certificates, vc] = await Promise.all([
      db.review.findMany({ where: { workerId, status: 'published' }, select: { rating: true, textEn: true, textBn: true } }),
      db.shift.findMany({ where: { workerId }, select: { date: true, start: true, checkInAt: true, checkOutAt: true, confirmationAt: true, householdRating: true } }),
      db.lessonAttempt.findMany({ where: { workerId }, select: { lessonId: true, score: true } }),
      db.certificate.count({ where: { workerId } }),
      db.verificationCase.findFirst({ where: { workerId, status: { in: ['auto_approved', 'approved'] } }, orderBy: { submittedAt: 'desc' }, select: { policeClearanceAt: true, localReferenceAt: true } }),
    ])
    const past = shifts.filter((s) => isoDate(s.date) < today || s.checkInAt)
    const best = new Map<string, number>()
    for (const a of attempts) best.set(a.lessonId, Math.max(best.get(a.lessonId) ?? 0, a.score))
    const ratings = [...reviews.map((r) => r.rating), ...shifts.flatMap((s) => (s.householdRating ? [s.householdRating] : []))]
    // Sentiment comes only from what households said about her work. Her own calls and
    // voice notes never count against her: reporting a problem must not lower her score.
    const texts = reviews.map((r) => `${r.textEn} ${r.textBn}`)
    const inputs: ScoreInputs = {
      ratings,
      sentiments: texts.map((t) => classify(t).polarity),
      shifts: past.map((s) => ({ attended: s.checkInAt !== null, lateMinutes: lateMinutes({ date: isoDate(s.date), start: s.start, checkInAt: s.checkInAt }) })),
      confirmations: shifts.filter((s) => s.confirmationAt).map((s) => ({ consistent: s.checkOutAt !== null })),
      lessonScores: [...best.values()],
      lessonCount: LESSONS.length,
    }
    const reviewRatings = reviews.map((r) => r.rating)
    const rating = reviewRatings.length ? round1(reviewRatings.reduce((a, b) => a + b, 0) / reviewRatings.length) : 0
    const confirmedShifts = shifts.filter((s) => s.confirmationAt).length
    return { inputs, rating, ratingCount: reviewRatings.length, confirmedShifts, certificates, verified: vc !== null, policeOrReference: !!(vc?.policeClearanceAt || vc?.localReferenceAt) }
  }

  async recompute(workerId: string, db: Tx = this.prisma): Promise<{ before: number; after: number }> {
    const w = await db.worker.findUnique({ where: { id: workerId }, select: { trustScore: true, status: true } })
    if (!w) return { before: 0, after: 0 }
    const r = await this.inputs(workerId, db)
    const { score } = trustScore(r.inputs)
    const badge = badgeFor({ idVerified: r.verified, policeOrReference: r.policeOrReference, certificates: r.certificates, rating: r.rating, ratingCount: r.ratingCount })
    const tier = tierFor({ verified: r.verified, rating: r.rating, confirmedShifts: r.confirmedShifts, certificates: r.certificates })
    await db.worker.update({
      where: { id: workerId },
      data: { trustScore: score, ...(score !== w.trustScore ? { trustScorePrev: w.trustScore } : {}), badge, tier },
    })
    return { before: w.trustScore, after: score }
  }
}
