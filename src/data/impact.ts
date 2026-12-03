// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { series } from './metrics'
import type { Impact, ImpactMetric } from '@/types/domain'

const loc = (bn: string, en: string) => ({ bn, en })
const m = (label: { bn: string; en: string }, history: number[], unit?: '%' | '৳' | ''): ImpactMetric => ({ label, value: history[history.length - 1], unit, history })

/** Pilot-scale demo numbers: hundreds of workers, a few hundred households. 8 weekly points. */
export function getImpact(): Impact {
  return {
    sdgs: [
      {
        goal: '1-3', title: loc('দারিদ্র্য নির্মূল ও সুস্বাস্থ্য', 'No poverty and good health'),
        metrics: [
          m(loc('বীমা পলিসি চালু', 'Insurance policies active'), [12, 31, 58, 96, 142, 190, 241, 298]),
          m(loc('সুদমুক্ত অগ্রিম দেওয়া হয়েছে', 'Interest-free advances given'), [4, 11, 22, 37, 55, 74, 96, 121]),
          m(loc('ওষুধ ও হাইজিন কিট বিতরণ', 'Medicine and hygiene kits delivered'), [20, 54, 101, 163, 232, 301, 384, 462]),
        ],
      },
      {
        goal: 4, title: loc('মানসম্মত শিক্ষা', 'Quality education'),
        metrics: [
          m(loc('শিক্ষা সহায়তা পাওয়া শিশু', 'Children supported in school'), [6, 15, 29, 47, 68, 91, 118, 147]),
          m(loc('প্রশিক্ষণ সনদ দেওয়া হয়েছে', 'Training certificates issued'), [18, 46, 88, 139, 196, 258, 331, 405]),
        ],
      },
      {
        goal: 5, title: loc('লিঙ্গ সমতা', 'Gender equality'),
        metrics: [
          m(loc('ডিজিটাল অ্যাকাউন্টধারী নারী কর্মী', 'Women workers with a digital account'), [51, 98, 157, 221, 292, 356, 421, 493]),
          m(loc('কর্মজীবী মা সহায়তা পেয়েছেন', 'Working mothers supported'), [9, 24, 44, 70, 101, 134, 172, 214]),
        ],
      },
      {
        goal: 8, title: loc('শোভন কাজ ও অর্থনৈতিক প্রবৃদ্ধি', 'Decent work and economic growth'),
        metrics: [
          m(loc('ডিজিটাল চুক্তি স্বাক্ষরিত', 'Digital contracts signed'), [38, 81, 139, 208, 284, 361, 447, 538]),
          m(loc('গড় মজুরি বৃদ্ধি (লক্ষ্য ২–৩ গুণের দিকে)', 'Average wage increase (toward the 2–3× target)'), [4, 7, 11, 15, 19, 22, 26, 29], '%'),
          m(loc('কর্মীর মজুরিতে কমিশন', 'Commission taken from worker wages'), [0, 0, 0, 0, 0, 0, 0, 0], '%'),
          m(loc('বয়স ১৮-র নিচে বলে আটকানো আবেদন', 'Under-age applications blocked'), [1, 2, 4, 5, 8, 10, 13, 15]),
        ],
      },
      {
        goal: 10, title: loc('বৈষম্য হ্রাস', 'Reduced inequalities'),
        metrics: [
          m(loc('ভয়েসে অনবোর্ড হওয়া বাটন-ফোন কর্মী', 'Button-phone workers onboarded by voice'), [22, 49, 83, 126, 172, 224, 281, 343]),
        ],
      },
      {
        goal: 16, title: loc('শান্তি, ন্যায়বিচার ও শক্তিশালী প্রতিষ্ঠান', 'Peace, justice and strong institutions'),
        metrics: [
          m(loc('যাচাইকৃত বৈধ পরিচয় সহ কর্মী', 'Workers with a verified legal ID'), [48, 97, 156, 221, 295, 372, 455, 541]),
          m(loc('সমাধান হওয়া অভিযোগ', 'Complaints resolved'), [3, 8, 15, 24, 35, 47, 61, 78]),
        ],
      },
    ],
    business: {
      subscriptions: series([61, 98, 133, 163, 191, 212, 228, 240]),
      quarterRevenue: series([61, 98, 133, 163, 191, 212, 228, 240].map((n) => n * 1800)),
      welfareFund: series([61, 98, 133, 163, 191, 212, 228, 240].map((n) => n * 450)),
      commissionPct: series([0, 0, 0, 0, 0, 0, 0, 0]),
      repeatRatePct: series([62, 66, 70, 73, 76, 79, 81, 83]),
      replacementRatePct: series([14, 13, 11, 10, 9, 8, 7, 6]),
    },
  }
}
