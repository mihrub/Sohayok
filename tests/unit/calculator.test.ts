import { describe, expect, it } from 'vitest'
import { AREA_RATES, FLAT_FACTORS, calculateHousehold } from '@/data'
import type { HouseholdInput } from '@/types/domain'

const base: HouseholdInput = { area: 'dhanmondi', flat: '2bhk', tasks: ['sweep-mop', 'dishes'], hoursPerDay: 4 }

describe('calculateHousehold', () => {
  it('computes the demo range: 7,500 to 9,200, mid 8,300, floor 6,240', () => {
    const r = calculateHousehold(base)
    expect(r.salary).toEqual({ low: 7500, mid: 8300, high: 9200 })
    expect(r.floor).toBe(6240)
    expect(r.subscriptionPerQuarter).toBe(1800)
    expect(r.subscriptionPerMonthEquivalent).toBe(600)
    expect(r.welfareFundPerQuarter).toBe(450)
  })
  it('applies the highest task premium once, not summed', () => {
    expect(calculateHousehold({ ...base, tasks: ['sweep-mop', 'dishes', 'baby-care'] }).salary.mid).toBe(10400)
    expect(calculateHousehold({ ...base, tasks: ['cooking', 'baby-care', 'elderly-care'] }).salary.mid).toBe(10400)
    expect(calculateHousehold({ ...base, tasks: ['cooking'] }).salary.mid).toBe(9200)
  })
  it('keeps low at or above the floor', () => {
    const r = calculateHousehold({ ...base, area: 'mirpur', hoursPerDay: 1 })
    expect(r.salary.low).toBeGreaterThanOrEqual(r.floor)
    expect(r.floor).toBe(1560)
  })
  it('clamps hours to 1-12 and tolerates no tasks', () => {
    expect(calculateHousehold({ ...base, hoursPerDay: 0 })).toEqual(calculateHousehold({ ...base, hoursPerDay: 1 }))
    expect(calculateHousehold({ ...base, hoursPerDay: 40 })).toEqual(calculateHousehold({ ...base, hoursPerDay: 12 }))
    expect(calculateHousehold({ ...base, tasks: [] }).salary.mid).toBe(8300)
  })
  it('uses the fixed area rates', () => {
    expect(AREA_RATES).toEqual({ gulshan: 90, banani: 90, dhanmondi: 80, uttara: 75, mirpur: 65, mohammadpur: 65 })
    expect(Object.isFrozen(AREA_RATES)).toBe(true)
  })
  it('scales by flat size', () => {
    expect(calculateHousehold({ ...base, flat: '4bhk' }).salary.mid).toBe(10800)
    expect(calculateHousehold({ ...base, flat: '1bhk' }).salary.mid).toBe(7500)
  })
  it('keeps floor <= low <= mid <= high everywhere, with no NaN', () => {
    for (const area of Object.keys(AREA_RATES) as HouseholdInput['area'][])
      for (const flat of Object.keys(FLAT_FACTORS) as HouseholdInput['flat'][])
        for (const hoursPerDay of [1, 4, 12])
          for (const tasks of [[], ['baby-care']] as HouseholdInput['tasks'][]) {
            const { floor, salary: s } = calculateHousehold({ area, flat, tasks, hoursPerDay })
            expect([floor, s.low, s.mid, s.high].some(Number.isNaN)).toBe(false)
            expect(floor).toBeLessThanOrEqual(s.low)
            expect(s.low).toBeLessThanOrEqual(s.mid)
            expect(s.mid).toBeLessThanOrEqual(s.high)
          }
  })
  it('lifts the mid to the floor in the mirpur 1bhk 1-hour case', () => {
    const r = calculateHousehold({ area: 'mirpur', flat: '1bhk', tasks: [], hoursPerDay: 1 })
    expect(r.salary).toEqual({ low: 1560, mid: 1600, high: 1700 })
  })
})
