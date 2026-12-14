import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { dhakaInstant } from '../../src/common/time.js'
import { BOOKING, client, household, liveContract, makeAdmin, png, signIn, signInAdmin, startApp, verifiedWorker, verifyWorker, workerProfile, type TestApp } from '../helpers.js'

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

async function joined(profile: Record<string, unknown> = {}) {
  const c = await signIn(t, { role: 'worker' })
  await c.post('/worker/profile', workerProfile(profile)).expect(201)
  return c
}

async function admin() {
  return signInAdmin(t, await makeAdmin(t))
}

describe('Joining and private details', () => {
  it('joins without an emergency contact or payout account, and adds them later', async () => {
    const c = await signIn(t, { role: 'worker' })
    const { emergencyContact: _contact, payout: _payout, ...body } = workerProfile({ age: 29 })
    await c.post('/worker/profile', body).expect(201)
    let me = await c.get('/worker/me').expect(200)
    expect(me.body.age).toBe(29)
    expect(me.body.private.emergencyContact).toBeNull()
    expect(me.body.private.payout).toBeNull()

    await c.patch('/worker/me', { emergencyContact: { name: 'Shirin Akter', relation: 'sister', phone: '01911000001' } }).expect(200)
    await c.patch('/worker/me', { payout: { channel: 'nagad', account: '01911000002' } }).expect(200)
    me = await c.get('/worker/me').expect(200)
    expect(me.body.private.emergencyContact).toMatchObject({ name: 'Shirin Akter', relation: 'sister' })
    expect(me.body.private.payout).toEqual({ channel: 'nagad', accountMasked: '••••••••002' })
    // Only masked numbers ever leave the server.
    expect(JSON.stringify(me.body)).not.toMatch(/01911000001|01911000002/)

    // Setting the first account is quiet; replacing it texts her own number.
    const before = t.sms.sent.length
    await c.patch('/worker/me', { payout: { channel: 'bkash', account: '01911000003' } }).expect(200)
    expect(t.sms.sent.slice(before)).toEqual([{ phone: c.phone, message: expect.stringContaining('wage account was changed') }])
    const actions = (await t.prisma.auditLog.findMany({ where: { action: { startsWith: 'worker.' } } })).map((a) => a.action).sort()
    expect(actions).toEqual(['worker.contact.set', 'worker.payout.changed', 'worker.payout.set'])
  })

  it('refuses anyone who says they are under 18', async () => {
    const c = await signIn(t, { role: 'worker' })
    const r = await c.post('/worker/profile', workerProfile({ age: 16 }))
    expect(r.status).toBe(400)
    expect(r.body.error.code).toBe('validation_failed')
    expect((await c.get('/worker/me')).status).toBe(403)
  })

  it('keeps what an edit leaves out', async () => {
    const c = await joined({ isMother: true, childrenInSchool: 2, visibleFields: ['photo', 'age'] })
    const { previousWage: _wage, ...edit } = workerProfile({ expectedWage: 9000 })
    await c.post('/worker/profile', edit).expect(201)
    const w = await t.prisma.worker.findFirstOrThrow({ where: { user: { phone: c.phone } } })
    expect([w.isMother, w.childrenInSchool, w.visibleFields, w.previousWage, w.expectedWage]).toEqual([true, 2, ['photo', 'age'], 4500, 9000])
  })

  it('keeps the age read from the ID once she is verified', async () => {
    const c = await joined({ age: 40 })
    expect((await verifyWorker(t, c, { dob: '1995-05-05' })).status).toBe(201)
    await c.post('/worker/profile', workerProfile({ age: 45 })).expect(201)
    const me = await c.get('/worker/me').expect(200)
    expect(me.body.age).toBe(31)
  })
})

