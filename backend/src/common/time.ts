// Bangladesh is UTC+6 all year (no daylight saving), so local dates and times are exact.
const OFFSET_MS = 6 * 60 * 60 * 1000
const pad = (n: number) => String(n).padStart(2, '0')

/** 'YYYY-MM-DD' in Dhaka for an instant. */
export function dhakaDate(at: Date): string {
  const d = new Date(at.getTime() + OFFSET_MS)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** 'HH:MM' in Dhaka for an instant. */
export function dhakaTime(at: Date): string {
  const d = new Date(at.getTime() + OFFSET_MS)
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** Minutes since local midnight in Dhaka. */
export function dhakaMinutes(at: Date): number {
  const d = new Date(at.getTime() + OFFSET_MS)
  return d.getUTCHours() * 60 + d.getUTCMinutes()
}

/** The instant of a Dhaka wall-clock time on a Dhaka date. */
export function dhakaInstant(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+06:00`)
}

/** A Postgres DATE column value (UTC midnight) for a Dhaka date string. */
export function dateOnly(date: string): Date {
  return new Date(`${date}T00:00:00Z`)
}

/** 'YYYY-MM-DD' of a DATE column value. */
export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return isoDate(d)
}

/** 0 = Sunday ... 5 = Friday, for a Dhaka date string. */
export function weekday(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay()
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function fromMinutes(total: number): string {
  const t = ((total % 1440) + 1440) % 1440
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`
}

/** Whole years between a birth date and a date (both 'YYYY-MM-DD'). */
export function ageOn(dob: string, today: string): number {
  const [by, bm, bd] = dob.split('-').map(Number)
  const [ty, tm, td] = today.split('-').map(Number)
  return ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0)
}

export function monthKey(date: string): string {
  return date.slice(0, 7)
}
