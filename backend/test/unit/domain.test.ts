import { describe, expect, it } from 'vitest'
import { addDays, ageOn, dhakaDate, dhakaInstant, dhakaMinutes, weekday } from '../../src/common/time.js'
import { benefitsFor, type BenefitFacts } from '../../src/domain/benefits.js'
import { fairWage, wageAllowed } from '../../src/domain/fair-wage.js'
import { ANSWER_KEY, grade, LESSON_IDS } from '../../src/domain/lessons.js'
import { rank, type BookingFit, type Candidate } from '../../src/domain/ranker.js'
import { advanceLimit, badgeFor, bayesianRating, loanLimit, tierFor, trustScore, type ScoreInputs } from '../../src/domain/reputation.js'

describe('Dhaka time', () => {
  it('uses UTC+6 with no daylight saving', () => {
    expect(dhakaDate(new Date('2026-12-12T18:30:00Z'))).toBe('2026-12-13')
    expect(dhakaInstant('2026-12-13', '08:00').toISOString()).toBe('2026-12-13T02:00:00.000Z')
    expect(dhakaMinutes(new Date('2026-12-13T02:15:00Z'))).toBe(8 * 60 + 15)
  })
  it('knows Friday is the day off and counts age by birthday', () => {
    expect(weekday('2026-12-11')).toBe(5)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(ageOn('2008-12-14', '2026-12-13')).toBe(17)
    expect(ageOn('2008-12-13', '2026-12-13')).toBe(18)
  })
})

describe('fair wage', () => {
  it('matches the calculator the households see', () => {
    const w = fairWage({ area: 'dhanmondi', flat: '2bhk', tasks: ['sweep-mop', 'dishes'], hoursPerDay: 4 })
    expect(w.salary).toEqual({ low: 7500, mid: 8300, high: 9200 })
    expect(w.floor).toBe(6240)
  })
  it('pays more for care work, bigger flats and pricier areas', () => {
    const base = fairWage({ area: 'mirpur', flat: '1bhk', tasks: ['sweep-mop'], hoursPerDay: 4 }).salary.mid
    expect(fairWage({ area: 'mirpur', flat: '1bhk', tasks: ['elderly-care'], hoursPerDay: 4 }).salary.mid).toBeGreaterThan(base)
    expect(fairWage({ area: 'mirpur', flat: '3bhk', tasks: ['sweep-mop'], hoursPerDay: 4 }).salary.mid).toBeGreaterThan(base)
    expect(fairWage({ area: 'gulshan', flat: '1bhk', tasks: ['sweep-mop'], hoursPerDay: 4 }).salary.mid).toBeGreaterThan(base)
  })
  it('never allows a wage below the floor', () => {
    const w = fairWage({ area: 'dhanmondi', flat: '2bhk', tasks: ['sweep-mop', 'dishes'], hoursPerDay: 4 })
    expect(wageAllowed(w.floor - 1, w)).toEqual({ ok: false, reason: 'below_floor' })
    expect(wageAllowed(w.floor, w)).toEqual({ ok: true })
    expect(wageAllowed(w.salary.high * 2 + 1, w)).toEqual({ ok: false, reason: 'above_ceiling' })
  })
})

const cand = (id: string, over: Partial<Candidate> = {}): Candidate => ({
  id,
  gender: 'female',
  areaId: 'dhanmondi',
  services: ['part-time'],
  badge: 'silver',
  yearsExperience: 4,
  rating: 4.6,
  trustScore: 80,
  languages: ['bn'],
  availableFrom: '2026-12-01',
  preferredStart: '07:00',
  preferredEnd: '19:00',
  busy: [],
  ...over,
})
const booking: BookingFit = { services: ['part-time'], area: 'dhanmondi', language: 'bn', genderPreference: 'female', startTime: '08:00', hoursPerDay: 4 }

describe('AI shortlist (ranker)', () => {
  it('ranks the stronger record first and explains the score', () => {
    const r = rank([cand('w-a', { trustScore: 60, rating: 4.0 }), cand('w-b', { trustScore: 90, rating: 4.9, badge: 'gold' })], booking, '2026-12-13')
    expect(r.map((x) => x.id)).toEqual(['w-b', 'w-a'])
    expect(r[0].score).toBeLessThanOrEqual(100)
    expect(r[0].reasons.reduce((s, x) => s + x.contribution, 0)).toBe(r[0].score)
  })

  it('never offers someone already working those hours', () => {
    const r = rank([cand('w-busy', { busy: [{ start: '09:00', end: '13:00' }] }), cand('w-free', { busy: [{ start: '14:00', end: '18:00' }] })], booking, '2026-12-13')
    expect(r.map((x) => x.id)).toEqual(['w-free'])
  })

  it('respects the gender preference and the exclusion list', () => {
    expect(rank([cand('w-m', { gender: 'male' }), cand('w-f')], booking, '2026-12-13').map((x) => x.id)).toEqual(['w-f'])
    expect(rank([cand('w-m', { gender: 'male' }), cand('w-f')], { ...booking, genderPreference: 'any' }, '2026-12-13')).toHaveLength(2)
    expect(rank([cand('w-a'), cand('w-b')], booking, '2026-12-13', 3, ['w-a']).map((x) => x.id)).toEqual(['w-b'])
  })

  it('lists full matches before partial ones, and drops non-matches', () => {
    const b = { ...booking, services: ['part-time', 'daily-cook'] }
    const r = rank([cand('w-partial', { trustScore: 99 }), cand('w-full', { services: ['part-time', 'daily-cook'], trustScore: 50 }), cand('w-none', { services: ['japa'] })], b, '2026-12-13')
    expect(r.map((x) => [x.id, x.eligible])).toEqual([
      ['w-full', true],
      ['w-partial', false],
    ])
  })

  it('is deterministic and limited', () => {
    const many = Array.from({ length: 10 }, (_, i) => cand(`w-${i}`))
    expect(rank(many, booking, '2026-12-13')).toHaveLength(3)
    expect(rank(many, booking, '2026-12-13')).toEqual(rank([...many].reverse(), booking, '2026-12-13'))
  })
})

