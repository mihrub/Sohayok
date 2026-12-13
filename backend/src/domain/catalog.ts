import { L, type Localized } from '../common/localized.js'

// The product catalog. Same ids as the frontend (src/data/services.ts).
export const SERVICE_IDS = ['part-time', 'daily-cook', 'japa', 'elderly-care', 'instant'] as const
export type ServiceId = (typeof SERVICE_IDS)[number]
export const AREA_IDS = ['gulshan', 'banani', 'dhanmondi', 'uttara', 'mirpur', 'mohammadpur'] as const
export type AreaId = (typeof AREA_IDS)[number]
export const FLATS = ['1bhk', '2bhk', '3bhk', '4bhk'] as const
export type FlatSize = (typeof FLATS)[number]
export const TASK_IDS = ['sweep-mop', 'dishes', 'laundry', 'cooking', 'baby-care', 'elderly-care'] as const
export type TaskId = (typeof TASK_IDS)[number]
export const SCHEDULES = ['part-time', 'full-time', 'live-in', 'instant'] as const
export type Schedule = (typeof SCHEDULES)[number]
export const LANGUAGE_IDS = ['bn', 'en', 'syl'] as const
export type LanguageId = (typeof LANGUAGE_IDS)[number]
export const VISIBLE_FIELDS = ['phone', 'address', 'age', 'photo'] as const
export type VisibleField = (typeof VISIBLE_FIELDS)[number]
export const CHECK_METHODS = ['qr', 'otp', 'missed-call'] as const
export type CheckMethod = (typeof CHECK_METHODS)[number]

export const SERVICES: { id: ServiceId; name: Localized; tasks: Localized; icon: string }[] = [
  { id: 'part-time', name: L('খণ্ডকালীন গৃহকর্মী', 'Part-time domestic help'), tasks: L('ঝাড়ু, মোছা, বাসন ধোয়া', 'Sweeping, mopping, dishwashing'), icon: 'Home' },
  { id: 'daily-cook', name: L('দৈনিক রাঁধুনি', 'Daily cook'), tasks: L('প্রতিদিনের রান্না ও রান্নাঘর গোছানো', 'Everyday cooking and kitchen tidying'), icon: 'CookingPot' },
  { id: 'japa', name: L('প্রসূতি ও শিশুর যত্ন (জাপা/দাইমা)', 'Postpartum and baby care (Japa / Daima)'), tasks: L('নতুন মা ও নবজাতকের দেখাশোনা', 'Care for the new mother and newborn'), icon: 'Baby' },
  { id: 'elderly-care', name: L('বয়স্ক ও রোগীর সেবা', 'Elderly and patient care'), tasks: L('বয়স্ক বা অসুস্থ সদস্যের দৈনন্দিন সেবা', 'Daily care for an elderly or ill family member'), icon: 'HeartPulse' },
  { id: 'instant', name: L('তাৎক্ষণিক ঘণ্টা-ভিত্তিক সাহায্য', 'Instant hourly help'), tasks: L('ঈদের পরিষ্কার, অনুষ্ঠানের পর পরিষ্কার', 'Eid cleaning, post-event cleaning'), icon: 'Zap' },
]

export const AREA_NAMES: Record<AreaId, Localized> = {
  gulshan: L('গুলশান', 'Gulshan'),
  banani: L('বনানী', 'Banani'),
  dhanmondi: L('ধানমন্ডি', 'Dhanmondi'),
  uttara: L('উত্তরা', 'Uttara'),
  mirpur: L('মিরপুর', 'Mirpur'),
  mohammadpur: L('মোহাম্মদপুর', 'Mohammadpur'),
}

