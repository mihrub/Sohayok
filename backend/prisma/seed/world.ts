import type { Prisma } from '../../generated/prisma/client.js'
import { classify } from '../../src/ai/distress.js'
import { dhakaInstant, addDays, weekday } from '../../src/common/time.js'
import { LESSONS } from '../../src/domain/lessons.js'
import { trustScore, type ScoreInputs } from '../../src/domain/reputation.js'

/** mulberry32: a small seeded generator, so every reset builds the same world. */
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)],
    chance: (p: number) => next() < p,
  }
}
export type Rng = ReturnType<typeof rng>

/** The last `count` working days (not Friday) strictly before `before`, oldest first. */
export function workdaysBefore(before: string, count: number, every = 1): string[] {
  const out: string[] = []
  let d = addDays(before, -1)
  let skip = 0
  while (out.length < count) {
    if (weekday(d) !== 5) {
      if (skip === 0) out.push(d)
      skip = (skip + 1) % every
    }
    d = addDays(d, -1)
  }
  return out.reverse()
}

export type ShiftSpec = { date: string; start: string; end: string; late: number; method: 'qr' | 'otp' | 'missed-call'; channel: 'app' | 'hotline'; overtime: number; result: 'green' | 'yellow' }

export function shiftRow(contractId: string, workerId: string, s: ShiftSpec, r: Rng): Prisma.ShiftCreateManyInput {
  const inAt = new Date(dhakaInstant(s.date, s.start).getTime() + s.late * 60_000)
  const outAt = new Date(dhakaInstant(s.date, s.end).getTime() + (s.overtime || r.int(0, 4)) * 60_000)
  const confAt = new Date(outAt.getTime() + r.int(2, 6) * 60_000)
  return {
    contractId,
    workerId,
    date: new Date(`${s.date}T00:00:00Z`),
    start: s.start,
    end: s.end,
    checkInAt: inAt,
    checkInMethod: s.method,
    checkOutAt: outAt,
    checkOutMethod: s.method,
    confirmationAt: confAt,
    confirmationChannel: s.channel,
    confirmationResult: s.result,
    welfarePaid: s.channel === 'hotline' ? s.result === 'green' : null,
    welfareSafe: s.channel === 'hotline' ? true : null,
    overtimeAlertAt: s.overtime > 20 ? outAt : null,
    synthetic: true,
    createdAt: new Date(dhakaInstant(s.date, '00:00').getTime() - 86_400_000),
  }
}

/** Ratings with `n` values whose mean rounds to `target` (to one decimal), as near as integers allow. */
export function ratingsFor(n: number, target: number, fixed: number[]): number[] {
  const rest = n - fixed.length
  let best: number[] = []
  let bestErr = Infinity
  for (let fives = 0; fives <= rest; fives++) {
    for (let threes = 0; threes + fives <= rest; threes++) {
      const fours = rest - fives - threes
      const all = [...fixed, ...Array(fives).fill(5), ...Array(fours).fill(4), ...Array(threes).fill(3)]
      const mean = all.reduce((a, b) => a + b, 0) / all.length
      const err = Math.abs(Math.round(mean * 10) / 10 - target) * 100 + Math.abs(mean - target)
      if (err < bestErr) {
        bestErr = err
        best = all
      }
    }
  }
  return best
}

/**
 * How many late arrivals make the record land nearest the target Trust Score. The score is
 * then computed from the stored records by the same code the API uses.
 */
export function lateCountFor(target: number, shifts: number, ratings: number[], texts: string[], lessons: { score: number }[]): number {
  let best = 0
  let bestErr = Infinity
  for (let late = 0; late <= shifts; late++) {
    const inputs: ScoreInputs = {
      ratings,
      sentiments: texts.map((t) => classify(t).polarity),
      shifts: Array.from({ length: shifts }, (_, i) => ({ attended: true, lateMinutes: i < late ? 18 : -2 })),
      confirmations: Array.from({ length: shifts }, () => ({ consistent: true })),
      lessonScores: lessons.map((l) => l.score),
      lessonCount: LESSONS.length,
    }
    const err = Math.abs(trustScore(inputs).score - target)
    if (err < bestErr) {
      bestErr = err
      best = late
    }
    if (err === 0) break
  }
  return best
}

/** Spreads `late` arrivals evenly over a history. */
export function lateMask(total: number, late: number): boolean[] {
  const mask = Array(total).fill(false)
  for (let i = 0; i < late; i++) mask[Math.floor(((i + 0.5) * total) / Math.max(1, late))] = true
  return mask
}
