import { describe, expect, it } from 'vitest'
import { lateMinutes, shiftAnomalies } from '../../src/ai/attendance.js'
import { detectIntent } from '../../src/ai/chatbot.js'
import { classify } from '../../src/ai/distress.js'
import { inspectImage, sniffImage } from '../../src/ai/image.js'
import { checkReview } from '../../src/ai/review-anomaly.js'
import { decide, isValidNid, normalizeNid, registryCheck, type VerificationFacts } from '../../src/ai/verification.js'
import { dhakaInstant } from '../../src/common/time.js'
import { png } from '../helpers.js'

describe('distress and topic detection (hotline, chat, voice notes)', () => {
  it('finds unpaid wages and overtime in English and Bangla', () => {
    const en = classify('I worked extra hours and was not paid')
    expect(en.topics).toEqual(expect.arrayContaining(['overtime', 'unpaid']))
    expect(en.handoff).toBe(true)
    const bn = classify('দুই মাস বেতন পাইনি, বাড়তি কাজ করাচ্ছে')
    expect(bn.topics).toEqual(expect.arrayContaining(['unpaid', 'overtime']))
    expect(bn.distress).not.toBe('low')
  })

  it('treats danger as high distress and sends it to a person', () => {
    for (const text of ['I am scared, a stranger came into the house', 'আমাকে মারছে', 'He harassed me']) {
      const r = classify(text)
      expect(r.distress, text).toBe('high')
      expect(r.handoff).toBe(true)
    }
  })

  it('reads praise as positive and negated praise as not positive', () => {
    const good = classify('Very kind, careful and always on time')
    expect(good.distress).toBe('low')
    expect(good.polarity).toBeGreaterThan(0.5)
    expect(good.handoff).toBe(false)
    expect(classify('not good').polarity).toBeLessThanOrEqual(0)
    expect(classify('ভালো না').polarity).toBeLessThanOrEqual(0)
  })

  it('is bounded on long input', () => {
    const r = classify('paid '.repeat(10_000))
    expect(r.polarity).toBeGreaterThanOrEqual(-1)
    expect(r.polarity).toBeLessThanOrEqual(1)
  })

  it('routes chat intents', () => {
    expect(detectIntent('how do I book a helper').intent).toBe('booking')
    expect(detectIntent('I want to talk to a person').intent).toBe('human')
  })
})

const clean: VerificationFacts = {
  ocr: [
    { field: 'name', value: 'Rehana Akter', confidence: 0.97 },
    { field: 'nid', value: '1997482106', confidence: 0.98 },
    { field: 'dob', value: '1997-03-14', confidence: 0.96 },
    { field: 'father', value: 'Abdul Jabbar', confidence: 0.95 },
  ],
  faceMatch: 0.93,
  liveness: true,
  tamper: 'clear',
  registry: 'match',
  age: 29,
  duplicate: false,
}

describe('ID verification decisions', () => {
  it('auto-approves only a clean case', () => {
    expect(decide(clean)).toEqual({ status: 'auto_approved', flags: [] })
  })

  it('blocks anyone under 18 for a person to review (SDG 8.7)', () => {
    const d = decide({ ...clean, age: 17 })
    expect(d.status).toBe('blocked_review')
    expect(d.flags.length).toBeGreaterThan(0)
  })

  it('sends every doubtful signal to a person', () => {
    const cases: Partial<VerificationFacts>[] = [
      { faceMatch: 0.79 },
      { liveness: false },
      { tamper: 'suspicious' },
      { duplicate: true },
      { registry: 'mismatch' },
      { ocr: clean.ocr.map((o) => (o.field === 'nid' ? { ...o, confidence: 0.71 } : o)) },
    ]
    for (const c of cases) expect(decide({ ...clean, ...c }).status, JSON.stringify(c)).toBe('needs_review')
  })

  it('checks NID shape and the offline registry rule', () => {
    expect(normalizeNid('১৯৯৭ ৪৮২-১০৬')).toBe('1997482106')
    expect(isValidNid('1997482106')).toBe(true)
    expect(isValidNid('1997482106123')).toBe(true)
    expect(isValidNid('19974821061234567')).toBe(true)
    expect(isValidNid('199748210')).toBe(false)
    expect(registryCheck('19974821061234567', '1997-03-14')).toBe('match')
    expect(registryCheck('19984821061234567', '1997-03-14')).toBe('mismatch')
  })
})