export const TASK_LABELS: Record<TaskId, Localized> = {
  'sweep-mop': L('ঝাড়ু ও মোছা', 'Sweeping and mopping'),
  dishes: L('বাসন ধোয়া', 'Dishwashing'),
  laundry: L('কাপড় ধোয়া', 'Laundry'),
  cooking: L('রান্না', 'Cooking'),
  'baby-care': L('শিশুর যত্ন', 'Baby care'),
  'elderly-care': L('বয়স্কের সেবা', 'Elderly care'),
}

export const LANGUAGE_NAMES: Record<LanguageId, Localized> = {
  bn: L('বাংলা', 'Bangla'),
  en: L('ইংরেজি', 'English'),
  syl: L('সিলেটি', 'Sylheti'),
}

export const DHAKA = L('ঢাকা', 'Dhaka')

/** Plan terms. Illustrative, labelled "assumption, to be tested in pilot" in the UI. */
export const PLAN = {
  id: 'quarterly' as const,
  name: L('ত্রৈমাসিক সাবস্ক্রিপশন', 'Quarterly subscription'),
  pricePerQuarter: 1800 as const,
  perMonthEquivalent: 600 as const,
  welfareFundPerQuarter: 450 as const,
  commissionPct: 0 as const,
  quarterDays: 90,
}

export const DUTIES: Record<TaskId, Localized> = {
  'sweep-mop': L('প্রতিদিন সব ঘর ঝাড়ু ও মোছা', 'Sweep and mop all rooms every day'),
  dishes: L('প্রতিদিন বাসন ধোয়া', 'Wash the dishes every day'),
  laundry: L('সপ্তাহে কাপড় ধোয়া ও ভাঁজ করা', 'Wash and fold laundry weekly'),
  cooking: L('প্রতিদিন পরিবারের রান্না', 'Cook the family meals every day'),
  'baby-care': L('শিশুর দেখাশোনা ও যত্ন', 'Look after and care for the baby'),
  'elderly-care': L('বয়স্ক সদস্যের দৈনন্দিন সেবা', 'Daily care of the elderly member'),
}

export const CONTRACT_LEAVE = L(
  'মাসে ৪ দিন সাপ্তাহিক ছুটি (শুক্রবার), বেতনসহ। অসুস্থতায় আগে জানালে বেতনসহ ছুটি।',
  '4 paid weekly days off a month (Fridays). Paid sick leave if told in advance.',
)
export const CONTRACT_NOTICE = L('চুক্তি ভাঙতে দুই পক্ষকে ১৫ দিন আগে জানাতে হবে।', 'Either side gives 15 days’ notice to end the contract.')

export const PLANS = [
  {
    id: 'quarterly' as const,
    name: PLAN.name,
    pricePerQuarter: 1800 as const,
    perMonthEquivalent: 600 as const,
    welfareFundPerQuarter: 450 as const,
    commissionPct: 0 as const,
    features: [
      L('যাচাইকৃত গৃহকর্মী ও ডিজিটাল চুক্তি', 'Verified helpers and a digital contract'),
      L('সীমাহীন বদলির নিশ্চয়তা', 'Unlimited replacement guarantee'),
      L('কর্মীর মজুরির ১০০% কর্মীর হাতে, কোনো কমিশন নেই', '100% of the wage goes to the worker, zero commission'),
      L('কর্মীদের কল্যাণ তহবিলে প্রতি ত্রৈমাসিকে ৪৫০ টাকা', 'Tk 450 per quarter goes to the worker welfare fund'),
    ],
    addOns: [
      { id: 'stepney' as const, name: L('স্টেপনি ব্যাকআপ', 'Stepney backup'), price: 500, perMonth: true, comingNext: true },
      { id: 'instant-hourly' as const, name: L('তাৎক্ষণিক ঘণ্টা-ভিত্তিক সাহায্য', 'Instant hourly help'), price: 0, perMonth: false, comingNext: true },
      { id: 'elderly-package' as const, name: L('বয়স্ক ও রোগীর সেবা প্যাকেজ', 'Elderly and patient-care package'), price: 0, perMonth: false, comingNext: true },
    ],
  },
]
