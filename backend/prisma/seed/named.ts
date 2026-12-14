// SYNTHETIC DEMO DATA: made up for the demo; not real people. Carried over from the
// Round 1 mockup fixtures so the story stays the same, now stored as real records.
export type Rev = { authorBn: string; authorEn: string; rating: number; bn: string; en: string; date: string }
export type NamedWorker = {
  id: string
  phone: string
  nameBn: string
  nameEn: string
  initials: string
  gender: 'female' | 'male'
  age: number
  dob: string
  fatherBn: string
  fatherEn: string
  nid: string
  areaId: string
  plateNo: number
  services: string[]
  languages: string[]
  yearsExperience: number
  expectedWage: number
  previousWage: number
  availableFrom: string
  visibleFields: string[]
  verifiedOn: string
  policeOn: string | null
  referenceOn: string | null
  lessons: { id: string; score: number }[]
  rating: number
  reviewCount: number
  confirmedShifts: number
  targetTrust: number
  reviews: Rev[]
  payout: 'bkash' | 'nagad' | 'dbbl'
  isMother: boolean
  children: number
}

const rev = (authorBn: string, authorEn: string, rating: number, bn: string, en: string, date: string): Rev => ({ authorBn, authorEn, rating, bn, en, date })

export const NAMED: NamedWorker[] = [
  {
    id: 'w-rehana', phone: '01710000010', nameBn: 'রেহানা আক্তার', nameEn: 'Rehana Akter', initials: 'RA', gender: 'female', age: 29, dob: '1997-03-14', fatherBn: 'আব্দুল জব্বার', fatherEn: 'Abdul Jabbar', nid: '1997482106',
    areaId: 'mohammadpur', plateNo: 12345, services: ['part-time', 'daily-cook', 'elderly-care'], languages: ['bn'], yearsExperience: 6, expectedWage: 8300, previousWage: 4500, availableFrom: '2026-12-03', visibleFields: ['photo', 'age'],
    verifiedOn: '2026-09-14', policeOn: '2026-09-21', referenceOn: '2026-09-18', lessons: [{ id: 'hygiene', score: 92 }, { id: 'cooking', score: 88 }], rating: 4.8, reviewCount: 23, confirmedShifts: 64, targetTrust: 86, payout: 'bkash', isMother: true, children: 2,
    reviews: [
      rev('একটি পরিবার', 'A family in Mirpur', 5, 'ঘর ঝকঝকে থাকে, রান্নাঘরও গোছানো। খুব ধৈর্য নিয়ে কাজ করেন।', 'The home stays spotless and the kitchen tidy. Very patient with the work.', '2026-10-30'),
      rev('একটি পরিবার', 'A family in Dhanmondi', 5, 'বাড়ির বয়স্ক সদস্যের প্রতিও যত্নবান, সময়ের কথা দিলে ঠিক রাখেন।', 'Caring toward the elderly member of the house and keeps every time promise.', '2026-09-27'),
      rev('একটি পরিবার', 'A family in Uttara', 4, 'সময়মতো আসেন, কাজের হিসাব পরিষ্কার রাখেন।', 'Always on time and keeps the work record clear.', '2026-08-12'),
    ],
  },
  {
    id: 'w-shamima', phone: '01710000011', nameBn: 'শামীমা সুলতানা', nameEn: 'Shamima Sultana', initials: 'SS', gender: 'female', age: 38, dob: '1988-05-02', fatherBn: 'মো. সুলতান', fatherEn: 'Md. Sultan', nid: '1988310745',
    areaId: 'uttara', plateNo: 12412, services: ['elderly-care', 'japa'], languages: ['bn', 'en'], yearsExperience: 9, expectedWage: 16000, previousWage: 9000, availableFrom: '2026-12-28', visibleFields: ['photo', 'age', 'address'],
    verifiedOn: '2026-03-02', policeOn: '2026-03-10', referenceOn: '2026-03-08', lessons: [{ id: 'elder-care', score: 100 }, { id: 'first-aid', score: 100 }, { id: 'childcare', score: 67 }], rating: 4.9, reviewCount: 41, confirmedShifts: 188, targetTrust: 91, payout: 'bkash', isMother: true, children: 1,
    reviews: [
      rev('একটি পরিবার', 'A family in Uttara', 5, 'মা-কে নিজের মায়ের মতো সামলেছেন। রাতেও খোঁজ রাখতেন।', 'Cared for my mother like her own, even checking in at night.', '2026-11-05'),
      rev('একটি পরিবার', 'A family in Banani', 5, 'ডায়াবেটিসের রোগীর ডায়েট ও সুগার মাপা নিখুঁত।', 'Precise with diet and sugar checks for a diabetic patient.', '2026-10-01'),
    ],
  },
  {
    id: 'w-nasima', phone: '01710000012', nameBn: 'নাসিমা খাতুন', nameEn: 'Nasima Khatun', initials: 'NK', gender: 'female', age: 33, dob: '1993-02-17', fatherBn: 'মো. খালেক', fatherEn: 'Md. Khalek', nid: '1993604218',
    areaId: 'mohammadpur', plateNo: 12288, services: ['part-time', 'elderly-care'], languages: ['bn'], yearsExperience: 4, expectedWage: 7800, previousWage: 5000, availableFrom: '2026-12-24', visibleFields: ['photo'],
    verifiedOn: '2026-07-19', policeOn: '2026-08-01', referenceOn: null, lessons: [], rating: 4.4, reviewCount: 14, confirmedShifts: 41, targetTrust: 72, payout: 'nagad', isMother: false, children: 0,
    reviews: [
      rev('একটি পরিবার', 'A family in Mohammadpur', 5, 'শান্ত স্বভাবের, বয়স্কদের সঙ্গে ভালো মেশেন।', 'Calm and gets along well with elderly people.', '2026-10-15'),
      rev('একটি পরিবার', 'A family in Dhanmondi', 4, 'কাজে মনোযোগী, তবে মাঝে মাঝে দেরিতে আসেন।', 'Attentive at work, though occasionally a little late.', '2026-09-03'),
    ],
  },
  {
    id: 'w-kamal', phone: '01710000013', nameBn: 'মো. কামাল হোসেন', nameEn: 'Md. Kamal Hossain', initials: 'KH', gender: 'male', age: 27, dob: '1999-07-21', fatherBn: 'মো. হোসেন আলী', fatherEn: 'Md. Hossain Ali', nid: '1999207733',
    areaId: 'dhanmondi', plateNo: 12173, services: ['elderly-care', 'instant'], languages: ['bn', 'en'], yearsExperience: 2, expectedWage: 9000, previousWage: 7000, availableFrom: '2026-12-22', visibleFields: ['photo', 'age'],
    verifiedOn: '2026-10-08', policeOn: null, referenceOn: null, lessons: [], rating: 4.1, reviewCount: 6, confirmedShifts: 18, targetTrust: 64, payout: 'bkash', isMother: false, children: 0,
    reviews: [rev('একটি পরিবার', 'A family in Dhanmondi', 4, 'রোগীকে তুলতে-নামাতে শক্তি ও যত্ন দুটোই আছে।', 'Strong and careful when lifting and moving the patient.', '2026-11-11')],
  },
  {
    id: 'w-rokeya', phone: '01710000014', nameBn: 'রোকেয়া খানম', nameEn: 'Rokeya Khanam', initials: 'RK', gender: 'female', age: 30, dob: '1996-04-09', fatherBn: 'মো. খায়রুল', fatherEn: 'Md. Khairul', nid: '1996115820',
    areaId: 'dhanmondi', plateNo: 12219, services: ['japa', 'elderly-care'], languages: ['bn', 'syl'], yearsExperience: 5, expectedWage: 11000, previousWage: 6500, availableFrom: '2026-12-15', visibleFields: ['photo', 'age'],
    verifiedOn: '2026-05-21', policeOn: '2026-06-02', referenceOn: '2026-05-30', lessons: [{ id: 'childcare', score: 100 }], rating: 4.7, reviewCount: 18, confirmedShifts: 71, targetTrust: 82, payout: 'bkash', isMother: true, children: 1,
    reviews: [
      rev('একটি পরিবার', 'A family in Dhanmondi', 5, 'আমাদের দুই বছরের মেয়ের খুব যত্ন নেন।', 'Takes wonderful care of our two-year-old daughter.', '2026-11-02'),
      rev('একটি পরিবার', 'A family in Lalmatia', 4, 'বাচ্চাদের গল্প শোনান, ঘরও গুছিয়ে রাখেন।', 'Tells the children stories and keeps the home tidy.', '2026-08-25'),
    ],
  },
  {
    id: 'w-salma', phone: '01710000015', nameBn: 'সালমা পারভীন', nameEn: 'Salma Parvin', initials: 'SP', gender: 'female', age: 28, dob: '1998-01-26', fatherBn: 'মো. পারভেজ', fatherEn: 'Md. Parvez', nid: '1998542267',
    areaId: 'uttara', plateNo: 12506, services: ['part-time', 'instant'], languages: ['bn'], yearsExperience: 3, expectedWage: 7000, previousWage: 4800, availableFrom: '2026-12-01', visibleFields: ['photo'],
    verifiedOn: '2026-06-12', policeOn: '2026-06-20', referenceOn: null, lessons: [{ id: 'hygiene', score: 100 }], rating: 4.6, reviewCount: 32, confirmedShifts: 88, targetTrust: 79, payout: 'nagad', isMother: true, children: 2,
    reviews: [rev('একটি পরিবার', 'A family in Uttara', 5, 'ডিপ ক্লিনিংয়ের পর রান্নাঘর ঝকঝক করছিল।', 'The kitchen sparkled after the deep clean.', '2026-11-20')],
  },
  {
    id: 'w-jahanara', phone: '01710000016', nameBn: 'জাহানারা বেগম', nameEn: 'Jahanara Begum', initials: 'JB', gender: 'female', age: 37, dob: '1989-09-03', fatherBn: 'মো. জাহাঙ্গীর', fatherEn: 'Md. Jahangir', nid: '1989773104',
    areaId: 'mirpur', plateNo: 12134, services: ['daily-cook', 'part-time'], languages: ['bn', 'en'], yearsExperience: 8, expectedWage: 9500, previousWage: 5500, availableFrom: '2026-12-01', visibleFields: ['photo', 'age', 'address'],
    verifiedOn: '2026-02-11', policeOn: '2026-02-19', referenceOn: '2026-02-16', lessons: [{ id: 'cooking', score: 100 }, { id: 'hygiene', score: 100 }, { id: 'first-aid', score: 67 }], rating: 4.9, reviewCount: 57, confirmedShifts: 240, targetTrust: 89, payout: 'dbbl', isMother: true, children: 3,
    reviews: [
      rev('একটি পরিবার', 'A family in Mirpur', 5, 'পথ্য রান্নায় ওস্তাদ। কম তেল-মসলায় সুস্বাদু রান্না করেন।', 'Excellent at diet cooking, tasty with little oil and spice.', '2026-11-14'),
      rev('একটি পরিবার', 'A family in Pallabi', 5, 'অতিথি আপ্যায়নের রান্নাও সময়মতো শেষ করেন।', 'Finishes even party cooking right on time.', '2026-10-09'),
    ],
  },
  {
    id: 'w-karim', phone: '01710000017', nameBn: 'আব্দুল করিম', nameEn: 'Abdul Karim', initials: 'AK', gender: 'male', age: 26, dob: '2000-03-30', fatherBn: 'মো. রহিম', fatherEn: 'Md. Rahim', nid: '2000431905',
    areaId: 'mohammadpur', plateNo: 12167, services: ['instant', 'part-time'], languages: ['bn'], yearsExperience: 1, expectedWage: 6500, previousWage: 5000, availableFrom: '2026-12-01', visibleFields: ['photo'],
    verifiedOn: '2026-10-27', policeOn: null, referenceOn: null, lessons: [], rating: 4.2, reviewCount: 9, confirmedShifts: 12, targetTrust: 66, payout: 'bkash', isMother: false, children: 0,
    reviews: [rev('একটি পরিবার', 'A family in Mohammadpur', 4, 'সময়মতো এসে কাজ শেষ করেছেন।', 'Arrived on time and finished the job.', '2026-11-18')],
  },
  {
    id: 'w-mizanur', phone: '01710000018', nameBn: 'মিজানুর রহমান', nameEn: 'Mizanur Rahman', initials: 'MR', gender: 'male', age: 35, dob: '1991-11-11', fatherBn: 'মো. রহমান', fatherEn: 'Md. Rahman', nid: '1991862450',
    areaId: 'uttara', plateNo: 12351, services: ['daily-cook'], languages: ['bn', 'en'], yearsExperience: 7, expectedWage: 10000, previousWage: 6500, availableFrom: '2026-12-01', visibleFields: ['photo', 'age'],
    verifiedOn: '2026-04-05', policeOn: '2026-04-14', referenceOn: '2026-04-10', lessons: [{ id: 'cooking', score: 100 }], rating: 4.7, reviewCount: 28, confirmedShifts: 103, targetTrust: 81, payout: 'bkash', isMother: false, children: 0,
    reviews: [rev('একটি পরিবার', 'A family in Uttara', 5, 'বিরিয়ানি আর ভর্তা দুটোই চমৎকার।', 'Both the biryani and the bhorta were wonderful.', '2026-11-08')],
  },
]

