export type Localized = { bn: string; en: string }
export const L = (bn: string, en: string): Localized => ({ bn, en })

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
export function bnDigits(s: string | number): string {
  return String(s).replace(/\d/g, (d) => BN_DIGITS[Number(d)])
}

/** Lakh grouping (12,34,567) for Bangla, western grouping for English. */
export function taka(n: number): Localized {
  const s = Math.round(n).toString()
  const last3 = s.slice(-3)
  const rest = s.slice(0, -3)
  const lakh = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3
  return { bn: `৳${bnDigits(lakh)}`, en: `Tk ${Number(s).toLocaleString('en-US')}` }
}

const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** '2026-12-28' -> { bn: '২৮ ডিসেম্বর', en: '28 December' }. */
export function dayMonth(iso: string): Localized {
  const [, m, d] = iso.split('-').map(Number)
  return { bn: `${bnDigits(d)} ${BN_MONTHS[m - 1]}`, en: `${d} ${EN_MONTHS[m - 1]}` }
}

/** '2026-11' -> { bn: 'নভেম্বর ২০২৬', en: 'November 2026' }. */
export function monthLabel(month: string): Localized {
  const [y, m] = month.split('-').map(Number)
  return { bn: `${BN_MONTHS[m - 1]} ${bnDigits(y)}`, en: `${EN_MONTHS[m - 1]} ${y}` }
}
