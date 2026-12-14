import type { WorkerShift } from '@/types/api'

/** The shift the day is about: the one in progress, else the next to start, else the last to confirm. */
export function currentShift(shifts: WorkerShift[]): WorkerShift | null {
  return (
    shifts.find((s) => s.checkIn && !s.checkOut) ??
    shifts.find((s) => !s.checkIn && !s.confirmation) ??
    shifts.find((s) => !s.confirmation) ??
    shifts.at(-1) ??
    null
  )
}
