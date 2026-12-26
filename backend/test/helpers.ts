import { deflateSync } from 'node:zlib'
import type { NestExpressApplication } from '@nestjs/platform-express'
import request from 'supertest'
import { expect, inject } from 'vitest'
import type { SmsProvider } from '../src/auth/sms.provider.js'
import { createApp } from '../src/bootstrap.js'
import { Clock } from '../src/common/clock.js'
import { deriveKey, encrypt } from '../src/common/crypto.js'
import { PrismaService } from '../src/common/prisma.service.js'
import { RateLimiter } from '../src/common/rate-limit.js'
import { dhakaDate } from '../src/common/time.js'
import { base32Decode, generateTotpSecret, hotp, totpStep } from '../src/common/totp.js'
import { loadConfig, type AppConfig } from '../src/config/env.js'
import { signPayload } from '../src/modules/payments.service.js'

export const ORIGIN = 'http://localhost:3000'

export const SECRETS = {
  OTP_PEPPER: 'test-otp-pepper-0123456789abcdefghijklmnop',
  DATA_ENCRYPTION_KEY: 'test-data-key-0123456789abcdefghijklmnopq',
  BLIND_INDEX_KEY: 'test-blind-index-0123456789abcdefghijklmn',
  SIGNING_SECRET: 'test-signing-0123456789abcdefghijklmnopqrs',
  IVR_WEBHOOK_SECRET: 'test-ivr-hook-0123456789abcdefghijklmnopq',
  PAYMENT_WEBHOOK_SECRET: 'test-pay-hook-0123456789abcdefghijklmnopq',
}

export function testConfig(overrides: Record<string, string> = {}): AppConfig {
  return loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'error', DATABASE_URL: inject('databaseUrl'), FRONTEND_ORIGIN: ORIGIN, TRUST_PROXY: 'false', DEMO_MODE: 'true', ...SECRETS, ...overrides })
}

/** Captures every SMS instead of sending it. */
export class FakeSms implements SmsProvider {
  readonly name = 'fake'
  sent: { phone: string; message: string }[] = []
  async send(phone: string, message: string): Promise<void> {
    this.sent.push({ phone, message })
  }
  lastCode(phone: string): string | undefined {
    const m = [...this.sent].reverse().find((s) => s.phone === phone)
    return m?.message.match(/\b(\d{6})\b/)?.[1]
  }
}

export type TestApp = {
  app: NestExpressApplication
  config: AppConfig
  sms: FakeSms
  clock: Clock
  prisma: PrismaService
  server: ReturnType<NestExpressApplication['getHttpServer']>
  reset(): Promise<void>
  close(): Promise<void>
}

export async function truncateAll(prisma: PrismaService) {
  const rows = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`
  await prisma.$executeRawUnsafe(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`)
}

export async function startApp(overrides: Record<string, string> = {}, opts: { realSms?: boolean } = {}): Promise<TestApp> {
  const config = testConfig(overrides)
  const sms = new FakeSms()
  const app = await createApp(config, { logger: false, ...(opts.realSms ? {} : { sms }) })
  await app.init()
  const prisma = app.get(PrismaService)
  const clock = app.get(Clock)
  const limiter = app.get(RateLimiter)
  return {
    app,
    config,
    sms,
    clock,
    prisma,
    server: app.getHttpServer(),
    async reset() {
      await truncateAll(prisma)
      clock.setNow(null)
      limiter.reset()
      sms.sent = []
    },
    close: () => app.close(),
  }
}

/** A browser-like client: keeps the session cookie and sends the CSRF header and Origin. */
export function client(t: TestApp) {
  const agent = request.agent(t.server)
  const h = (r: request.Test) => r.set('X-Requested-With', 'shohayok').set('Origin', ORIGIN)
  return {
    agent,
    get: (path: string) => h(agent.get(`/api${path}`)),
    post: (path: string, body?: object) => h(agent.post(`/api${path}`)).send(body ?? {}),
    patch: (path: string, body?: object) => h(agent.patch(`/api${path}`)).send(body ?? {}),
  }
}
export type Client = ReturnType<typeof client>

