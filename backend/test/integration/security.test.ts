import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { client, makeAdmin, ORIGIN, signIn, signInAdmin, startApp, totpNow, type TestApp } from '../helpers.js'

let t: TestApp
beforeAll(async () => {
  t = await startApp()
})
afterAll(async () => {
  await t.close()
})
beforeEach(async () => {
  await t.reset()
})

const ADMIN_PATHS = ['/admin/overview', '/admin/verification', '/admin/hotline', '/admin/sos', '/admin/cases', '/admin/reviews', '/admin/finance', '/admin/alerts', '/admin/audit', '/admin/impact', '/admin/callbacks']

describe('HTTP hardening', () => {
  it('sends strict security headers and no fingerprint', async () => {
    const r = await request(t.server).get('/api/health').expect(200)
    expect(r.body).toEqual({ ok: true })
    const h = r.headers
    expect(h['content-security-policy']).toContain("default-src 'none'")
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(h['x-content-type-options']).toBe('nosniff')
    expect(h['referrer-policy']).toBe('no-referrer')
    expect(h['cross-origin-opener-policy']).toBe('same-origin')
    expect(h['cross-origin-resource-policy']).toBe('same-origin')
    expect(h['permissions-policy']).toContain('camera=()')
    expect(h['cache-control']).toContain('no-store')
    expect(h['x-request-id']).toMatch(/^[A-Za-z0-9_-]{8,}$/)
    expect(h['x-powered-by']).toBeUndefined()
    expect(h['etag']).toBeUndefined()
    expect(h['access-control-allow-origin']).toBeUndefined()
  })

  it('answers unknown paths, tools and admin paths with one identical 404', async () => {
    const bodies = new Set<string>()
    for (const path of ['/api/nope', '/api/admin', '/api/admin/nothing', '/api/swagger', '/api/docs', '/api/graphql', '/api/.env', '/api/prisma', ...ADMIN_PATHS.map((p) => `/api${p}`)]) {
      const r = await request(t.server).get(path)
      expect(r.status, path).toBe(404)
      bodies.add(JSON.stringify(r.body.error))
    }
    expect([...bodies]).toEqual([JSON.stringify({ code: 'not_found', message: 'Not found.' })])
  })

  it('refuses oversized, malformed and unexpected bodies', async () => {
    const c = client(t)
    const big = await c.post('/auth/otp/request', { phone: '01711000000', pad: 'x'.repeat(70_000) })
    expect(big.status).toBe(413)
    const bad = await request(t.server).post('/api/auth/otp/request').set('X-Requested-With', 'shohayok').set('Content-Type', 'application/json').send('{"phone":')
    expect(bad.status).toBe(400)
    expect(bad.body.error.code).toBe('invalid_json')
    const extra = await c.post('/auth/otp/request', { phone: '01711000000', role: 'ADMIN' })
    expect(extra.status).toBe(400)
    expect(extra.body.error.code).toBe('validation_failed')
    const proto = await request(t.server).post('/api/auth/otp/request').set('X-Requested-With', 'shohayok').set('Content-Type', 'application/json').send('{"phone":"01711000000","__proto__":{"admin":true}}')
    expect(proto.status).toBe(400)
  })

  it('never leaks internals in errors', async () => {
    const r = await client(t).post('/auth/otp/verify', { phone: '01711000000', code: '12' })
    expect(r.status).toBe(400)
    expect(JSON.stringify(r.body)).not.toMatch(/prisma|stack|at \w+ \(|node_modules|SELECT|ZodError/i)
    expect(r.body.requestId).toBeTruthy()
  })
})

describe('CSRF defence', () => {
  it('refuses a state change without the custom header', async () => {
    const r = await request(t.server).post('/api/auth/otp/request').send({ phone: '01711000000' })
    expect(r.status).toBe(403)
    expect(r.body.error.code).toBe('csrf_failed')
  })

  it('refuses another Origin and cross-site fetches, even with the header', async () => {
    const evil = await request(t.server).post('/api/auth/otp/request').set('X-Requested-With', 'shohayok').set('Origin', 'https://evil.example').send({ phone: '01711000000' })
    expect(evil.status).toBe(403)
    const cross = await request(t.server).post('/api/auth/otp/request').set('X-Requested-With', 'shohayok').set('Sec-Fetch-Site', 'cross-site').send({ phone: '01711000000' })
    expect(cross.status).toBe(403)
    const same = await request(t.server).post('/api/auth/otp/request').set('X-Requested-With', 'shohayok').set('Origin', ORIGIN).set('Sec-Fetch-Site', 'same-origin').send({ phone: '01711000000' })
    expect(same.status).toBe(202)
  })

  it('does not send CORS headers to other origins', async () => {
    const r = await request(t.server).options('/api/auth/otp/request').set('Origin', 'https://evil.example').set('Access-Control-Request-Method', 'POST')
    expect(r.headers['access-control-allow-origin']).toBeUndefined()
    expect(r.headers['access-control-allow-credentials']).toBeUndefined()
  })
})

describe('no exposed admin panel', () => {
  it('hides every admin route from anonymous users, households and workers', async () => {
    const household = await signIn(t, { role: 'household' })
    const worker = await signIn(t, { role: 'worker' })
    for (const c of [client(t), household, worker]) {
      for (const p of ADMIN_PATHS) expect((await c.get(p)).status, p).toBe(404)
      expect((await c.post('/admin/verification/v1/decision', { decision: 'approved' })).status).toBe(404)
    }
  })

  it('hides admin routes until the authenticator step is done', async () => {
    const admin = await makeAdmin(t)
    const c = client(t)
    await c.post('/auth/otp/request', { phone: admin.phone }).expect(202)
    const v = await c.post('/auth/otp/verify', { phone: admin.phone, code: t.sms.lastCode(admin.phone) }).expect(200)
    expect(v.body.next).toBe('mfa')
    for (const p of ADMIN_PATHS) expect((await c.get(p)).status, p).toBe(404)
    // A half-signed-in admin can do nothing else either.
    expect((await c.get('/household/me')).status).toBe(401)
    expect((await c.get('/auth/session')).status).toBe(200)
  })

  it('opens the console to a fully signed-in admin, and only from an allowed IP when set', async () => {
    const admin = await makeAdmin(t)
    const c = await signInAdmin(t, admin)
    for (const p of ADMIN_PATHS) expect((await c.get(p)).status, p).toBe(200)

    // With an allowlist, the authenticator step itself fails from any other address.
    const locked = await startApp({ ADMIN_IP_ALLOWLIST: '203.0.113.7' })
    try {
      const a2 = await makeAdmin(locked)
      const c2 = client(locked)
      await c2.post('/auth/otp/request', { phone: a2.phone }).expect(202)
      await c2.post('/auth/otp/verify', { phone: a2.phone, code: locked.sms.lastCode(a2.phone) }).expect(200)
      expect((await c2.post('/auth/mfa/verify', { code: totpNow(a2.secret, locked.clock.now().getTime()) })).status).toBe(401)
      expect((await c2.get('/admin/overview')).status).toBe(404)
    } finally {
      await locked.close()
    }
  })

  it('keeps the role an account cannot choose out of reach', async () => {
    const c = await signIn(t)
    expect((await c.post('/auth/role', { role: 'admin' })).status).toBe(400)
    expect((await c.post('/auth/role', { role: 'ADMIN' })).status).toBe(400)
    await c.post('/auth/role', { role: 'household' }).expect(200)
    // The role is set once.
    expect((await c.post('/auth/role', { role: 'worker' })).status).toBe(409)
  })
})

describe('rate limits', () => {
  it('limits OTP requests per number and per address', async () => {
    const c = client(t)
    await c.post('/auth/otp/request', { phone: '01711000001' }).expect(202)
    const again = await c.post('/auth/otp/request', { phone: '01711000001' })
    expect(again.status).toBe(429)
    let last = 202
    for (let i = 2; i < 14 && last !== 429; i++) last = (await c.post("/auth/otp/request", { phone: `017110000${String(i).padStart(2, "0")}` })).status
    expect(last).toBe(429)
  })
})
