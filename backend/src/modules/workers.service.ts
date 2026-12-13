import { Injectable } from '@nestjs/common'
import type { Worker } from '../../generated/prisma/client.js'
import { Clock } from '../common/clock.js'
import { bnDigits, dayMonth, L, type Localized } from '../common/localized.js'
import { PrismaService, type Tx } from '../common/prisma.service.js'
import { addDays, dhakaDate, isoDate } from '../common/time.js'
import { AREA_NAMES, DHAKA, LANGUAGE_NAMES, type AreaId, type LanguageId } from '../domain/catalog.js'

export type ReviewView = { author: Localized; rating: number; text: Localized; date: string }

export type WorkerView = {
  id: string
  name: Localized
  initials: string
  gender: 'female' | 'male'
  /** Null when she chose not to show her age. */
  age: number | null
  area: Localized
  areaId: AreaId
  district: Localized
  plateId: Localized
  services: string[]
  badge: 'bronze' | 'silver' | 'gold' | null
  tier: 1 | 2 | 3
  yearsExperience: number
  languages: Localized[]
  rating: number
  reviewCount: number
  confirmedShifts: number
  trustScore: number
  certificates: Localized[]
  visibleFields: string[]
  verification: { nid: string | null; faceMatch: string | null; police: string | null; references: string | null }
  reviews: ReviewView[]
  monthlyRate: number
  availability: Localized
  availableFrom: string
}

export type WorkerStats = { rating: number; reviewCount: number; ratings: number[]; confirmedShifts: number }

export const plateLabel = (n: number): Localized => {
  const en = String(n).padStart(5, '0')
  return { bn: bnDigits(en), en }
}

export const round1 = (n: number) => Math.round(n * 10) / 10

@Injectable()
export class WorkersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  today(): string {
    return dhakaDate(this.clock.now())
  }

  /** Published ratings and confirmed shifts for many workers, in two queries. */
  async stats(workerIds: string[], db: Tx = this.prisma): Promise<Map<string, WorkerStats>> {
    const [reviews, shifts] = await Promise.all([
      db.review.findMany({ where: { workerId: { in: workerIds }, status: 'published' }, select: { workerId: true, rating: true } }),
      db.shift.groupBy({ by: ['workerId'], where: { workerId: { in: workerIds }, confirmationAt: { not: null } }, _count: { _all: true } }),
    ])
    const out = new Map<string, WorkerStats>()
    for (const id of workerIds) out.set(id, { rating: 0, reviewCount: 0, ratings: [], confirmedShifts: 0 })
    for (const r of reviews) out.get(r.workerId)?.ratings.push(r.rating)
    for (const s of shifts) {
      const st = out.get(s.workerId)
      if (st) st.confirmedShifts = s._count._all
    }
    for (const st of out.values()) {
      st.reviewCount = st.ratings.length
      st.rating = st.ratings.length ? round1(st.ratings.reduce((a, b) => a + b, 0) / st.ratings.length) : 0
    }
    return out
  }

  availability(availableFrom: Date): Localized {
    const from = isoDate(availableFrom)
    const today = this.today()
    if (from <= today) return L('এখনই', 'Immediately')
    if (from === addDays(today, 1)) return L('আগামীকাল থেকে', 'From tomorrow')
    const dm = dayMonth(from)
    return { bn: `${dm.bn} থেকে`, en: `From ${dm.en}` }
  }

  /**
   * Full profile views. `audience` decides what is shown: a household sees only the
   * details she chose to show; she and admins see everything on her own profile.
   */
  async views(workerIds: string[], audience: 'household' | 'self' | 'admin', reviewLimit = 3): Promise<Map<string, WorkerView>> {
    if (workerIds.length === 0) return new Map()
    const [workers, stats, certs, cases, reviews] = await Promise.all([
      this.prisma.worker.findMany({ where: { id: { in: workerIds } } }),
      this.stats(workerIds),
      this.prisma.certificate.findMany({ where: { workerId: { in: workerIds } }, orderBy: { issuedAt: 'asc' } }),
      this.prisma.verificationCase.findMany({
        where: { workerId: { in: workerIds }, status: { in: ['auto_approved', 'approved'] } },
        orderBy: { submittedAt: 'desc' },
        select: { workerId: true, submittedAt: true, decidedAt: true, policeClearanceAt: true, localReferenceAt: true },
      }),
      this.prisma.review.findMany({ where: { workerId: { in: workerIds }, status: 'published' }, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] }),
    ])
    const out = new Map<string, WorkerView>()
    for (const w of workers) {
      const st = stats.get(w.id)!
      const vc = cases.find((c) => c.workerId === w.id)
      const verifiedOn = vc ? isoDate(vc.decidedAt ?? vc.submittedAt) : null
      out.set(w.id, {
        ...this.base(w),
        age: audience !== 'household' || w.visibleFields.includes('age') ? w.age : null,
        rating: st.rating,
        reviewCount: st.reviewCount,
        confirmedShifts: st.confirmedShifts,
        certificates: certs.filter((c) => c.workerId === w.id).map((c) => L(c.titleBn, c.titleEn)),
        verification: {
          nid: verifiedOn,
          faceMatch: verifiedOn,
          police: vc?.policeClearanceAt ? isoDate(vc.policeClearanceAt) : null,
          references: vc?.localReferenceAt ? isoDate(vc.localReferenceAt) : null,
        },
        reviews: reviews
          .filter((r) => r.workerId === w.id)
          .slice(0, reviewLimit)
          .map((r) => ({ author: L(r.authorBn, r.authorEn), rating: r.rating, text: L(r.textBn, r.textEn), date: isoDate(r.date) })),
      })
    }
    return out
  }

  async view(workerId: string, audience: 'household' | 'self' | 'admin'): Promise<WorkerView | null> {
    return (await this.views([workerId], audience)).get(workerId) ?? null
  }

  private base(w: Worker) {
    return {
      id: w.id,
      name: L(w.nameBn, w.nameEn),
      initials: w.initials,
      gender: w.gender,
      area: AREA_NAMES[w.areaId as AreaId] ?? L(w.areaId, w.areaId),
      areaId: w.areaId as AreaId,
      district: DHAKA,
      plateId: plateLabel(w.plateNo),
      services: w.services,
      badge: w.badge,
      tier: (w.tier as 1 | 2 | 3) ?? 1,
      yearsExperience: w.yearsExperience,
      languages: w.languages.map((l) => LANGUAGE_NAMES[l as LanguageId] ?? L(l, l)),
      trustScore: w.trustScore,
      visibleFields: w.visibleFields,
      monthlyRate: w.expectedWage,
      availability: this.availability(w.availableFrom),
      availableFrom: isoDate(w.availableFrom),
    }
  }
}
