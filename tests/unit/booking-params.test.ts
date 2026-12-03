import { describe, expect, it } from 'vitest'
import { DEMO_BOOKING } from '@/data'
import { bookingFromParams, bookingToParams, parseStoredBooking } from '@/components/features/booking/booking'

const params = (s: string) => new URLSearchParams(s)

describe('bookingFromParams', () => {
  it('returns the demo booking when there are no params', () => {
    expect(bookingFromParams(params(''))).toEqual(DEMO_BOOKING)
  })

  it('reads every valid param from the landing calculator', () => {
    const b = bookingFromParams(params('area=gulshan&flat=3bhk&tasks=cooking,laundry&hours=6&service=daily-cook'))
    expect(b).toMatchObject({ area: 'gulshan', flat: '3bhk', tasks: ['laundry', 'cooking'], hoursPerDay: 6, service: 'daily-cook' })
  })

  it('falls back to the demo values for invalid params, one by one', () => {
    const b = bookingFromParams(params('area=nowhere&flat=9bhk&tasks=juggling&hours=99&service=astronaut'))
    expect(b).toEqual(DEMO_BOOKING)
    expect(bookingFromParams(params('hours=abc')).hoursPerDay).toBe(DEMO_BOOKING.hoursPerDay)
    expect(bookingFromParams(params('hours=0')).hoursPerDay).toBe(DEMO_BOOKING.hoursPerDay)
  })

  it('gives a service card its own tasks and schedule when no tasks are passed', () => {
    expect(bookingFromParams(params('service=daily-cook')).tasks).toEqual(['cooking'])
    expect(bookingFromParams(params('service=japa')).tasks).toEqual(['baby-care'])
    expect(bookingFromParams(params('service=instant')).schedule).toBe('instant')
  })

  it('round-trips through bookingToParams', () => {
    const b = { ...DEMO_BOOKING, area: 'mirpur' as const, tasks: ['dishes' as const], hoursPerDay: 3 }
    expect(bookingFromParams(params(bookingToParams(b)))).toMatchObject({ area: 'mirpur', tasks: ['dishes'], hoursPerDay: 3 })
  })
})

describe('parseStoredBooking', () => {
  it('falls back to the demo booking for missing or broken storage', () => {
    expect(parseStoredBooking(null)).toEqual(DEMO_BOOKING)
    expect(parseStoredBooking('{not json')).toEqual(DEMO_BOOKING)
    expect(parseStoredBooking('{"area":"mars"}')).toEqual(DEMO_BOOKING)
  })

  it('keeps every valid stored field', () => {
    const stored = JSON.stringify({ ...DEMO_BOOKING, area: 'uttara', genderPreference: 'any', specialNeeds: { bn: 'হাঁটতে সাহায্য', en: 'Help walking' } })
    expect(parseStoredBooking(stored)).toMatchObject({ area: 'uttara', genderPreference: 'any', specialNeeds: { en: 'Help walking' } })
  })
})
