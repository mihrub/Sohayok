import { describe, expect, it } from 'vitest'
import {
  DEMO_REQUEST, DURATIONS, checkVitals, getAiBreakdown, getAlerts, getBusinessMetrics, getCareLog,
  getCareSummary, getDemoWorkerId, getEarnings, getImpactMetrics, getJobs, getMatches, getPlans,
  getVerificationQueue, getWorker, getWorkers,
} from '@/data'

describe('workers', () => {
  it('has 9 workers with Rehana as the demo worker', () => {
    expect(getWorkers()).toHaveLength(9)
    const r = getWorker(getDemoWorkerId())!
    expect(r.id).toBe('w-rehana')
    expect(r.name.en).toBe('Rehana Akter')
    expect(r.plateId.bn).toBe('ঢাকা মেট্রো-স ১২-৩৪৫')
    expect(r.skillLevel).toBe('silver')
    expect(r.trustScore).toBe(86)
    expect(getWorker('nope')).toBeUndefined()
  })
  it('has at least 5 women and generateStaticParams-friendly ids', () => {
    expect(getWorkers().filter((w) => w.gender === 'female').length).toBeGreaterThanOrEqual(5)
    for (const w of getWorkers()) expect(w.id).toMatch(/^[a-z0-9-]+$/)
  })
})

describe('matches', () => {
  it('ranks Rehana first for the demo request with consistent reasons', () => {
    const m = getMatches(DEMO_REQUEST)
    expect(m).toHaveLength(3)
    expect(m[0].worker.id).toBe('w-rehana')
    expect(m[0].score).toBeGreaterThanOrEqual(m[1].score)
    expect(m[1].score).toBeGreaterThanOrEqual(m[2].score)
    for (const x of m) {
      expect(Number.isInteger(x.score)).toBe(true)
      expect(x.reasons).toHaveLength(6)
      expect(Math.abs(x.reasons.reduce((s, r) => s + r.contribution, 0) - x.score)).toBeLessThanOrEqual(1)
    }
    expect(getMatches(DEMO_REQUEST).map((x) => x.score)).toEqual(m.map((x) => x.score))
  })
  it('honours exclusions', () => {
    const ids = getMatches(DEMO_REQUEST, ['w-rehana']).map((x) => x.worker.id)
    expect(ids).toHaveLength(3)
    expect(ids).not.toContain('w-rehana')
  })
})

describe('care', () => {
  it('flags BP 165/100 as high and passes normal readings', () => {
    expect(checkVitals({ systolic: 165, diastolic: 100 })?.severity).toBe('high')
    expect(checkVitals({ systolic: 130, diastolic: 85 })).toBeNull()
    expect(checkVitals({ sugarMmol: 3.5 })?.severity).toBe('high')
    expect(checkVitals({ sugarMmol: 6 })).toBeNull()
  })
  it('has a rich care log including check-in and the alert reading', () => {
    const log = getCareLog()
    expect(log.length).toBeGreaterThanOrEqual(8)
    expect(log.find((e) => e.kind === 'checkin')?.time).toBe('08:02')
    const bp = log.find((e) => e.vitals?.systolic === 165)!
    expect(bp.time).toBe('13:30')
    expect(bp.vitals?.diastolic).toBe(100)
    expect(bp.status).toBe('alert')
    expect(getAlerts().some((a) => a.severity === 'high')).toBe(true)
    expect(getCareSummary().bn.length).toBeGreaterThan(0)
  })
})

describe('plans, jobs, earnings', () => {
  it('has plans and durations', () => {
    expect(getPlans().map((p) => p.monthlyPrice)).toEqual([999, 2499])
    expect(DURATIONS.map((d) => d.discount)).toEqual([0, 0, 0.05, 0.1, 0.15])
    expect(DURATIONS.map((d) => d.months)).toEqual([1, 1, 3, 6, 12])
  })
  it('has 3-4 job offers and earnings', () => {
    expect(getJobs().length).toBeGreaterThanOrEqual(3)
    expect(getJobs().length).toBeLessThanOrEqual(4)
    expect(getEarnings().digitalIncomeMonths).toBeGreaterThanOrEqual(3)
  })
})

describe('metrics and verification', () => {
  it('has 8-point histories', () => {
    for (const m of Object.values(getImpactMetrics())) expect(m.history).toHaveLength(8)
    for (const m of Object.values(getBusinessMetrics())) expect(m.history).toHaveLength(8)
  })
  it('has a mixed verification queue', () => {
    const statuses = new Set(getVerificationQueue().map((c) => c.status))
    expect(statuses).toEqual(new Set(['auto-approved', 'needs-review', 'rejected']))
  })
})

describe('AI breakdown', () => {
  it('gives Rehana trust 86, faceMatch 0.94, 512 searched', () => {
    const a = getAiBreakdown('w-rehana')
    expect(a.trust.total).toBe(86)
    expect(a.faceMatch.score).toBe(0.94)
    expect(a.duplicates.workersSearched).toBe(512)
  })
  it('is consistent for every worker', () => {
    for (const w of getWorkers()) {
      const a = getAiBreakdown(w.id)
      const sum = a.trust.components.reduce((s, c) => s + c.weight * c.value, 0)
      expect(Math.abs(sum - a.trust.total)).toBeLessThanOrEqual(1)
      expect(a.trust.total).toBe(w.trustScore)
      expect(a.ranker).toHaveLength(6)
      expect(a.faceMatch.threshold).toBe(0.8)
    }
  })
})

describe('fixture isolation', () => {
  it('returns copies so mutation does not leak', () => {
    const ws = getWorkers()
    ws[0].name.en = 'Changed'
    ws.reverse()
    ws[0].reviews.length = 0
    expect(getWorkers()[0].name.en).toBe('Rehana Akter')
    expect(getWorker('w-rehana')!.reviews.length).toBeGreaterThan(0)
    const log = getCareLog()
    log.sort((a, b) => b.time.localeCompare(a.time))
    log.length = 0
    expect(getCareLog()).toHaveLength(10)
    expect(getCareLog()[0].time).toBe('08:02')
    expect(getMatches(DEMO_REQUEST)[0].worker.id).toBe('w-rehana')
  })
  it('keeps exported constants immutable', () => {
    expect(Object.isFrozen(DEMO_REQUEST)).toBe(true)
    expect(Object.isFrozen(DURATIONS)).toBe(true)
  })
})
