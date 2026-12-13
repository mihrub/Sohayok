import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { sha256 } from '../../src/common/crypto.js'
import { client, makeAdmin, signIn, signInAdmin, startApp, totpNow, type TestApp } from '../helpers.js'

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

const MIN = 60_000
const DAY = 86_400_000

describe('phone OTP sign-in', () => {
  it('gives every number the same answer, and shows the code only in demo mode', async () => {
    const r = await client(t).post('/auth/otp/request', { phone: '01711000010' }).expect(202)
    expect(r.body).toMatchObject({ sent: true, expiresInSec: 300 })
    expect(r.body.demoCode).toMatch(/^\d{6}$/)
    expect(t.sms.sent).toHaveLength(0)

    const prod = await startApp({ DEMO_MODE: 'false' })
    try {
      await prod.reset()
      const p = await client(prod).post('/auth/otp/request', { phone: '01711000011' }).expect(202)
      expect(p.body).toEqual({ sent: true, expiresInSec: 300 })
      expect(prod.sms.lastCode('01711000011')).toMatch(/^\d{6}$/)
    } finally {
      await prod.close()
    }
  })

  it('accepts the ways people type their number', async () => {
    const r = await client(t).post('/auth/otp/request', { phone: '+880 1711-000012' }).expect(202)
    const v = await client(t).post('/auth/otp/verify', { phone: '01711000012', code: r.body.demoCode })
    expect(v.status).toBe(200)
    expect((await client(t).post('/auth/otp/request', { phone: '01211000012' })).status).toBe(400)
  })

  it('sets a hardened session cookie and keeps only a hash of it', async () => {
    const c = client(t)
    const phone = '01711000013'
    const r = await c.post('/auth/otp/request', { phone })
    const v = await c.post('/auth/otp/verify', { phone, code: r.body.demoCode }).expect(200)
    expect(v.body.next).toBe('role')
    expect(v.body.user.phoneMasked).toBe('017******13')
    expect(JSON.stringify(v.body)).not.toContain(phone)
    const cookie = String(v.headers['set-cookie'])
    expect(cookie).toMatch(/^sh_session=[A-Za-z0-9_-]{43};/)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
    expect(cookie).toMatch(/Path=\//)
    expect(cookie).toMatch(/Max-Age=259(1999|2000);/)
    const token = cookie.split(';')[0].split('=')[1]
    const rows = await t.prisma.session.findMany()
    expect(rows).toHaveLength(1)
    expect(rows[0].tokenHash).toBe(sha256(token))
    expect(rows.some((s) => s.tokenHash === token)).toBe(false)
    // The code itself is never stored either.
    const ch = await t.prisma.otpChallenge.findFirstOrThrow()
    expect(ch.codeHash).not.toContain(r.body.demoCode)
  })

  it('refuses wrong codes and burns the code after five tries', async () => {
    const c = client(t)
    const phone = '01711000014'
    const r = await c.post('/auth/otp/request', { phone })
    const wrong = r.body.demoCode === '000000' ? '111111' : '000000'
    for (let i = 0; i < 5; i++) expect((await c.post('/auth/otp/verify', { phone, code: wrong })).status).toBe(400)
    expect((await c.post('/auth/otp/verify', { phone, code: r.body.demoCode })).status).toBe(400)
  })

  it('uses each code once and lets it expire after five minutes', async () => {
    const c = client(t)
    const phone = '01711000015'
    const r = await c.post('/auth/otp/request', { phone })
    await c.post('/auth/otp/verify', { phone, code: r.body.demoCode }).expect(200)
    expect((await client(t).post('/auth/otp/verify', { phone, code: r.body.demoCode })).status).toBe(400)

    t.clock.advance(2 * MIN)
    const r2 = await c.post('/auth/otp/request', { phone }).expect(202)
    t.clock.advance(5 * MIN + 1000)
    expect((await c.post('/auth/otp/verify', { phone, code: r2.body.demoCode })).status).toBe(400)
  })

  it('allows a new code after a minute, at most five an hour', async () => {
    const c = client(t)
    const phone = '01711000016'
    await c.post('/auth/otp/request', { phone }).expect(202)
    expect((await c.post('/auth/otp/request', { phone })).status).toBe(429)
    for (let i = 0; i < 4; i++) {
      t.clock.advance(61_000)
      await c.post('/auth/otp/request', { phone }).expect(202)
    }
    t.clock.advance(61_000)
    expect((await c.post('/auth/otp/request', { phone })).status).toBe(429)
  })
})

describe('sessions', () => {
  it('needs a role, then consent, before anything else', async () => {
    const c = await signIn(t)
    expect((await c.get('/household/me')).status).toBe(403)
    await c.post('/auth/role', { role: 'household' }).expect(200)
    const blocked = await c.get('/household/me')
    expect(blocked.status).toBe(403)
    expect(blocked.body.error.code).toBe('consent_required')
    const s = await c.post('/auth/consent', { version: '2026-12-v1', language: 'bn' }).expect(200)
    expect(s.body.next).toBe('home')
    await c.get('/household/me').expect(200)
    expect((await t.prisma.consent.findMany()).map((x) => [x.version, x.role])).toEqual([['2026-12-v1', 'HOUSEHOLD']])
  })

  it('ends on logout, and the old cookie stays dead', async () => {
    const c = await signIn(t, { role: 'household' })
    const cookie = (await t.prisma.session.findFirstOrThrow()).tokenHash
    await c.post('/auth/logout').expect(200)
    expect((await c.get('/household/me')).status).toBe(401)
    expect((await t.prisma.session.findFirstOrThrow({ where: { tokenHash: cookie } })).revokedAt).not.toBeNull()
  })

  it('expires after 7 idle days and 30 days in all', async () => {
    const idle = await signIn(t, { role: 'household' })
    t.clock.advance(7 * DAY + MIN)
    expect((await idle.get('/household/me')).status).toBe(401)

    t.clock.setNow(null)
    const busy = await signIn(t, { role: 'household' })
    // Active every 6 days: never idle, but the 30-day absolute limit still ends it.
    for (let d = 1; d <= 4; d++) {
      t.clock.advance(6 * DAY)
      expect((await busy.get('/household/me')).status, `day ${d * 6}`).toBe(200)
    }
    t.clock.advance(5 * DAY)
    expect((await busy.get('/household/me')).status, 'day 29').toBe(200)
    t.clock.advance(DAY + MIN)
    expect((await busy.get('/household/me')).status, 'day 30').toBe(401)
  })

  it('rotates the session on every sign-in (no fixation)', async () => {
    const c = client(t)
    const phone = '01711000017'
    let r = await c.post('/auth/otp/request', { phone })
    await c.post('/auth/otp/verify', { phone, code: r.body.demoCode }).expect(200)
    const first = (await t.prisma.session.findFirstOrThrow()).id
    t.clock.advance(61_000)
    r = await c.post('/auth/otp/request', { phone })
    await c.post('/auth/otp/verify', { phone, code: r.body.demoCode }).expect(200)
    const all = await t.prisma.session.findMany({ orderBy: { createdAt: 'asc' } })
    expect(all).toHaveLength(2)
    expect(all.find((s) => s.id === first)?.revokedAt).not.toBeNull()
  })
})

describe('admin second factor', () => {
  it('signs an admin in with SMS code plus authenticator, and audits it', async () => {
    const admin = await makeAdmin(t)
    const c = await signInAdmin(t, admin)
    const s = await c.get('/auth/session').expect(200)
    expect(s.body.user).toMatchObject({ role: 'admin', mfaRequired: false })
    await c.get('/admin/overview').expect(200)
    const audit = await t.prisma.auditLog.findMany({ where: { action: 'admin.login' } })
    expect(audit).toHaveLength(1)
  })

  it('refuses a code used once already (replay)', async () => {
    const T0 = new Date(Math.floor(Date.now() / 30_000) * 30_000 + 1000)
    t.clock.setNow(T0)
    const admin = await makeAdmin(t)
    await signInAdmin(t, admin)
    const used = totpNow(admin.secret, T0.getTime())

    // Same code, same 30-second window, from another browser.
    t.clock.setNow(new Date(T0.getTime() + 61_000))
    const c2 = client(t)
    await c2.post('/auth/otp/request', { phone: admin.phone }).expect(202)
    await c2.post('/auth/otp/verify', { phone: admin.phone, code: t.sms.lastCode(admin.phone) }).expect(200)
    t.clock.setNow(T0)
    const replay = await c2.post('/auth/mfa/verify', { code: used })
    expect(replay.status).toBe(401)
    expect((await c2.get('/admin/overview')).status).toBe(404)
  })

  it('ends the half-signed-in session after five wrong codes', async () => {
    const admin = await makeAdmin(t)
    const c = client(t)
    await c.post('/auth/otp/request', { phone: admin.phone }).expect(202)
    await c.post('/auth/otp/verify', { phone: admin.phone, code: t.sms.lastCode(admin.phone) }).expect(200)
    for (let i = 0; i < 5; i++) expect((await c.post('/auth/mfa/verify', { code: '000000' })).status).toBe(401)
    expect((await c.post('/auth/mfa/verify', { code: totpNow(admin.secret, t.clock.now().getTime()) })).status).toBe(401)
    expect((await c.get('/auth/session')).status).toBe(401)
    expect(await t.prisma.auditLog.count({ where: { action: 'admin.mfa_failed' } })).toBe(5)
  })

  it('gives admins short sessions: 10 minutes to finish MFA, 30 idle minutes after', async () => {
    const admin = await makeAdmin(t)
    const pending = client(t)
    await pending.post('/auth/otp/request', { phone: admin.phone }).expect(202)
    await pending.post('/auth/otp/verify', { phone: admin.phone, code: t.sms.lastCode(admin.phone) }).expect(200)
    t.clock.advance(11 * MIN)
    expect((await pending.post('/auth/mfa/verify', { code: totpNow(admin.secret, t.clock.now().getTime()) })).status).toBe(401)

    t.clock.advance(MIN)
    const c = await signInAdmin(t, admin)
    t.clock.advance(31 * MIN)
    expect((await c.get('/admin/overview')).status).toBe(404)
  })

  it('cannot be used by a household or worker account', async () => {
    const c = await signIn(t, { role: 'household' })
    expect((await c.post('/auth/mfa/verify', { code: '123456' })).status).toBe(401)
  })
})