/** Older review texts to fill each worker's review count. */
export const REVIEW_POOL: { rating: number; bn: string; en: string }[] = [
  { rating: 5, bn: 'খুব যত্ন নিয়ে কাজ করেন, ঘর সবসময় পরিষ্কার।', en: 'Works with great care; the home is always clean.' },
  { rating: 5, bn: 'সময়মতো আসেন, ব্যবহার খুব ভালো।', en: 'Comes on time and is very kind.' },
  { rating: 5, bn: 'রান্না চমৎকার, পরিবারের সবাই খুশি।', en: 'Wonderful cooking; the whole family is happy.' },
  { rating: 4, bn: 'কাজ ভালো, মাঝে মাঝে একটু দেরি হয়।', en: 'Good work, sometimes a little late.' },
  { rating: 5, bn: 'বয়স্ক মায়ের প্রতি খুব ধৈর্যশীল।', en: 'Very patient with our elderly mother.' },
  { rating: 4, bn: 'কাজ গোছানো, কথা কম বলেন।', en: 'Tidy work, quiet and careful.' },
  { rating: 5, bn: 'বাচ্চার সঙ্গে খুব ভালো মেশেন।', en: 'Gets on wonderfully with our child.' },
  { rating: 3, bn: 'কাজ ঠিক আছে, তবে আরও দ্রুত হতে পারে।', en: 'The work is fine but could be quicker.' },
  { rating: 4, bn: 'বিশ্বস্ত, ঘরের জিনিস যত্নে রাখেন।', en: 'Trustworthy and careful with our things.' },
  { rating: 5, bn: 'রান্নাঘর ঝকঝকে, খাবার সুস্বাদু।', en: 'Spotless kitchen and tasty food.' },
]

