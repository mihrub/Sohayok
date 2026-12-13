import type { Lang } from './types'

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function toBanglaDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)])
}

/** Digits typed on a Bangla keyboard, as ASCII digits. */
export function toAsciiDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
}

const nfEn = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const nfBn = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

export function formatNumber(n: number, lang: Lang): string {
  const r = Math.round(n)
  return lang === 'bn' ? toBanglaDigits(nfBn.format(r)) : nfEn.format(r)
}

export function formatTaka(n: number, lang: Lang): string {
  // A no-break space keeps "Tk" on the same line as its amount.
  return lang === 'bn' ? `৳${formatNumber(n, 'bn')}` : `Tk\u00a0${formatNumber(n, 'en')}`
}

/** Takes a fraction: 0.84 -> 84% */
export function formatPercent(n: number, lang: Lang): string {
  return `${formatNumber(n * 100, lang)}%`
}
