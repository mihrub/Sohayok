import { Injectable } from '@nestjs/common'
import { Clock } from '../common/clock.js'
import { L, type Localized } from '../common/localized.js'
import { PrismaService } from '../common/prisma.service.js'
import { PLAN } from '../domain/catalog.js'

type Metric = { label: Localized; value: number; unit?: '%' | '৳' | ''; history: number[] }
type Series = { value: number; history: number[] }

const WEEKS = 8
const WEEK_MS = 7 * 86_400_000

const cumulative = (dates: (Date | null)[], ends: Date[]) => ends.map((end) => dates.filter((d) => d && d <= end).length)
const series = (history: number[]): Series => ({ value: history[history.length - 1], history })
const metric = (label: Localized, history: number[], unit?: Metric['unit']): Metric => ({ label, value: history[history.length - 1], ...(unit ? { unit } : {}), history })

/** The SDG impact dashboard (Guide §6, §8), computed from the records on every request. */
@Injectable()
export class ImpactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  weekEnds(): Date[] {
    const now = this.clock.now().getTime()
    return Array.from({ length: WEEKS }, (_, i) => new Date(now - (WEEKS - 1 - i) * WEEK_MS))
  }

  async compute() {
    const ends = this.weekEnds()
    const db = this.prisma
    const [grants, advances, certs, women, contracts, cases, blocked, voice, verified, subs, payslips, households, synthetic] = await Promise.all([
      db.benefitGrant.findMany({ select: { kind: true, createdAt: true, workerId: true, worker: { select: { isMother: true } } } }),
      db.financeRequest.findMany({ where: { kind: 'advance', status: { in: ['approved', 'repaid'] } }, select: { decidedAt: true, createdAt: true } }),
      db.certificate.findMany({ select: { issuedAt: true } }),
      db.worker.findMany({ where: { gender: 'female', payoutChannel: { not: null } }, select: { createdAt: true } }),
      db.contract.findMany({ where: { householdAcceptedAt: { not: null }, workerAcceptedAt: { not: null } }, select: { activatedAt: true, workerAcceptedAt: true, wage: true, status: true, worker: { select: { previousWage: true } } } }),
      db.supportCase.findMany({ where: { status: 'resolved' }, select: { resolvedAt: true } }),
      db.verificationCase.findMany({ where: { OR: [{ status: 'blocked_review' }, { status: 'rejected', age: { lt: 18 } }] }, select: { submittedAt: true } }),
      db.worker.findMany({ where: { OR: [{ onboardingChannel: 'phone_call' }, { voiceOnboarded: true }] }, select: { createdAt: true } }),
      db.verificationCase.findMany({ where: { status: { in: ['auto_approved', 'approved'] } }, distinct: ['workerId'], select: { decidedAt: true, submittedAt: true } }),
      db.subscription.findMany({ where: { status: { in: ['active', 'expired'] } }, select: { householdId: true, startsAt: true, endsAt: true } }),
      db.payslip.aggregate({ _sum: { gross: true, deductions: true } }),
      db.household.count(),
      db.worker.count({ where: { synthetic: true } }),
    ])

    const kinds = (k: string[]) => grants.filter((g) => k.includes(g.kind)).map((g) => g.createdAt)
    const firstMotherGrant = new Map<string, Date>()
    for (const g of grants) if (g.worker.isMother && (!firstMotherGrant.has(g.workerId) || g.createdAt < firstMotherGrant.get(g.workerId)!)) firstMotherGrant.set(g.workerId, g.createdAt)
    const signedAt = contracts.map((c) => c.activatedAt ?? c.workerAcceptedAt)
    const wageGain = ends.map((end) => {
      const rows = contracts.filter((c) => (c.activatedAt ?? c.workerAcceptedAt)! <= end && c.worker.previousWage && c.worker.previousWage > 0)
      return rows.length ? Math.round((rows.reduce((s, c) => s + c.wage / c.worker.previousWage! - 1, 0) / rows.length) * 100) : 0
    })
    const activeSubs = ends.map((end) => subs.filter((s) => s.startsAt && s.startsAt <= end && (!s.endsAt || s.endsAt > end)).length)
    const gross = payslips._sum.gross ?? 0
    const commission = gross > 0 ? Math.round(((payslips._sum.deductions ?? 0) / gross) * 100) : 0
    const zeros = ends.map(() => commission)

    // Repeat rate: households that renewed, out of those whose first quarter has ended.
    const byHousehold = new Map<string, Date[]>()
    for (const s of subs) if (s.startsAt) byHousehold.set(s.householdId, [...(byHousehold.get(s.householdId) ?? []), s.startsAt])
    const repeat = ends.map((end) => {
      let eligible = 0
      let renewed = 0
      for (const starts of byHousehold.values()) {
        const sorted = starts.filter((d) => d <= end).sort((a, b) => a.getTime() - b.getTime())
        if (sorted.length === 0 || end.getTime() - sorted[0].getTime() < PLAN.quarterDays * 86_400_000) continue
        eligible += 1
        if (sorted.length > 1) renewed += 1
      }
      return eligible ? Math.round((renewed / eligible) * 100) : 0
    })
    const allContracts = await db.contract.findMany({ where: { status: { in: ['active', 'ended', 'replaced'] } }, select: { status: true, activatedAt: true } })
    const replacement = ends.map((end) => {
      const rows = allContracts.filter((c) => c.activatedAt && c.activatedAt <= end)
      return rows.length ? Math.round((rows.filter((c) => c.status === 'replaced').length / rows.length) * 100) : 0
    })

    return {
      synthetic: synthetic > 0,
      households,
      sdgs: [
        {
          goal: '1-3' as const,
          title: L('দারিদ্র্য নির্মূল ও সুস্বাস্থ্য', 'No poverty and good health'),
          metrics: [
            metric(L('বীমা পলিসি চালু', 'Insurance policies active'), cumulative(kinds(['insurance']), ends)),
            metric(L('সুদমুক্ত অগ্রিম দেওয়া হয়েছে', 'Interest-free advances given'), cumulative(advances.map((a) => a.decidedAt ?? a.createdAt), ends)),
            metric(L('ওষুধ ও হাইজিন কিট বিতরণ', 'Medicine and hygiene kits delivered'), cumulative(kinds(['hygiene', 'medicine']), ends)),
          ],
        },
        {
          goal: 4 as const,
          title: L('মানসম্মত শিক্ষা', 'Quality education'),
          metrics: [
            metric(L('শিক্ষা সহায়তা পাওয়া শিশু', 'Children supported in school'), cumulative(kinds(['education']), ends)),
            metric(L('প্রশিক্ষণ সনদ দেওয়া হয়েছে', 'Training certificates issued'), cumulative(certs.map((c) => c.issuedAt), ends)),
          ],
        },
        {
          goal: 5 as const,
          title: L('লিঙ্গ সমতা', 'Gender equality'),
          metrics: [
            metric(L('ডিজিটাল অ্যাকাউন্টধারী নারী কর্মী', 'Women workers with a digital account'), cumulative(women.map((w) => w.createdAt), ends)),
            metric(L('কর্মজীবী মা সহায়তা পেয়েছেন', 'Working mothers supported'), cumulative([...firstMotherGrant.values()], ends)),
          ],
        },
        {
          goal: 8 as const,
          title: L('শোভন কাজ ও অর্থনৈতিক প্রবৃদ্ধি', 'Decent work and economic growth'),
          metrics: [
            metric(L('ডিজিটাল চুক্তি স্বাক্ষরিত', 'Digital contracts signed'), cumulative(signedAt, ends)),
            metric(L('গড় মজুরি বৃদ্ধি (লক্ষ্য ২–৩ গুণের দিকে)', 'Average wage increase (toward the 2–3× target)'), wageGain, '%'),
            metric(L('কর্মীর মজুরিতে কমিশন', 'Commission taken from worker wages'), zeros, '%'),
            metric(L('বয়স ১৮-র নিচে বলে আটকানো আবেদন', 'Under-age applications blocked'), cumulative(blocked.map((b) => b.submittedAt), ends)),
          ],
        },
        {
          goal: 10 as const,
          title: L('বৈষম্য হ্রাস', 'Reduced inequalities'),
          metrics: [metric(L('ভয়েসে অনবোর্ড হওয়া বাটন-ফোন কর্মী', 'Button-phone workers onboarded by voice'), cumulative(voice.map((w) => w.createdAt), ends))],
        },
        {
          goal: 16 as const,
          title: L('শান্তি, ন্যায়বিচার ও শক্তিশালী প্রতিষ্ঠান', 'Peace, justice and strong institutions'),
          metrics: [
            metric(L('যাচাইকৃত বৈধ পরিচয় সহ কর্মী', 'Workers with a verified legal ID'), cumulative(verified.map((v) => v.decidedAt ?? v.submittedAt), ends)),
            metric(L('সমাধান হওয়া অভিযোগ', 'Complaints resolved'), cumulative(cases.map((c) => c.resolvedAt), ends)),
          ],
        },
      ],
      business: {
        subscriptions: series(activeSubs),
        quarterRevenue: series(activeSubs.map((n) => n * PLAN.pricePerQuarter)),
        welfareFund: series(activeSubs.map((n) => n * PLAN.welfareFundPerQuarter)),
        commissionPct: series(zeros),
        repeatRatePct: series(repeat),
        replacementRatePct: series(replacement),
      },
    }
  }
}