let phoneSeq = 0
/** A fresh valid Bangladesh mobile number for each sign-in. */
export const nextPhone = () => `0181${String(++phoneSeq).padStart(7, '0')}`

export async function signIn(t: TestApp, opts: { phone?: string; role?: 'household' | 'worker'; consent?: boolean } = {}) {
  const phone = opts.phone ?? nextPhone()
  const c = client(t)
  const r1 = await c.post('/auth/otp/request', { phone }).expect(202)
  const code = (r1.body.demoCode as string | undefined) ?? t.sms.lastCode(phone)
  await c.post('/auth/otp/verify', { phone, code }).expect(200)
  if (opts.role) await c.post('/auth/role', { role: opts.role }).expect(200)
  if (opts.role && opts.consent !== false) await c.post('/auth/consent', { version: '2026-12-v1', language: 'en' }).expect(200)
  return Object.assign(c, { phone })
}

export function totpNow(secret: string, nowMs: number): string {
  return hotp(base32Decode(secret), totpStep(nowMs))
}

/** The same steps as `npm run admin:create`. */
export async function makeAdmin(t: TestApp, phone = nextPhone()) {
  const secret = generateTotpSecret()
  const user = await t.prisma.user.create({ data: { phone, role: 'ADMIN', language: 'en' } })
  const key = deriveKey(t.config.DATA_ENCRYPTION_KEY, 'field-encryption')
  await t.prisma.user.update({ where: { id: user.id }, data: { totpSecretEnc: encrypt(key, secret, `user.totp:${user.id}`) } })
  return { user, secret, phone }
}

export async function signInAdmin(t: TestApp, admin: { phone: string; secret: string }) {
  const c = client(t)
  const r1 = await c.post('/auth/otp/request', { phone: admin.phone }).expect(202)
  expect(r1.body.demoCode).toBeUndefined()
  await c.post('/auth/otp/verify', { phone: admin.phone, code: t.sms.lastCode(admin.phone) }).expect(200)
  await c.post('/auth/mfa/verify', { code: totpNow(admin.secret, t.clock.now().getTime()) }).expect(200)
  return c
}

// ---------- images ----------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf: Buffer): number {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

/** A real, valid PNG. Different seeds give different bytes (so different hashes). */
export function png(width: number, height: number, seed = 1, text?: string): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  const rowLen = 1 + width * 3
  const raw = Buffer.alloc(rowLen * height, seed & 0xff)
  for (let y = 0; y < height; y++) raw[y * rowLen] = 0
  raw.writeUInt32BE(seed >>> 0, 1)
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr)]
  if (text) parts.push(chunk('tEXt', Buffer.from(`Software\0${text}`, 'latin1')))
  parts.push(chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)))
  return Buffer.concat(parts)
}

// ---------- fixtures through the real API ----------

export const today = (t: TestApp) => dhakaDate(t.clock.now())

export function workerProfile(overrides: Record<string, unknown> = {}) {
  return {
    nameBn: 'রেহানা আক্তার',
    nameEn: 'Rehana Akter',
    gender: 'female',
    area: 'dhanmondi',
    services: ['part-time'],
    languages: ['bn'],
    yearsExperience: 4,
    preferredStart: '07:00',
    preferredEnd: '19:00',
    expectedWage: 8000,
    previousWage: 4500,
    availableFrom: '2026-01-01',
    emergencyContact: { name: 'Shirin Akter', relation: 'sister', phone: '01911000001' },
    payout: { channel: 'bkash', account: '01911000002' },
    ...overrides,
  }
}

