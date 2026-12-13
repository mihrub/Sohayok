import { L, type Localized } from '../common/localized.js'

// Trust and Skill Score (Guide Step 9), badges (Step 4) and career tiers (Step 9).
// Every input is a record the platform holds; nothing is self-reported.

export const SCORE_COMPONENTS = [
  { key: 'ratings', label: L('নিয়োগকর্তার রেটিং', 'Employer ratings'), weight: 0.3 },
  { key: 'sentiment', label: L('ভয়েস ফিডব্যাকের অনুভূতি', 'Voice-feedback sentiment'), weight: 0.15 },
  { key: 'attendance', label: L('উপস্থিতি ও সময়ানুবর্তিতা', 'Attendance and punctuality'), weight: 0.25 },
  { key: 'confirmation', label: L('কাজ নিশ্চিতকরণের নির্ভুলতা', 'Task-confirmation accuracy'), weight: 0.15 },
  { key: 'training', label: L('প্রশিক্ষণ ও দক্ষতা পরীক্ষা', 'Training and skill tests'), weight: 0.15 },
] as const
export type ComponentKey = (typeof SCORE_COMPONENTS)[number]['key']

/** Bayesian average: a new worker starts near the prior instead of at 5.0 or 1.0 after one review. */
export function bayesianRating(ratings: number[], prior = 4.0, priorWeight = 5): number {
  const sum = ratings.reduce((s, r) => s + r, 0)
  return (prior * priorWeight + sum) / (priorWeight + ratings.length)
}

export type ScoreInputs = {
  /** Published (not flagged) household ratings, 1-5. */
  ratings: number[]
  /** Sentiment of voice notes and review texts about the work, each in [-1, 1]. */
  sentiments: number[]
  /** Past shifts: did she come, and how late was the check-in (minutes, negative = early). */
  shifts: { attended: boolean; lateMinutes: number | null }[]
  /** Shifts with a confirmation: whether the record agrees (confirmed and checked out). */
  confirmations: { consistent: boolean }[]
  /** Best quiz score per lesson taken (0-100), out of the lesson catalogue size. */
  lessonScores: number[]
  lessonCount: number
}

const clamp = (n: number) => Math.max(0, Math.min(100, n))

export function scoreComponents(i: ScoreInputs): Record<ComponentKey, number> {
  const ratings = (bayesianRating(i.ratings) / 5) * 100
  const sentiment = i.sentiments.length === 0 ? 70 : clamp(50 + 50 * (i.sentiments.reduce((s, v) => s + v, 0) / i.sentiments.length) * Math.min(1, i.sentiments.length / 5) + 20 * (1 - Math.min(1, i.sentiments.length / 5)))
  const done = i.shifts.filter((s) => s.attended)
  const onTime = done.filter((s) => (s.lateMinutes ?? 0) <= 10).length
  const noShows = i.shifts.length - done.length
  // Smoothed toward 75 for new workers; each no-show costs more than a late arrival.
  const attendance = i.shifts.length === 0 ? 75 : clamp(((onTime + 0.5 * (done.length - onTime) + 3 * 0.75) / (i.shifts.length + 3)) * 100 - noShows * 4)
  const confirmation = i.confirmations.length === 0 ? 75 : clamp(((i.confirmations.filter((c) => c.consistent).length + 2 * 0.75) / (i.confirmations.length + 2)) * 100)
  const training = i.lessonCount === 0 ? 0 : clamp((i.lessonScores.reduce((s, v) => s + v, 0) / (i.lessonCount * 100)) * 100 * 1.6 + 20)
  return { ratings, sentiment, attendance, confirmation, training }
}

export function trustScore(i: ScoreInputs): { score: number; components: { key: ComponentKey; label: Localized; weight: number; value: number }[] } {
  const v = scoreComponents(i)
  const components = SCORE_COMPONENTS.map((c) => ({ key: c.key, label: c.label, weight: c.weight, value: Math.round(v[c.key]) }))
  const score = Math.round(SCORE_COMPONENTS.reduce((s, c) => s + c.weight * v[c.key], 0))
  return { score: clamp(score), components }
}

export type BadgeLevel = 'bronze' | 'silver' | 'gold'

