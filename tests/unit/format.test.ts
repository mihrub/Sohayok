import { describe, expect, it } from 'vitest'
import { formatNumber, formatPercent, formatTaka, toBanglaDigits } from '@/i18n/format'

describe('i18n format', () => {
  it('maps digits to Bangla', () => {
    expect(toBanglaDigits('2499')).toBe('২৪৯৯')
  })
  it('formats taka', () => {
    expect(formatTaka(2499, 'bn')).toBe('৳২,৪৯৯')
    expect(formatTaka(2499, 'en')).toBe('Tk\u00a02,499')
  })
  it('formats numbers', () => {
    expect(formatNumber(1250000, 'en')).toBe('1,250,000')
    expect(formatNumber(1250000, 'bn')).toBe('১২,৫০,০০০')
  })
  it('formats percent from a fraction', () => {
    expect(formatPercent(0.84, 'bn')).toBe('৮৪%')
    expect(formatPercent(0.84, 'en')).toBe('84%')
  })
})