export const FIRST_NAMES_F = [['শিউলি', 'Shiuli'], ['মরিয়ম', 'Moriom'], ['কুলসুম', 'Kulsum'], ['রুমানা', 'Rumana'], ['পারভীন', 'Parvin'], ['হাসিনা', 'Hasina'], ['শাহনাজ', 'Shahnaz'], ['ফাতেমা', 'Fatema'], ['নাজমা', 'Nazma'], ['রোজিনা', 'Rozina'], ['সুমি', 'Sumi'], ['লাকী', 'Lucky'], ['রিনা', 'Rina'], ['মাহমুদা', 'Mahmuda'], ['জোছনা', 'Josna'], ['আছিয়া', 'Asia'], ['সেলিনা', 'Selina'], ['খাদিজা', 'Khadija'], ['রাবেয়া', 'Rabeya'], ['আমেনা', 'Amena']] as const
export const FIRST_NAMES_M = [['মো. সাইফুল', 'Md. Saiful'], ['মো. জসিম', 'Md. Jashim'], ['মো. শফিক', 'Md. Shafiq'], ['মো. আলমগীর', 'Md. Alamgir'], ['মো. রাসেল', 'Md. Rasel']] as const
export const LAST_NAMES = [['আক্তার', 'Akter'], ['বেগম', 'Begum'], ['খাতুন', 'Khatun'], ['ইসলাম', 'Islam'], ['সুলতানা', 'Sultana'], ['পারভীন', 'Parvin'], ['নাহার', 'Nahar'], ['ইয়াসমিন', 'Yasmin']] as const
export const HOUSEHOLD_NAMES = [['আহমেদ পরিবার', 'The Ahmed family'], ['রহমান পরিবার', 'The Rahman family'], ['চৌধুরী পরিবার', 'The Chowdhury family'], ['হক পরিবার', 'The Haque family'], ['ইসলাম পরিবার', 'The Islam family'], ['হোসেন পরিবার', 'The Hossain family'], ['করিম পরিবার', 'The Karim family'], ['সরকার পরিবার', 'The Sarkar family']] as const