describe('upload inspection by bytes', () => {
  it('recognises PNG, JPEG and WebP by their magic bytes', () => {
    expect(sniffImage(png(10, 10))).toBe('png')
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg')
    expect(sniffImage(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1'))).toBe('webp')
  })

  it('refuses other files whatever they are called', () => {
    expect(inspectImage(Buffer.from('%PDF-1.7\n'))).toBeNull()
    expect(inspectImage(Buffer.from('<html><script>alert(1)</script>'))).toBeNull()
    expect(inspectImage(Buffer.from('GIF89a'))).toBeNull()
    expect(inspectImage(Buffer.alloc(0))).toBeNull()
  })

  it('reads the real size and spots editing apps', () => {
    expect(inspectImage(png(1200, 800))).toEqual({ kind: 'png', width: 1200, height: 800, editedWith: null })
    expect(inspectImage(png(50, 50, 2, 'Adobe Photoshop 25.0'))?.editedWith).toBe('photoshop')
    // A baseline JPEG header: SOI, then SOF0 with height 600 and width 900.
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x58, 0x03, 0x84, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xff, 0xd9])
    expect(inspectImage(jpeg)).toMatchObject({ kind: 'jpeg', width: 900, height: 600 })
  })

  it('refuses absurd dimensions', () => {
    const p = png(10, 10)
    p.writeUInt32BE(50_000, 16)
    expect(inspectImage(p)).toBeNull()
  })
})

describe('attendance anomalies', () => {
  const day = '2026-12-13'
  const at = (t: string) => dhakaInstant(day, t)
  const base = { date: day, start: '14:00', end: '18:00', checkInAt: at('14:02') }

  it('flags overtime past the 20-minute grace, not within it', () => {
    expect(shiftAnomalies({ ...base, checkOutAt: at('18:15') }, at('19:00'))).toEqual([])
    expect(shiftAnomalies({ ...base, checkOutAt: at('20:05') }, at('21:00')).map((a) => a.kind)).toEqual(['overtime'])
  })

  it('flags a missing check-out after the grace period', () => {
    expect(shiftAnomalies({ ...base, checkOutAt: null }, at('18:10'))).toEqual([])
    expect(shiftAnomalies({ ...base, checkOutAt: null }, at('18:40')).map((a) => a.kind)).toEqual(['overtime'])
  })

  it('flags work after 10 PM as high severity', () => {
    const r = shiftAnomalies({ ...base, start: '18:00', end: '22:00', checkInAt: at('18:00'), checkOutAt: at('22:30') }, at('23:00'))
    expect(r.find((a) => a.kind === 'late_night')?.severity).toBe('high')
  })

  it('flags a very short shift and measures lateness', () => {
    expect(shiftAnomalies({ ...base, checkOutAt: at('15:00') }, at('19:00')).map((a) => a.kind)).toContain('short_shift')
    expect(lateMinutes({ date: day, start: '14:00', checkInAt: at('14:17') })).toBe(17)
    expect(lateMinutes({ date: day, start: '14:00', checkInAt: at('13:55') })).toBe(-5)
    expect(lateMinutes({ date: day, start: '14:00', checkInAt: null })).toBeNull()
  })
})

describe('review anomaly checks', () => {
  const fair = { rating: 5, text: 'Very careful and kind', workerMean: 4.8, workerRatingCount: 20, shiftsConfirmed: 30, shiftsOnTimeRate: 0.95, householdLowRatings24h: 0 }

  it('publishes an ordinary review', () => {
    expect(checkReview(fair).flagged).toBe(false)
  })

  it('holds a one-star review that contradicts a strong record', () => {
    expect(checkReview({ ...fair, rating: 1, text: 'Not good at all' }).flagged).toBe(true)
  })

  it('holds rating bursts, reviews with no work behind them, and contact details', () => {
    expect(checkReview({ ...fair, rating: 1, workerMean: null, workerRatingCount: 0, householdLowRatings24h: 2 }).flagged).toBe(true)
    expect(checkReview({ ...fair, shiftsConfirmed: 0 }).flagged).toBe(true)
    expect(checkReview({ ...fair, text: 'Call me on 01711000000' }).flagged).toBe(true)
    expect(checkReview({ ...fair, text: 'see www.example.com' }).flagged).toBe(true)
  })
})
