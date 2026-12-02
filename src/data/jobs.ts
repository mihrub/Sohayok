// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { Earnings, JobOffer } from '@/types/domain'

const JOBS: JobOffer[] = [
  { id: 'j1', title: { bn: 'বয়স্ক রোগীর অ্যাটেনডেন্ট', en: 'Elderly patient attendant' }, area: { bn: 'ধানমন্ডি', en: 'Dhanmondi' }, distanceKm: 9, shift: { bn: 'দিনের ১২ ঘণ্টা', en: '12-hour day shift' }, pay: 16000, payUnit: 'month', expiresInMin: 14, family: { bn: 'তানভীরের পরিবার', en: 'Tanvir’s family' } },
  { id: 'j2', title: { bn: 'রাতের কেয়ারগিভার', en: 'Night caregiver' }, area: { bn: 'মিরপুর ১০', en: 'Mirpur 10' }, distanceKm: 2.5, shift: { bn: 'রাত ৯টা – সকাল ৭টা', en: '9 pm to 7 am' }, pay: 17500, payUnit: 'month', expiresInMin: 38, family: { bn: 'একটি পরিবার, মিরপুর', en: 'A family in Mirpur' } },
  { id: 'j3', title: { bn: 'বাসা পরিষ্কার', en: 'Home deep clean' }, area: { bn: 'পল্লবী', en: 'Pallabi' }, distanceKm: 4, shift: { bn: 'একদিনের কাজ, ৪ ঘণ্টা', en: 'One-day job, 4 hours' }, pay: 1800, payUnit: 'job', expiresInMin: 55, family: { bn: 'একটি পরিবার, পল্লবী', en: 'A family in Pallabi' } },
  { id: 'j4', title: { bn: 'প্রসূতি মায়ের সহায়তা', en: 'New-mother helper' }, area: { bn: 'মোহাম্মদপুর', en: 'Mohammadpur' }, distanceKm: 7, shift: { bn: 'দিনের ৮ ঘণ্টা', en: '8-hour day shift' }, pay: 13000, payUnit: 'month', expiresInMin: 90, family: { bn: 'একটি পরিবার, মোহাম্মদপুর', en: 'A family in Mohammadpur' } },
]

export function getJobs(): JobOffer[] {
  return JOBS
}

const DAILY = [520, 0, 540, 520, 560, 520, 0, 520, 540, 580, 520, 0, 540, 560]

export function getEarnings(): Earnings {
  return {
    daily: DAILY.map((amount, i) => ({ date: new Date(Date.UTC(2026, 10, 19 + i)).toISOString().slice(0, 10), amount })),
    monthly: [
      { month: '2026-07', amount: 12800 },
      { month: '2026-08', amount: 13600 },
      { month: '2026-09', amount: 14200 },
      { month: '2026-10', amount: 14800 },
      { month: '2026-11', amount: 15000 },
      { month: '2026-12', amount: 4300 },
    ],
    digitalIncomeMonths: 4,
    payoutMethod: 'bkash',
  }
}
