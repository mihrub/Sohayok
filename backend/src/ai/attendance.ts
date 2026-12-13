import { L, type Localized } from '../common/localized.js'
import { dhakaInstant, dhakaMinutes, toMinutes } from '../common/time.js'

// Attendance anomalies (Guide Step 6): overtime past the contract, a check-out that
// never came, and presence late at night are raised to the safety desk.

export const OVERTIME_GRACE_MIN = 20
export const LATE_NIGHT_MIN = 22 * 60

export type AlertKind = 'overtime' | 'missing_checkout' | 'late_night' | 'short_shift'

export type ShiftFacts = {
  date: string
  start: string
  end: string
  checkInAt: Date | null
  checkOutAt: Date | null
}

export type Anomaly = { kind: AlertKind; severity: 'high' | 'medium'; detail: Localized }

export function shiftAnomalies(s: ShiftFacts, now: Date): Anomaly[] {
  const out: Anomaly[] = []
  if (!s.checkInAt) return out
  const endAt = dhakaInstant(s.date, s.end).getTime()
  const scheduledMin = toMinutes(s.end) - toMinutes(s.start)
  const graceEnd = endAt + OVERTIME_GRACE_MIN * 60_000
  if (s.checkOutAt) {
    const over = Math.round((s.checkOutAt.getTime() - endAt) / 60_000)
    if (over > OVERTIME_GRACE_MIN) out.push({ kind: 'overtime', severity: 'medium', detail: L(`চুক্তির সময়ের চেয়ে ${over} মিনিট বেশি কাজ`, `${over} minutes past the contract hours`) })
    if (dhakaMinutes(s.checkOutAt) >= LATE_NIGHT_MIN || dhakaMinutes(s.checkOutAt) < 5 * 60) out.push({ kind: 'late_night', severity: 'high', detail: L('রাত ১০টার পরে কাজের জায়গায় ছিলেন', 'Still at work after 10 PM') })
    const worked = Math.round((s.checkOutAt.getTime() - s.checkInAt.getTime()) / 60_000)
    if (scheduledMin > 0 && worked < scheduledMin * 0.5) out.push({ kind: 'short_shift', severity: 'medium', detail: L('নির্ধারিত সময়ের অর্ধেকের কম কাজ নথিভুক্ত', 'Less than half the scheduled time recorded') })
  } else if (now.getTime() > graceEnd) {
    const over = Math.round((now.getTime() - endAt) / 60_000)
    out.push({ kind: 'overtime', severity: 'medium', detail: L(`চেক-আউট হয়নি, চুক্তির সময় ${over} মিনিট আগে শেষ`, `No check-out; contract hours ended ${over} minutes ago`) })
    if (dhakaMinutes(now) >= LATE_NIGHT_MIN) out.push({ kind: 'missing_checkout', severity: 'high', detail: L('রাত ১০টার পরেও চেক-আউট হয়নি', 'Still not checked out after 10 PM') })
  }
  return out
}

/** Late check-in in minutes (negative when early), for the attendance score. */
export function lateMinutes(s: { date: string; start: string; checkInAt: Date | null }): number | null {
  if (!s.checkInAt) return null
  return Math.round((s.checkInAt.getTime() - dhakaInstant(s.date, s.start).getTime()) / 60_000)
}
