// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { listWorkers } from './workers'
import type { FlaggedReview, Lesson, Score, ScoreComponent, TierInfo } from '@/types/domain'

const loc = (bn: string, en: string) => ({ bn, en })

/** Weights sum to 1. The weighted sum of values is the Trust and Skill Score. */
const COMPONENTS = [
  { key: 'ratings', label: loc('নিয়োগকর্তার রেটিং', 'Employer ratings'), weight: 0.3, offset: 6 },
  { key: 'sentiment', label: loc('ভয়েস ফিডব্যাকের অনুভূতি', 'Voice-feedback sentiment'), weight: 0.15, offset: -2 },
  { key: 'attendance', label: loc('উপস্থিতি ও সময়ানুবর্তিতা', 'Attendance and punctuality'), weight: 0.25, offset: 2 },
  { key: 'confirmation', label: loc('কাজ নিশ্চিতকরণের নির্ভুলতা', 'Task-confirmation accuracy'), weight: 0.15, offset: -4 },
  { key: 'training', label: loc('প্রশিক্ষণ ও দক্ষতা পরীক্ষা', 'Training and skill tests'), weight: 0.15, offset: -9 },
]

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

/** Projected monthly pay targets in Tk. Targets, not guarantees; shown as demo data. */
const TIERS: TierInfo[] = [
  { tier: 1, name: loc('যাচাইকৃত শুরু', 'Verified Starter'), rule: loc('পরিচয় যাচাই সম্পন্ন, বয়স ১৮+', 'Identity verified, age 18+'), projectedPay: { low: 6500, high: 8500 } },
  { tier: 2, name: loc('বিশ্বস্ত প্রো', 'Trusted Pro'), rule: loc('৬০টি শিফটে ৪.৫ বা বেশি রেটিং', '4.5+ rating over 60 shifts'), projectedPay: { low: 9000, high: 13000 } },
  { tier: 3, name: loc('সার্টিফায়েড বিশেষজ্ঞ', 'Certified Specialist'), rule: loc('৪.৮ বা বেশি রেটিং এবং প্রশিক্ষণ সম্পন্ন', '4.8+ rating plus completed training'), projectedPay: { low: 14000, high: 19000 } },
]

const FLAGGED: FlaggedReview = {
  author: loc('একটি পরিবার', 'A household'),
  rating: 1,
  text: loc('একদম ভালো না, সময়মতো আসে না।', 'Not good at all, never on time.'),
  date: '2026-11-24',
  reason: loc('এই রিভিউ অন্য রিভিউ ও উপস্থিতির রেকর্ডের সঙ্গে মেলে না, তাই মানুষ পর্যালোচনা করছেন', 'This review does not match other reviews or the attendance record, so a person is reviewing it'),
  status: 'under-review',
}

const TRAINING: Lesson[] = [
  { id: 'hygiene', title: loc('স্বাস্থ্যবিধি ও পরিচ্ছন্নতা', 'Hygiene and cleanliness'), minutes: 20, completed: true, score: 92, certificate: loc('স্বাস্থ্যবিধি সনদ', 'Hygiene certificate') },
  { id: 'cooking', title: loc('নিরাপদ রান্না', 'Safe cooking'), minutes: 25, completed: true, score: 88, certificate: loc('নিরাপদ রান্নার সনদ', 'Safe-cooking certificate') },
  { id: 'childcare', title: loc('শিশুর যত্ন', 'Childcare'), minutes: 30, completed: false, score: null, certificate: null },
  { id: 'elder-care', title: loc('বয়স্কের সেবা', 'Elder care'), minutes: 30, completed: true, score: 90, certificate: loc('বয়স্ক সেবা সনদ', 'Elder-care certificate') },
  { id: 'first-aid', title: loc('প্রাথমিক চিকিৎসা ও কাজের অধিকার', 'First aid and workplace rights'), minutes: 25, completed: false, score: null, certificate: null },
]

export function getScore(workerId: string): Score {
  const w = listWorkers().find((x) => x.id === workerId)
  if (!w) throw new Error(`Unknown worker: ${workerId}`)
  const values = COMPONENTS.map((c) => clamp(w.trustScore + c.offset))
  // Nudge the attendance component so the weighted sum rounds to the score.
  const sum = () => COMPONENTS.reduce((s, c, i) => s + c.weight * values[i], 0)
  const at = COMPONENTS.findIndex((c) => c.key === 'attendance')
  for (let guard = 0; Math.round(sum()) !== w.trustScore && guard < 30; guard++) {
    values[at] = clamp(values[at] + (sum() < w.trustScore ? 1 : -1))
  }
  const components: ScoreComponent[] = COMPONENTS.map((c, i) => ({ key: c.key, label: c.label, weight: c.weight, value: values[i] }))
  const next: Record<1 | 2 | 3, { bn: string; en: string }> = {
    1: loc('৬০টি শিফট পূর্ণ করে ৪.৫ রেটিং ধরে রাখুন, তাহলে টিয়ার ২ পাবেন', 'Complete 60 shifts at a 4.5 rating to reach Tier 2'),
    2: loc('শিশুর যত্ন কোর্সটি শেষ করলে টিয়ার ৩ এর পথে এগোবেন', 'Complete this course to reach Tier 3: Childcare'),
    3: loc('আপনি সর্বোচ্চ টিয়ারে আছেন। রেটিং ৪.৮ ধরে রাখুন', 'You are at the top tier. Keep your rating at 4.8'),
  }
  return {
    before: w.trustScore - 5,
    after: w.trustScore,
    components,
    tier: w.tier,
    tiers: TIERS,
    nextStep: next[w.tier],
    reviews: w.reviews,
    flaggedReview: FLAGGED,
    appealable: true,
  }
}

export function getTraining(): Lesson[] {
  return TRAINING
}
