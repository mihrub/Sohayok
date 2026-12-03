// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { deepFreeze } from './freeze'
import type { AreaId, FlatSize, HouseholdEstimate, HouseholdInput, TaskId } from '@/types/domain'

/** Taka per hour by area. Demo assumption, to be tested in pilot. */
export const AREA_RATES: Record<AreaId, number> = deepFreeze({ gulshan: 90, banani: 90, dhanmondi: 80, uttara: 75, mirpur: 65, mohammadpur: 65 })
export const FLAT_FACTORS: Record<FlatSize, number> = deepFreeze({ '1bhk': 0.9, '2bhk': 1.0, '3bhk': 1.15, '4bhk': 1.3 })
/** Task premiums. Only the highest one applies, never the sum. */
export const TASK_PREMIUMS: Record<TaskId, number> = deepFreeze({ 'sweep-mop': 0, dishes: 0, laundry: 0, cooking: 0.1, 'baby-care': 0.25, 'elderly-care': 0.25 })

/** Working days in a month, used for every salary. Demo assumption. */
export const DAYS_PER_MONTH = 26
const FLOOR_RATE = 60 // Tk per hour
const round100 = (n: number) => Math.round(n / 100) * 100
const ceil100 = (n: number) => Math.ceil(n / 100) * 100

export function calculateHousehold(i: HouseholdInput): HouseholdEstimate {
  const hours = Number.isFinite(i.hoursPerDay) ? Math.min(12, Math.max(1, i.hoursPerDay)) : 1
  const premium = i.tasks.reduce((m, t) => Math.max(m, TASK_PREMIUMS[t] ?? 0), 0)
  const raw = hours * DAYS_PER_MONTH * AREA_RATES[i.area] * FLAT_FACTORS[i.flat] * (1 + premium)
  const floor = hours * DAYS_PER_MONTH * FLOOR_RATE
  // The fair wage is never below the floor, and low <= mid <= high always.
  const mid = Math.max(round100(raw), ceil100(floor))
  const low = Math.max(round100(raw * 0.9), floor)
  const high = Math.max(round100(raw * 1.1), mid)
  return {
    salary: { low, mid, high },
    floor,
    subscriptionPerQuarter: 1800,
    subscriptionPerMonthEquivalent: 600,
    welfareFundPerQuarter: 450,
  }
}
