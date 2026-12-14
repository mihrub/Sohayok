import type { AreaId, FlatSize, TaskId } from './catalog.js'

// The fair-wage guide (Guide Step 1 and Step 5). Rule-based bands until the pilot's
// rate survey trains the regression the overview describes. Same numbers as the frontend.
export const AREA_RATES: Record<AreaId, number> = { gulshan: 90, banani: 90, dhanmondi: 80, uttara: 75, mirpur: 65, mohammadpur: 65 }
export const FLAT_FACTORS: Record<FlatSize, number> = { '1bhk': 0.9, '2bhk': 1.0, '3bhk': 1.15, '4bhk': 1.3 }
export const TASK_PREMIUMS: Record<TaskId, number> = { 'sweep-mop': 0, dishes: 0, laundry: 0, cooking: 0.1, 'baby-care': 0.25, 'elderly-care': 0.25 }
export const DAYS_PER_MONTH = 26
export const FLOOR_RATE = 60

const round100 = (n: number) => Math.round(n / 100) * 100
const ceil100 = (n: number) => Math.ceil(n / 100) * 100

export type FairWage = {
  salary: { low: number; mid: number; high: number }
  floor: number
  subscriptionPerQuarter: 1800
  subscriptionPerMonthEquivalent: 600
  welfareFundPerQuarter: 450
}

export function fairWage(i: { area: AreaId; flat: FlatSize; tasks: TaskId[]; hoursPerDay: number }): FairWage {
  const hours = Number.isFinite(i.hoursPerDay) ? Math.min(12, Math.max(1, Math.round(i.hoursPerDay))) : 1
  const premium = i.tasks.reduce((m, t) => Math.max(m, TASK_PREMIUMS[t] ?? 0), 0)
  const raw = hours * DAYS_PER_MONTH * AREA_RATES[i.area] * FLAT_FACTORS[i.flat] * (1 + premium)
  const floor = hours * DAYS_PER_MONTH * FLOOR_RATE
  const mid = Math.max(round100(raw), ceil100(floor))
  const low = Math.max(round100(raw * 0.9), floor)
  const high = Math.max(round100(raw * 1.1), mid)
  return { salary: { low, mid, high }, floor, subscriptionPerQuarter: 1800, subscriptionPerMonthEquivalent: 600, welfareFundPerQuarter: 450 }
}

/**
 * The guide makes the range a recommendation with a floor, and both sides agree the
 * final wage. The API enforces the floor and a sane ceiling (twice the top of the range).
 */
export function wageAllowed(wage: number, w: FairWage): { ok: true } | { ok: false; reason: 'below_floor' | 'above_ceiling' } {
  if (!Number.isInteger(wage) || wage < w.floor) return { ok: false, reason: 'below_floor' }
  if (wage > w.salary.high * 2) return { ok: false, reason: 'above_ceiling' }
  return { ok: true }
}
