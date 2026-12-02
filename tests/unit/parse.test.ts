import { describe, expect, it } from 'vitest'
import { DEMO_REQUEST, estimateFairWage, parseRequest } from '@/data'

function parsed(text: string) {
  const r = parseRequest(text)
  if (!r.ok) throw new Error('expected ok parse')
  return r.request
}

describe('parseRequest', () => {
  it('parses the Bangla demo sentence into the demo request', () => {
    const p = parseRequest('আব্বার জন্য দিনে ১২ ঘণ্টার আয়া লাগবে, স্ট্রোক পেশেন্ট, ধানমন্ডি')
    expect(p.ok).toBe(true)
    expect(parsed('আব্বার জন্য দিনে ১২ ঘণ্টার আয়া লাগবে, স্ট্রোক পেশেন্ট, ধানমন্ডি')).toEqual(DEMO_REQUEST)
  })
  it('parses English care keywords', () => {
    expect(parseRequest('Need an attendant for my father after a stroke').ok).toBe(true)
  })
  it('rejects unrelated and blank text with a localized follow-up', () => {
    const bad = parseRequest('hello')
    expect(bad.ok).toBe(false)
    if (!bad.ok) {
      expect(bad.followUp.bn.length).toBeGreaterThan(0)
      expect(bad.followUp.en.length).toBeGreaterThan(0)
    }
    expect(parseRequest('   ').ok).toBe(false)
  })
})

describe('estimateFairWage', () => {
  it('returns 14000-18000 with a 12000 floor for the demo request', () => {
    const w = estimateFairWage(DEMO_REQUEST)
    expect(w.low).toBe(14000)
    expect(w.high).toBe(18000)
    expect(w.floor).toBe(12000)
    expect(w.low).toBeGreaterThanOrEqual(w.floor)
    expect(w.breakdown.reduce((s, b) => s + b.amount, 0)).toBe(w.low)
  })
})
