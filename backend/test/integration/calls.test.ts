import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { dhakaInstant } from '../../src/common/time.js'
import { JobsService } from '../../src/modules/jobs.service.js'
import { CLIPS } from '../../src/telephony/call-script.js'
import { BOOKING, household, makeAdmin, signIn, signInAdmin, startApp, verifiedWorker, verifyWorker, workerProfile, type Client, type TestApp } from '../helpers.js'

/** A stand-in for api.awajdigital.com: records what we send and answers as its documentation says. */
class FakeAwaj {
  server!: Server
  url = ''
  requests: { method: string; path: string; auth: string | undefined; key: string | undefined; body: Record<string, never> & { [k: string]: unknown } }[] = []
  surveys = new Map<number, { callId: string; status: string; keys: string[]; complete: boolean }>()
  private next = 100
  smsStatus = 202
  placeStatus = 200
  /** Accept the call, then hang up without answering: the caller cannot know it went through. */
  dropAfterPlacing = false

  async start() {
    this.server = createServer((req, res) => {
      let raw = ''
      req.on('data', (c: Buffer) => (raw += c.toString()))
      req.on('end', () => {
        const body = raw ? JSON.parse(raw) : {}
        const path = req.url ?? ''
        this.requests.push({ method: req.method ?? '', path, auth: req.headers.authorization, key: req.headers['idempotency-key'] as string | undefined, body })
        const send = (status: number, data: unknown) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
        if (path.startsWith('/v1/sms/')) return send(this.smsStatus, this.smsStatus === 202 ? { data: { request_id: 'smsr_1', status: 'queued' } } : { error: { code: 'insufficient_balance' } })
        if (path === '/v1/surveys/direct-order') {
          if (this.placeStatus !== 200) return send(this.placeStatus, { success: false, code: 'insufficient_balance' })
          const id = this.next++
          this.surveys.set(id, { callId: body.metadata.call_id, status: 'pending', keys: [], complete: false })
          if (this.dropAfterPlacing) return void req.socket.destroy()
          return send(200, { success: true, survey: { id, status: 'surveying', totalCount: 1 } })
        }
        const m = /^\/surveys\/(\d+)\/result$/.exec(path)
        const s = m && this.surveys.get(Number(m[1]))
        if (!s) return send(404, { success: false })
        send(200, { success: true, isComplete: s.complete, survey: { id: Number(m[1]), metadata: { call_id: s.callId } }, numbers: [{ number: '01', status: s.status, duration: s.keys.length ? 21 : null, pressedKeys: s.keys }] })
      })
    })
    await new Promise<void>((r) => this.server.listen(0, '127.0.0.1', r))
    this.url = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`
  }
  reset() {
    this.requests = []
    this.surveys.clear()
    this.smsStatus = 202
    this.placeStatus = 200
    this.dropAfterPlacing = false
  }
  get placed() {
    return this.requests.filter((r) => r.path === '/v1/surveys/direct-order')
  }
  end(id: number, keys: string[], status = keys.length ? 'answered' : 'not_answered') {
    Object.assign(this.surveys.get(id)!, { keys, status, complete: true })
  }
}

const TEN = dhakaInstant('2026-12-13', '10:00')

async function booked(t: TestApp, workers = 1) {
  const list: (Client & { phone: string; workerId: string })[] = []
  for (let i = 0; i < workers; i++) list.push(await verifiedWorker(t, { acceptsCalls: true }))
  const h = await household(t)
  const b = await h.post('/bookings', BOOKING).expect(201)
  return { h, workers: list, bookingId: b.body.id as string, path: `/bookings/${b.body.id}/calls` }
}
const statuses = (body: { calls: { status: string }[] }) => body.calls.map((c) => c.status).sort()

describe('asking helpers by phone, simulated', () => {
  let t: TestApp
  beforeAll(async () => {
    t = await startApp()
  })
  afterAll(() => t.close())
  beforeEach(async () => {
    await t.reset()
    t.clock.setNow(TEN)
  })

  it('calls the three best at once and shows each answer as it comes', async () => {
    const { h, path } = await booked(t, 4)
    expect((await h.get(path).expect(200)).body).toEqual({ enabled: true, simulated: true, calls: [] })
    const asked = await h.post(path).expect(200)
    expect(statuses(asked.body)).toEqual(['calling', 'calling', 'calling'])
    t.clock.advance(5_000)
    expect(statuses((await h.get(path)).body)).toEqual(['available', 'calling', 'calling'])
    t.clock.advance(6_000)
    expect(statuses((await h.get(path)).body)).toEqual(['available', 'no_answer', 'unavailable'])
  })

  it('stores the calls, and asking twice does not call twice', async () => {
    const { h, path, bookingId } = await booked(t, 2)
    await Promise.all([h.post(path), h.post(path), h.post(path)])
    expect(await t.prisma.workerCall.count({ where: { bookingId } })).toBe(2)
    const before = await t.prisma.workerCall.findMany({ orderBy: { id: 'asc' }, select: { requestId: true, askedAt: true } })
    t.clock.advance(20_000)
    await h.post(path).expect(200)
    expect(await t.prisma.workerCall.findMany({ orderBy: { id: 'asc' }, select: { requestId: true, askedAt: true } })).toEqual(before)
  })

  it('only the household that owns the booking can ask or look', async () => {
    const { path, workers } = await booked(t)
    const other = await household(t)
    expect((await other.post(path)).status).toBe(404)
    expect((await other.get(path)).status).toBe(404)
    expect((await workers[0].post(path)).status).toBe(403)
    expect((await workers[0].get(path)).status).toBe(403)
    expect((await request(t.server).get(`/api${path}`)).status).toBe(401)
    const noCsrf = await other.agent.post(`/api${path}`)
    expect(noCsrf.status).toBe(403)
    expect(await t.prisma.workerCall.count()).toBe(0)
  })

  it('never sends a phone number to the household', async () => {
    const { h, path, workers } = await booked(t, 2)
    const r = await h.post(path).expect(200)
    for (const w of workers) expect(JSON.stringify(r.body)).not.toContain(w.phone.slice(1))
    expect(Object.keys(r.body.calls[0]).sort()).toEqual(['askedAt', 'status', 'workerId'])
  })

  it('calls only helpers who agreed, and she can change her mind', async () => {
    const w = await verifiedWorker(t)
    expect((await w.get('/worker/me')).body.private.acceptsCalls).toBe(false)
    const h = await household(t)
    const b = await h.post('/bookings', BOOKING).expect(201)
    const path = `/bookings/${b.body.id}/calls`
    expect(statuses((await h.post(path).expect(200)).body)).toEqual(['skipped'])
    await w.patch('/worker/me', { acceptsCalls: true }).expect(200)
    expect(statuses((await h.post(path).expect(200)).body)).toEqual(['calling'])
    const me = await w.patch('/worker/me', { acceptsCalls: false }).expect(200)
    expect(me.body.private.acceptsCalls).toBe(false)
    // An unrelated edit leaves her choice alone.
    await w.post('/worker/profile', workerProfile()).expect(201)
    expect((await t.prisma.worker.findUniqueOrThrow({ where: { id: w.workerId } })).callsAllowedAt).toBeNull()
  })

  it('the demo can be shown again and again: no phone rings, so no daily limit', async () => {
    const { h } = await booked(t)
    for (let i = 0; i < 5; i++) {
      const b = await h.post('/bookings', BOOKING).expect(201)
      expect(statuses((await h.post(`/bookings/${b.body.id}/calls`)).body)).toEqual(['calling'])
    }
  })

  it('a booking that already has a contract asks nobody', async () => {
    const { h, bookingId, path } = await booked(t)
    await t.prisma.booking.update({ where: { id: bookingId }, data: { status: 'contracted' } })
    expect((await h.post(path)).body.error.code).toBe('booking_closed')
  })
})

describe('asking helpers by phone, through Awaj', () => {
  const awaj = new FakeAwaj()
  let t: TestApp
  beforeAll(async () => {
    await awaj.start()
    t = await startApp({ CALL_PROVIDER: 'awaj', AWAJ_API_URL: awaj.url, AWAJ_API_TOKEN: 'secret-token', AWAJ_CALL_SENDER: '8809612345678', PUBLIC_API_URL: 'https://api.example.com' })
  })
  afterAll(async () => {
    await t.close()
    awaj.server.close()
  })
  beforeEach(async () => {
    await t.reset()
    awaj.reset()
    t.clock.setNow(TEN)
  })
  const hook = (url: string, body: object) => request(t.server).post(new URL(url).pathname).send(body)

  it('sends what the Awaj documentation asks for, from recorded clips, with nothing about the household', async () => {
    const { h, path, workers } = await booked(t)
    await h.post(path).expect(200)
    expect(awaj.placed).toHaveLength(1)
    const { body, auth } = awaj.placed[0] as unknown as { auth: string; body: { request_id: string; phone_numbers: string[]; sender: string; webhook_url: string; start_voices: { type: string; name: string }[]; question_voices: { name: string }[]; dtmf_options: { key: string; voices: { name: string }[] }[]; invalid_voice: { name: string } } }
    expect(auth).toBe('Bearer secret-token')
    expect(body.request_id).toMatch(/^[A-Za-z0-9_-]{16,64}$/)
    expect(body.phone_numbers).toEqual([workers[0].phone])
    expect(body.sender).toBe('8809612345678')
    expect(body.webhook_url).toMatch(/^https:\/\/api\.example\.com\/api\/webhooks\/awaj\/[A-Za-z0-9_-]{43}$/)
    expect(body.start_voices.map((v) => v.name)).toEqual(['sohayok-intro', 'sohayok-service-part-time', 'sohayok-area-dhanmondi', 'sohayok-start-morning', 'sohayok-hours-4'])
    expect(body.start_voices.length).toBeLessThanOrEqual(10)
    expect(body.dtmf_options.map((d) => d.key)).toEqual(['1', '2'])
    for (const v of [...body.start_voices, ...body.question_voices, ...body.dtmf_options.flatMap((d) => d.voices), body.invalid_voice]) expect(CLIPS).toHaveProperty([v.name])
    expect(JSON.stringify(body)).not.toMatch(/Tanvir|তানভীর|House 12/)
  })

  it('reads the key she pressed from Awaj', async () => {
    const { h, path } = await booked(t, 3)
    await h.post(path).expect(200)
    const ids = [...awaj.surveys.keys()]
    awaj.end(ids[0], ['1'])
    awaj.end(ids[1], ['7', '2'])
    awaj.end(ids[2], [])
    t.clock.advance(5_000)
    const r = await h.get(path).expect(200)
    expect(r.body.simulated).toBe(false)
    expect(statuses(r.body)).toEqual(['available', 'no_answer', 'unavailable'])
  })

  it('does not believe the webhook: a forged "yes" changes nothing, a real ending is fetched', async () => {
    const { h, path } = await booked(t)
    await h.post(path).expect(200)
    const url = (awaj.placed[0].body as unknown as { webhook_url: string }).webhook_url
    const id = [...awaj.surveys.keys()][0]
    const forged = { survey_id: id, results: [{ phone_number: '01', status: 'answered', response: '1', responses: ['1'] }] }
    expect((await hook(url, forged)).body).toEqual({ received: true })
    expect((await t.prisma.workerCall.findFirstOrThrow()).status).toBe('calling')

    awaj.end(id, ['2'])
    await hook(url, forged).expect(200)
    expect(await t.prisma.workerCall.findFirstOrThrow()).toMatchObject({ status: 'unavailable', pressedKey: '2', durationSec: 21 })
    // A late repeat cannot change a finished call.
    awaj.end(id, ['1'])
    await hook(url, forged).expect(200)
    expect((await t.prisma.workerCall.findFirstOrThrow()).status).toBe('unavailable')
  })

  it('answers an unknown token like a known one', async () => {
    const r = await hook(`https://x/api/webhooks/awaj/${'a'.repeat(43)}`, { survey_id: 1 })
    expect([r.status, r.body]).toEqual([200, { received: true }])
    expect((await hook('https://x/api/webhooks/awaj/short', {})).body).toEqual({ received: true })
    expect(awaj.requests).toHaveLength(0)
  })

  it('refuses an answer that belongs to another call', async () => {
    const { h, path } = await booked(t, 2)
    awaj.dropAfterPlacing = true
    await h.post(path).expect(200)
    expect((await t.prisma.workerCall.findMany()).map((c) => c.status)).toEqual(['failed', 'failed'])
    const [a, b] = awaj.placed.map((p) => p.body as unknown as { webhook_url: string; metadata: { call_id: string } })
    const idOf = (callId: string) => [...awaj.surveys].find(([, s]) => s.callId === callId)![0]
    awaj.end(idOf(b.metadata.call_id), ['1'])
    // Her webhook address with someone else's survey number.
    await hook(a.webhook_url, { survey_id: idOf(b.metadata.call_id) }).expect(200)
    expect((await t.prisma.workerCall.findUniqueOrThrow({ where: { id: a.metadata.call_id } })).status).toBe('failed')
    // The right one still counts, although our request had looked like a failure.
    await hook(b.webhook_url, { survey_id: idOf(b.metadata.call_id) }).expect(200)
    expect((await t.prisma.workerCall.findUniqueOrThrow({ where: { id: b.metadata.call_id } })).status).toBe('available')
  })

  it('a refused call can be asked again, under the same request id', async () => {
    const { h, path } = await booked(t)
    awaj.placeStatus = 402
    expect(statuses((await h.post(path).expect(200)).body)).toEqual(['failed'])
    awaj.placeStatus = 200
    expect(statuses((await h.post(path).expect(200)).body)).toEqual(['calling'])
    const [first, second] = awaj.placed.map((p) => (p.body as unknown as { request_id: string }).request_id)
    expect(second).toBe(first)
  })

  it('rings nobody before 9 AM, after 8 PM, or with a made-up number', async () => {
    const { h, path, workers } = await booked(t)
    for (const time of ['08:59', '20:00', '23:30']) {
      t.clock.setNow(dhakaInstant('2026-12-13', time))
      expect((await h.post(path)).body.error.code).toBe('call_hours')
    }
    t.clock.setNow(TEN)
    await t.prisma.worker.update({ where: { id: workers[0].workerId }, data: { synthetic: true } })
    expect(statuses((await h.post(path).expect(200)).body)).toEqual(['skipped'])
    expect(awaj.placed).toHaveLength(0)
  })

  it('a helper is asked at most three times a day, a household fifteen', async () => {
    const { h, workers } = await booked(t)
    const ask = async (hh: Client) => {
      const b = await hh.post('/bookings', BOOKING).expect(201)
      return hh.post(`/bookings/${b.body.id}/calls`)
    }
    for (let i = 0; i < 3; i++) expect(statuses((await ask(h)).body)).toEqual(['calling'])
    expect(statuses((await ask(h)).body)).toEqual(['skipped'])
    t.clock.setNow(dhakaInstant('2026-12-14', '10:00'))
    expect(statuses((await ask(h)).body)).toEqual(['calling'])

    // Fill this household's day with calls to other people.
    const hh = await t.prisma.household.findFirstOrThrow({ where: { user: { phone: (h as Client & { phone: string }).phone } } })
    const booking = await t.prisma.booking.findFirstOrThrow({ where: { householdId: hh.id } })
    for (let i = 0; i < 14; i++) {
      const u = await t.prisma.user.create({ data: { phone: `0197${String(i).padStart(7, '0')}`, role: 'WORKER' } })
      const base = await t.prisma.worker.findUniqueOrThrow({ where: { id: workers[0].workerId } })
      const { id: _id, userId: _u, plateNo: _p, ...rest } = base
      const w = await t.prisma.worker.create({ data: { ...rest, userId: u.id, status: 'SUSPENDED' } })
      await t.prisma.workerCall.create({ data: { bookingId: booking.id, workerId: w.id, provider: 'awaj', status: 'no_answer', requestId: `r${i}`, hookTokenHash: `h${i}`, askedAt: t.clock.now() } })
    }
    expect((await ask(h)).status).toBe(429)
  })

  it('the background job finishes calls nobody watches, and gives up in the end', async () => {
    const { h, path } = await booked(t, 2)
    await h.post(path).expect(200)
    awaj.end([...awaj.surveys.keys()][0], ['1'])
    const jobs = t.app.get(JobsService)
    t.clock.advance(2 * 60_000)
    await jobs.tick()
    expect((await t.prisma.workerCall.findMany()).map((c) => c.status).sort()).toEqual(['calling', 'available'].sort())
    t.clock.advance(20 * 60_000)
    await jobs.tick()
    expect((await t.prisma.workerCall.findMany()).map((c) => c.status).sort()).toEqual(['available', 'no_answer'])
  })
})