const inputs = (over: Partial<ScoreInputs> = {}): ScoreInputs => ({
  ratings: Array(20).fill(5),
  sentiments: Array(20).fill(1),
  shifts: Array.from({ length: 60 }, () => ({ attended: true, lateMinutes: 0 })),
  confirmations: Array.from({ length: 60 }, () => ({ consistent: true })),
  lessonScores: [100, 100],
  lessonCount: 5,
  ...over,
})

describe('Trust Score, badges and tiers', () => {
  it('starts new workers near the prior instead of at an extreme', () => {
    expect(bayesianRating([])).toBe(4)
    expect(bayesianRating([5])).toBeCloseTo(4.17, 2)
    expect(bayesianRating([1])).toBeCloseTo(3.5, 2)
  })

  it('goes down with lateness, and a no-show costs more than being late', () => {
    const onTime = trustScore(inputs()).score
    const late = trustScore(inputs({ shifts: Array.from({ length: 60 }, (_, i) => ({ attended: true, lateMinutes: i < 10 ? 25 : 0 })) })).score
    const missed = trustScore(inputs({ shifts: Array.from({ length: 60 }, (_, i) => ({ attended: i >= 10, lateMinutes: 0 })) })).score
    expect(late).toBeLessThan(onTime)
    expect(missed).toBeLessThan(late)
    expect(onTime).toBeLessThanOrEqual(100)
  })

  it('weights add up and every component is shown', () => {
    const t = trustScore(inputs())
    expect(t.components.map((c) => c.key)).toEqual(['ratings', 'sentiment', 'attendance', 'confirmation', 'training'])
    expect(t.components.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(1, 10)
  })

  it('awards badges from verified records only', () => {
    expect(badgeFor({ idVerified: false, policeOrReference: true, certificates: 5, rating: 5, ratingCount: 50 })).toBeNull()
    expect(badgeFor({ idVerified: true, policeOrReference: false, certificates: 5, rating: 5, ratingCount: 50 })).toBe('bronze')
    expect(badgeFor({ idVerified: true, policeOrReference: true, certificates: 2, rating: 4.9, ratingCount: 50 })).toBe('silver')
    expect(badgeFor({ idVerified: true, policeOrReference: true, certificates: 3, rating: 4.5, ratingCount: 5 })).toBe('gold')
  })

  it('moves up tiers with shifts, ratings and training', () => {
    expect(tierFor({ verified: true, rating: 4.9, confirmedShifts: 59, certificates: 5 })).toBe(1)
    expect(tierFor({ verified: true, rating: 4.5, confirmedShifts: 60, certificates: 0 })).toBe(2)
    expect(tierFor({ verified: true, rating: 4.8, confirmedShifts: 64, certificates: 2 })).toBe(2)
    expect(tierFor({ verified: true, rating: 4.8, confirmedShifts: 64, certificates: 3 })).toBe(3)
    expect(tierFor({ verified: false, rating: 5, confirmedShifts: 500, certificates: 5 })).toBe(1)
  })

  it('limits money help to what is earned and to a good record', () => {
    expect(advanceLimit({ earnedUnpaid: 4150, verified: true, openAdvance: false })).toBe(2000)
    expect(advanceLimit({ earnedUnpaid: 50_000, verified: true, openAdvance: false })).toBe(5000)
    expect(advanceLimit({ earnedUnpaid: 4000, verified: true, openAdvance: true })).toBe(0)
    expect(loanLimit({ trustScore: 86, confirmedShifts: 64, verified: true, openLoan: false })).toBe(10_000)
    expect(loanLimit({ trustScore: 69, confirmedShifts: 300, verified: true, openLoan: false })).toBe(0)
    expect(loanLimit({ trustScore: 99, confirmedShifts: 29, verified: true, openLoan: false })).toBe(0)
    expect(loanLimit({ trustScore: 100, confirmedShifts: 400, verified: true, openLoan: false })).toBe(20_000)
  })
})

describe('training quizzes', () => {
  it('are graded on the server against a key the client never sees', () => {
    for (const id of LESSON_IDS) {
      expect(grade(id, ANSWER_KEY[id])).toMatchObject({ right: 3, score: 100, passed: true })
      expect(grade(id, ANSWER_KEY[id].map((a) => 1 - a))).toMatchObject({ right: 0, passed: false })
    }
    expect(grade('hygiene', [1, 0, 0]).passed).toBe(true)
    expect(grade('hygiene', [1, 1, 0]).passed).toBe(false)
  })
})

describe('benefits', () => {
  const facts = (over: Partial<BenefitFacts> = {}): BenefitFacts => ({ confirmedShifts: 64, tier: 2, gender: 'female', trustScore: 86, advanceLimit: 2000, loanLimit: 10_000, grants: [], now: new Date('2026-12-13T08:00:00Z'), ...over })

  it('turns insurance on after 30 confirmed shifts', () => {
    expect(benefitsFor(facts({ confirmedShifts: 29 })).find((b) => b.id === 'insurance')?.status).toBe('coming-next')
    expect(benefitsFor(facts()).find((b) => b.id === 'insurance')?.status).toBe('active')
  })

  it('offers the hygiene kit to women only', () => {
    expect(benefitsFor(facts()).some((b) => b.id === 'hygiene')).toBe(true)
    expect(benefitsFor(facts({ gender: 'male' })).some((b) => b.id === 'hygiene')).toBe(false)
  })
})