/** Bronze: ID verified. Silver: plus police clearance or a local reference. Gold: plus training and good ratings. */
export function badgeFor(i: { idVerified: boolean; policeOrReference: boolean; certificates: number; rating: number; ratingCount: number }): BadgeLevel | null {
  if (!i.idVerified) return null
  if (!i.policeOrReference) return 'bronze'
  if (i.certificates >= 3 && i.rating >= 4.5 && i.ratingCount >= 5) return 'gold'
  return 'silver'
}

export const TIERS = [
  { tier: 1 as const, name: L('যাচাইকৃত শুরু', 'Verified Starter'), rule: L('পরিচয় যাচাই সম্পন্ন, বয়স ১৮+', 'Identity verified, age 18+'), projectedPay: { low: 6500, high: 8500 } },
  { tier: 2 as const, name: L('বিশ্বস্ত প্রো', 'Trusted Pro'), rule: L('৬০টি শিফটে ৪.৫ বা বেশি রেটিং', '4.5+ rating over 60 shifts'), projectedPay: { low: 9000, high: 13000 } },
  { tier: 3 as const, name: L('সার্টিফায়েড বিশেষজ্ঞ', 'Certified Specialist'), rule: L('৪.৮ বা বেশি রেটিং এবং প্রশিক্ষণ সম্পন্ন', '4.8+ rating plus completed training'), projectedPay: { low: 14000, high: 19000 } },
]

/** Tier 2: 4.5+ over 60 confirmed shifts. Tier 3: also 4.8+ and at least 3 training certificates. */
export function tierFor(i: { verified: boolean; rating: number; confirmedShifts: number; certificates: number }): 1 | 2 | 3 {
  if (!i.verified) return 1
  if (i.rating >= 4.8 && i.confirmedShifts >= 60 && i.certificates >= 3) return 3
  if (i.rating >= 4.5 && i.confirmedShifts >= 60) return 2
  return 1
}

export function nextStep(tier: 1 | 2 | 3, i: { confirmedShifts: number; rating: number; certificates: number }): Localized {
  if (tier === 1) {
    const left = Math.max(0, 60 - i.confirmedShifts)
    return left > 0
      ? L(`আরও ${left}টি নিশ্চিত শিফট ৪.৫ রেটিংসহ পূর্ণ করলে টিয়ার ২ পাবেন`, `Complete ${left} more confirmed shifts at a 4.5 rating to reach Tier 2`)
      : L('রেটিং ৪.৫-এ তুলুন, তাহলে টিয়ার ২ পাবেন', 'Raise your rating to 4.5 to reach Tier 2')
  }
  if (tier === 2) {
    return i.certificates < 3
      ? L('বয়স্কের সেবা কোর্সটি শেষ করলে টিয়ার ৩-এ পৌঁছাবেন', 'Complete the Elder Care course to reach Tier 3')
      : L('রেটিং ৪.৮-এ তুলুন, তাহলে টিয়ার ৩ পাবেন', 'Raise your rating to 4.8 to reach Tier 3')
  }
  return L('আপনি সর্বোচ্চ টিয়ারে আছেন। রেটিং ৪.৮ ধরে রাখুন', 'You are at the top tier. Keep your rating at 4.8')
}

// Interest-free money help (Guide §4.3): small, earned, and growing with the record.
const floor100 = (n: number) => Math.floor(n / 100) * 100
const floor1000 = (n: number) => Math.floor(n / 1000) * 1000

/** Earned-wage advance: up to half of what is already earned this month and not yet paid, max Tk 5,000. */
export function advanceLimit(i: { earnedUnpaid: number; verified: boolean; openAdvance: boolean }): number {
  if (!i.verified || i.openAdvance) return 0
  return Math.min(5000, floor100(i.earnedUnpaid * 0.5))
}

/** Loan: needs Trust Score 70+ and 30 confirmed days; grows with both; max Tk 20,000. */
export function loanLimit(i: { trustScore: number; confirmedShifts: number; verified: boolean; openLoan: boolean }): number {
  if (!i.verified || i.openLoan || i.trustScore < 70 || i.confirmedShifts < 30) return 0
  return Math.min(20_000, floor1000((i.trustScore - 60) * 300 + i.confirmedShifts * 40))
}