describe('login codes by real SMS', () => {
  const awaj = new FakeAwaj()
  let t: TestApp
  afterEach(() => t?.close())
  afterAll(() => awaj.server.close())
  beforeAll(() => awaj.start())
  const AWAJ = () => ({ SMS_PROVIDER: 'awaj', AWAJ_API_URL: awaj.url, AWAJ_API_TOKEN: 'secret-token', AWAJ_SMS_SENDER: '09612345678' })
  /** startApp always captures SMS; these tests want the real sender. */
  async function realSms(env: Record<string, string> = {}) {
    awaj.reset()
    t = await startApp({ ...AWAJ(), ...env }, { realSms: true })
    await t.reset()
    t.clock.setNow(TEN)
    const { client } = await import('../helpers.js')
    return client(t)
  }

  it('sends the code to the phone and never shows it, even in demo mode', async () => {
    const c = await realSms()
    const r = await c.post('/auth/otp/request', { phone: '01811111111' }).expect(202)
    expect(r.body.demoCode).toBeUndefined()
    expect(awaj.requests).toHaveLength(1)
    const sent = awaj.requests[0] as unknown as { path: string; key: string; body: { from: string; to: string; body: string } }
    expect(sent.path).toBe('/v1/sms/otp')
    expect(sent.key).toMatch(/^[\x21-\x7e]{16,64}$/)
    expect(sent.body).toMatchObject({ from: '09612345678', to: '01811111111' })
    const code = /\b(\d{6})\b/.exec(sent.body.body)![1]
    await c.post('/auth/otp/verify', { phone: '01811111111', code }).expect(200)
  })

  it('still shows it for the made-up demo accounts, and texts none of them', async () => {
    const c = await realSms()
    await t.prisma.user.create({ data: { phone: '01710000001', role: 'HOUSEHOLD', synthetic: true, consentAt: TEN } })
    const r = await c.post('/auth/otp/request', { phone: '01710000001' }).expect(202)
    expect(r.body.demoCode).toMatch(/^\d{6}$/)
    expect(awaj.requests).toHaveLength(0)
  })

  it('a code that could not be sent does not make her wait', async () => {
    const c = await realSms()
    awaj.smsStatus = 402
    const r = await c.post('/auth/otp/request', { phone: '01811111112' })
    expect([r.status, r.body.error.code]).toEqual([503, 'sms_failed'])
    awaj.smsStatus = 202
    await c.post('/auth/otp/request', { phone: '01811111112' }).expect(202)
  })

  it('stops at the daily ceiling', async () => {
    const c = await realSms({ SMS_DAILY_LIMIT: '2' })
    await c.post('/auth/otp/request', { phone: '01811111113' }).expect(202)
    await c.post('/auth/otp/request', { phone: '01811111114' }).expect(202)
    expect((await c.post('/auth/otp/request', { phone: '01811111115' })).status).toBe(429)
    expect(awaj.requests).toHaveLength(2)
  })
})

