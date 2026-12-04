// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { calculateHousehold } from './calculator'
import { deepFreeze } from './freeze'
import type { BookingRequest, HouseholdEstimate } from '@/types/domain'

export const DEMO_BOOKING: BookingRequest = deepFreeze({
  services: ['part-time'],
  schedule: 'part-time',
  area: 'dhanmondi',
  flat: '2bhk',
  tasks: ['sweep-mop', 'dishes'],
  hoursPerDay: 4,
  startTime: '08:00',
  specialNeeds: null,
  language: 'bn',
  genderPreference: 'female',
} as BookingRequest)

/** One source of truth: the fair wage is the calculator applied to the booking. */
export function getFairWage(b: BookingRequest): HouseholdEstimate {
  return calculateHousehold({ area: b.area, flat: b.flat, tasks: b.tasks, hoursPerDay: b.hoursPerDay })
}
