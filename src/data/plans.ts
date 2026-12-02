// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { deepFreeze } from './freeze'
import type { Duration, Plan } from '@/types/domain'

const PLANS: Plan[] = [
  {
    id: 'care-basic',
    name: { bn: 'কেয়ার বেসিক', en: 'Care Basic' },
    monthlyPrice: 999,
    features: [
      { bn: 'যাচাইকৃত কেয়ারগিভার ম্যাচ', en: 'Verified caregiver match' },
      { bn: 'দৈনিক কেয়ার লগ', en: 'Daily care log' },
      { bn: 'বিকাশ/নগদে নিরাপদ পেমেন্ট', en: 'Safe payment by bKash or Nagad' },
    ],
  },
  {
    id: 'care-plus',
    name: { bn: 'কেয়ার প্লাস', en: 'Care Plus' },
    monthlyPrice: 2499,
    features: [
      { bn: 'কেয়ার বেসিকের সবকিছু', en: 'Everything in Care Basic' },
      { bn: 'প্রেশার ও সুগারের সতর্কতা পরিবারের কাছে', en: 'Blood pressure and sugar alerts to the family' },
      { bn: 'বিদেশ থেকে লাইভ আপডেট ও সন্ধ্যার এআই সারাংশ', en: 'Live updates from abroad and an evening AI summary' },
      { bn: 'দ্রুত বদলি: ২৪ ঘণ্টায় নতুন শর্টলিস্ট', en: 'Fast replacement: a new shortlist within 24 hours' },
    ],
  },
]

const DURATIONS_DATA: Duration[] = [
  { id: 'one-off', months: 1, discount: 0, label: { bn: 'একবারের জন্য', en: 'One-off' } },
  { id: 'monthly', months: 1, discount: 0, label: { bn: 'মাসিক', en: 'Monthly' } },
  { id: '3m', months: 3, discount: 0.05, label: { bn: '৩ মাস', en: '3 months' } },
  { id: '6m', months: 6, discount: 0.1, label: { bn: '৬ মাস', en: '6 months' } },
  { id: '12m', months: 12, discount: 0.15, label: { bn: '১২ মাস', en: '12 months' } },
]

export const DURATIONS = deepFreeze(DURATIONS_DATA)

export function getPlans(): Plan[] {
  return PLANS
}
