// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { Shift } from '@/types/domain'

/** This week (Saturday to Thursday); today is Wednesday 2 December. */
const SHIFTS: Shift[] = [
  { date: '2026-11-28', start: '08:00', end: '12:00', checkIn: { time: '07:55', method: 'qr' }, checkOut: { time: '12:03', method: 'qr' }, confirmation: { channel: 'app', result: 'green', time: '12:05' } },
  { date: '2026-11-29', start: '08:00', end: '12:00', checkIn: { time: '08:02', method: 'otp' }, checkOut: { time: '12:01', method: 'otp' }, confirmation: { channel: 'hotline', result: 'green', time: '12:04' } },
  { date: '2026-11-30', start: '08:00', end: '12:00', checkIn: { time: '08:10', method: 'missed-call' }, checkOut: { time: '14:05', method: 'otp' }, confirmation: { channel: 'hotline', result: 'yellow', time: '14:08' }, overtimeAlert: true },
  { date: '2026-12-01', start: '08:00', end: '12:00', checkIn: { time: '07:57', method: 'qr' }, checkOut: { time: '12:00', method: 'qr' }, confirmation: { channel: 'app', result: 'green', time: '12:02' } },
  { date: '2026-12-02', start: '08:00', end: '12:00', checkIn: { time: '07:58', method: 'otp' }, confirmation: { channel: 'hotline', result: 'green', time: '11:32' } },
  { date: '2026-12-03', start: '08:00', end: '12:00' },
]

export function getShifts(): Shift[] {
  return SHIFTS
}
