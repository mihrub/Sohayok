import { L, type Localized } from '../common/localized.js'
import { classify } from './distress.js'

// Review fraud and fairness check (Guide Step 9, Rulebook fairness): a review that
// contradicts the record is held for a person instead of hurting the worker's score.

export type ReviewCheckInput = {
  rating: number
  text: string
  /** Mean of the worker's other published ratings, or null if she has none yet. */
  workerMean: number | null
  workerRatingCount: number
  /** For the contract the review is about. */
  shiftsConfirmed: number
  shiftsOnTimeRate: number | null
  /** Low ratings (<= 2) this household gave anyone in the last 24 hours, before this one. */
  householdLowRatings24h: number
}

export type ReviewCheck = { flagged: boolean; reasons: Localized[] }

export function checkReview(i: ReviewCheckInput): ReviewCheck {
  const reasons: Localized[] = []
  const low = i.rating <= 2
  if (low && i.householdLowRatings24h >= 2) {
    reasons.push(L('একই পরিবার থেকে এক দিনে কয়েকটি কম রেটিং', 'Several low ratings from one household in a day'))
  }
  if (low && i.workerMean !== null && i.workerRatingCount >= 5 && i.workerMean >= 4.3 && (i.shiftsOnTimeRate ?? 1) >= 0.85) {
    reasons.push(L('এই রিভিউ অন্য রিভিউ ও উপস্থিতির রেকর্ডের সঙ্গে মেলে না, তাই মানুষ পর্যালোচনা করছেন', 'This review does not match other reviews or the attendance record, so a person is reviewing it'))
  }
  if (i.shiftsConfirmed === 0) {
    reasons.push(L('এই চুক্তিতে কোনো নিশ্চিত কাজের দিন নেই', 'No confirmed work days on this contract'))
  }
  const tone = classify(i.text)
  if (i.rating >= 4 && tone.polarity <= -0.5) reasons.push(L('লেখা আর রেটিং মেলে না', 'The text and the rating disagree'))
  if (/(https?:\/\/|www\.|\b\d{11}\b|01\d{9})/i.test(i.text)) reasons.push(L('রিভিউতে লিংক বা ফোন নম্বর', 'A link or phone number in the review'))
  return { flagged: reasons.length > 0, reasons }
}
