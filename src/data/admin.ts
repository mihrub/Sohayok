// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { getImpact } from './impact'
import type { AdminOverview } from '@/types/domain'

const loc = (bn: string, en: string) => ({ bn, en })

export function getAdminOverview(): AdminOverview {
  const b = getImpact().business
  const subscriptions = b.subscriptions.value
  return {
    queue: { pending: 9, autoCleared: 118, needsReview: 6 },
    liveBookings: 187,
    activeShifts: 64,
    sos: [
      { id: 'sos-14', worker: loc('জাহানারা বেগম', 'Jahanara Begum'), area: loc('মিরপুর', 'Mirpur'), time: '12:20', status: 'open' },
      { id: 'sos-13', worker: loc('সালমা পারভীন', 'Salma Parvin'), area: loc('উত্তরা', 'Uttara'), time: '2026-11-30 17:45', status: 'handled' },
    ],
    complaints: [
      { id: 'GR-0231', type: loc('অতিরিক্ত কাজের মজুরি', 'Unpaid extra hours'), status: 'in-progress', ageHours: 6 },
      { id: 'GR-0224', type: loc('বিলম্বিত মজুরি', 'Delayed wage'), status: 'open', ageHours: 30 },
      { id: 'GR-0209', type: loc('রিভিউ নিয়ে আপিল', 'Review appeal'), status: 'in-progress', ageHours: 52 },
    ],
    fraudFlags: [
      { id: 'ff-1', kind: loc('সম্ভাব্য ডুপ্লিকেট এনআইডি', 'Possible duplicate NID'), detail: loc('একই এনআইডি দুটি প্রোফাইলে। মানুষ দেখবেন', 'The same NID on two profiles. A person will check'), severity: 'high' },
      { id: 'ff-2', kind: loc('অস্বাভাবিক রিভিউ', 'Unusual review'), detail: loc('এক দিনে একই ঠিকানা থেকে তিনটি ১-তারা রিভিউ', 'Three 1-star reviews from one address in a day'), severity: 'medium' },
    ],
    revenue: {
      subscriptions,
      quarterRevenue: subscriptions * 1800,
      welfareFund: subscriptions * 450,
      welfareUsed: { insurance: 41000, kits: 23500, loans: 18000, education: 14500 },
    },
  }
}