let nidSeq = 0
export async function verifyWorker(t: TestApp, c: Client, opts: { dob?: string; nid?: string; name?: string; doc?: Buffer; selfie?: Buffer } = {}) {
  nidSeq += 1
  const dob = opts.dob ?? '1995-05-05'
  const nid = opts.nid ?? `${String(1_000_000_000 + nidSeq * 7919)}`.slice(0, 10)
  return c.agent
    .post('/api/worker/verification')
    .set('X-Requested-With', 'shohayok')
    .set('Origin', ORIGIN)
    .field('documentType', 'smart')
    .field('name', opts.name ?? 'Rehana Akter')
    .field('nid', nid)
    .field('dob', dob)
    .field('fatherName', 'Abdul Jabbar')
    .attach('document', opts.doc ?? png(1200, 800, 1000 + nidSeq), { filename: 'nid.png', contentType: 'image/png' })
    .attach('selfie', opts.selfie ?? png(640, 640, 5000 + nidSeq), { filename: 'selfie.png', contentType: 'image/png' })
}

/** A signed-in worker who joined and passed verification (badge: bronze). */
export async function verifiedWorker(t: TestApp, profile: Record<string, unknown> = {}) {
  const c = await signIn(t, { role: 'worker' })
  await c.post('/worker/profile', workerProfile(profile)).expect(201)
  const v = await verifyWorker(t, c)
  expect(v.status, JSON.stringify(v.body)).toBe(201)
  if (t.config.DEMO_MODE) expect(v.body.status).toBe('auto-approved')
  else {
    // Outside the demo a person clears every ID check.
    expect(v.body.status).toBe('needs-review')
    const admin = await signInAdmin(t, await makeAdmin(t))
    await admin.post(`/admin/verification/${v.body.id}/decision`, { decision: 'approve', note: '' }).expect(200)
  }
  const me = await c.get('/worker/me').expect(200)
  return Object.assign(c, { workerId: me.body.id as string })
}

export function signed(secret: string, body: object, nowMs: number) {
  const raw = JSON.stringify(body)
  return { raw, signature: signPayload(secret, raw, nowMs) }
}

// ---------- the booking flow, for tests that need a live contract ----------

export const BOOKING = { services: ['part-time'], schedule: 'part-time', area: 'dhanmondi', flat: '2bhk', tasks: ['sweep-mop', 'dishes'], hoursPerDay: 4, startTime: '08:00', specialNeeds: null, language: 'bn', genderPreference: 'female' }

export async function household(t: TestApp) {
  const h = await signIn(t, { role: 'household' })
  await h.patch('/household/me', { nameBn: 'তানভীর আহমেদ', nameEn: 'Tanvir Ahmed', area: 'dhanmondi', address: 'House 12, Road 5, Dhanmondi, Dhaka' }).expect(200)
  return h
}

/** Signs a contract with a one-time code sent to the signer's own phone (on screen in demo mode). */
export async function signContract(t: TestApp, c: Client & { phone: string }, key: string, status = 200) {
  const otp = await c.post(`/contracts/${key}/otp`).expect(202)
  const code = (otp.body.demoCode as string | undefined) ?? t.sms.lastCode(c.phone)
  return c.post(`/contracts/${key}/accept`, { code }).expect(status)
}

/** Both sides signed; the quarter not yet paid. */
export async function signedContract(t: TestApp) {
  const worker = await verifiedWorker(t)
  const h = await household(t)
  const booking = await h.post('/bookings', BOOKING).expect(201)
  const draft = await h.post(`/bookings/${booking.body.id}/contracts`, { workerId: worker.workerId }).expect(201)
  const key = draft.body.key as string
  await signContract(t, h, key)
  await signContract(t, worker, key)
  return { worker, h, key, bookingId: booking.body.id as string }
}

/** Signed and paid through the sandbox (demo mode): the contract is live. */
export async function liveContract(t: TestApp) {
  const s = await signedContract(t)
  const pay = await s.h.post(`/contracts/${s.key}/checkout`, { method: 'bkash' }).set('Idempotency-Key', `sub-${s.key}-0001`).expect(200)
  await s.h.post(`/payments/${pay.body.payment.id}/sandbox`, { outcome: 'succeeded' }).expect(200)
  return s
}
