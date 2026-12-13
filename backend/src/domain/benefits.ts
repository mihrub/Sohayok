import { L, taka, type Localized } from '../common/localized.js'

export type BenefitId = 'insurance' | 'education' | 'loans' | 'hygiene' | 'medicine' | 'career' | 'protections'
export type BenefitStatus = 'active' | 'eligible' | 'coming-next'
export type BenefitView = { id: BenefitId; title: Localized; summary: Localized; points: Localized[]; status: BenefitStatus; unlockRule?: Localized }

export type BenefitFacts = {
  gender: 'female' | 'male'
  confirmedShifts: number
  tier: 1 | 2 | 3
  trustScore: number
  advanceLimit: number
  loanLimit: number
  /** Grants already given, with when. */
  grants: { kind: string; createdAt: Date }[]
  now: Date
}

const DAY = 86_400_000
const since = (grants: BenefitFacts['grants'], kind: string, now: Date, days: number) => grants.some((g) => g.kind === kind && now.getTime() - g.createdAt.getTime() < days * DAY)

/** Benefits are earned by the record, never bought: each status follows from the worker's own data. */
export function benefitsFor(f: BenefitFacts): BenefitView[] {
  const adv = taka(f.advanceLimit)
  const loan = taka(f.loanLimit)
  const list: BenefitView[] = [
    {
      id: 'insurance',
      status: f.confirmedShifts >= 30 ? 'active' : 'coming-next',
      title: L('স্বাস্থ্য বীমা', 'Health insurance'),
      summary: L('পরিবারের সাবস্ক্রিপশনের সঙ্গে যুক্ত ক্ষুদ্র বীমা', 'Micro-insurance bundled into the household subscription'),
      points: [L('কর্মীকে আলাদা কিস্তি দিতে হয় না', 'No separate premium for the worker'), L('হাসপাতালে ভর্তির খরচের একটি অংশ বীমা দেয়', 'Covers part of hospital admission costs'), L('নিশ্চিত শিফট পূর্ণ হলে চালু হয়', 'Starts after confirmed shifts are completed')],
      unlockRule: L('৩০টি নিশ্চিত শিফটের পর চালু', 'Starts after 30 confirmed shifts'),
    },
    {
      id: 'education',
      status: since(f.grants, 'education', f.now, 365) ? 'active' : f.tier >= 2 ? 'eligible' : 'coming-next',
      title: L('সন্তানের শিক্ষা সহায়তা', 'Child education support'),
      summary: L('স্কুলের খরচে সহায়তা, কল্যাণ তহবিল থেকে', 'Help with school costs from the welfare fund'),
      points: [L('বছরে একবার বই-খাতা ও ভর্তির সহায়তা', 'Yearly help with books and admission'), L('সর্বোচ্চ দুই সন্তান', 'Up to two children')],
      unlockRule: L('টিয়ার ২-এ পৌঁছালে আবেদন করা যায়', 'Apply once you reach Tier 2'),
    },
    {
      id: 'loans',
      status: f.trustScore >= 70 && (f.advanceLimit > 0 || f.loanLimit > 0) ? 'eligible' : 'coming-next',
      title: L('সুদমুক্ত ঋণ ও বেতন অগ্রিম', 'Interest-free loans and salary advances'),
      summary: L('জরুরি দরকারে সুদ ছাড়া ঋণ, ট্রাস্ট স্কোর বাড়লে সীমা বাড়ে', 'Zero-interest help when needed; the limit grows with your Trust Score'),
      points: [L(`বেতন অগ্রিম ${adv.bn} পর্যন্ত`, `Salary advance up to ${adv.en}`), L(`সুদমুক্ত ঋণ ${loan.bn} পর্যন্ত`, `Interest-free loan up to ${loan.en}`), L('বিকাশ বা নগদে সরাসরি', 'Straight to bKash or Nagad')],
      unlockRule: L('ট্রাস্ট স্কোর ৭০ বা বেশি', 'Trust Score of 70 or more'),
    },
    {
      id: 'hygiene',
      status: since(f.grants, 'hygiene', f.now, 90) ? 'active' : 'eligible',
      title: L('নারী স্বাস্থ্যবিধি কিট', 'Female hygiene kit'),
      summary: L('প্রতি ত্রৈমাসিকে একটি কিট', 'One kit every quarter'),
      points: [L('কল্যাণ তহবিল থেকে বিনামূল্যে', 'Free from the welfare fund'), L('সহায়তা কেন্দ্র থেকে সংগ্রহ বা বাসায় পৌঁছানো', 'Pick up at a centre or delivered')],
    },
    {
      id: 'medicine',
      status: since(f.grants, 'medicine', f.now, 182) ? 'active' : 'eligible',
      title: L('প্রাথমিক চিকিৎসা ও সাধারণ ওষুধের কিট', 'First-aid and basic medicine kit'),
      summary: L('জ্বর, ব্যথা ও ছোটখাটো আঘাতের জন্য', 'For fever, pain and small injuries'),
      points: [L('বছরে দুইবার নতুন করে ভরা হয়', 'Refilled twice a year'), L('ব্যবহারের নিয়ম বাংলায় লেখা', 'Instructions written in Bangla')],
    },
    {
      id: 'career',
      status: 'active',
      title: L('২–৩ গুণ আয়ের পথ', 'The 2–3× earning path'),
      summary: L('টিয়ার বাড়লে আয়ের লক্ষ্যও বাড়ে। এটি লক্ষ্য, গ্যারান্টি নয়', 'Higher tiers raise the pay target. A target, not a guarantee'),
      points: [L('টিয়ার ১: ৬,৫০০–৮,৫০০ টাকা (লক্ষ্য)', 'Tier 1: Tk 6,500 to Tk 8,500 (target)'), L('টিয়ার ২: ৯,০০০–১৩,০০০ টাকা (লক্ষ্য)', 'Tier 2: Tk 9,000 to Tk 13,000 (target)'), L('টিয়ার ৩: ১৪,০০০–১৯,০০০ টাকা (লক্ষ্য)', 'Tier 3: Tk 14,000 to Tk 19,000 (target)')],
      unlockRule: L('টিয়ার ৩-এর জন্য ৪.৮ রেটিং ও প্রশিক্ষণ', 'Tier 3 needs a 4.8 rating and training'),
    },
    {
      id: 'protections',
      status: 'active',
      title: L('অন্যান্য সুরক্ষা', 'Other protections'),
      summary: L('প্রতিটি কর্মীর জন্য, প্রথম দিন থেকে', 'For every worker, from day one'),
      points: [L('মজুরির ১০০% আপনার হাতে', '100% of your wage is yours'), L('লিখিত ডিজিটাল চুক্তি', 'A written digital contract'), L('জরুরি এসওএস বোতাম', 'An SOS button'), L('আইনি সহায়তার রেফারেল', 'Legal-aid referral'), L('বিনামূল্যে প্রোফাইল', 'Free profile'), L('ভয়েস-ফার্স্ট ব্যবহার', 'Voice-first use')],
    },
  ]
  return f.gender === 'female' ? list : list.filter((b) => b.id !== 'hygiene')
}

/** Kits and school support a worker can claim herself; insurance and loans follow their own rules. */
export const CLAIMABLE: BenefitId[] = ['education', 'hygiene', 'medicine']
