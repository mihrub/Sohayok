import { AREA_IDS, AREA_NAMES, SERVICE_IDS, type AreaId, type ServiceId } from '../domain/catalog.js'
import { toMinutes } from '../common/time.js'

// What the phone says. Awaj plays recorded clips it has approved, not free text, so the
// message is put together from short clips. `npm run calls:clips` prints this list as a
// recording script; each clip is uploaded to Awaj under its name here.

const SPOKEN_SERVICE: Record<ServiceId, string> = {
  'part-time': 'খণ্ডকালীন গৃহকর্মের কাজ।',
  'daily-cook': 'প্রতিদিনের রান্নার কাজ।',
  japa: 'নতুন মা ও শিশুর যত্নের কাজ।',
  'elderly-care': 'বয়স্ক বা রোগীর সেবার কাজ।',
  instant: 'ঘণ্টা হিসেবে সাহায্যের কাজ।',
}
const DAY_PARTS = { morning: 'সকালে শুরু।', noon: 'দুপুরে শুরু।', afternoon: 'বিকেলে শুরু।', evening: 'সন্ধ্যায় শুরু।' } as const
const HOURS = ['এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ', 'এগারো', 'বারো']

/** Every clip, by name, with the Bangla words to record. */
export const CLIPS: Record<string, string> = {
  'sohayok-intro': 'আসসালামু আলাইকুম। সহায়ক থেকে বলছি। আপনার জন্য একটি কাজের খবর আছে।',
  ...Object.fromEntries(SERVICE_IDS.map((id) => [`sohayok-service-${id}`, SPOKEN_SERVICE[id]])),
  ...Object.fromEntries(AREA_IDS.map((id) => [`sohayok-area-${id}`, `এলাকা ${AREA_NAMES[id].bn}।`])),
  ...Object.fromEntries(Object.entries(DAY_PARTS).map(([id, text]) => [`sohayok-start-${id}`, text])),
  ...Object.fromEntries(HOURS.map((n, i) => [`sohayok-hours-${i + 1}`, `দিনে ${n} ঘণ্টা।`])),
  'sohayok-question': 'কাজটি করতে পারলে এক চাপুন। না পারলে দুই চাপুন।',
  'sohayok-yes': 'ধন্যবাদ। পরিবার আপনাকে বেছে নিলে আমরা জানাব। চুক্তি হবে শুধু আপনার সম্মতিতে।',
  'sohayok-no': 'ঠিক আছে, ধন্যবাদ। এতে আপনার স্কোর কমবে না।',
  'sohayok-invalid': 'বুঝতে পারিনি। হ্যাঁ হলে এক, না হলে দুই চাপুন।',
}

export type CallJob = { services: string[]; areaId: string; startTime: string; hoursPerDay: number }

export function dayPart(hhmm: string): keyof typeof DAY_PARTS {
  const m = toMinutes(hhmm)
  return m < 12 * 60 ? 'morning' : m < 15 * 60 ? 'noon' : m < 18 * 60 ? 'afternoon' : 'evening'
}

/** The clips for one job, in order. Never the household's name, phone or address. */
export function jobClips(j: CallJob): string[] {
  return [
    'sohayok-intro',
    ...SERVICE_IDS.filter((s) => j.services.includes(s)).map((s) => `sohayok-service-${s}`),
    `sohayok-area-${j.areaId as AreaId}`,
    `sohayok-start-${dayPart(j.startTime)}`,
    `sohayok-hours-${j.hoursPerDay}`,
  ]
}
