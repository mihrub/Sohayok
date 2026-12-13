import { L, type Localized } from '../common/localized.js'
import { toMinutes } from '../common/time.js'
import type { AreaId } from './catalog.js'

// AI matching (Guide Step 5): verified helpers ranked by commute distance, shift fit,
// skills, Trust Score and fit, with a per-feature explanation that sums to the score.

export type FeatureKey = 'distance' | 'skill' | 'rating' | 'reliability' | 'language' | 'availability'
export const FEATURE_ORDER: FeatureKey[] = ['distance', 'skill', 'rating', 'reliability', 'language', 'availability']

/** Fixed weights summing to 1: reliability matters most for long-term work, then distance and skill. */
export const RANKER_WEIGHTS: Record<FeatureKey, number> = { distance: 0.2, skill: 0.2, rating: 0.15, reliability: 0.25, language: 0.1, availability: 0.1 }

export const FEATURE_LABELS: Record<FeatureKey, Localized> = {
  distance: L('কাছাকাছি থাকেন', 'Lives nearby'),
  skill: L('দক্ষতা ও অভিজ্ঞতা', 'Skill and experience'),
  rating: L('পরিবারের রেটিং', 'Family ratings'),
  reliability: L('বিশ্বস্ততা (ট্রাস্ট স্কোর)', 'Reliability (trust score)'),
  language: L('ভাষা মেলে', 'Language fit'),
  availability: L('সময়মতো শুরু করতে পারবেন', 'Can start on time'),
}

/** Approximate road distance in km between the launch areas (symmetric). */
const PAIR_KM: [AreaId, AreaId, number][] = [
  ['dhanmondi', 'mohammadpur', 1.8], ['dhanmondi', 'mirpur', 9], ['dhanmondi', 'uttara', 16], ['dhanmondi', 'gulshan', 8], ['dhanmondi', 'banani', 7],
  ['mohammadpur', 'mirpur', 7], ['mohammadpur', 'uttara', 17], ['mohammadpur', 'gulshan', 10], ['mohammadpur', 'banani', 9],
  ['mirpur', 'uttara', 13], ['mirpur', 'gulshan', 10], ['mirpur', 'banani', 9],
  ['uttara', 'gulshan', 9], ['uttara', 'banani', 8], ['gulshan', 'banani', 2],
]

export function distanceKm(a: AreaId, b: AreaId): number {
  if (a === b) return 1.5
  const hit = PAIR_KM.find(([x, y]) => (x === a && y === b) || (x === b && y === a))
  return hit ? hit[2] : 12
}

export type Candidate = {
  id: string
  gender: 'female' | 'male'
  areaId: AreaId
  services: string[]
  badge: 'bronze' | 'silver' | 'gold' | null
  yearsExperience: number
  rating: number
  trustScore: number
  languages: string[]
  availableFrom: string
  preferredStart: string
  preferredEnd: string
  /** Hours already promised to other households, 'HH:MM' pairs. */
  busy: { start: string; end: string }[]
}

export type BookingFit = {
  services: string[]
  area: AreaId
  language: 'bn' | 'en' | 'any'
  genderPreference: 'female' | 'male' | 'any'
  startTime: string
  hoursPerDay: number
}

const SKILL_VALUE = { bronze: 0.4, silver: 0.7, gold: 1 } as const

const daysBetween = (fromIso: string, toIso: string) => Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000)
const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) => aStart < bEnd && bStart < aEnd

export function bookingWindow(b: Pick<BookingFit, 'startTime' | 'hoursPerDay'>): { start: number; end: number } {
  const start = toMinutes(b.startTime)
  return { start, end: start + Math.min(12, Math.max(1, b.hoursPerDay)) * 60 }
}

export function features(c: Candidate, b: BookingFit, today: string): Record<FeatureKey, number> {
  const km = distanceKm(b.area, c.areaId)
  const lateDays = Math.max(0, daysBetween(today, c.availableFrom) - 1)
  const speaks = (id: string) => c.languages.includes(id)
  const language = b.language === 'any' ? 0.8 + (speaks('en') ? 0.2 : 0) : speaks(b.language) ? 1 : 0.4
  const win = bookingWindow(b)
  const fitsHours = win.start >= toMinutes(c.preferredStart) && win.end <= toMinutes(c.preferredEnd)
  return {
    distance: Math.max(0, 1 - km / 15),
    skill: (c.badge ? SKILL_VALUE[c.badge] : 0.25) * 0.8 + (Math.min(c.yearsExperience, 10) / 10) * 0.2,
    rating: Math.max(0, Math.min(5, c.rating)) / 5,
    reliability: Math.max(0, Math.min(100, c.trustScore)) / 100,
    language,
    availability: Math.max(0, 1 - lateDays / 20) * (fitsHours ? 1 : 0.6),
  }
}

/** Splits `total` into integers proportional to `raw` (largest remainder), so the parts sum exactly. */
export function apportion(raw: number[], total: number): number[] {
  const floors = raw.map(Math.floor)
  let left = total - floors.reduce((s, n) => s + n, 0)
  const order = raw.map((v, i) => ({ i, rem: v - Math.floor(v) })).sort((a, b) => b.rem - a.rem || a.i - b.i)
  for (const { i } of order) {
    if (left <= 0) break
    floors[i] += 1
    left -= 1
  }
  return floors
}

export type Reason = { feature: FeatureKey; label: Localized; contribution: number }

export function score(c: Candidate, b: BookingFit, today: string): { score: number; reasons: Reason[] } {
  const f = features(c, b, today)
  const raw = FEATURE_ORDER.map((k) => f[k] * RANKER_WEIGHTS[k] * 100)
  const total = Math.round(raw.reduce((s, n) => s + n, 0))
  const parts = apportion(raw, total)
  return { score: total, reasons: FEATURE_ORDER.map((feature, i) => ({ feature, label: FEATURE_LABELS[feature], contribution: parts[i] })) }
}

export type Ranked = { id: string; score: number; reasons: Reason[]; distanceKm: number; eligible: boolean }

/**
 * Hard rules first: a worker whose promised hours clash is never shown, and a gender
 * preference (the women-only filter is a safety feature) is never relaxed. Workers missing
 * one of the services fill the list only as flagged partial matches.
 */
export function rank(cands: Candidate[], b: BookingFit, today: string, limit = 3, excludeIds: string[] = []): Ranked[] {
  const win = bookingWindow(b)
  const pool = cands.filter(
    (c) =>
      !excludeIds.includes(c.id) &&
      (b.genderPreference === 'any' || c.gender === b.genderPreference) &&
      !c.busy.some((h) => overlaps(win.start, win.end, toMinutes(h.start), toMinutes(h.end))),
  )
  const scored = pool.map((c) => ({ id: c.id, distanceKm: distanceKm(b.area, c.areaId), eligible: b.services.every((s) => c.services.includes(s)), ...score(c, b, today) }))
  const order = (a: Ranked, z: Ranked) => z.score - a.score || a.id.localeCompare(z.id)
  const full = scored.filter((r) => r.eligible).sort(order)
  const partial = scored.filter((r) => !r.eligible && b.services.some((s) => cands.find((c) => c.id === r.id)?.services.includes(s))).sort(order)
  return [...full, ...partial].slice(0, limit)
}
