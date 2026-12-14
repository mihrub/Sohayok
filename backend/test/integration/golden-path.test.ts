import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { dhakaInstant } from '../../src/common/time.js'
import { BOOKING, household as newHousehold, liveContract as live, signContract, startApp, verifiedWorker, type Client, type TestApp } from '../helpers.js'

const household = () => newHousehold(t)
const liveContract = () => live(t)
const sign = (c: Client & { phone: string }, key: string) => signContract(t, c, key)

let t: TestApp
beforeAll(async () => {
  t = await startApp()
})
afterAll(async () => {
  await t.close()
})
beforeEach(async () => {
  await t.reset()
  // Sunday 13 December 2026, 10:00 in Dhaka.
  t.clock.setNow(dhakaInstant('2026-12-13', '10:00'))
})

describe('booking to salary: the demo story, end to end', () => {
  it('books with a fair wage, shortlists, signs, pays, works, confirms and pays the salary', async () => {
    const worker = await verifiedWorker(t)
    const h = await household()

    // 1. Booking: the fair-wage band is computed on the server.
    const booking = await h.post('/bookings', BOOKING).expect(201)
    expect(booking.body.fairWage.salary).toEqual({ low: 7500, mid: 8300, high: 9200 })
    expect(booking.body.fairWage.floor).toBe(6240)

    // 2. AI shortlist with reasons.
    const matches = await h.get(`/bookings/${booking.body.id}/matches`).expect(200)
    expect(matches.body[0].worker.id).toBe(worker.workerId)
    expect(matches.body[0].reasons.length).toBeGreaterThan(0)
    expect(matches.body[0].worker).not.toHaveProperty('phone')
    // No phone numbers, NID numbers, emergency contacts or payout accounts reach a household.
    const shown = JSON.stringify(matches.body)
    expect(shown).not.toMatch(/emergency|payout|account/i)
    expect(shown).not.toMatch(/\d{10,17}/)
    expect(matches.body[0].worker.age).toBeNull()

    // 3. Contract draft at the fair middle; never below the floor.
    const draft = await h.post(`/bookings/${booking.body.id}/contracts`, { workerId: worker.workerId }).expect(201)
    const key = draft.body.key as string
    expect(draft.body).toMatchObject({ status: 'draft', wage: 8300, hours: { start: '08:00', end: '12:00' } })
    expect(draft.body.id).toMatch(/^SH-2026-\d{4}$/)
    expect((await h.patch(`/contracts/${key}`, { wage: 6000 })).body.error.code).toBe('below_floor')
    await h.patch(`/contracts/${key}`, { wage: 8500 }).expect(200)

    // The worker cannot see the offer until the household signs it.
    expect((await worker.get(`/contracts/${key}`)).status).toBe(404)
    const hs = await sign(h, key)
    expect(hs.body.status).toBe('signed')
    expect((await h.patch(`/contracts/${key}`, { wage: 9000 })).status).toBe(409)
    const offers = await worker.get('/worker/offers').expect(200)
    expect(offers.body.map((o: { key: string }) => o.key)).toEqual([key])

    // 4. The worker signs with a code sent to her own phone.
    const wrong = await worker.post(`/contracts/${key}/accept`, { code: '000000' })
    expect(wrong.status).toBe(400)
    const ws = await sign(worker, key)
    expect(ws.body.status).toBe('signed')
    expect(ws.body.acceptance.worker).toBeTruthy()

    // 5. The quarterly subscription: amount set by the server, idempotent by key.
    expect((await h.post(`/contracts/${key}/checkout`, { method: 'bkash' })).status).toBe(400)
    const p1 = await h.post(`/contracts/${key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', 'golden-path-sub-0001').expect(200)
    const p2 = await h.post(`/contracts/${key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', 'golden-path-sub-0001').expect(200)
    expect(p1.body.payment).toMatchObject({ amount: 1800, currency: 'BDT', status: 'initiated' })
    expect(p2.body.payment.id).toBe(p1.body.payment.id)
    const paid = await h.post(`/payments/${p1.body.payment.id}/sandbox`, { outcome: 'succeeded' }).expect(200)
    expect(paid.body.status).toBe('succeeded')
    const live = await h.get(`/contracts/${key}`).expect(200)
    expect(live.body.status).toBe('active')
    expect(live.body.subscription.status).toBe('active')

    // Shifts are scheduled from tomorrow, never on Friday.
    const shifts = await t.prisma.shift.findMany({ where: { contractId: key }, orderBy: { date: 'asc' } })
    expect(shifts[0].date.toISOString().slice(0, 10)).toBe('2026-12-14')
    expect(shifts.every((s) => s.date.getUTCDay() !== 5)).toBe(true)

    // 6. Next morning: the door code from the household's screen checks her in.
    t.clock.setNow(dhakaInstant('2026-12-14', '07:58'))
    const att = await h.get('/household/attendance').expect(200)
    expect(att.body.door.code).toMatch(/^\d{4}$/)
    const today = await worker.get('/worker/today').expect(200)
    const shiftId = today.body.shifts[0].id as string
    const badCode = att.body.door.code === '0000' ? '1111' : '0000'
    expect((await worker.post(`/shifts/${shiftId}/check-in`, { method: 'otp', code: badCode })).status).toBe(400)
    const inn = await worker.post(`/shifts/${shiftId}/check-in`, { method: 'otp', code: att.body.door.code }).expect(200)
    expect(inn.body.checkIn).toBeTruthy()

    // 7. Check-out with the household's QR, then she confirms the day.
    t.clock.setNow(dhakaInstant('2026-12-14', '12:04'))
    const out = await worker.post(`/shifts/${shiftId}/check-out`, { method: 'qr', token: att.body.door.token }).expect(200)
    expect(out.body.alerts).toEqual([])
    await worker.post(`/shifts/${shiftId}/confirm`, { result: 'green', paid: true, safe: true }).expect(200)
    const week = await h.get('/household/attendance').expect(200)
    expect(week.body.salary.confirmedDays).toBe(1)

    // 8. Salary: 100% to the worker, once a month.
    const s1 = await h.post(`/contracts/${key}/salary`, { method: 'nagad' }).set('Idempotency-Key', 'golden-path-sal-0001').expect(200)
    expect(s1.body.amount).toBe(8500)
    await h.post(`/payments/${s1.body.id}/sandbox`, { outcome: 'succeeded' }).expect(200)
    expect((await h.post(`/contracts/${key}/salary`, { method: 'nagad' }).set('Idempotency-Key', 'golden-path-sal-0002')).status).toBe(409)
    const wallet = await worker.get('/worker/wallet').expect(200)
    expect(wallet.body.balance).toBe(8500)
    expect(JSON.stringify(wallet.body.payslips)).toContain('8500')
    // The household sees the same slip, without where the worker's pay lands.
    const paidMonth = await h.get('/household/attendance').expect(200)
    expect(paidMonth.body.salary).toMatchObject({ paid: true, wage: 8500 })
    expect(paidMonth.body.salary.slips[0]).toMatchObject({ gross: 8500, deductions: 0, net: 8500, confirmedDays: 1 })
    expect(JSON.stringify(paidMonth.body.salary.slips)).not.toMatch(/bkash|nagad|channel|account/i)

    // 9. A review, checked for anomalies before it is published.
    const review = await h.post(`/contracts/${key}/reviews`, { rating: 5, text: 'Very careful and always on time' }).expect(201)
    expect(review.body.status).toBe('published')
    expect((await h.post(`/contracts/${key}/reviews`, { rating: 5, text: 'Again!' })).status).toBe(409)
    const score = await worker.get('/worker/score').expect(200)
    expect(score.body.after).toBeGreaterThan(0)
    // The course the score screen points her to is one she has not done yet.
    const lessons = (await worker.get('/worker/training').expect(200)).body as { id: string; completed: boolean }[]
    expect(lessons.find((l) => l.id === score.body.suggestion)).toMatchObject({ completed: false })
  })

  it('keeps every party to their own records (no IDOR)', async () => {
    const { worker, h, key } = await liveContract()
    const otherHousehold = await household()
    const otherWorker = await verifiedWorker(t)

    expect((await otherHousehold.get(`/contracts/${key}`)).status).toBe(404)
    expect((await otherHousehold.post(`/contracts/${key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', 'idor-test-key-0001')).status).toBe(404)
    expect((await otherHousehold.post(`/contracts/${key}/reviews`, { rating: 1, text: 'Terrible person' })).status).toBe(404)
    expect((await otherWorker.get(`/contracts/${key}`)).status).toBe(404)
    expect((await otherWorker.post(`/contracts/${key}/otp`)).status).toBe(404)

    t.clock.setNow(dhakaInstant('2026-12-14', '08:00'))
    const shiftId = (await worker.get('/worker/today').expect(200)).body.shifts[0].id as string
    expect((await otherWorker.post(`/shifts/${shiftId}/check-in`, { method: 'otp', code: '1234' })).status).toBe(404)
    expect((await otherHousehold.post(`/shifts/${shiftId}/rating`, { rating: 1 })).status).toBe(404)
    expect((await otherHousehold.get('/household/attendance')).body.contract).toBeNull()

    // Role walls: a worker cannot use household routes and the reverse.
    expect((await worker.get('/household/attendance')).status).toBe(403)
    expect((await h.get('/worker/today')).status).toBe(403)
    expect((await h.post('/sos', {})).status).toBe(403)
  })

  it('refuses a payment key used by another household', async () => {
    const { h, key } = await liveContract()
    const other = await household()
    const otherBooking = await other.post('/bookings', BOOKING).expect(201)
    const w2 = await verifiedWorker(t)
    const d2 = await other.post(`/bookings/${otherBooking.body.id}/contracts`, { workerId: w2.workerId }).expect(201)
    await sign(other, d2.body.key)
    await sign(w2, d2.body.key)
    const used = await t.prisma.payment.findFirstOrThrow({ where: { contractId: key } })
    const r = await other.post(`/contracts/${d2.body.key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', used.idempotencyKey)
    expect(r.status).toBe(409)
    expect(h).toBeTruthy()
  })

  it('keeps work inside 6 AM to 10 PM and never double-books a worker', async () => {
    const worker = await verifiedWorker(t)
    const h = await household()
    expect((await h.post('/bookings', { ...BOOKING, startTime: '20:00' })).status).toBe(400)
    expect((await h.post('/bookings', { ...BOOKING, startTime: '05:30' })).status).toBe(400)
    expect((await h.post('/bookings', { ...BOOKING, hoursPerDay: 13 })).status).toBe(400)

    const first = await h.post('/bookings', BOOKING).expect(201)
    const d1 = await h.post(`/bookings/${first.body.id}/contracts`, { workerId: worker.workerId }).expect(201)
    await sign(h, d1.body.key)
    await sign(worker, d1.body.key)

    const h2 = await household()
    const clash = await h2.post('/bookings', { ...BOOKING, startTime: '10:00' }).expect(201)
    const r = await h2.post(`/bookings/${clash.body.id}/contracts`, { workerId: worker.workerId })
    expect(r.status).toBe(409)
    expect(r.body.error.code).toBe('worker_busy')
    const shortlist = await h2.get(`/bookings/${clash.body.id}/matches`).expect(200)
    expect(shortlist.body.map((m: { worker: { id: string } }) => m.worker.id)).not.toContain(worker.workerId)
  })

  it('flags overtime when she checks out late, and opens a case for a yellow day', async () => {
    const { worker, h } = await liveContract()
    t.clock.setNow(dhakaInstant('2026-12-14', '08:00'))
    const att = await h.get('/household/attendance').expect(200)
    const shiftId = (await worker.get('/worker/today')).body.shifts[0].id as string
    await worker.post(`/shifts/${shiftId}/check-in`, { method: 'otp', code: att.body.door.code }).expect(200)
    t.clock.setNow(dhakaInstant('2026-12-14', '14:10'))
    const out = await worker.post(`/shifts/${shiftId}/check-out`, { method: 'otp', code: att.body.door.code }).expect(200)
    expect(out.body.alerts).toContain('overtime')
    expect(out.body.overtimeAlert).toBe(true)
    const confirm = await worker.post(`/shifts/${shiftId}/confirm`, { result: 'yellow', paid: false, safe: true, note: 'I worked two extra hours and was not paid extra' }).expect(200)
    expect(JSON.stringify(confirm.body)).toMatch(/C-\d{4}/)
    const cases = await worker.get('/support/cases').expect(200)
    expect(cases.body[0]).toMatchObject({ status: 'open' })
  })
})
