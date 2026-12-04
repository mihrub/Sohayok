import { describe, expect, it } from 'vitest'
import {
  DEMO_BOOKING, calculateHousehold, getAdminOverview, getAreas, getBenefits, getCases, getContract, getFairWage,
  getHotlineLogs, getImpact, getIvrScenarios, getMatches, getPlans, getScore, getServices, getShifts,
  getSupportThread, getTraining, getVerificationQueue, getWallet, getWorker, getWorkers,
} from '@/data'

describe('services and areas', () => {
  it('lists the five services in spec order', () => {
    expect(getServices().map((s) => s.id)).toEqual(['part-time', 'daily-cook', 'japa', 'elderly-care', 'instant'])
    for (const s of getServices()) expect(s.icon.length).toBeGreaterThan(0)
    expect(getAreas()).toHaveLength(6)
  })
})

describe('booking, matches, fair wage', () => {
  it('has a frozen demo booking', () => {
    expect(Object.isFrozen(DEMO_BOOKING)).toBe(true)
    expect(Object.isFrozen(DEMO_BOOKING.tasks)).toBe(true)
    expect(DEMO_BOOKING).toMatchObject({ services: ['part-time'], schedule: 'part-time', area: 'dhanmondi', flat: '2bhk', hoursPerDay: 4, startTime: '08:00', specialNeeds: null, language: 'bn', genderPreference: 'female' })
  })
  it('ranks Rehana first at 1.8 km with reasons summing to the score', () => {
    const m = getMatches(DEMO_BOOKING)
    expect(m).toHaveLength(3)
    expect(m[0].worker.id).toBe('w-rehana')
    expect(m[0].distanceKm).toBe(1.8)
    expect(m[0].expectedWage).toBeGreaterThan(0)
    for (const x of m) {
      expect(x.reasons).toHaveLength(6)
      expect(x.reasons.reduce((s, r) => s + r.contribution, 0)).toBe(x.score)
    }
    expect(m[0].score).toBeGreaterThanOrEqual(m[1].score)
    expect(getMatches(DEMO_BOOKING, ['w-rehana']).map((x) => x.worker.id)).not.toContain('w-rehana')
  })
  it('marks padded matches as not eligible', () => {
    const m = getMatches({ ...DEMO_BOOKING, genderPreference: 'male' })
    expect(m).toHaveLength(3)
    expect(m.some((x) => !x.eligible)).toBe(true)
    for (const x of m) expect(x.eligible).toBe(x.worker.gender === 'male' && x.worker.services.includes('part-time'))
    expect(getMatches(DEMO_BOOKING).every((x) => x.worker.gender === 'female' ? true : !x.eligible)).toBe(true)
    expect(getMatches(DEMO_BOOKING)[0]).toMatchObject({ eligible: true })
  })
  it('getFairWage is the calculator for the booking', () => {
    expect(getFairWage(DEMO_BOOKING)).toEqual(calculateHousehold({ area: 'dhanmondi', flat: '2bhk', tasks: ['sweep-mop', 'dishes'], hoursPerDay: 4 }))
  })
  it('has the subscription plan', () => {
    expect(getPlans()[0]).toMatchObject({ pricePerQuarter: 1800 })
  })
})

describe('workers', () => {
  it('reshapes Rehana', () => {
    const r = getWorker('w-rehana')!
    expect(r).toMatchObject({ badge: 'silver', tier: 2, yearsExperience: 6, rating: 4.8, confirmedShifts: 64, trustScore: 86, services: ['part-time', 'daily-cook', 'elderly-care'] })
    expect(r.area.en).toBe('Mohammadpur')
    expect(r.certificates.length).toBeGreaterThan(0)
    expect(r.visibleFields).not.toContain('phone')
    expect(getWorkers().every((w) => [1, 2, 3].includes(w.tier))).toBe(true)
  })
})

describe('contract and shifts', () => {
  it('builds the demo contract', () => {
    const c = getContract('w-rehana', DEMO_BOOKING)
    expect(c.id).toBe('SH-2026-0412')
    expect(c.wage).toBe(8300)
    expect(c.household.name.en).toBe('Tanvir Ahmed')
    expect(c.household.name.bn).toBe('তানভীর আহমেদ')
    expect(c.hours).toEqual({ start: '08:00', end: '12:00' })
    expect(c.duties).toHaveLength(2)
    expect(c.stepneyAddOn).toEqual({ price: 500, perMonth: true, comingNext: true })
    expect(c.trialDay && c.replacementGuarantee).toBe(true)
    expect(() => getContract('nope', DEMO_BOOKING)).toThrow()
  })
  it('has six shifts with today confirmed via hotline', () => {
    const s = getShifts()
    expect(s).toHaveLength(6)
    const today = s.find((x) => x.date === '2026-12-02')!
    expect(today.checkIn).toEqual({ time: '07:58', method: 'otp' })
    expect(today.confirmation).toEqual({ channel: 'hotline', result: 'green', time: '11:32' })
    expect(s.some((x) => x.checkIn?.method === 'missed-call')).toBe(true)
    expect(s.some((x) => x.overtimeAlert)).toBe(true)
  })
})

