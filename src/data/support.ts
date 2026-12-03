// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { GrievanceCase, SupportTurn } from '@/types/domain'

const loc = (bn: string, en: string) => ({ bn, en })

const THREAD: SupportTurn[] = [
  { id: 't1', from: 'bot', text: loc('আসসালামু আলাইকুম। আমি সহায়ক সহকারী। কী নিয়ে সাহায্য লাগবে?', 'Hello. I am the Shohayok assistant. What do you need help with?'), options: [loc('মজুরি নিয়ে সমস্যা', 'A wage problem'), loc('কাজের পরিবেশ বা নিরাপত্তা', 'Work conditions or safety'), loc('বদলি চাই', 'I need a replacement'), loc('একজন মানুষের সঙ্গে কথা বলতে চাই', 'I want to speak to a person')] },
  { id: 't2', from: 'user', text: loc('মজুরি নিয়ে সমস্যা', 'A wage problem') },
  { id: 't3', from: 'bot', text: loc('দুঃখিত শুনে। আজ কি অতিরিক্ত সময় কাজ করেছেন, নাকি টাকা পাননি?', 'Sorry to hear that. Did you work extra hours, or were you not paid?'), options: [loc('অতিরিক্ত সময় কাজ করেছি', 'I worked extra hours'), loc('টাকা পাইনি', 'I was not paid')] },
  { id: 't4', from: 'user', text: loc('অতিরিক্ত সময় কাজ করেছি', 'I worked extra hours') },
  { id: 't5', from: 'bot', text: loc('বুঝেছি। আপনার চুক্তিতে সময় ৮টা থেকে ১২টা। আমি একটি কেস খুলছি। এআই শুধু চিহ্নিত করে, সিদ্ধান্ত নেন একজন মানুষ।', 'Understood. Your contract hours are 8 to 12. I am opening a case. The AI only flags; a person decides.'), options: [loc('শিরিনের সঙ্গে কথা বলুন', 'Talk to Shirin')] },
  { id: 't6', from: 'agent', text: loc('আমি শিরিন (সাপোর্ট)। আপনার কেস পেয়েছি। ২৪ ঘণ্টার মধ্যে পরিবারের সঙ্গে কথা বলে আপনাকে জানাব। দরকার হলে বিনামূল্যে আইনি সহায়তার ঠিকানাও দেব।', 'I am Shirin (support). I have your case. I will speak with the household and update you within 24 hours. If needed I can also share a free legal-aid referral.') },
]

const CASES: GrievanceCase[] = [
  { id: 'C-1042', type: loc('অতিরিক্ত কাজের মজুরি', 'Unpaid extra hours'), owner: loc('শিরিন (সাপোর্ট)', 'Shirin (support)'), status: 'in-progress', deadline: '2026-12-03', ivrScenario: 'problem' },
  { id: 'GR-0224', type: loc('বিলম্বিত মজুরি', 'Delayed wage'), owner: loc('শিরিন (সাপোর্ট)', 'Shirin (support)'), status: 'open', deadline: '2026-12-04' },
  { id: 'GR-0209', type: loc('রিভিউ নিয়ে আপিল', 'Review appeal'), owner: loc('রিভিউ কমিটি', 'Review panel'), status: 'in-progress', deadline: '2026-12-06' },
  { id: 'GR-0187', type: loc('বদলির অনুরোধ', 'Replacement request'), owner: loc('নাজমুল (অপারেশন্স)', 'Nazmul (operations)'), status: 'resolved', deadline: '2026-11-27' },
]

export function getSupportThread(): SupportTurn[] {
  return THREAD
}
export function getCases(): GrievanceCase[] {
  return CASES
}
