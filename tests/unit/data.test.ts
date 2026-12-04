import { describe, expect, it } from 'vitest'
import { DEMO_BOOKING, getDemoWorkerId, getImpact, getMatches, getVerificationQueue, getWorker, getWorkers, getPlans, getShifts } from '@/data'

describe('workers', () => {
  it('has 9 workers with Rehana as the demo worker', () => {
    expect(getWorkers()).toHaveLength(9)
    const r = getWorker(getDemoWorkerId())!
    expect(r.id).toBe('w-rehana')
    expect(r.name.en).toBe('Rehana Akter')
    expect(r.plateId.bn).toBe('১২৩৪৫')
    expect(r.plateId.en).toBe('12345')
    for (const w of getWorkers()) {
      expect(w.plateId.en).toMatch(/^\d{5}$/)
      expect(w.plateId.bn).not.toContain('মেট্রো')
      expect(w.plateId.en).not.toContain('Metro')
    }
    expect(r.badge).toBe('silver')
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
    const m = getMatches(DEMO_BOOKING)
    expect(m).toHaveLength(3)
    expect(m[0].worker.id).toBe('w-rehana')
    expect(m[0].score).toBeGreaterThanOrEqual(m[1].score)
    expect(m[1].score).toBeGreaterThanOrEqual(m[2].score)
    for (const x of m) {
      expect(Number.isInteger(x.score)).toBe(true)
      expect(x.reasons).toHaveLength(6)
      expect(Math.abs(x.reasons.reduce((s, r) => s + r.contribution, 0) - x.score)).toBeLessThanOrEqual(1)
    }
    expect(getMatches(DEMO_BOOKING).map((x) => x.score)).toEqual(m.map((x) => x.score))
  })
  it('honours exclusions', () => {
    const ids = getMatches(DEMO_BOOKING, ['w-rehana']).map((x) => x.worker.id)
    expect(ids).toHaveLength(3)
    expect(ids).not.toContain('w-rehana')
  })
})

describe('verification queue', () => {
  it('is mixed and never auto-rejects', () => {
    const statuses = new Set(getVerificationQueue().map((c) => c.status))
    expect(statuses).toEqual(new Set(['auto-approved', 'needs-review', 'blocked-review']))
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
    getPlans().length = 0
    expect(getPlans().length).toBeGreaterThan(0)
    expect(getShifts()).toHaveLength(6)
    expect(getMatches(DEMO_BOOKING)[0].worker.id).toBe('w-rehana')
    expect(getImpact().sdgs).toHaveLength(6)
  })
  it('keeps exported constants immutable', () => {
    expect(Object.isFrozen(DEMO_BOOKING)).toBe(true)
  })
})