describe('ID upload checks', () => {
  it('accepts only real JPEG, PNG or WebP photos', async () => {
    const c = await joined()
    const pdf = await verifyWorker(t, c, { doc: Buffer.from('%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF') })
    expect(pdf.status).toBe(422)
    expect(pdf.body.error.code).toBe('upload_type')
    // An HTML page named nid.png and sent as image/png is still refused.
    const html = await verifyWorker(t, c, { selfie: Buffer.from('<html><script>alert(1)</script></html>') })
    expect(html.status).toBe(422)
    const svg = await verifyWorker(t, c, { doc: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>') })
    expect(svg.status).toBe(422)
    expect(await t.prisma.verificationCase.count()).toBe(0)
  })

  it('refuses a photo over 5 MB before reading it', async () => {
    const c = await joined()
    const big = Buffer.concat([png(1200, 800, 1), Buffer.alloc(5 * 1024 * 1024 + 10)])
    const r = await verifyWorker(t, c, { doc: big })
    expect(r.status).toBe(413)
    expect(r.body.error.code).toBe('payload_too_large')
  })

  it('refuses extra files and unknown fields', async () => {
    const c = await joined()
    const extra = await c.agent
      .post('/api/worker/verification')
      .set('X-Requested-With', 'shohayok')
      .set('Origin', 'http://localhost:3000')
      .field('documentType', 'smart')
      .field('name', 'Rehana Akter')
      .field('nid', '1234567890')
      .field('dob', '1995-05-05')
      .field('fatherName', 'Abdul Jabbar')
      .field('role', 'ADMIN')
      .attach('document', png(1200, 800, 2), { filename: 'nid.png', contentType: 'image/png' })
      .attach('selfie', png(640, 640, 3), { filename: 'selfie.png', contentType: 'image/png' })
    expect(extra.status).toBe(400)
    const third = await c.agent
      .post('/api/worker/verification')
      .set('X-Requested-With', 'shohayok')
      .set('Origin', 'http://localhost:3000')
      .attach('other', png(10, 10, 4), { filename: 'x.png', contentType: 'image/png' })
    expect(third.status).toBe(400)
  })

  it('takes a long Bangla name: the form limit counts bytes, and a Bangla letter is 3', async () => {
    const c = await joined()
    const name = 'আ'.repeat(80)
    const r = await verifyWorker(t, c, { name })
    expect(r.status).toBe(201)
    expect(r.body.ocr[0].value.bn).toBe(name)
  })

  it('checks the NID number and the date of birth', async () => {
    const c = await joined()
    expect((await verifyWorker(t, c, { nid: '12345' })).body.error.code).toBe('nid_invalid')
    expect((await verifyWorker(t, c, { dob: '2027-01-01' })).body.error.code).toBe('dob_invalid')
  })

  it('stores no photos and no readable NID, birth date or parent name', async () => {
    const c = await joined()
    const r = await verifyWorker(t, c, { nid: '1987654321', dob: '1990-02-03' })
    expect(r.status).toBe(201)
    expect(r.body.ocr.find((o: { field: { en: string } }) => o.field.en === 'Date of birth').value.en).toBe('1990-02-03')
    const [row] = await t.prisma.$queryRawUnsafe<Record<string, unknown>[]>('SELECT * FROM "VerificationCase"')
    const stored = JSON.stringify(row)
    expect(stored).not.toContain('1987654321')
    expect(stored).not.toContain('1990-02-03')
    expect(stored).not.toContain('Abdul Jabbar')
    expect(row.imageSha256).toEqual([expect.stringMatching(/^[0-9a-f]{64}$/), expect.stringMatching(/^[0-9a-f]{64}$/)])
    // Her own view shows the masked number only.
    const mine = await c.get('/worker/verification').expect(200)
    expect(JSON.stringify(mine.body)).not.toContain('1987654321')
    expect(JSON.stringify(mine.body)).toContain('•••••••321')
  })

  it('blocks anyone under 18, and no reviewer can approve them', async () => {
    const c = await joined()
    const r = await verifyWorker(t, c, { dob: '2010-06-01' })
    expect(r.status).toBe(201)
    expect(r.body.status).toBe('blocked-review')
    const me = await c.get('/worker/me').expect(200)
    expect(me.body.badge).toBeNull()
    // Not bookable while blocked.
    const h = await household(t)
    const b = await h.post('/bookings', BOOKING).expect(201)
    const m = await h.get(`/bookings/${b.body.id}/matches`).expect(200)
    expect(m.body.map((x: { worker: { id: string } }) => x.worker.id)).not.toContain(me.body.id)
    expect((await h.get(`/workers/${me.body.id}`)).status).toBe(404)

    const a = await admin()
    const queue = await a.get('/admin/verification').expect(200)
    expect(queue.body[0]).toMatchObject({ id: r.body.id, status: 'blocked-review' })
    const approve = await a.post(`/admin/verification/${r.body.id}/decision`, { decision: 'approve' })
    expect(approve.status).toBe(400)
    expect(approve.body.error.code).toBe('under_age')
    expect((await a.post(`/admin/verification/${r.body.id}/decision`, { decision: 'reject' })).status).toBe(400)
    await a.post(`/admin/verification/${r.body.id}/decision`, { decision: 'reject', note: 'Under 18: cannot be placed' }).expect(200)
    expect((await a.post(`/admin/verification/${r.body.id}/decision`, { decision: 'reject', note: 'Again, twice' })).status).toBe(409)
    expect((await t.prisma.worker.findUniqueOrThrow({ where: { id: me.body.id } })).status).toBe('SUSPENDED')
    expect(await t.prisma.auditLog.count({ where: { action: 'verification.reject' } })).toBe(1)
  })

  it('sends a reused NID, a reused photo or an edited ID to a person', async () => {
    const first = await joined()
    const selfie = png(640, 640, 777)
    expect((await verifyWorker(t, first, { nid: '5550001112', selfie })).status).toBe(201)

    const sameNid = await verifyWorker(t, await joined(), { nid: '5550001112' })
    expect(sameNid.body).toMatchObject({ status: 'needs-review', duplicate: 'possible' })

    const samePhoto = await verifyWorker(t, await joined(), { selfie })
    expect(samePhoto.body).toMatchObject({ status: 'needs-review', duplicate: 'possible' })

    const edited = await verifyWorker(t, await joined(), { doc: png(1200, 800, 4242, 'Adobe Photoshop 25.0') })
    expect(edited.body).toMatchObject({ status: 'needs-review', tamper: 'suspicious' })

    // Admin sees the reasons, never the full NID.
    const a = await admin()
    const queue = await a.get('/admin/verification').expect(200)
    expect(JSON.stringify(queue.body)).not.toContain('5550001112')
    expect(queue.body.filter((v: { status: string }) => v.status === 'needs-review')).toHaveLength(3)
    await a.post(`/admin/verification/${edited.body.id}/decision`, { decision: 'approve' }).expect(200)
    expect(await t.prisma.worker.count({ where: { status: 'ACTIVE' } })).toBe(2)
  })

  it('takes one submission at a time', async () => {
    const c = await joined()
    expect((await verifyWorker(t, c, { doc: png(1200, 800, 99, 'GIMP 2.10') })).body.status).toBe('needs-review')
    const again = await verifyWorker(t, c)
    expect(again.status).toBe(409)
    expect(again.body.error.code).toBe('verification_pending')
    const done = await verifiedWorker(t)
    expect((await verifyWorker(t, done)).body.error.code).toBe('already_verified')
  })
})

describe('QR gate pass', () => {
  it('shows a guard only what a gate needs, and rejects a forged pass', async () => {
    const w = await verifiedWorker(t)
    const pass = await w.get('/worker/gate-pass').expect(200)
    expect(pass.body.url).toContain('/pass?t=')
    const scan = await request(t.server).get(`/api/gate-pass/${pass.body.token}`).expect(200)
    expect(scan.body.valid).toBe(true)
    expect(Object.keys(scan.body.worker).sort()).toEqual(['badge', 'initials', 'name', 'plateId', 'services', 'verifiedOn'])
    expect(JSON.stringify(scan.body)).not.toMatch(/phone|nid|address|01\d{9}/i)

    const [body, sig] = (pass.body.token as string).split('.')
    const forged = `${body.slice(0, -2)}AA.${sig}`
    expect((await request(t.server).get(`/api/gate-pass/${forged}`).expect(200)).body.valid).toBe(false)
    expect((await request(t.server).get(`/api/gate-pass/<script>`)).status).toBe(400)

    // Expired after its time, and dead once the worker is suspended.
    t.clock.setNow(new Date(Date.parse(pass.body.expiresAt) + 1000))
    expect((await request(t.server).get(`/api/gate-pass/${pass.body.token}`).expect(200)).body.valid).toBe(false)
    t.clock.setNow(dhakaInstant('2026-12-13', '10:05'))
    await t.prisma.worker.update({ where: { id: w.workerId }, data: { status: 'SUSPENDED' } })
    expect((await request(t.server).get(`/api/gate-pass/${pass.body.token}`).expect(200)).body.valid).toBe(false)
  })
})

describe('SOS and support cases', () => {
  it('raises an SOS, tells her emergency contact, and reaches the safety desk', async () => {
    const { worker } = await liveContract(t)
    const sos = await worker.post('/sos', { location: { lat: 23.7461, lng: 90.376 } }).expect(201)
    expect(sos.body).toMatchObject({ status: 'open', contactNotified: true })
    expect(sos.body.id).toMatch(/^sos-\d+$/)
    expect(t.sms.sent.some((m) => m.phone === '01911000001' && m.message.includes('SOS'))).toBe(true)
    // The SMS names her but carries no location or address.
    expect(t.sms.sent.find((m) => m.phone === '01911000001')!.message).not.toMatch(/23\.74|90\.37/)

    const a = await admin()
    const list = await a.get('/admin/sos').expect(200)
    expect(list.body[0]).toMatchObject({ id: sos.body.id, status: 'open', hasLocation: true, contactNotified: true })
    await a.post(`/admin/sos/${sos.body.id}/handle`).expect(200)
    expect((await a.post(`/admin/sos/${sos.body.id}/handle`)).status).toBe(404)
    expect(await t.prisma.auditLog.count({ where: { action: { in: ['sos.raised', 'sos.handled'] } } })).toBe(2)
  })

  it('ignores a shift id that is not hers', async () => {
    const { worker } = await liveContract(t)
    const other = await liveContract(t)
    const theirs = await t.prisma.shift.findFirstOrThrow({ where: { contractId: other.key } })
    await worker.post('/sos', { shiftId: theirs.id }).expect(201)
    const alert = await t.prisma.sosAlert.findFirstOrThrow({ where: { workerId: worker.workerId } })
    expect(alert.shiftId).toBeNull()
    expect((await worker.post('/sos', { shiftId: theirs.id, extra: 1 })).status).toBe(400)
  })

  it('keeps her complaint encrypted, away from the household, and in front of the right desk', async () => {
    const { worker, h } = await liveContract(t)
    const text = 'Madam shouts at me and keeps my salary'
    const opened = await worker.post('/support/cases', { type: 'unpaid', details: text, anonymous: true }).expect(201)
    expect(opened.body).toMatchObject({ status: 'open', anonymous: true })
    const row = await t.prisma.supportCase.findFirstOrThrow({ where: { code: opened.body.id } })
    expect(JSON.stringify(row)).not.toContain('shouts')

    expect((await h.get('/support/cases').expect(200)).body).toEqual([])
    const a = await admin()
    const cases = await a.get('/admin/cases').expect(200)
    expect(cases.body.find((c: { id: string }) => c.id === opened.body.id).description).toBe(text)
    await a.patch(`/admin/cases/${opened.body.id}`, { status: 'in-progress' }).expect(200)
    const mine = await worker.get('/support/cases').expect(200)
    expect(mine.body[0]).toMatchObject({ id: opened.body.id, status: 'in-progress' })
  })

  it('hands a frightened message straight to a person', async () => {
    const w = await verifiedWorker(t)
    const r = await w.post('/support/chat', { text: 'He locked the door and I am scared, please help' }).expect(200)
    expect(r.body).toMatchObject({ intent: 'safety', handoff: true })
    expect(r.body.case.id).toMatch(/^C-\d+$/)
    const calm = await w.post('/support/chat', { text: 'How do I book a shift?' }).expect(200)
    expect(calm.body.case).toBeNull()
  })

  it('keeps a call-back number encrypted, shows it to the person who calls, and closes it', async () => {
    const guest = client(t)
    await guest.post('/callbacks', { phone: '01711 000 123', preferredTime: 'evening' }).expect(202)
    // A bad number gets the same answer and is not kept.
    expect((await guest.post('/callbacks', { phone: '12345', preferredTime: 'morning' }).expect(202)).body).toEqual({ received: true })
    const row = await t.prisma.callbackRequest.findFirstOrThrow()
    expect(JSON.stringify(row)).not.toContain('01711000123')
    expect(await t.prisma.callbackRequest.count()).toBe(1)

    const a = await admin()
    const list = await a.get('/admin/callbacks').expect(200)
    expect(list.body).toEqual([{ id: row.id, phone: '01711000123', preferredTime: 'evening', createdAt: expect.any(String) }])
    await a.post(`/admin/callbacks/${row.id}/done`, {}).expect(200)
    expect((await a.get('/admin/callbacks').expect(200)).body).toEqual([])
    expect((await a.post(`/admin/callbacks/${row.id}/done`, {})).status).toBe(404)
    expect(await t.prisma.auditLog.count({ where: { action: 'callback.called', targetId: row.id } })).toBe(1)
  })
})
