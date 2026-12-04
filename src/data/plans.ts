// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { Plan } from '@/types/domain'

const PLANS: Plan[] = [
  {
    id: 'quarterly',
    name: { bn: 'ত্রৈমাসিক সাবস্ক্রিপশন', en: 'Quarterly subscription' },
    pricePerQuarter: 1800,
    perMonthEquivalent: 600,
    welfareFundPerQuarter: 450,
    commissionPct: 0,
    features: [
      { bn: 'যাচাইকৃত গৃহকর্মী ও ডিজিটাল চুক্তি', en: 'Verified helpers and a digital contract' },
      { bn: 'সীমাহীন বদলির নিশ্চয়তা', en: 'Unlimited replacement guarantee' },
      { bn: 'কর্মীর মজুরির ১০০% কর্মীর হাতে, কোনো কমিশন নেই', en: '100% of the wage goes to the worker, zero commission' },
      { bn: 'কর্মীদের কল্যাণ তহবিলে প্রতি ত্রৈমাসিকে ৪৫০ টাকা', en: 'Tk 450 per quarter goes to the worker welfare fund' },
    ],
    addOns: [
      { id: 'stepney', name: { bn: 'স্টেপনি ব্যাকআপ', en: 'Stepney backup' }, price: 500, perMonth: true, comingNext: true },
      { id: 'instant-hourly', name: { bn: 'তাৎক্ষণিক ঘণ্টা-ভিত্তিক সাহায্য', en: 'Instant hourly help' }, price: 0, perMonth: false, comingNext: true },
      { id: 'elderly-package', name: { bn: 'বয়স্ক ও রোগীর সেবা প্যাকেজ', en: 'Elderly and patient-care package' }, price: 0, perMonth: false, comingNext: true },
    ],
  },
]

export function getPlans(): Plan[] {
  return PLANS
}
