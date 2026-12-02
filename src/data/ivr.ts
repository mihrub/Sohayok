// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import type { HotlineLog, IvrScenario } from '@/types/domain'

const SCENARIOS: IvrScenario[] = [
  {
    id: 'confirm',
    title: { bn: 'কাজ শেষের কল: সব ঠিক আছে', en: 'End-of-shift call: all fine' },
    lines: [
      { speaker: 'ivr', text: { bn: 'আসসালামু আলাইকুম রেহানা আপা। আজকের কাজ শেষ হয়ে থাকলে ১ চাপুন। কোনো সমস্যা থাকলে ২ চাপুন। অথবা বিপ শোনার পর কথা বলুন।', en: 'Hello Rehana. If today’s work is finished, press 1. If there is a problem, press 2. Or speak after the beep.' } },
      { speaker: 'worker', key: '1', text: { bn: '১ চাপলেন: কাজ শেষ', en: 'Pressed 1: work finished' } },
      { speaker: 'ivr', text: { bn: 'আজ কি আপনি পুরো টাকা পেয়েছেন? হ্যাঁ হলে ১, না হলে ২ চাপুন।', en: 'Were you paid in full? Press 1 for yes, 2 for no.' } },
      { speaker: 'worker', key: '1', text: { bn: '১ চাপলেন: হ্যাঁ, পেয়েছি', en: 'Pressed 1: yes, paid' } },
      { speaker: 'ivr', text: { bn: 'কাজের সময় কি নিজেকে নিরাপদ মনে হয়েছে? হ্যাঁ হলে ১, না হলে ২ চাপুন।', en: 'Did you feel safe at work? Press 1 for yes, 2 for no.' } },
      { speaker: 'worker', key: '1', text: { bn: '১ চাপলেন: হ্যাঁ, নিরাপদ', en: 'Pressed 1: yes, safe' } },
      { speaker: 'system', text: { bn: 'শিফট নথিভুক্ত হয়েছে। পরিবারের ড্যাশবোর্ডে দেখাবে: হটলাইনে যাচাই করা হয়েছে, সকাল ১১:৩২।', en: 'Shift logged. The household dashboard will show: verified via hotline at 11:32 AM.' } },
      { speaker: 'ivr', text: { bn: 'ধন্যবাদ। আপনার কাজ নিশ্চিত হয়েছে।', en: 'Thank you. Your work is confirmed.' } },
    ],
    outcome: { bn: 'কাজ নিশ্চিত: সবুজ। টাকা পাওয়া ও নিরাপত্তা দুটোই ঠিক।', en: 'Work confirmed: green. Payment and safety both fine.' },
  },
  {
    id: 'problem',
    title: { bn: 'সমস্যার কল: মানুষের কাছে হস্তান্তর', en: 'Problem call: handed to a person' },
    lines: [
      { speaker: 'ivr', text: { bn: 'আজকের কাজ শেষ হয়ে থাকলে ১ চাপুন। কোনো সমস্যা থাকলে ২ চাপুন। অথবা বিপ শোনার পর কথা বলুন।', en: 'If today’s work is finished, press 1. If there is a problem, press 2. Or speak after the beep.' } },
      { speaker: 'worker', key: '2', text: { bn: '২ চাপলেন: সমস্যা আছে', en: 'Pressed 2: there is a problem' } },
      { speaker: 'ivr', text: { bn: 'আপনি কি আজ পুরো টাকা পেয়েছেন? নিজেকে কি নিরাপদ মনে হয়েছে? বিপ শোনার পর নিজের ভাষায় বলুন।', en: 'Were you paid, and did you feel safe? Please tell us in your own words after the beep.' } },
      {
        speaker: 'worker',
        text: { bn: 'আজ দুই ঘণ্টা বেশি কাজ করেছি, বাড়তি টাকা দেয়নি', en: 'I worked two extra hours today and was not paid extra' },
        sentiment: {
          label: { bn: 'কণ্ঠে চাপ ও হতাশা ধরা পড়েছে', en: 'Stress and frustration detected in the voice' },
          distress: 'medium',
          topics: [{ bn: 'বাড়তি কাজ, বাড়তি টাকা নেই', en: 'Extra unpaid work' }, { bn: 'মজুরি নিয়ে বিরোধ', en: 'Payment dispute' }],
        },
      },
      { speaker: 'system', text: { bn: 'এআই চিহ্নিত করেছে: মজুরি বিরোধ, মাঝারি দুশ্চিন্তা। সিদ্ধান্ত নেবেন মানুষ।', en: 'AI flagged: payment dispute, medium distress. A person decides.' } },
      { speaker: 'ivr', text: { bn: 'আপনার কথা শুনেছি। একজন সহায়তাকর্মীর কাছে কল পাঠাচ্ছি। একটু অপেক্ষা করুন।', en: 'We heard you. Connecting you to a support person. Please hold.' } },
      { speaker: 'agent', text: { bn: 'আমি শিরিন (সাপোর্ট)। আপনার কথা শুনেছি, রেহানা আপা। আজ কত ঘণ্টা বেশি কাজ হয়েছে, একটু বলবেন? আমি পরিবারের সঙ্গে কথা বলে আজই জানাব।', en: 'I am Shirin (support). I heard you, Rehana. Can you tell me how many extra hours you worked? I will speak with the household and update you today.' } },
    ],
    outcome: { bn: 'কেস খোলা হয়েছে এবং শিরিন (সাপোর্ট)-এর কাছে গেছে। শিফট হলুদ চিহ্নিত।', en: 'A case was opened and assigned to Shirin (support). Shift marked yellow.' },
  },
  {
    id: 'checkin',
    title: { bn: 'মিসড কল দিয়ে চেক-ইন', en: 'Check-in by missed call' },
    lines: [
      { speaker: 'worker', text: { bn: 'বাসায় পৌঁছে হটলাইনে একটি মিসড কল দিলেন', en: 'Arrived and gave a missed call to the hotline' } },
      { speaker: 'system', text: { bn: 'নম্বর মিলেছে। চুক্তির ঠিকানায় চেক-ইন, সকাল ৮:১০। অবস্থান শুধু চেক-ইনের সময়, সম্মতিতে।', en: 'Number matched. Checked in at the contract address, 8:10 AM. Location only at check-in, with consent.' } },
      { speaker: 'ivr', text: { bn: 'আপনার চেক-ইন হয়েছে। কাজ শেষে আবার কল দিন।', en: 'You are checked in. Call again when the work ends.' } },
    ],
    outcome: { bn: 'চেক-ইন নথিভুক্ত। ইন্টারনেট ছাড়াই।', en: 'Check-in logged, no internet needed.' },
  },
  {
    id: 'sos',
    title: { bn: 'জরুরি: ৯ চাপুন', en: 'Emergency: press 9' },
    lines: [
      { speaker: 'worker', key: '9', text: { bn: '৯ চাপলেন: জরুরি সাহায্য', en: 'Pressed 9: emergency help' } },
      { speaker: 'system', text: { bn: 'এসওএস পাঠানো হয়েছে। সাপোর্ট ও জরুরি যোগাযোগকে এখনই জানানো হয়েছে।', en: 'SOS sent. Support and the emergency contact were alerted immediately.' } },
      { speaker: 'agent', text: { bn: 'আমি শিরিন (সাপোর্ট)। আপনি কি নিরাপদ আছেন? কোথায় আছেন বলুন।', en: 'I am Shirin (support). Are you safe? Tell me where you are.' } },
    ],
    outcome: { bn: 'এসওএস তুলে সাপোর্টকর্মী কথা বলছেন। অ্যাডমিন ড্যাশবোর্ডে সতর্কতা।', en: 'SOS raised and a support person is on the line. Alert on the admin dashboard.' },
  },
]

