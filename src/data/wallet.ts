// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.
import { toBanglaDigits } from '@/i18n/format'
import { listWorkers } from './workers'
import type { Wallet } from '@/types/domain'

const MONTHS = [
  { month: '2026-11', bn: 'নভেম্বর ২০২৬', en: 'November 2026' },
  { month: '2026-10', bn: 'অক্টোবর ২০২৬', en: 'October 2026' },
  { month: '2026-09', bn: 'সেপ্টেম্বর ২০২৬', en: 'September 2026' },
]

export function getWallet(workerId: string): Wallet {
  const w = listWorkers().find((x) => x.id === workerId)
  if (!w) throw new Error(`Unknown worker: ${workerId}`)
  const gross = w.monthlyRate
  const taka = (n: number) => n.toLocaleString('en-US')
  return {
    balance: gross,
    savings: Math.round((gross * 0.5) / 100) * 100,
    payouts: [
      { date: '2026-12-01', amount: gross, channel: 'bkash', status: 'paid' },
      { date: '2026-11-01', amount: gross, channel: 'bkash', status: 'paid' },
      { date: '2026-10-01', amount: gross, channel: 'nagad', status: 'paid' },
      { date: '2026-09-01', amount: gross, channel: 'dbbl', status: 'paid' },
    ],
    payslips: MONTHS.map((m) => ({
      month: m.month,
      gross,
      deductions: 0,
      net: gross,
      voiceReceipt: {
        bn: `${m.bn}: আপনি পুরো মজুরি ${toBanglaDigits(taka(gross))} টাকা পেয়েছেন। কোনো টাকা কাটা হয়নি।`,
        en: `${m.en}: you received your full wage of ${taka(gross)} taka. Nothing was deducted.`,
      },
    })),
    advance: { eligible: true, limit: 3000 },
    loan: { eligible: true, limit: 10000, interest: 0 },
  }
}
