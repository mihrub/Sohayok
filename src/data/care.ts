// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { Alert, CareLogEntry, Localized } from '@/types/domain'

const NOTIFIED: Localized[] = [
  { bn: 'তানভীর (ছেলে)', en: 'Tanvir (son)' },
  { bn: 'নুসরাত (মেয়ে, টরন্টো)', en: 'Nusrat (daughter, Toronto)' },
  { bn: 'সহায়ক কেয়ার ডেস্ক', en: 'Shohayok care desk' },
]

const LOG: CareLogEntry[] = [
  { id: 'c1', time: '08:02', kind: 'checkin', title: { bn: 'রেহানা পৌঁছেছেন', en: 'Rehana checked in' }, detail: { bn: 'দরজার ওটিপি দিয়ে চেক-ইন, সময়মতো।', en: 'Checked in with the door OTP, on time.' }, status: 'ok' },
  { id: 'c2', time: '08:40', kind: 'meal', title: { bn: 'সকালের নাস্তা', en: 'Breakfast' }, detail: { bn: 'আটার রুটি, সবজি ও ডিম। পুরোটা খেয়েছেন।', en: 'Atta ruti, vegetables and an egg. Ate everything.' }, status: 'ok' },
  { id: 'c3', time: '09:00', kind: 'medicine', title: { bn: 'সকালের ওষুধ', en: 'Morning medicine' }, detail: { bn: 'প্রেশার ও রক্ত পাতলা করার ওষুধ দেওয়া হয়েছে।', en: 'Blood pressure and blood-thinner tablets given.' }, status: 'given' },
  { id: 'c4', time: '10:30', kind: 'mood', title: { bn: 'মেজাজ ভালো', en: 'Good mood' }, detail: { bn: 'হাসিখুশি, ব্যায়ামে আগ্রহী।', en: 'Cheerful and keen on the exercises.' }, status: 'ok' },
  { id: 'c5', time: '11:15', kind: 'vitals', title: { bn: 'সকালের মাপ', en: 'Morning readings' }, detail: { bn: 'প্রেশার ১৩০/৮৫, সুগার ৬.২ mmol/L। স্বাভাবিক।', en: 'BP 130/85, sugar 6.2 mmol/L. Normal.' }, status: 'ok', vitals: { systolic: 130, diastolic: 85, sugarMmol: 6.2 } },
  { id: 'c6', time: '12:45', kind: 'meal', title: { bn: 'দুপুরের খাবার', en: 'Lunch' }, detail: { bn: 'ভাত, মাছের ঝোল ও ডাল। অর্ধেক খেয়েছেন।', en: 'Rice, fish curry and dal. Ate about half.' }, status: 'ok' },
  { id: 'c7', time: '13:30', kind: 'vitals', title: { bn: 'প্রেশার বেশি', en: 'High blood pressure' }, detail: { bn: 'প্রেশার ১৬৫/১০০। পরিবারকে জানানো হয়েছে।', en: 'BP 165/100. The family has been notified.' }, status: 'alert', vitals: { systolic: 165, diastolic: 100 } },
  { id: 'c8', time: '14:15', kind: 'medicine', title: { bn: 'দুপুরের ওষুধ', en: 'Afternoon medicine' }, detail: { bn: 'ডাক্তারের পরামর্শের অপেক্ষায় ওষুধ দেওয়া হয়নি।', en: 'Held back while waiting for the doctor’s advice.' }, status: 'missed' },
  { id: 'c9', time: '15:30', kind: 'photo', title: { bn: 'বিকেলের ছবি', en: 'Afternoon photo' }, detail: { bn: 'বারান্দায় বসে বিশ্রাম নিচ্ছেন।', en: 'Resting on the balcony.' } },
  { id: 'c10', time: '17:00', kind: 'note', title: { bn: 'হাঁটার অনুশীলন', en: 'Walking practice' }, detail: { bn: 'ফিজিওথেরাপির নিয়মে ১৫ মিনিট হেঁটেছেন।', en: 'Walked for 15 minutes following the physiotherapy routine.' }, status: 'ok' },
]

export function getCareLog(): CareLogEntry[] {
  return LOG
}

export function getCareSummary(): Localized {
  return {
    bn: 'আজ আব্বা সকালে ভালো ছিলেন এবং নাস্তা ও ওষুধ ঠিকমতো নিয়েছেন। দুপুর ১:৩০-এ প্রেশার ১৬৫/১০০ উঠেছিল, তাই পরিবারকে জানানো হয়েছে এবং ডাক্তারের পরামর্শ চাওয়া হয়েছে। বিকেলে তিনি শান্ত ছিলেন ও ১৫ মিনিট হেঁটেছেন। কাল সকালে আবার প্রেশার মাপা হবে।',
    en: 'Father was well this morning and took his breakfast and medicine on time. At 1:30 pm his blood pressure rose to 165/100, so the family was notified and a doctor’s advice was requested. He was calm in the afternoon and walked for 15 minutes. His pressure will be checked again tomorrow morning.',
  }
}

/** Rule engine: BP above 160/100 or sugar below 4 mmol/L is a high alert. */
export function checkVitals(
  e: { systolic: number; diastolic: number } | { sugarMmol: number },
  time = '--:--',
): Alert | null {
  if ('sugarMmol' in e) {
    if (e.sugarMmol >= 4) return null
    return {
      id: `alert-sugar-${e.sugarMmol}`,
      severity: 'high',
      title: { bn: 'সুগার কমে গেছে', en: 'Low blood sugar' },
      detail: { bn: `সুগার ${e.sugarMmol} mmol/L, ৪-এর নিচে। এখনই মিষ্টি কিছু দিন এবং ডাক্তারকে জানান।`, en: `Sugar is ${e.sugarMmol} mmol/L, below 4. Give something sweet now and call the doctor.` },
      time,
      notified: NOTIFIED,
    }
  }
  if (e.systolic <= 160 && e.diastolic <= 100) return null
  return {
    id: `alert-bp-${e.systolic}-${e.diastolic}`,
    severity: 'high',
    title: { bn: 'প্রেশার বেশি', en: 'High blood pressure' },
    detail: { bn: `প্রেশার ${e.systolic}/${e.diastolic}, সীমা ১৬০/১০০-এর ওপরে। বিশ্রামে রাখুন ও ডাক্তারের পরামর্শ নিন।`, en: `BP is ${e.systolic}/${e.diastolic}, above the 160/100 limit. Keep him resting and get the doctor’s advice.` },
    time,
    notified: NOTIFIED,
  }
}

export function getAlerts(): Alert[] {
  const bp = checkVitals({ systolic: 165, diastolic: 100 }, '13:30')!
  const medicine: Alert = {
    id: 'alert-medicine-1415',
    severity: 'medium',
    title: { bn: 'দুপুরের ওষুধ দেওয়া হয়নি', en: 'Afternoon medicine not given' },
    detail: { bn: 'প্রেশার বেশি থাকায় ওষুধ ধরে রাখা হয়েছে। ডাক্তারের উত্তরের অপেক্ষা।', en: 'Held back because of the high pressure. Waiting for the doctor’s reply.' },
    time: '14:15',
    notified: NOTIFIED.slice(0, 2),
  }
  return [bp, medicine]
}