const LOGS: HotlineLog[] = [
  { time: '07:58', worker: { bn: 'রেহানা আক্তার', en: 'Rehana Akter' }, key: 'missed', handoff: false, outcome: { bn: 'মিসড কলে চেক-ইন', en: 'Checked in by missed call' } },
  { time: '08:41', worker: { bn: 'নাসিমা খাতুন', en: 'Nasima Khatun' }, key: '1', handoff: false, outcome: { bn: 'কাজ নিশ্চিত: সবুজ', en: 'Work confirmed: green' } },
  { time: '09:15', worker: { bn: 'সালমা পারভীন', en: 'Salma Parvin' }, key: '2', transcript: { bn: 'আজ বাড়ির লোক বাসায় ছিল না, ঢুকতে পারিনি', en: 'Nobody was home today and I could not get in' }, sentiment: 'calm', handoff: true, outcome: { bn: 'সাপোর্টকর্মী পরিবারকে ফোন করেছেন, শিফট পুনর্নির্ধারণ', en: 'Support called the household; shift rescheduled' } },
  { time: '10:02', worker: { bn: 'রোকেয়া খানম', en: 'Rokeya Khanam' }, key: '1', handoff: false, outcome: { bn: 'কাজ নিশ্চিত: সবুজ', en: 'Work confirmed: green' } },
  { time: '10:47', worker: { bn: 'আব্দুল করিম', en: 'Abdul Karim' }, key: 'voice', transcript: { bn: 'টাকা এখনো পাইনি, দুই দিন হয়ে গেছে', en: 'I have not been paid yet, it has been two days' }, sentiment: 'distress', handoff: true, outcome: { bn: 'মজুরি বিরোধের কেস খোলা, শিরিন (সাপোর্ট)-কে দেওয়া হয়েছে', en: 'Payment case opened and assigned to Shirin (support)' } },
  { time: '11:32', worker: { bn: 'রেহানা আক্তার', en: 'Rehana Akter' }, key: '1', handoff: false, outcome: { bn: 'কাজ নিশ্চিত: সবুজ, পরিবারের ড্যাশবোর্ডে যাচাই', en: 'Work confirmed: green, shown on the household dashboard' } },
  { time: '12:20', worker: { bn: 'জাহানারা বেগম', en: 'Jahanara Begum' }, key: '9', transcript: { bn: 'ভয় পাচ্ছি, একজন অচেনা লোক ঘরে এসেছে', en: 'I am scared, a stranger came into the house' }, sentiment: 'distress', handoff: true, outcome: { bn: 'এসওএস: সাপোর্ট ও জরুরি যোগাযোগকে জানানো হয়েছে', en: 'SOS: support and emergency contact alerted' } },
  { time: '12:55', worker: { bn: 'মিজানুর রহমান', en: 'Mizanur Rahman' }, key: '1', handoff: false, outcome: { bn: 'কাজ নিশ্চিত: সবুজ', en: 'Work confirmed: green' } },
]

export function getIvrScenarios(): IvrScenario[] {
  return SCENARIOS
}
export function getHotlineLogs(): HotlineLog[] {
  return LOGS
}
