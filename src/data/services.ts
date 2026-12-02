// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { deepFreeze } from './freeze'
import type { AreaId, Service, TaskId } from '@/types/domain'

const SERVICES: Service[] = [
  { id: 'part-time', name: { bn: 'খণ্ডকালীন গৃহকর্মী', en: 'Part-time domestic help' }, tasks: { bn: 'ঝাড়ু, মোছা, বাসন ধোয়া', en: 'Sweeping, mopping, dishwashing' }, icon: 'Home' },
  { id: 'daily-cook', name: { bn: 'দৈনিক রাঁধুনি', en: 'Daily cook' }, tasks: { bn: 'প্রতিদিনের রান্না ও রান্নাঘর গোছানো', en: 'Everyday cooking and kitchen tidying' }, icon: 'CookingPot' },
  { id: 'japa', name: { bn: 'প্রসূতি ও শিশুর যত্ন (জাপা/দাইমা)', en: 'Postpartum and baby care (Japa / Daima)' }, tasks: { bn: 'নতুন মা ও নবজাতকের দেখাশোনা', en: 'Care for the new mother and newborn' }, icon: 'Baby' },
  { id: 'elderly-care', name: { bn: 'বয়স্ক ও রোগীর সেবা', en: 'Elderly and patient care' }, tasks: { bn: 'বয়স্ক বা অসুস্থ সদস্যের দৈনন্দিন সেবা', en: 'Daily care for an elderly or ill family member' }, icon: 'HeartPulse' },
  { id: 'instant', name: { bn: 'তাৎক্ষণিক ঘণ্টা-ভিত্তিক সাহায্য', en: 'Instant hourly help' }, tasks: { bn: 'ঈদের পরিষ্কার, অনুষ্ঠানের পর পরিষ্কার', en: 'Eid cleaning, post-event cleaning' }, icon: 'Zap' },
]

export const AREAS: { id: AreaId; name: { bn: string; en: string } }[] = deepFreeze([
  { id: 'gulshan', name: { bn: 'গুলশান', en: 'Gulshan' } },
  { id: 'banani', name: { bn: 'বনানী', en: 'Banani' } },
  { id: 'dhanmondi', name: { bn: 'ধানমন্ডি', en: 'Dhanmondi' } },
  { id: 'uttara', name: { bn: 'উত্তরা', en: 'Uttara' } },
  { id: 'mirpur', name: { bn: 'মিরপুর', en: 'Mirpur' } },
  { id: 'mohammadpur', name: { bn: 'মোহাম্মদপুর', en: 'Mohammadpur' } },
])

export const TASK_LABELS: Record<TaskId, { bn: string; en: string }> = deepFreeze({
  'sweep-mop': { bn: 'ঝাড়ু ও মোছা', en: 'Sweeping and mopping' },
  dishes: { bn: 'বাসন ধোয়া', en: 'Dishwashing' },
  laundry: { bn: 'কাপড় ধোয়া', en: 'Laundry' },
  cooking: { bn: 'রান্না', en: 'Cooking' },
  'baby-care': { bn: 'শিশুর যত্ন', en: 'Baby care' },
  'elderly-care': { bn: 'বয়স্কের সেবা', en: 'Elderly care' },
})

export function listServices(): Service[] {
  return SERVICES
}
