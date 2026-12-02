// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { FeatureKey, Localized, Match, ParsedRequest, Trade, Worker } from '@/types/domain'
import { listWorkers } from './workers'

/**
 * Ranker weights. Fixed and summing to 1. Reliability (trust score) matters most
 * for long-term care, then distance and skill; language and availability break ties.
 */
export const RANKER_WEIGHTS: Record<FeatureKey, number> = {
  distance: 0.2, // closer to the family means faster, cheaper, safer commute
  skill: 0.2, // badge level blended with years of experience
  rating: 0.15, // family ratings
  reliability: 0.25, // AI trust score
  language: 0.1, // speaks the family's language
  availability: 0.1, // can start by the requested date
}

export const FEATURE_ORDER: FeatureKey[] = ['distance', 'skill', 'rating', 'reliability', 'language', 'availability']

export const FEATURE_LABELS: Record<FeatureKey, Localized> = {
  distance: { bn: 'কাছাকাছি থাকেন', en: 'Lives nearby' },
  skill: { bn: 'দক্ষতা ও অভিজ্ঞতা', en: 'Skill and experience' },
  rating: { bn: 'পরিবারের রেটিং', en: 'Family ratings' },
  reliability: { bn: 'বিশ্বস্ততা (ট্রাস্ট স্কোর)', en: 'Reliability (trust score)' },
  language: { bn: 'ভাষা মেলে', en: 'Language fit' },
  availability: { bn: 'সময়মতো শুরু করতে পারবেন', en: 'Can start on time' },
}

/** Approximate road distance in km between the four launch areas (keyed by English name). */
const AREA_KM: Record<string, Record<string, number>> = {
  Dhanmondi: { Dhanmondi: 1.5, Mohammadpur: 3.5, Mirpur: 9, Uttara: 16 },
  Mohammadpur: { Dhanmondi: 3.5, Mohammadpur: 1.5, Mirpur: 7, Uttara: 17 },
  Mirpur: { Dhanmondi: 9, Mohammadpur: 7, Mirpur: 1.5, Uttara: 13 },
  Uttara: { Dhanmondi: 16, Mohammadpur: 17, Mirpur: 13, Uttara: 1.5 },
}

export function distanceBetween(a: Localized, b: Localized): number {
  return AREA_KM[a.en]?.[b.en] ?? 12
}

const SKILL_VALUE = { bronze: 0.4, silver: 0.7, gold: 1 } as const
const CARE_TRADES: Trade[] = ['caregiver', 'patient-attendant', 'nanny', 'live-in-helper']

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86400000)
}

/** Normalized 0-1 features of a worker for a request. */
export function featuresFor(w: Worker, r: ParsedRequest): Record<FeatureKey, number> {
  const km = distanceBetween(r.area, w.area)
  const lateDays = Math.max(0, daysBetween(r.startDate, w.availableFrom))
  const speaksEnglish = w.languages.some((l) => l.en === 'English')
  return {
    distance: Math.max(0, 1 - km / 15),
    skill: SKILL_VALUE[w.skillLevel] * 0.8 + (Math.min(w.yearsExperience, 10) / 10) * 0.2,
    rating: w.rating / 5,
    reliability: w.trustScore / 100,
    language: 0.8 + (speaksEnglish ? 0.2 : 0),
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
export function scoreWorker(w: Worker, r: ParsedRequest) {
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

function eligible(w: Worker, r: ParsedRequest): boolean {
  const tradeOk =
    r.serviceType === 'care'
      ? w.trades.some((t) => t === r.trade || (r.trade === 'patient-attendant' && t === 'caregiver') || (r.trade === 'caregiver' && t === 'patient-attendant'))
      : w.trades.includes(r.trade)
  const genderOk = r.genderPreference === 'any' || w.gender === r.genderPreference
  return tradeOk && genderOk
}

export function getMatches(r: ParsedRequest, excludeIds: string[] = []): Match[] {
  const pool = listWorkers().filter((w) => !excludeIds.includes(w.id))
  const ranked = (ws: Worker[]) =>
    ws
      .map((worker) => ({ worker, distanceKm: distanceBetween(r.area, worker.area), ...scoreWorker(worker, r) }))
      .sort((a, b) => b.score - a.score || a.worker.id.localeCompare(b.worker.id))
  const first = ranked(pool.filter((w) => eligible(w, r)))
  // Fall back to the nearest other workers so the shortlist always has three.
  const rest = ranked(pool.filter((w) => !eligible(w, r) && (r.serviceType === 'care' ? w.trades.some((t) => CARE_TRADES.includes(t)) : true)))
  return [...first, ...rest].slice(0, 3)
}