describe('with demo mode off', () => {
  let t: TestApp
  beforeAll(async () => {
    t = await startApp({ DEMO_MODE: 'false' })
  })
  afterAll(() => t.close())
  beforeEach(async () => {
    await t.reset()
    t.clock.setNow(TEN)
  })
  const admin = async () => signInAdmin(t, await makeAdmin(t))
  async function approvedWorker() {
    const w = await signIn(t, { role: 'worker' })
    await w.post('/worker/profile', workerProfile({ acceptsCalls: true })).expect(201)
    const v = await verifyWorker(t, w)
    return { w, v }
  }

  it('nobody is verified by the simulated check: she is hidden until a person approves her', async () => {
    const { v } = await approvedWorker()
    expect(v.body.status).toBe('needs-review')
    const h = await household(t)
    const b = await h.post('/bookings', BOOKING).expect(201)
    expect((await h.get(`/bookings/${b.body.id}/matches`)).body).toEqual([])
    const a = await admin()
    await a.post(`/admin/verification/${v.body.id}/decision`, { decision: 'approve', note: '' }).expect(200)
    expect((await h.get(`/bookings/${b.body.id}/matches`)).body).toHaveLength(1)
  })

  it('pretend calls are not offered', async () => {
    const h = await household(t)
    const b = await h.post('/bookings', BOOKING).expect(201)
    expect((await h.get(`/bookings/${b.body.id}/calls`)).body.enabled).toBe(false)
    expect((await h.post(`/bookings/${b.body.id}/calls`)).status).toBe(404)
  })

  it('a payment waits for an admin, who confirms it once; then the contract starts', async () => {
    const { w, v } = await approvedWorker()
    const a = await admin()
    await a.post(`/admin/verification/${v.body.id}/decision`, { decision: 'approve', note: '' }).expect(200)
    const h = await household(t)
    const b = await h.post('/bookings', BOOKING).expect(201)
    const workerId = (await w.get('/worker/me')).body.id
    const key = (await h.post(`/bookings/${b.body.id}/contracts`, { workerId }).expect(201)).body.key
    for (const c of [h, w]) {
      await c.post(`/contracts/${key}/otp`).expect(202)
      await c.post(`/contracts/${key}/accept`, { code: t.sms.lastCode(c.phone) }).expect(200)
    }
    const pay = await h.post(`/contracts/${key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', 'manual-payment-0001').expect(200)
    expect(pay.body.payment).toMatchObject({ status: 'initiated', sandbox: false })
    expect((await h.post(`/payments/${pay.body.payment.id}/sandbox`, { outcome: 'succeeded' })).status).toBe(404)
    const confirm = `/admin/payments/${pay.body.payment.id}/confirm`
    // Not something a household can do for itself.
    expect((await h.post(confirm, { reference: 'TRX12345' })).status).toBe(404)

    expect((await a.get('/admin/payments').expect(200)).body).toMatchObject([{ id: pay.body.payment.id, amount: 1800, kind: 'subscription' }])
    expect((await a.post(confirm, { reference: '' })).status).toBe(400)
    await a.post(confirm, { reference: 'TRX12345' }).expect(200)
    expect((await a.post(confirm, { reference: 'TRX12345' })).status).toBe(409)
    expect((await h.get(`/contracts/${key}`)).body.status).toBe('active')
    expect((await a.get('/admin/payments')).body).toEqual([])
    const log = await t.prisma.auditLog.findFirstOrThrow({ where: { action: 'payment.succeeded' } })
    expect(log.meta).toMatchObject({ source: 'manual', reference: 'TRX12345' })
  })

  it('"log out everywhere" ends every session', async () => {
    const one = await signIn(t, { role: 'household' })
    t.clock.advance(61_000)
    const two = await signIn(t, { phone: one.phone })
    await one.get('/household/me').expect(200)
    await two.post('/auth/logout-all').expect(200)
    expect((await one.get('/household/me')).status).toBe(401)
    expect((await two.get('/household/me')).status).toBe(401)
  })
})
