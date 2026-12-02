// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { calculateHousehold } from './calculator'
import { AREAS, TASK_LABELS } from './services'
import { listWorkers } from './workers'
import type { BookingRequest, Contract, Localized, TaskId } from '@/types/domain'

const DUTIES: Record<TaskId, Localized> = {
  'sweep-mop': { bn: 'প্রতিদিন সব ঘর ঝাড়ু ও মোছা', en: 'Sweep and mop all rooms every day' },
  dishes: { bn: 'প্রতিদিন বাসন ধোয়া', en: 'Wash the dishes every day' },
  laundry: { bn: 'সপ্তাহে কাপড় ধোয়া ও ভাঁজ করা', en: 'Wash and fold laundry weekly' },
  cooking: { bn: 'প্রতিদিন পরিবারের রান্না', en: 'Cook the family meals every day' },
  'baby-care': { bn: 'শিশুর দেখাশোনা ও যত্ন', en: 'Look after and care for the baby' },
  'elderly-care': { bn: 'বয়স্ক সদস্যের দৈনন্দিন সেবা', en: 'Daily care of the elderly member' },
}

const pad = (n: number) => String(n).padStart(2, '0')
function addHours(start: string, hours: number): string {
  const [h, m] = start.split(':').map(Number)
  const total = h * 60 + m + Math.round(hours * 60)
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`
}

export function getContract(workerId: string, b: BookingRequest): Contract {
  const worker = listWorkers().find((w) => w.id === workerId)
  if (!worker) throw new Error(`Unknown worker: ${workerId}`)
  const area = AREAS.find((a) => a.id === b.area)!.name
  const hours = Math.min(12, Math.max(1, b.hoursPerDay))
  return {
    id: 'SH-2026-0412',
    worker,
    household: { name: { bn: 'তানভীর আহমেদ', en: 'Tanvir Ahmed' }, area },
    wage: calculateHousehold({ area: b.area, flat: b.flat, tasks: b.tasks, hoursPerDay: b.hoursPerDay }).salary.mid,
    hours: { start: b.startTime, end: addHours(b.startTime, hours) },
    duties: b.tasks.map((t) => DUTIES[t] ?? { bn: TASK_LABELS[t].bn, en: TASK_LABELS[t].en }),
    leave: { bn: 'মাসে ৪ দিন সাপ্তাহিক ছুটি (শুক্রবার), বেতনসহ। অসুস্থতায় আগে জানালে বেতনসহ ছুটি।', en: '4 paid weekly days off a month (Fridays). Paid sick leave if told in advance.' },
    notice: { bn: 'চুক্তি ভাঙতে দুই পক্ষকে ১৫ দিন আগে জানাতে হবে।', en: 'Either side gives 15 days’ notice to end the contract.' },
    trialDay: true,
    replacementGuarantee: true,
    stepneyAddOn: { price: 500, perMonth: true, comingNext: true },
  }
}
