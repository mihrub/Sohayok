import { L, type Localized } from '../common/localized.js'

// Who owns each kind of case. A fixed roster for the pilot team.
export const OWNERS: Record<'support' | 'operations' | 'review' | 'safety', Localized> = {
  support: L('শিরিন (সাপোর্ট)', 'Shirin (support)'),
  operations: L('নাজমুল (অপারেশন্স)', 'Nazmul (operations)'),
  review: L('রিভিউ কমিটি', 'Review panel'),
  safety: L('নিরাপত্তা ডেস্ক', 'Safety desk'),
}

export const CASE_TYPES = {
  unpaid: { label: L('মজুরি পাইনি', 'Unpaid wages'), owner: 'support', priority: 'high', hours: 72 },
  abuse: { label: L('খারাপ ব্যবহার বা নির্যাতন', 'Abuse or mistreatment'), owner: 'safety', priority: 'urgent', hours: 24 },
  unsafe: { label: L('অনিরাপদ কাজের জায়গা', 'Unsafe workplace'), owner: 'safety', priority: 'urgent', hours: 24 },
  other: { label: L('অন্যান্য', 'Something else'), owner: 'support', priority: 'normal', hours: 72 },
  overtime: { label: L('অতিরিক্ত কাজের মজুরি', 'Unpaid extra hours'), owner: 'support', priority: 'high', hours: 24 },
  wage: { label: L('বিলম্বিত মজুরি', 'Delayed wage'), owner: 'support', priority: 'high', hours: 48 },
  safety: { label: L('নিরাপত্তা ও সুরক্ষা', 'Safety and protection'), owner: 'safety', priority: 'urgent', hours: 4 },
  appeal: { label: L('রিভিউ নিয়ে আপিল', 'Review appeal'), owner: 'review', priority: 'normal', hours: 96 },
  replacement: { label: L('বদলির অনুরোধ', 'Replacement request'), owner: 'operations', priority: 'normal', hours: 48 },
  access: { label: L('বাসায় ঢুকতে পারেননি', 'Could not get in'), owner: 'operations', priority: 'normal', hours: 24 },
} as const satisfies Record<string, { label: Localized; owner: keyof typeof OWNERS; priority: 'urgent' | 'high' | 'normal'; hours: number }>

export type CaseTypeId = keyof typeof CASE_TYPES
