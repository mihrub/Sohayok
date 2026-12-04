// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { Benefit } from '@/types/domain'

const loc = (bn: string, en: string) => ({ bn, en })

const BENEFITS: Benefit[] = [
  {
    id: 'insurance', status: 'active',
    title: loc('স্বাস্থ্য বীমা', 'Health insurance'),
    summary: loc('পরিবারের সাবস্ক্রিপশনের সঙ্গে যুক্ত ক্ষুদ্র বীমা', 'Micro-insurance bundled into the household subscription'),
    points: [loc('কর্মীকে আলাদা কিস্তি দিতে হয় না', 'No separate premium for the worker'), loc('হাসপাতালে ভর্তির খরচের একটি অংশ বীমা দেয়', 'Covers part of hospital admission costs'), loc('নিশ্চিত শিফট পূর্ণ হলে চালু হয়', 'Starts after confirmed shifts are completed')],
    unlockRule: loc('৩০টি নিশ্চিত শিফটের পর চালু', 'Starts after 30 confirmed shifts'),
  },
  {
    id: 'education', status: 'eligible',
    title: loc('সন্তানের শিক্ষা সহায়তা', 'Child education support'),
    summary: loc('স্কুলের খরচে সহায়তা, কল্যাণ তহবিল থেকে', 'Help with school costs from the welfare fund'),
    points: [loc('বছরে একবার বই-খাতা ও ভর্তির সহায়তা', 'Yearly help with books and admission'), loc('সর্বোচ্চ দুই সন্তান', 'Up to two children')],
    unlockRule: loc('টিয়ার ২-এ পৌঁছালে আবেদন করা যায়', 'Apply once you reach Tier 2'),
  },
  {
    id: 'loans', status: 'eligible',
    title: loc('সুদমুক্ত ঋণ ও বেতন অগ্রিম', 'Interest-free loans and salary advances'),
    summary: loc('জরুরি দরকারে সুদ ছাড়া ঋণ, ট্রাস্ট স্কোর বাড়লে সীমা বাড়ে', 'Zero-interest help when needed; the limit grows with your Trust Score'),
    points: [loc('বেতন অগ্রিম ৩,০০০ টাকা পর্যন্ত', 'Salary advance up to Tk 3,000'), loc('সুদমুক্ত ঋণ ১০,০০০ টাকা পর্যন্ত', 'Interest-free loan up to Tk 10,000'), loc('বিকাশ বা নগদে সরাসরি', 'Straight to bKash or Nagad')],
    unlockRule: loc('ট্রাস্ট স্কোর ৭০ বা বেশি', 'Trust Score of 70 or more'),
  },
  {
    id: 'hygiene', status: 'eligible',
    title: loc('নারী স্বাস্থ্যবিধি কিট', 'Female hygiene kit'),
    summary: loc('প্রতি ত্রৈমাসিকে একটি কিট', 'One kit every quarter'),
    points: [loc('কল্যাণ তহবিল থেকে বিনামূল্যে', 'Free from the welfare fund'), loc('সহায়তা কেন্দ্র থেকে সংগ্রহ বা বাসায় পৌঁছানো', 'Pick up at a centre or delivered')],
  },
  {
    id: 'medicine', status: 'eligible',
    title: loc('প্রাথমিক চিকিৎসা ও সাধারণ ওষুধের কিট', 'First-aid and basic medicine kit'),
    summary: loc('জ্বর, ব্যথা ও ছোটখাটো আঘাতের জন্য', 'For fever, pain and small injuries'),
    points: [loc('বছরে দুইবার নতুন করে ভরা হয়', 'Refilled twice a year'), loc('ব্যবহারের নিয়ম বাংলায় লেখা', 'Instructions written in Bangla')],
  },
  {
    id: 'career', status: 'active',
    title: loc('২–৩ গুণ আয়ের পথ', 'The 2–3× earning path'),
    summary: loc('টিয়ার বাড়লে আয়ের লক্ষ্যও বাড়ে। এটি লক্ষ্য, গ্যারান্টি নয়', 'Higher tiers raise the pay target. A target, not a guarantee'),
    points: [loc('টিয়ার ১: ৬,৫০০–৮,৫০০ টাকা (লক্ষ্য)', 'Tier 1: Tk 6,500 to Tk 8,500 (target)'), loc('টিয়ার ২: ৯,০০০–১৩,০০০ টাকা (লক্ষ্য)', 'Tier 2: Tk 9,000 to Tk 13,000 (target)'), loc('টিয়ার ৩: ১৪,০০০–১৯,০০০ টাকা (লক্ষ্য)', 'Tier 3: Tk 14,000 to Tk 19,000 (target)')],
    unlockRule: loc('টিয়ার ৩-এর জন্য ৪.৮ রেটিং ও প্রশিক্ষণ', 'Tier 3 needs a 4.8 rating and training'),
  },
  {
    id: 'protections', status: 'active',
    title: loc('অন্যান্য সুরক্ষা', 'Other protections'),
    summary: loc('প্রতিটি কর্মীর জন্য, প্রথম দিন থেকে', 'For every worker, from day one'),
    points: [loc('মজুরির ১০০% আপনার হাতে', '100% of your wage is yours'), loc('লিখিত ডিজিটাল চুক্তি', 'A written digital contract'), loc('জরুরি এসওএস বোতাম', 'An SOS button'), loc('আইনি সহায়তার রেফারেল', 'Legal-aid referral'), loc('বিনামূল্যে প্রোফাইল', 'Free profile'), loc('ভয়েস-ফার্স্ট ব্যবহার', 'Voice-first use')],
  },
]

export function getBenefits(): Benefit[] {
  return BENEFITS
}
