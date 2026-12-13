import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { dhakaInstant } from '../../src/common/time.js'
import { liveContract, SECRETS, signed, signedContract, startApp, type TestApp } from '../helpers.js'

let t: TestApp
beforeAll(async () => {
  t = await startApp()
})
afterAll(async () => {
  await t.close()
})
beforeEach(async () => {
  await t.reset()
  t.clock.setNow(dhakaInstant('2026-12-13', '10:00'))
})

type HookOpts = { secret?: string; at?: number; tamper?: (raw: string) => string; signature?: string | null }

/** A provider callback: no session, no browser headers, only the HMAC signature. */
function hook(path: string, body: object, opts: HookOpts = {}) {
  const secret = opts.secret ?? (path.includes('ivr') ? SECRETS.IVR_WEBHOOK_SECRET : SECRETS.PAYMENT_WEBHOOK_SECRET)
  const { raw, signature } = signed(secret, body, opts.at ?? t.clock.now().getTime())
  const r = request(t.server).post(`/api${path}`).set('Content-Type', 'application/json')
  if (opts.signature !== null) r.set('x-shohayok-signature', opts.signature ?? signature)
  return r.send(opts.tamper ? opts.tamper(raw) : raw)
}

async function openPayment() {
  const s = await signedContract(t)
  const pay = await s.h.post(`/contracts/${s.key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', 'webhook-test-key-0001').expect(200)
  const row = await t.prisma.payment.findUniqueOrThrow({ where: { id: pay.body.payment.id } })
  return { ...s, payment: row }
}

describe('payment gateway callback', () => {
  it('refuses a callback without a valid, fresh signature', async () => {
    const { payment, key } = await openPayment()
    const body = { providerRef: payment.providerRef, status: 'succeeded', amount: payment.amount, currency: 'BDT' }
    expect((await hook('/webhooks/payments', body, { signature: null })).status).toBe(401)
    expect((await hook('/webhooks/payments', body, { secret: 'not-the-gateway-secret-0123456789abcdef' })).status).toBe(401)
    expect((await hook('/webhooks/payments', body, { at: t.clock.now().getTime() - 301_000 })).status).toBe(401)
    expect((await hook('/webhooks/payments', body, { tamper: (raw) => raw.replace(`"amount":${payment.amount}`, `"amount":${payment.amount + 1}`) })).status).toBe(401)
    expect((await hook('/webhooks/payments', body, { signature: 't=abc,v1=zz' })).status).toBe(401)
    const still = await t.prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })
    expect(still.status).toBe('initiated')
    expect((await t.prisma.contract.findUniqueOrThrow({ where: { id: key } })).status).toBe('signed')
  })

  it('refuses a different amount, and keeps the audit record of it', async () => {
    const { payment } = await openPayment()
    const r = await hook('/webhooks/payments', { providerRef: payment.providerRef, status: 'succeeded', amount: 1, currency: 'BDT' })
    expect(r.status).toBe(409)
    expect(r.body.error.code).toBe('amount_mismatch')
    expect((await t.prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('initiated')
    const audit = await t.prisma.auditLog.findMany({ where: { action: 'payment.amount_mismatch' } })
    expect(audit).toHaveLength(1)
    expect(audit[0].targetId).toBe(payment.id)
  })

  it('activates the contract once, however many times the gateway retries', async () => {
    const { payment, key } = await openPayment()
    const body = { providerRef: payment.providerRef, status: 'succeeded', amount: payment.amount, currency: 'BDT' }
    const first = await hook('/webhooks/payments', body).expect(200)
    expect(first.body).toEqual({ received: true, status: 'succeeded' })
    const shifts = await t.prisma.shift.count({ where: { contractId: key } })
    expect(shifts).toBeGreaterThan(0)

    // Retries, in parallel and later, and a late "failed" for the same payment.
    const again = await Promise.all([hook('/webhooks/payments', body), hook('/webhooks/payments', body), hook('/webhooks/payments', body)])
    expect(again.map((r) => r.status)).toEqual([200, 200, 200])
    await hook('/webhooks/payments', { ...body, status: 'failed' }).expect(200)
    expect((await t.prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('succeeded')
    expect(await t.prisma.shift.count({ where: { contractId: key } })).toBe(shifts)
    expect(await t.prisma.auditLog.count({ where: { action: 'payment.succeeded' } })).toBe(1)
    expect((await t.prisma.contract.findUniqueOrThrow({ where: { id: key } })).status).toBe('active')
  })

  it('pays a salary into the wallet exactly once', async () => {
    const { h, worker, key } = await liveContract(t)
    const sal = await h.post(`/contracts/${key}/salary`, { method: 'bkash' }).set('Idempotency-Key', 'webhook-salary-0001').expect(200)
    const row = await t.prisma.payment.findUniqueOrThrow({ where: { id: sal.body.id } })
    const body = { providerRef: row.providerRef, status: 'succeeded', amount: row.amount, currency: 'BDT' }
    await Promise.all([hook('/webhooks/payments', body), hook('/webhooks/payments', body)])
    await hook('/webhooks/payments', body).expect(200)
    const w = await worker.get('/worker/wallet').expect(200)
    expect(w.body.balance).toBe(row.amount)
    expect(await t.prisma.payout.count()).toBe(1)
  })

  it('answers an unknown payment reference without detail', async () => {
    const r = await hook('/webhooks/payments', { providerRef: 'sbx_unknown_ref_000', status: 'succeeded', amount: 1800, currency: 'BDT' })
    expect(r.status).toBe(404)
    expect(JSON.stringify(r.body)).not.toContain('sbx_unknown_ref_000')
  })

  it('rejects callbacks that do not match the schema', async () => {
    const r = await hook('/webhooks/payments', { providerRef: 'x', status: 'refunded', amount: 1800, currency: 'BDT' })
    expect(r.status).toBe(400)
    const usd = await hook('/webhooks/payments', { providerRef: 'x', status: 'succeeded', amount: 1800, currency: 'USD' })
    expect(usd.status).toBe(400)
  })
})

describe('telephony (IVR) callback', () => {
  async function onShiftDay() {
    const s = await liveContract(t)
    t.clock.setNow(dhakaInstant('2026-12-14', '07:55'))
    return s
  }

  it('checks in by missed call, once per call id', async () => {
    const { worker } = await onShiftDay()
    const missed = { callId: 'call_000001', from: `+88${worker.phone}`, event: 'missed_call' }
    const r = await hook('/webhooks/ivr', missed).expect(200)
    expect(r.body).toEqual({ received: true, matched: true, result: 'checkin' })
    // The provider retries the same call: nothing more happens (no accidental check-out).
    const retry = await hook('/webhooks/ivr', missed).expect(200)
    expect(retry.body.result).toBe('duplicate')
    const [a, b] = await Promise.all([hook('/webhooks/ivr', missed), hook('/webhooks/ivr', missed)])
    expect([a.body.result, b.body.result]).toEqual(['duplicate', 'duplicate'])
    const shift = (await worker.get('/worker/today').expect(200)).body.shifts[0]
    expect(shift.checkIn.method).toBe('missed-call')
    expect(shift.checkOut).toBeUndefined()
    expect(await t.prisma.hotlineCall.count()).toBe(1)

    // A new call later in the day checks her out; key 1 confirms the day.
    t.clock.setNow(dhakaInstant('2026-12-14', '12:02'))
    await hook('/webhooks/ivr', { ...missed, callId: 'call_000002' }).expect(200)
    const done = await hook('/webhooks/ivr', { callId: 'call_000003', from: worker.phone, event: 'call_completed', keys: ['1'], paid: true, safe: true }).expect(200)
    expect(done.body.result).toBe('confirmed')
    const after = (await worker.get('/worker/today').expect(200)).body.shifts[0]
    expect(after.confirmation).toMatchObject({ channel: 'hotline', result: 'green' })
  })

  it('opens a case for key 2 and raises an SOS for key 9', async () => {
    const { worker } = await onShiftDay()
    const two = await hook('/webhooks/ivr', { callId: 'call_000010', from: worker.phone, event: 'call_completed', keys: ['2'], transcript: 'The employer has not paid me for two months', paid: false }).expect(200)
    expect(two.body.result).toBe('flagged')
    expect(await t.prisma.supportCase.count({ where: { workerId: worker.workerId } })).toBe(1)

    const nine = await hook('/webhooks/ivr', { callId: 'call_000011', from: worker.phone, event: 'call_completed', keys: ['9'] }).expect(200)
    expect(nine.body.result).toBe('sos')
    const alert = await t.prisma.sosAlert.findFirstOrThrow({ where: { workerId: worker.workerId } })
    expect(alert.source).toBe('ivr')
    expect(alert.emergencyContactNotifiedAt).not.toBeNull()
    expect(t.sms.sent.map((m) => m.phone)).toContain('01911000001')
    // The transcript is stored encrypted.
    const call = await t.prisma.hotlineCall.findFirstOrThrow({ where: { providerCallId: 'call_000010' } })
    expect(call.transcript).not.toContain('paid')
  })

  it('takes a problem report at any hour, and answers "no shift" without an error', async () => {
    const { worker } = await onShiftDay()
    // 07:55, before the work starts: the report still becomes a case.
    const early = await hook('/webhooks/ivr', { callId: 'call_000040', from: worker.phone, event: 'call_completed', keys: ['2'], transcript: 'I am scared to go to work today' }).expect(200)
    expect(early.body.result).toBe('flagged')
    const c = await t.prisma.supportCase.findFirstOrThrow({ where: { workerId: worker.workerId } })
    expect(c.source).toBe('ivr')
    // Key 1 with nothing to confirm yet is refused, as an answer (no provider retries).
    const one = await hook('/webhooks/ivr', { callId: 'call_000041', from: worker.phone, event: 'call_completed', keys: ['1'] }).expect(200)
    expect(one.body).toEqual({ received: true, matched: true, result: 'refused', reason: 'too_early' })
    expect(await t.prisma.hotlineCall.count({ where: { providerCallId: 'call_000041' } })).toBe(0)
  })

  it('gives unknown callers the same answer and records nothing', async () => {
    await onShiftDay()
    const r = await hook('/webhooks/ivr', { callId: 'call_000020', from: '01999999999', event: 'missed_call' }).expect(200)
    expect(r.body).toEqual({ received: true, matched: false })
    const junk = await hook('/webhooks/ivr', { callId: 'call_000021', from: 'not-a-number', event: 'missed_call' }).expect(200)
    expect(junk.body).toEqual({ received: true, matched: false })
    expect(await t.prisma.hotlineCall.count()).toBe(0)
  })

  it('refuses unsigned or wrongly signed calls, and the payment secret', async () => {
    const { worker } = await onShiftDay()
    const missed = { callId: 'call_000030', from: worker.phone, event: 'missed_call' }
    expect((await hook('/webhooks/ivr', missed, { signature: null })).status).toBe(401)
    expect((await hook('/webhooks/ivr', missed, { secret: SECRETS.PAYMENT_WEBHOOK_SECRET })).status).toBe(401)
    expect((await hook('/webhooks/ivr', missed, { at: t.clock.now().getTime() + 301_000 })).status).toBe(401)
    expect(await t.prisma.hotlineCall.count()).toBe(0)
  })
})

describe('demo-only routes are gone outside demo mode', () => {
  it('has no sandbox payment and no IVR simulator', async () => {
    const prod = await startApp({ DEMO_MODE: 'false' })
    try {
      await prod.reset()
      const { h, worker, key } = await signedContract(prod)
      const pay = await h.post(`/contracts/${key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', 'prod-mode-key-00001').expect(200)
      expect((await h.post(`/payments/${pay.body.payment.id}/sandbox`, { outcome: 'succeeded' })).status).toBe(404)
      expect((await worker.post('/ivr/simulate', { scenario: 'confirm' })).status).toBe(404)
      expect((await prod.prisma.payment.findUniqueOrThrow({ where: { id: pay.body.payment.id } })).status).toBe('initiated')
    } finally {
      await prod.close()
    }
  })
})