describe('IVR', () => {
  it('has four scenarios', () => {
    const all = getIvrScenarios()
    expect(all.map((s) => s.id)).toEqual(['confirm', 'problem', 'checkin', 'sos'])
    for (const s of all) expect(s.outcome.bn.length).toBeGreaterThan(0)
  })
  it('hands the problem call to Shirin with a sentiment-tagged transcript', () => {
    const p = getIvrScenarios().find((s) => s.id === 'problem')!
    expect(p.lines.some((l) => l.speaker === 'agent')).toBe(true)
    const t = p.lines.find((l) => l.sentiment)!
    expect(t.text.bn).toBe('আজ দুই ঘণ্টা বেশি কাজ করেছি, বাড়তি টাকা দেয়নি')
    expect(t.sentiment!.distress).toBe('medium')
    expect(t.sentiment!.topics).toHaveLength(2)
    expect(p.lines.find((l) => l.speaker === 'agent')!.text.en).toContain('Shirin (support)')
    expect(p.lines.some((l) => l.key === '2')).toBe(true)
  })
  it('asks the welfare questions in confirm and problem', () => {
    for (const id of ['confirm', 'problem']) {
      const s = getIvrScenarios().find((x) => x.id === id)!
      const text = s.lines.map((l) => l.text.en.toLowerCase()).join(' ')
      expect(text).toContain('paid')
      expect(text).toContain('safe')
    }
  })
  it('has 8 hotline logs', () => {
    const logs = getHotlineLogs()
    expect(logs).toHaveLength(8)
    expect(logs.some((l) => l.handoff)).toBe(true)
  })
})

describe('score, training, wallet, benefits', () => {
  it('scores Rehana 81 to 86 at tier 2', () => {
    const s = getScore('w-rehana')
    expect(s.before).toBe(81)
    expect(s.after).toBe(86)
    expect(s.tier).toBe(2)
    expect(Math.abs(s.components.reduce((a, c) => a + c.weight * c.value, 0) - s.after)).toBeLessThanOrEqual(1)
    expect(s.components.reduce((a, c) => a + c.weight, 0)).toBeCloseTo(1, 5)
    expect(s.tiers.map((t) => t.name.en)).toEqual(['Verified Starter', 'Trusted Pro', 'Certified Specialist'])
    expect(s.tiers.map((t) => t.name.bn)).toEqual(['যাচাইকৃত শুরু', 'বিশ্বস্ত প্রো', 'সার্টিফায়েড বিশেষজ্ঞ'])
    expect(s.appealable).toBe(true)
    expect(s.flaggedReview.rating).toBeLessThan(3)
    expect(() => getScore('nope')).toThrow()
  })
  it('has 5 lessons', () => {
    const t = getTraining()
    expect(t).toHaveLength(5)
    expect(t.some((l) => l.completed)).toBe(true)
    expect(t.some((l) => !l.completed)).toBe(true)
  })
  it('has a wallet with zero deductions', () => {
    const w = getWallet('w-rehana')
    expect(w.advance).toEqual({ eligible: true, limit: 3000 })
    expect(w.loan).toEqual({ eligible: true, limit: 10000, interest: 0 })
    for (const p of w.payslips) {
      expect(p.deductions).toBe(0)
      expect(p.net).toBe(p.gross)
    }
    expect(w.payouts.length).toBeGreaterThan(0)
  })
  it('has seven benefits', () => {
    const b = getBenefits()
    expect(b.map((x) => x.id)).toEqual(['insurance', 'education', 'loans', 'hygiene', 'medicine', 'career', 'protections'])
    expect(b.every((x) => x.points.length > 0)).toBe(true)
  })
})

describe('support, admin, verification, impact', () => {
  it('has a chatbot thread and cases', () => {
    expect(getSupportThread().length).toBeGreaterThan(3)
    expect(getCases().length).toBeGreaterThanOrEqual(3)
    expect(getCases().every((c) => ['open', 'in-progress', 'resolved'].includes(c.status))).toBe(true)
  })
  it('owns the case the hotline problem call opens', () => {
    const c = getCases().find((x) => x.ivrScenario === 'problem')
    expect(c?.id).toBe('C-1042')
    expect(c?.owner.en).toBe('Shirin (support)')
    expect(getAdminOverview().complaints.some((x) => x.id === c?.id)).toBe(true)
  })
  it('has the admin overview with a consistent revenue split', () => {
    const o = getAdminOverview()
    expect(o.revenue.quarterRevenue).toBe(o.revenue.subscriptions * 1800)
    expect(o.revenue.welfareFund).toBe(o.revenue.subscriptions * 450)
    const used = Object.values(o.revenue.welfareUsed).reduce((a, b) => a + b, 0)
    expect(used).toBeLessThanOrEqual(o.revenue.welfareFund)
    expect(o.sos.length).toBeGreaterThan(0)
  })
  it('has an under-age blocked case and a tamper flag', () => {
    const q = getVerificationQueue()
    const minor = q.find((c) => c.age < 18)!
    expect(minor.status).toBe('blocked-review')
    expect(q.some((c) => c.tamper === 'suspicious')).toBe(true)
    expect(q.some((c) => c.status === 'auto-approved')).toBe(true)
    expect(q.every((c) => c.status !== ('rejected' as string))).toBe(true)
  })
  it('has pilot-scale impact with 8-point histories', () => {
    const i = getImpact()
    expect(i.sdgs.map((s) => s.goal)).toEqual(['1-3', 4, 5, 8, 10, 16])
    for (const s of i.sdgs) for (const m of s.metrics) {
      expect(m.history).toHaveLength(8)
      expect(m.history[7]).toBe(m.value)
    }
    for (const m of Object.values(i.business)) expect(m.history).toHaveLength(8)
    expect(i.business.commissionPct.value).toBe(0)
  })
  it('returns copies', () => {
    const a = getImpact()
    a.sdgs[0].metrics[0].history.length = 0
    expect(getImpact().sdgs[0].metrics[0].history).toHaveLength(8)
    getShifts().length = 0
    expect(getShifts()).toHaveLength(6)
    getIvrScenarios()[0].lines.length = 0
    expect(getIvrScenarios()[0].lines.length).toBeGreaterThan(0)
  })
})
