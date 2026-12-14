// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { AreaId, BookingRequest, FeatureKey, Localized, Match, Worker } from '@/types/domain'
import { deepFreeze } from './freeze'
import { listWorkers } from './workers'

/**
 * Ranker weights. Fixed and summing to 1. Reliability (trust score) matters most
 * for long-term care, then distance and skill; language and availability break ties.
 */
export const RANKER_WEIGHTS: Record<FeatureKey, number> = deepFreeze({
  distance: 0.2, // closer to the family means faster, cheaper, safer commute
  skill: 0.2, // badge level blended with years of experience
  rating: 0.15, // family ratings
  reliability: 0.25, // AI trust score
  language: 0.1, // speaks the family's language
  availability: 0.1, // can start soon after the booking
})

export const FEATURE_ORDER: FeatureKey[] = deepFreeze(['distance', 'skill', 'rating', 'reliability', 'language', 'availability'])

export const FEATURE_LABELS: Record<FeatureKey, Localized> = deepFreeze({
  distance: { bn: 'কাছাকাছি থাকেন', en: 'Lives nearby' },
  skill: { bn: 'দক্ষতা ও অভিজ্ঞতা', en: 'Skill and experience' },
  rating: { bn: 'পরিবারের রেটিং', en: 'Family ratings' },
  reliability: { bn: 'বিশ্বস্ততা (ট্রাস্ট স্কোর)', en: 'Reliability (trust score)' },
  language: { bn: 'ভাষা মেলে', en: 'Language fit' },
  availability: { bn: 'সময়মতো শুরু করতে পারবেন', en: 'Can start on time' },
})

/** Approximate road distance in km between the launch areas (symmetric). */
const PAIR_KM: [AreaId, AreaId, number][] = [
  ['dhanmondi', 'mohammadpur', 1.8], ['dhanmondi', 'mirpur', 9], ['dhanmondi', 'uttara', 16], ['dhanmondi', 'gulshan', 8], ['dhanmondi', 'banani', 7],
  ['mohammadpur', 'mirpur', 7], ['mohammadpur', 'uttara', 17], ['mohammadpur', 'gulshan', 10], ['mohammadpur', 'banani', 9],
  ['mirpur', 'uttara', 13], ['mirpur', 'gulshan', 10], ['mirpur', 'banani', 9],
  ['uttara', 'gulshan', 9], ['uttara', 'banani', 8], ['gulshan', 'banani', 2],
]

export function distanceBetween(a: AreaId, b: AreaId): number {
  if (a === b) return 1.5
  const hit = PAIR_KM.find(([x, y]) => (x === a && y === b) || (x === b && y === a))
  return hit ? hit[2] : 12
}

const SKILL_VALUE = { bronze: 0.4, silver: 0.7, gold: 1 } as const
/** The demo "today"; availability is measured from it. */
const DEMO_TODAY = '2026-12-02'

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86400000)
}

/** Normalized 0-1 features of a worker for a booking. */
export function featuresFor(w: Worker, r: BookingRequest): Record<FeatureKey, number> {
  const km = distanceBetween(r.area, w.areaId)
  const lateDays = Math.max(0, daysBetween(DEMO_TODAY, w.availableFrom) - 1)
  const speaks = (en: string) => w.languages.some((l) => l.en === en)
  const language = r.language === 'any' ? 0.8 + (speaks('English') ? 0.2 : 0) : speaks(r.language === 'bn' ? 'Bangla' : 'English') ? 1 : 0.4
  return {
    distance: Math.max(0, 1 - km / 15),
    skill: (w.badge ? SKILL_VALUE[w.badge] : 0) * 0.8 + (Math.min(w.yearsExperience, 10) / 10) * 0.2,
    rating: w.rating / 5,
    reliability: w.trustScore / 100,
    language,
    availability: Math.max(0, 1 - lateDays / 20),
  }
}

/** Splits `total` into integer parts proportional to `raw` (largest remainder), so parts sum exactly. */
function apportion(raw: number[], total: number): number[] {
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

/** Integer 0-100 score and per-feature contributions that sum to it exactly. */
export function scoreWorker(w: Worker, r: BookingRequest) {
  const f = featuresFor(w, r)
  const raw = FEATURE_ORDER.map((k) => f[k] * RANKER_WEIGHTS[k] * 100)
  const score = Math.round(raw.reduce((s, n) => s + n, 0))
  const parts = apportion(raw, score)
  return {
    score,
    reasons: FEATURE_ORDER.map((feature, i) => ({
      feature,
      label: FEATURE_LABELS[feature],
      contribution: parts[i],
    })),
  }
}

function eligible(w: Worker, r: BookingRequest): boolean {
  const genderOk = r.genderPreference === 'any' || w.gender === r.genderPreference
  return r.services.every((s) => w.services.includes(s)) && genderOk
}

export function getMatches(r: BookingRequest, excludeIds: string[] = []): Match[] {
  const pool = listWorkers().filter((w) => !excludeIds.includes(w.id))
  const ranked = (ws: Worker[]) =>
    ws
      .map((worker) => ({ worker, distanceKm: distanceBetween(r.area, worker.areaId), expectedWage: worker.monthlyRate, eligible: eligible(worker, r), ...scoreWorker(worker, r) }))
      .sort((a, b) => b.score - a.score || a.worker.id.localeCompare(b.worker.id))
  const first = ranked(pool.filter((w) => eligible(w, r)))
  // Fall back to the nearest other workers so the shortlist always has three.
  const rest = ranked(pool.filter((w) => !eligible(w, r)))
  return [...first, ...rest].slice(0, 3)
}
