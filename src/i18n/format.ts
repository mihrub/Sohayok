import type { Lang } from './types'

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function toBanglaDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)])
}

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export function formatNumber(n: number, lang: Lang): string {
  const s = nf.format(Math.round(n))
  return lang === 'bn' ? toBanglaDigits(s) : s
}

export function formatTaka(n: number, lang: Lang): string {
  return lang === 'bn' ? `৳${formatNumber(n, 'bn')}` : `Tk ${formatNumber(n, 'en')}`
}

/** Takes a fraction: 0.84 -> 84% */
export function formatPercent(n: number, lang: Lang): string {
  return `${formatNumber(n * 100, lang)}%`
}
