/**
 * Builds the labelled synthetic demo world (every row has synthetic = true).
 *
 *   npm run db:seed                       seed an empty database
 *   npm run demo:reset                    wipe everything except admin accounts, then seed
 *   npm run demo:reset -- --start=now     put Rehana's shift today at the current time
 *
 * Nothing here is shown as real: names, phones and records are made up. Scores, badges,
 * tiers and impact numbers are not typed in; the API computes them from these records.
 */
import 'reflect-metadata'
import { existsSync } from 'node:fs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, type Prisma } from '../generated/prisma/client.js'
import { classify } from '../src/ai/distress.js'
import { decide } from '../src/ai/verification.js'
import { Clock } from '../src/common/clock.js'
import { CryptoService } from '../src/common/crypto.service.js'
import { bnDigits, L } from '../src/common/localized.js'
import { maskPhone } from '../src/common/phone.js'
import { addDays, ageOn, dateOnly, dhakaDate, dhakaInstant, dhakaMinutes, fromMinutes, toMinutes, weekday } from '../src/common/time.js'
import { loadConfig } from '../src/config/env.js'
import { AREA_IDS, AREA_NAMES, CONTRACT_LEAVE, CONTRACT_NOTICE, DUTIES, PLAN, type AreaId } from '../src/domain/catalog.js'
import { fairWage } from '../src/domain/fair-wage.js'
import { LESSONS } from '../src/domain/lessons.js'
import { CASE_TYPES, OWNERS, type CaseTypeId } from '../src/domain/roster.js'
import { ReputationService } from '../src/modules/reputation.service.js'
import { FIRST_NAMES_F, FIRST_NAMES_M, HOUSEHOLD_NAMES, LAST_NAMES, NAMED, REVIEW_POOL, type NamedWorker } from './seed/named.js'
import { lateCountFor, lateMask, ratingsFor, rng, shiftRow, workdaysBefore, type Rng, type ShiftSpec } from './seed/world.js'

if (existsSync('.env')) process.loadEnvFile('.env')
const config = loadConfig()
const args = process.argv.slice(2)
const RESET = args.includes('--reset')
if (config.isProduction && !args.includes('--i-know-this-wipes-data')) {
  console.error('Refusing to seed a production database. Pass --i-know-this-wipes-data if this really is a demo deployment.')
  process.exit(1)
}
const startArg = args.find((a) => a.startsWith('--start='))?.slice('--start='.length)

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.DATABASE_URL }) })
const crypto = new CryptoService(config)
const clock = new Clock()
const reputation = new ReputationService(prisma as never, clock)
const NOW = clock.now()
const TODAY = dhakaDate(NOW)
const R = rng(20261213)
const DAY = 86_400_000
const HOUR = 3_600_000

const SYN = { synthetic: true } as const
const at = (date: string, time: string) => dhakaInstant(date, time)
const nowHHMM = () => fromMinutes(Math.floor(dhakaMinutes(NOW) / 15) * 15)

let contractSeq = 0
let verificationSeq = 100
let phoneSeq = 0
let householdSeq = 0
/** Synthetic numbers in one made-up block; they are never sent an SMS (see OtpService). */
const nextPhone = () => `01799${String(++phoneSeq).padStart(6, '0')}`

/** A review text for a rating, varied by position so the texts are not all the same. */
function reviewText(rating: number, i: number) {
  const options = REVIEW_POOL.filter((p) => p.rating === rating)
  return options.length ? options[i % options.length] : REVIEW_POOL[0]
}

async function wipe() {
  await prisma.$executeRawUnsafe(
    `TRUNCATE "OtpChallenge","Consent","Household","Worker","VerificationCase","Booking","Contract","Subscription","Payment","Payout","Payslip","Shift","HotlineCall","SosAlert","SafetyAlert","Review","HouseholdRating","LessonAttempt","Certificate","FinanceRequest","BenefitGrant","SupportCase","CallbackRequest","Counter" RESTART IDENTITY CASCADE`,
  )
  // Admins are kept (they come only from the admin CLI); everyone else goes.
  await prisma.user.deleteMany({ where: { OR: [{ role: null }, { role: { not: 'ADMIN' } }] } })
  await prisma.session.updateMany({ where: { revokedAt: null }, data: { revokedAt: NOW } })
  await prisma.auditLog.create({ data: { action: 'demo.reset', meta: { at: NOW.toISOString() } } })
}

// ---------- people ----------

async function makeUser(phone: string, role: 'HOUSEHOLD' | 'WORKER', name: string, created: Date) {
  return prisma.user.create({
    data: {
      phone,
      role,
      displayName: name,
      consentVersion: '2026-12-v1',
      consentAt: created,
      language: 'bn',
      createdAt: created,
      ...SYN,
      consents: { create: { version: '2026-12-v1', role, language: 'bn', createdAt: created } },
    },
  })
}

type HouseholdRow = { id: string; areaId: string }

async function makeHousehold(id: string, phone: string, nameBn: string, nameEn: string, areaId: string, created: Date, address = true): Promise<HouseholdRow> {
  const u = await makeUser(phone, 'HOUSEHOLD', nameEn, created)
  const street = `House ${R.int(1, 99)}, Road ${R.int(1, 30)}, ${AREA_NAMES[areaId as AreaId].en}, Dhaka`
  return prisma.household.create({
    data: { id, userId: u.id, nameBn, nameEn, areaId, addressEnc: address ? crypto.encrypt(street, 'household.address') : null, addressVerifiedAt: address ? created : null, createdAt: created, ...SYN },
    select: { id: true, areaId: true },
  })
}

async function genericHousehold(areaId: string, created: Date) {
  const [bn, en] = R.pick(HOUSEHOLD_NAMES)
  householdSeq += 1
  return makeHousehold(`h-g${String(householdSeq).padStart(3, '0')}`, nextPhone(), bn, en, areaId, created)
}

type WorkerSeed = {
  id: string
  phone: string
  nameBn: string
  nameEn: string
  initials: string
  gender: 'female' | 'male'
  age: number
  areaId: string
  plateNo: number
  services: string[]
  languages: string[]
  yearsExperience: number
  expectedWage: number
  previousWage: number
  availableFrom: string
  visibleFields: string[]
  status: 'ACTIVE' | 'PENDING_VERIFICATION' | 'DRAFT'
  verifiedAt: Date | null
  created: Date
  payout: 'bkash' | 'nagad' | 'dbbl'
  isMother: boolean
  children: number
  voice: boolean
  preferredStart?: string
  preferredEnd?: string
}

async function makeWorker(w: WorkerSeed) {
  const u = await makeUser(w.phone, 'WORKER', w.nameEn, w.created)
  return prisma.worker.create({
    data: {
      id: w.id,
      userId: u.id,
      nameBn: w.nameBn,
      nameEn: w.nameEn,
      initials: w.initials,
      gender: w.gender,
      age: w.age,
      areaId: w.areaId,
      plateNo: w.plateNo,
      services: w.services,
      languages: w.languages,
      yearsExperience: w.yearsExperience,
      preferredStart: w.preferredStart ?? '07:00',
      preferredEnd: w.preferredEnd ?? '19:00',
      expectedWage: w.expectedWage,
      previousWage: w.previousWage,
      availableFrom: dateOnly(w.availableFrom),
      visibleFields: w.visibleFields,
      status: w.status,
      onboardingChannel: w.voice ? 'phone_call' : 'app',
      voiceOnboarded: w.voice,
      emergencyContactEnc: crypto.encryptJson({ name: 'Synthetic contact', relation: 'sister', phone: nextPhone() }, 'worker.emergencyContact'),
      payoutChannel: w.payout,
      payoutAccountEnc: crypto.encrypt(`01799${String(R.int(100_000, 999_999))}`, 'worker.payoutAccount'),
      savingsBalance: w.status === 'ACTIVE' ? R.int(0, 12) * 500 : 0,
      childrenInSchool: w.children,
      isMother: w.isMother,
      verifiedAt: w.verifiedAt,
      createdAt: w.created,
      ...SYN,
    },
  })
}

function ocrFor(nameBn: string, nameEn: string, nid: string, dob: string, father: string, conf: number[]) {
  const masked = `${'•'.repeat(Math.max(0, nid.length - 3))}${nid.slice(-3)}`
  return [
    { field: L('নাম', 'Name'), value: L(nameBn, nameEn), confidence: conf[0] },
    { field: L('এনআইডি নম্বর', 'NID number'), value: L(bnDigits(masked), masked), confidence: conf[1] },
    { field: L('জন্ম তারিখ', 'Date of birth'), value: L(bnDigits(dob), dob), confidence: conf[2] },
    { field: L('পিতার নাম', 'Father’s name'), value: L(father, father), confidence: conf[3] },
  ]
}

async function makeVerification(o: {
  code?: string
  workerId: string
  nameBn: string
  nameEn: string
  nid: string
  dob: string
  father: string
  conf?: number[]
  faceMatch?: number
  liveness?: boolean
  tamper?: 'clear' | 'suspicious'
  duplicateOf?: string | null
  submittedAt: Date
  decided?: 'approved' | 'rejected' | null
  police?: Date | null
  reference?: Date | null
}) {
  const conf = o.conf ?? [0.97, 0.98, 0.96, 0.95]
  const age = ageOn(o.dob, dhakaDate(o.submittedAt))
  const d = decide({
    ocr: [
      { field: 'name', value: o.nameEn, confidence: conf[0] },
      { field: 'nid', value: o.nid, confidence: conf[1] },
      { field: 'dob', value: o.dob, confidence: conf[2] },
      { field: 'father', value: o.father, confidence: conf[3] },
    ],
    faceMatch: o.faceMatch ?? 0.93,
    liveness: o.liveness ?? true,
    tamper: o.tamper ?? 'clear',
    registry: 'match',
    age,
    duplicate: !!o.duplicateOf,
  })
  const status = o.decided ?? d.status
  return prisma.verificationCase.create({
    data: {
      code: o.code ?? `v${++verificationSeq}`,
      workerId: o.workerId,
      documentType: 'smart',
      status,
      nidHash: crypto.blindIndex(o.nid, 'nid'),
      nidEnc: crypto.encrypt(o.nid, 'verification.nid'),
      dobEnc: crypto.encrypt(o.dob, 'verification.dob'),
      parentNameEnc: crypto.encrypt(o.father, 'verification.parentName'),
      ocr: ocrFor(o.nameBn, o.nameEn, o.nid, o.dob, o.father, conf),
      faceMatch: o.faceMatch ?? 0.93,
      liveness: o.liveness ?? true,
      tamper: o.tamper ?? 'clear',
      registry: 'match',
      age,
      duplicate: o.duplicateOf ? 'possible' : 'none',
      duplicateOfWorkerId: o.duplicateOf ?? null,
      flags: d.flags,
      imageSha256: [],
      policeClearanceAt: o.police ?? null,
      localReferenceAt: o.reference ?? null,
      submittedAt: o.submittedAt,
      decidedAt: status === 'auto_approved' ? o.submittedAt : o.decided ? new Date(o.submittedAt.getTime() + 3 * HOUR) : null,
      decisionNote: o.decided === 'rejected' ? 'Under 18: cannot be placed (SDG 8.7)' : null,
      ...SYN,
    },
  })
}

// ---------- work history ----------

type ContractSeed = { household: HouseholdRow; start: string; end: string; tasks: string[]; services: string[]; days: string[]; status: 'active' | 'ended' | 'replaced'; wage?: number }

async function makeContract(workerId: string, c: ContractSeed) {
  const hours = Math.round((toMinutes(c.end) - toMinutes(c.start)) / 60)
  const fw = fairWage({ area: c.household.areaId as AreaId, flat: '2bhk', tasks: c.tasks as never, hoursPerDay: hours })
  const wage = c.wage ?? fw.salary.mid
  const first = c.days[0] ?? addDays(TODAY, -30)
  const last = c.days[c.days.length - 1] ?? first
  const startedAt = at(addDays(first, -2), '10:00')
  const booking = await prisma.booking.create({
    data: {
      householdId: c.household.id,
      services: c.services,
      schedule: 'part-time',
      areaId: c.household.areaId,
      flat: '2bhk',
      tasks: c.tasks,
      hoursPerDay: hours,
      startTime: c.start,
      language: 'bn',
      genderPreference: 'any',
      fairLow: fw.salary.low,
      fairMid: fw.salary.mid,
      fairHigh: fw.salary.high,
      floor: fw.floor,
      status: 'contracted',
      createdAt: new Date(startedAt.getTime() - DAY),
      ...SYN,
    },
  })
  contractSeq += 1
  const contract = await prisma.contract.create({
    data: {
      code: `SH-${first.slice(0, 4)}-${String(contractSeq).padStart(4, '0')}`,
      bookingId: booking.id,
      householdId: c.household.id,
      workerId,
      wage,
      floor: fw.floor,
      rangeLow: fw.salary.low,
      rangeHigh: fw.salary.high,
      startTime: c.start,
      endTime: c.end,
      duties: c.tasks.map((t) => DUTIES[t as keyof typeof DUTIES]),
      leave: CONTRACT_LEAVE,
      notice: CONTRACT_NOTICE,
      status: c.status,
      householdAcceptedAt: startedAt,
      workerAcceptedAt: new Date(startedAt.getTime() + 2 * HOUR),
      activatedAt: new Date(startedAt.getTime() + 3 * HOUR),
      startDate: dateOnly(first),
      endedAt: c.status === 'active' ? null : at(last, '20:00'),
      endReason: c.status === 'replaced' ? 'replacement' : c.status === 'ended' ? 'not_needed' : null,
      createdAt: startedAt,
      ...SYN,
    },
  })
  // Quarterly subscriptions, renewed while the contract runs. Only the current one is linked.
  let subStart = new Date(startedAt.getTime() + 3 * HOUR)
  const until = c.status === 'active' ? NOW : at(last, '20:00')
  do {
    const ends = new Date(subStart.getTime() + PLAN.quarterDays * DAY)
    const current = c.status === 'active' && ends > NOW
    const sub = await prisma.subscription.create({
      data: { householdId: c.household.id, contractId: current ? contract.id : null, pricePerQuarter: PLAN.pricePerQuarter, welfareShare: PLAN.welfareFundPerQuarter, status: current ? 'active' : 'expired', startsAt: subStart, endsAt: ends, createdAt: subStart, ...SYN },
    })
    await prisma.payment.create({
      data: { householdId: c.household.id, contractId: contract.id, subscriptionId: sub.id, kind: 'subscription', method: R.pick(['bkash', 'nagad', 'card'] as const), amount: PLAN.pricePerQuarter, status: 'succeeded', provider: 'sandbox', providerRef: `seed_sub_${sub.id}`, idempotencyKey: `seed_sub_${sub.id}`, createdAt: subStart, completedAt: subStart, ...SYN },
    })
    subStart = ends
  } while (subStart < until)
  return contract
}

/** Salary for each finished month, paid on the 1st through the platform. */
async function payWages(contract: { id: string; householdId: string; wage: number }, worker: { id: string; payout: 'bkash' | 'nagad' | 'dbbl' }, days: string[]) {
  const months = [...new Set(days.map((d) => d.slice(0, 7)))]
  for (const month of months) {
    const payDay = `${addDays(`${month}-28`, 7).slice(0, 7)}-01`
    if (payDay > TODAY) continue
    const n = days.filter((d) => d.startsWith(month)).length
    const amount = Math.min(contract.wage, Math.round((contract.wage * n) / 26 / 10) * 10)
    const paidAt = at(payDay, '10:30')
    const p = await prisma.payment.create({
      data: { householdId: contract.householdId, contractId: contract.id, kind: 'salary', method: R.pick(['bkash', 'nagad'] as const), amount, period: month, status: 'succeeded', provider: 'sandbox', providerRef: `seed_sal_${contract.id}_${month}`, idempotencyKey: `seed_sal_${contract.id}_${month}`, createdAt: paidAt, completedAt: paidAt, ...SYN },
    })
    await prisma.payout.create({ data: { workerId: worker.id, paymentId: p.id, amount, channel: worker.payout, status: 'paid', paidAt, createdAt: paidAt, ...SYN } })
    await prisma.payslip.create({ data: { workerId: worker.id, contractId: contract.id, month, gross: amount, deductions: 0, net: amount, confirmedDays: n, createdAt: paidAt, ...SYN } })
  }
}

function specs(days: string[], start: string, end: string, late: boolean[], r: Rng): ShiftSpec[] {
  return days.map((date, i) => ({
    date,
    start,
    end,
    late: late[i] ? r.int(14, 25) : r.int(-6, 3),
    method: r.pick(['qr', 'otp', 'otp', 'missed-call'] as const),
    channel: r.chance(0.55) ? 'hotline' : 'app',
    overtime: 0,
    result: 'green',
  }))
}

async function insertShifts(rows: Prisma.ShiftCreateManyInput[]) {
  for (let i = 0; i < rows.length; i += 1000) await prisma.shift.createMany({ data: rows.slice(i, i + 1000) })
}

async function futureShifts(contractId: string, workerId: string, start: string, end: string, todayStart = start) {
  const rows: Prisma.ShiftCreateManyInput[] = []
  for (let i = 0; i < 14; i++) {
    const date = addDays(TODAY, i)
    if (weekday(date) === 5) continue
    const s = i === 0 ? todayStart : start
    rows.push({ contractId, workerId, date: dateOnly(date), start: s, end: i === 0 ? fromMinutes(toMinutes(s) + (toMinutes(end) - toMinutes(start))) : end, ...SYN })
  }
  await prisma.shift.createMany({ data: rows })
}

type Placed = { id: string; householdId: string; areaId: string; days: string[] }

async function addReviews(workerId: string, contracts: Placed[], ratings: number[], fixed: NamedWorker['reviews']) {
  const rows: Prisma.ReviewCreateManyInput[] = []
  const slots = contracts.flatMap((c) => c.days.filter((_, i) => i % 9 === 8).map((d) => ({ c, d })))
  ratings.forEach((rating, i) => {
    const f = fixed[i]
    if (f) {
      const c = contracts.find((x) => x.days[0] <= f.date && f.date <= x.days[x.days.length - 1]) ?? contracts[contracts.length - 1]
      rows.push({ workerId, contractId: c?.id ?? null, householdId: c?.householdId ?? null, authorBn: f.authorBn, authorEn: f.authorEn, rating, textBn: f.bn, textEn: f.en, date: dateOnly(f.date), createdAt: at(f.date, '20:00'), ...SYN })
      return
    }
    const slot = slots.length ? slots[(i * 7) % slots.length] : null
    const text = reviewText(rating, i)
    const area = AREA_NAMES[(slot?.c.areaId ?? 'dhanmondi') as AreaId]
    const date = slot?.d ?? addDays(TODAY, -60 - i)
    rows.push({ workerId, contractId: slot?.c.id ?? null, householdId: slot?.c.householdId ?? null, authorBn: `${area.bn}ের একটি পরিবার`, authorEn: `A family in ${area.en}`, rating, textBn: text.bn, textEn: text.en, date: dateOnly(date), createdAt: at(date, '20:00'), ...SYN })
  })
  await prisma.review.createMany({ data: rows })
}

function reviewTexts(ratings: number[], fixed: NamedWorker['reviews']) {
  return ratings.map((r, i) => {
    const f = fixed[i]
    if (f) return `${f.en} ${f.bn}`
    const t = reviewText(r, i)
    return `${t.en} ${t.bn}`
  })
}

async function addLessons(workerId: string, lessons: { id: string; score: number }[], when: Date) {
  for (const l of lessons) {
    const lesson = LESSONS.find((x) => x.id === l.id)
    if (!lesson) continue
    await prisma.lessonAttempt.create({ data: { workerId, lessonId: l.id, score: l.score, passed: l.score >= 67, createdAt: when } })
    if (l.score >= 67) await prisma.certificate.create({ data: { workerId, lessonId: l.id, titleBn: lesson.certificate.bn, titleEn: lesson.certificate.en, issuedAt: when, ...SYN } })
  }
}

const TASKS_FOR = (services: string[]) =>
  services.includes('daily-cook') ? ['sweep-mop', 'dishes', 'cooking'] : services.includes('elderly-care') ? ['sweep-mop', 'elderly-care'] : services.includes('japa') ? ['baby-care'] : ['sweep-mop', 'dishes']

// ---------- the named cast ----------

let rehanaOvertimeDate = ''

/** Rehana's last six working days, with the variety the attendance screen shows. */
function rehanaRecentWeek(sp: ShiftSpec[]) {
  const plan: Partial<ShiftSpec>[] = [
    { method: 'qr', channel: 'app', late: -5 },
    { method: 'otp', channel: 'hotline', late: 2 },
    { method: 'qr', channel: 'app', late: -3 },
    { method: 'otp', channel: 'app', late: 0 },
    { method: 'missed-call', channel: 'hotline', late: -2 },
    // The day before today: two hours past the contract, unpaid. It opened case C-1042.
    { method: 'missed-call', channel: 'hotline', late: 6, overtime: 125, result: 'yellow' },
  ]
  sp.slice(-plan.length).forEach((s, i) => {
    const { late, ...rest } = plan[i]
    Object.assign(s, rest)
    // Keep the record's lateness (it feeds the score); only on-time days get the exact minutes.
    if (s.late <= 10 && late !== undefined) s.late = late
  })
}

async function seedNamed() {
  const farhana = await makeHousehold('h-farhana', '01710000002', 'ফারহানা রহমান', 'Farhana Rahman', 'dhanmondi', at(addDays(TODAY, -120), '09:00'))
  for (const n of NAMED) {
    const created = at(addDays(n.verifiedOn, -3), '11:00')
    const w = await makeWorker({ ...n, status: 'ACTIVE', verifiedAt: at(n.verifiedOn, '12:00'), created, voice: n.id === 'w-salma' || n.id === 'w-karim', preferredStart: '08:00', preferredEnd: '18:00' })
    await makeVerification({
      code: n.id === 'w-rehana' ? 'v1' : undefined,
      workerId: w.id,
      nameBn: n.nameBn,
      nameEn: n.nameEn,
      nid: n.nid,
      dob: n.dob,
      father: n.fatherEn,
      submittedAt: at(n.verifiedOn, '11:30'),
      police: n.policeOn ? at(n.policeOn, '15:00') : null,
      reference: n.referenceOn ? at(n.referenceOn, '15:00') : null,
    })
    await addLessons(w.id, n.lessons, at(addDays(n.verifiedOn, 20), '16:00'))

    // History: the last N working days, in blocks of up to 45 days per household.
    const isRehana = n.id === 'w-rehana'
    const endBefore = isRehana ? TODAY : addDays(TODAY, -R.int(1, 9))
    const days = workdaysBefore(endBefore, n.confirmedShifts, n.confirmedShifts < 30 ? 2 : 1)
    const ratings = ratingsFor(n.reviewCount, n.rating, n.reviews.map((r) => r.rating))
    const late = lateCountFor(n.targetTrust, days.length, ratings, reviewTexts(ratings, n.reviews), n.lessons)
    const mask = lateMask(days.length, late)
    const blocks: string[][] = []
    for (let i = days.length; i > 0; i -= 45) blocks.unshift(days.slice(Math.max(0, i - 45), i))
    const placed: Placed[] = []
    const rows: Prisma.ShiftCreateManyInput[] = []
    let offset = 0
    for (const [bi, block] of blocks.entries()) {
      const current = isRehana && bi === blocks.length - 1
      const hh = current ? farhana : await genericHousehold(R.pick(AREA_IDS.filter((a) => a !== 'gulshan')), at(addDays(block[0], -10), '09:00'))
      const start = current ? '14:00' : R.pick(['08:00', '09:00', '14:00'])
      const end = fromMinutes(toMinutes(start) + 4 * 60)
      const c = await makeContract(w.id, { household: hh, start, end, tasks: current ? ['sweep-mop', 'dishes'] : TASKS_FOR(n.services), services: [n.services[0]], days: block, status: current ? 'active' : 'ended', wage: current ? 8300 : undefined })
      const sp = specs(block, start, end, mask.slice(offset, offset + block.length), R)
      offset += block.length
      if (current) rehanaRecentWeek(sp)
      rows.push(...sp.map((s) => shiftRow(c.id, w.id, s, R)))
      placed.push({ id: c.id, householdId: hh.id, areaId: hh.areaId, days: block })
      await payWages({ id: c.id, householdId: hh.id, wage: c.wage }, { id: w.id, payout: n.payout }, block)
      if (current) {
        const todayStart = startArg === 'now' ? nowHHMM() : startArg && /^\d{2}:\d{2}$/.test(startArg) ? startArg : start
        await futureShifts(c.id, w.id, start, end, todayStart)
      }
    }
    await insertShifts(rows)
    await addReviews(w.id, placed, ratings, n.reviews)
    if (days.length >= 30) await prisma.benefitGrant.create({ data: { workerId: w.id, kind: 'insurance', createdAt: at(days[29], '20:00'), ...SYN } })
  }
}

// ---------- the wider (generated) world ----------

const SERVICE_SETS = [['part-time'], ['part-time', 'daily-cook'], ['daily-cook'], ['elderly-care'], ['japa'], ['part-time', 'instant'], ['japa', 'elderly-care'], ['instant']]

async function seedGenerated(count: number) {
  const ids: string[] = []
  for (let i = 1; i <= count; i++) {
    const female = R.chance(0.86)
    const [fbn, fen] = female ? R.pick(FIRST_NAMES_F) : R.pick(FIRST_NAMES_M)
    const [lbn, len] = female ? R.pick(LAST_NAMES) : (['', ''] as const)
    const nameBn = lbn ? `${fbn} ${lbn}` : fbn
    const nameEn = len ? `${fen} ${len}` : fen
    const area = R.pick(AREA_IDS)
    const near = area === 'dhanmondi' || area === 'mohammadpur'
    const shifts = R.int(0, 140)
    const weeksAgo = Math.ceil(shifts / 6) + R.int(2, 10)
    const created = at(addDays(TODAY, -weeksAgo * 7 - R.int(0, 6)), '10:00')
    const dob = `${R.int(1975, 2003)}-${String(R.int(1, 12)).padStart(2, '0')}-${String(R.int(1, 28)).padStart(2, '0')}`
    const services = R.pick(SERVICE_SETS)
    const id = `w-g${String(i).padStart(3, '0')}`
    const w = await makeWorker({
      id,
      phone: nextPhone(),
      nameBn,
      nameEn,
      initials: nameEn.split(' ').filter((p) => !/^md\.?$/i.test(p)).map((p) => p[0]).join('').slice(0, 2).toUpperCase(),
      gender: female ? 'female' : 'male',
      age: ageOn(dob, TODAY),
      areaId: area,
      plateNo: 13000 + i,
      services,
      languages: R.chance(0.25) ? ['bn', 'en'] : R.chance(0.08) ? ['bn', 'syl'] : ['bn'],
      yearsExperience: R.int(0, 12),
      expectedWage: R.int(12, 32) * 500,
      previousWage: R.int(8, 18) * 400,
      availableFrom: addDays(TODAY, R.chance(0.6) ? -R.int(1, 20) : R.int(1, 25)),
      visibleFields: R.chance(0.5) ? ['photo', 'age'] : ['photo'],
      status: 'ACTIVE',
      verifiedAt: new Date(created.getTime() + 2 * DAY),
      created,
      payout: R.pick(['bkash', 'bkash', 'nagad', 'dbbl'] as const),
      isMother: female && R.chance(0.55),
      children: female ? R.int(0, 3) : 0,
      voice: R.chance(0.3),
    })
    ids.push(id)
    await makeVerification({
      workerId: id,
      nameBn,
      nameEn,
      nid: `${dob.slice(0, 4)}${R.int(100000, 999999)}`,
      dob,
      father: 'Md. Synthetic',
      submittedAt: new Date(created.getTime() + DAY),
      police: R.chance(0.6) ? new Date(created.getTime() + 9 * DAY) : null,
      reference: R.chance(0.5) ? new Date(created.getTime() + 6 * DAY) : null,
    })
    const lessons = LESSONS.filter(() => R.chance(0.3)).map((l) => ({ id: l.id, score: R.pick([67, 100, 100]) }))
    await addLessons(id, lessons, new Date(created.getTime() + 15 * DAY))
    if (shifts === 0) continue

    // Work history ending recently; half are still working for that household now.
    const active = R.chance(0.5)
    const endBefore = active ? TODAY : addDays(TODAY, -R.int(2, 25))
    const days = workdaysBefore(endBefore, shifts)
    // Busy helpers near the demo household work mornings, so the afternoon demo booking has a real choice.
    const start = active && near ? R.pick(['07:00', '08:00', '09:00']) : R.pick(['07:00', '09:00', '11:00', '14:00', '15:00'])
    const end = fromMinutes(toMinutes(start) + R.int(3, 5) * 60)
    const blocks: string[][] = []
    for (let k = days.length; k > 0; k -= 60) blocks.unshift(days.slice(Math.max(0, k - 60), k))
    const ratings = ratingsFor(Math.min(40, Math.floor(shifts / 5)), R.pick([3.8, 4.0, 4.2, 4.3, 4.4, 4.5, 4.6]), [])
    const late = lateCountFor(R.int(55, 82), days.length, ratings, reviewTexts(ratings, []), lessons)
    const mask = lateMask(days.length, late)
    const placed: Placed[] = []
    const rows: Prisma.ShiftCreateManyInput[] = []
    let offset = 0
    for (const [bi, block] of blocks.entries()) {
      const last = bi === blocks.length - 1
      const hh = await genericHousehold(R.pick(AREA_IDS), at(addDays(block[0], -12), '09:00'))
      const status = last && active ? 'active' : R.chance(0.08) ? 'replaced' : 'ended'
      const c = await makeContract(id, { household: hh, start, end, tasks: TASKS_FOR(services), services: [services[0]], days: block, status })
      rows.push(...specs(block, start, end, mask.slice(offset, offset + block.length), R).map((s) => shiftRow(c.id, id, s, R)))
      offset += block.length
      placed.push({ id: c.id, householdId: hh.id, areaId: hh.areaId, days: block })
      await payWages({ id: c.id, householdId: hh.id, wage: c.wage }, { id, payout: w.payoutChannel ?? 'bkash' }, block)
      if (status === 'active') await futureShifts(c.id, id, start, end)
    }
    await insertShifts(rows)
    await addReviews(id, placed, ratings, [])
    if (days.length >= 30) await prisma.benefitGrant.create({ data: { workerId: id, kind: 'insurance', createdAt: at(days[29], '20:00'), ...SYN } })
    const recently = () => at(addDays(TODAY, -R.int(1, 55)), '12:00')
    if (female && R.chance(0.6)) await prisma.benefitGrant.create({ data: { workerId: id, kind: 'hygiene', amount: 350, createdAt: recently(), ...SYN } })
    if (R.chance(0.4)) await prisma.benefitGrant.create({ data: { workerId: id, kind: 'medicine', amount: 600, createdAt: recently(), ...SYN } })
    if (w.isMother && w.childrenInSchool > 0 && R.chance(0.5)) await prisma.benefitGrant.create({ data: { workerId: id, kind: 'education', amount: 1500, createdAt: recently(), ...SYN } })
    if (R.chance(0.3)) {
      const when = at(addDays(TODAY, -R.int(2, 55)), '11:00')
      await prisma.financeRequest.create({ data: { workerId: id, kind: 'advance', amount: R.int(4, 30) * 100, consentToDeduct: true, status: R.chance(0.5) ? 'repaid' : 'approved', decidedAt: new Date(when.getTime() + 3 * HOUR), createdAt: when, ...SYN } })
    }
  }
  return ids
}

/** Today's verification queue, as the admin console shows it. */
async function seedQueue(generated: string[]) {
  const earlierToday = (hhmm: string) => {
    const d = at(TODAY, hhmm)
    return d > NOW ? new Date(NOW.getTime() - ((toMinutes(hhmm) % 60) + 5) * 60_000) : d
  }
  const rows: { name: [string, string]; service: string; nid: string; dob: string; father: string; conf: number[]; face: number; time: string; tamper?: 'suspicious'; dup?: true; live?: false }[] = [
    { name: ['শিউলি বেগম', 'Shiuli Begum'], service: 'part-time', nid: '1994731052', dob: '1994-08-22', father: 'Md. Hashem', conf: [0.97, 0.98, 0.96, 0.94], face: 0.91, time: '08:42' },
    { name: ['আয়েশা সিদ্দিকা', 'Ayesha Siddika'], service: 'japa', nid: '1999226418', dob: '1999-11-05', father: 'Md. Shahidul', conf: [0.93, 0.71, 0.9, 0.62], face: 0.86, time: '09:05' },
    { name: ['মো. রুবেল মিয়া', 'Md. Rubel Mia'], service: 'elderly-care', nid: '1992553877', dob: '1992-01-30', father: 'Md. Sattar', conf: [0.95, 0.97, 0.94, 0.92], face: 0.79, time: '09:31' },
    { name: ['ফারজানা ইয়াসমিন', 'Farzana Yasmin'], service: 'daily-cook', nid: '1990664231', dob: '1990-06-09', father: 'Md. Yasin', conf: [0.99, 0.98, 0.98, 0.96], face: 0.95, time: '09:58' },
    { name: ['নূর জাহান', 'Nur Jahan'], service: 'part-time', nid: '1995118743', dob: '1995-12-18', father: 'Md. Alauddin', conf: [0.96, 0.98, 0.95, 0.93], face: 0.88, time: '10:20', dup: true, live: false },
    { name: ['মো. সোহেল রানা', 'Md. Sohel Rana'], service: 'part-time', nid: '1998335924', dob: '1998-04-27', father: 'Md. Motaleb', conf: [0.96, 0.97, 0.95, 0.93], face: 0.9, time: '10:47' },
    { name: ['তাহমিনা আক্তার', 'Tahmina Akter'], service: 'part-time', nid: '1996902465', dob: '1996-02-11', father: 'Md. Belal', conf: [0.94, 0.9, 0.93, 0.91], face: 0.87, time: '11:12', tamper: 'suspicious' },
    { name: ['মিম আক্তার', 'Mim Akter'], service: 'part-time', nid: '2010441709', dob: '2010-08-19', father: 'Md. Shahjahan', conf: [0.97, 0.96, 0.98, 0.95], face: 0.92, time: '11:40' },
  ]
  // An older profile shares Nur Jahan's NID: the duplicate the queue flags.
  const older = generated[3]
  await prisma.verificationCase.updateMany({ where: { workerId: older }, data: { nidHash: crypto.blindIndex('1995118743', 'nid') } })
  let n = 1
  for (const r of rows) {
    n += 1
    const id = `w-q${n}`
    const when = earlierToday(r.time)
    const male = r.name[1].startsWith('Md.')
    const clean = ageOn(r.dob, TODAY) >= 18 && r.conf.every((c) => c >= 0.9) && r.face >= 0.8 && !r.tamper && !r.dup && r.live !== false
    await makeWorker({
      id,
      phone: nextPhone(),
      nameBn: r.name[0],
      nameEn: r.name[1],
      initials: r.name[1].replace(/^Md\.\s*/, '').split(' ').map((p) => p[0]).join('').slice(0, 2),
      gender: male ? 'male' : 'female',
      age: ageOn(r.dob, TODAY),
      areaId: R.pick(AREA_IDS),
      plateNo: 14000 + n,
      services: [r.service],
      languages: ['bn'],
      yearsExperience: R.int(0, 6),
      expectedWage: R.int(14, 24) * 500,
      previousWage: R.int(9, 14) * 400,
      availableFrom: addDays(TODAY, 2),
      visibleFields: ['photo'],
      status: clean ? 'ACTIVE' : 'PENDING_VERIFICATION',
      verifiedAt: clean ? when : null,
      created: new Date(when.getTime() - HOUR),
      payout: 'bkash',
      isMother: false,
      children: 0,
      voice: false,
    })
    await makeVerification({ code: `v${n}`, workerId: id, nameBn: r.name[0], nameEn: r.name[1], nid: r.nid, dob: r.dob, father: r.father, conf: r.conf, faceMatch: r.face, tamper: r.tamper, liveness: r.live ?? true, duplicateOf: r.dup ? older : null, submittedAt: when })
  }
  // Earlier under-age applications: blocked by the AI and refused by a person (SDG 8.7).
  for (let k = 0; k < 9; k++) {
    const id = `w-u${k + 1}`
    const when = at(addDays(TODAY, -R.int(3, 54)), '10:00')
    const dob = `${R.int(2009, 2011)}-0${R.int(1, 9)}-1${R.int(0, 9)}`
    await makeWorker({ id, phone: nextPhone(), nameBn: 'আবেদনকারী', nameEn: 'Applicant', initials: 'AP', gender: 'female', age: ageOn(dob, TODAY), areaId: R.pick(AREA_IDS), plateNo: 14100 + k, services: ['part-time'], languages: ['bn'], yearsExperience: 0, expectedWage: 6000, previousWage: 3000, availableFrom: TODAY, visibleFields: ['photo'], status: 'DRAFT', verifiedAt: null, created: when, payout: 'bkash', isMother: false, children: 0, voice: R.chance(0.5) })
    await makeVerification({ workerId: id, nameBn: 'আবেদনকারী', nameEn: 'Applicant', nid: `${dob.slice(0, 4)}${R.int(100000, 999999)}`, dob, father: 'Md. Synthetic', submittedAt: when, decided: 'rejected' })
  }
}

/** The hotline log, cases, alerts and flags an operations day starts with. */
async function seedOperations(generated: string[]) {
  const workers = await prisma.worker.findMany({ where: { id: { in: generated } }, orderBy: { id: 'asc' }, select: { id: true, areaId: true, user: { select: { phone: true } } } })
  const pick = (i: number) => workers[i % workers.length]
  const times = Array.from({ length: 8 }, (_, i) => new Date(NOW.getTime() - (8 - i) * 27 * 60_000))
  const calls: { w: number; key: string; scenario: string; transcript?: string; handoff: boolean; outcome: [string, string] }[] = [
    { w: 0, key: 'missed', scenario: 'checkin', handoff: false, outcome: ['মিসড কলে চেক-ইন', 'Checked in by missed call'] },
    { w: 1, key: '1', scenario: 'confirm', handoff: false, outcome: ['কাজ নিশ্চিত: সবুজ', 'Work confirmed: green'] },
    { w: 2, key: 'voice', scenario: 'problem', transcript: 'Nobody was home today and I could not get in', handoff: true, outcome: ['সাপোর্টকর্মী পরিবারকে ফোন করেছেন, শিফট পুনর্নির্ধারণ', 'Support called the household; shift rescheduled'] },
    { w: 3, key: '1', scenario: 'confirm', handoff: false, outcome: ['কাজ নিশ্চিত: সবুজ', 'Work confirmed: green'] },
    { w: 4, key: 'voice', scenario: 'problem', transcript: 'I have not been paid yet, it has been two days', handoff: true, outcome: ['মজুরি বিরোধের কেস খোলা, শিরিন (সাপোর্ট)-কে দেওয়া হয়েছে', 'Payment case opened and assigned to Shirin (support)'] },
    { w: 5, key: '1', scenario: 'confirm', handoff: false, outcome: ['কাজ নিশ্চিত: সবুজ, পরিবারের ড্যাশবোর্ডে যাচাই', 'Work confirmed: green, shown on the household dashboard'] },
    { w: 6, key: '9', scenario: 'sos', transcript: 'I am scared, a stranger came into the house', handoff: true, outcome: ['এসওএস: সাপোর্ট ও জরুরি যোগাযোগকে জানানো হয়েছে', 'SOS: support and emergency contact alerted'] },
    { w: 7, key: '1', scenario: 'confirm', handoff: false, outcome: ['কাজ নিশ্চিত: সবুজ', 'Work confirmed: green'] },
  ]
  for (const [i, c] of calls.entries()) {
    const w = pick(c.w)
    const cls = c.transcript ? classify(c.transcript) : null
    await prisma.hotlineCall.create({
      data: {
        workerId: w.id,
        callerPhoneMasked: maskPhone(w.user.phone),
        source: 'ivr',
        scenario: c.scenario,
        keys: c.key === 'missed' ? [] : c.key === 'voice' ? ['2'] : [c.key],
        key: c.key,
        transcript: c.transcript ? crypto.encrypt(c.transcript, 'hotline.transcript') : null,
        sentiment: cls?.sentiment ?? null,
        distress: cls?.distress ?? null,
        topics: cls?.topics ?? [],
        handoff: c.handoff,
        outcome: L(c.outcome[0], c.outcome[1]),
        createdAt: times[i],
        ...SYN,
      },
    })
  }
  const sosWorker = pick(6)
  await prisma.sosAlert.create({ data: { code: 'sos-14', workerId: sosWorker.id, source: 'ivr', areaId: sosWorker.areaId, status: 'open', emergencyContactNotifiedAt: times[6], createdAt: times[6], ...SYN } })
  const earlier = at(addDays(TODAY, -3), '17:45')
  await prisma.sosAlert.create({ data: { code: 'sos-13', workerId: pick(9).id, source: 'app', areaId: pick(9).areaId, status: 'handled', handledAt: new Date(earlier.getTime() + 20 * 60_000), emergencyContactNotifiedAt: new Date(earlier.getTime() + 60_000), createdAt: earlier, ...SYN } })

  const rehana = await prisma.worker.findUniqueOrThrow({ where: { id: 'w-rehana' }, select: { id: true, userId: true, user: { select: { phone: true } } } })
  const overtime = await prisma.shift.findFirst({ where: { workerId: 'w-rehana', confirmationResult: 'yellow' }, orderBy: { date: 'desc' } })
  rehanaOvertimeDate = overtime ? overtime.date.toISOString().slice(0, 10) : ''
  const kase = async (code: number, type: CaseTypeId, status: 'open' | 'in_progress' | 'resolved', created: Date, extra: Partial<Prisma.SupportCaseUncheckedCreateInput> = {}) => {
    const t = CASE_TYPES[type]
    const owner = OWNERS[t.owner]
    await prisma.supportCase.create({
      data: {
        code: `C-${code}`,
        type,
        ownerBn: owner.bn,
        ownerEn: owner.en,
        status,
        priority: t.priority,
        deadline: new Date(created.getTime() + t.hours * HOUR),
        source: 'app',
        createdAt: created,
        resolvedAt: status === 'resolved' ? new Date(created.getTime() + R.int(4, 40) * HOUR) : null,
        ...SYN,
        ...extra,
      },
    })
  }
  if (overtime?.confirmationAt && overtime.checkOutAt) {
    const said = 'I worked two extra hours today and was not paid extra'
    await kase(1042, 'overtime', 'in_progress', overtime.confirmationAt, { workerId: rehana.id, openedById: rehana.userId, contractId: overtime.contractId, source: 'ivr', ivrScenario: 'problem', descriptionEnc: crypto.encrypt(said, 'case.description') })
    const cls = classify(said)
    await prisma.hotlineCall.create({
      data: {
        workerId: rehana.id,
        callerPhoneMasked: maskPhone(rehana.user.phone),
        source: 'ivr',
        scenario: 'problem',
        keys: ['2'],
        key: 'voice',
        transcript: crypto.encrypt(said, 'hotline.transcript'),
        sentiment: cls.sentiment,
        distress: cls.distress,
        topics: cls.topics,
        handoff: true,
        outcome: L('কেস C-1042 খোলা, শিরিন (সাপোর্ট)-কে দেওয়া হয়েছে। শিফট হলুদ।', 'Case C-1042 opened and assigned to Shirin (support). Shift marked yellow.'),
        shiftId: overtime.id,
        caseId: 'C-1042',
        createdAt: overtime.confirmationAt,
        ...SYN,
      },
    })
    await prisma.safetyAlert.create({ data: { kind: 'overtime', shiftId: overtime.id, workerId: rehana.id, severity: 'medium', detail: L('চুক্তির সময়ের চেয়ে ১২৫ মিনিট বেশি কাজ', '125 minutes past the contract hours'), createdAt: overtime.checkOutAt } })
  }
  await kase(1036, 'wage', 'open', new Date(NOW.getTime() - 30 * HOUR), { workerId: pick(4).id, source: 'ivr', ivrScenario: 'problem' })
  await kase(1029, 'appeal', 'in_progress', new Date(NOW.getTime() - 52 * HOUR), { workerId: rehana.id, openedById: rehana.userId, source: 'review' })
  await kase(1018, 'replacement', 'resolved', at(addDays(TODAY, -16), '10:00'), { workerId: rehana.id, openedById: rehana.userId })
  await kase(1040, 'safety', 'open', times[6], { workerId: sosWorker.id, source: 'sos', ivrScenario: 'sos', legalAidReferred: true })
  // Resolved cases across the last eight weeks, in the numbers not used above.
  const used = new Set([1018, 1029, 1036, 1040, 1042])
  for (let code = 1000; code <= 1041; code++) {
    if (used.has(code)) continue
    await kase(code, R.pick(['wage', 'replacement', 'access', 'other', 'overtime', 'unpaid'] as CaseTypeId[]), 'resolved', at(addDays(TODAY, -R.int(3, 56)), '11:00'), { workerId: pick(10 + code).id })
  }

  // The review the AI held back from Rehana's score, and her appeal.
  await prisma.review.create({
    data: {
      workerId: rehana.id,
      authorBn: 'একটি পরিবার',
      authorEn: 'A household',
      rating: 1,
      textBn: 'একদম ভালো না, সময়মতো আসে না।',
      textEn: 'Not good at all, never on time.',
      date: dateOnly(addDays(TODAY, -19)),
      status: 'flagged',
      flagReason: [L('এই রিভিউ অন্য রিভিউ ও উপস্থিতির রেকর্ডের সঙ্গে মেলে না, তাই একজন মানুষ দেখছেন', 'This review does not match her other reviews or her attendance record, so a person is checking it')],
      appealedAt: new Date(NOW.getTime() - 52 * HOUR),
      appealText: 'I was never late at that house. Please check my check-in record.',
      createdAt: at(addDays(TODAY, -19), '21:00'),
      ...SYN,
    },
  })
  // Three one-star reviews from one household in one day.
  const target = pick(12)
  for (let k = 0; k < 3; k++) {
    await prisma.review.create({ data: { workerId: target.id, authorBn: 'একটি পরিবার', authorEn: 'A household', rating: 1, textBn: 'ভালো না।', textEn: 'Not good.', date: dateOnly(addDays(TODAY, -1)), status: 'flagged', flagReason: [L('একই পরিবার থেকে এক দিনে কয়েকটি কম রেটিং', 'Several low ratings from one household in one day')], createdAt: at(addDays(TODAY, -1), `1${k}:00`), ...SYN } })
  }

  // Money help waiting for a person.
  await prisma.financeRequest.create({ data: { workerId: pick(14).id, kind: 'advance', amount: 2000, consentToDeduct: true, status: 'pending', createdAt: new Date(NOW.getTime() - 5 * HOUR), ...SYN } })
  await prisma.financeRequest.create({ data: { workerId: pick(15).id, kind: 'loan', amount: 8000, consentToDeduct: true, status: 'pending', createdAt: new Date(NOW.getTime() - 26 * HOUR), ...SYN } })
  for (let k = 0; k < 6; k++) {
    const asked = at(addDays(TODAY, -R.int(6, 52)), '10:00')
    await prisma.financeRequest.create({ data: { workerId: pick(20 + k).id, kind: 'loan', amount: R.int(3, 10) * 1000, consentToDeduct: true, status: 'approved', decidedAt: new Date(asked.getTime() + 20 * HOUR), createdAt: asked, ...SYN } })
  }
}

async function finish() {
  const active = await prisma.worker.findMany({ where: { status: 'ACTIVE' }, select: { id: true }, orderBy: { id: 'asc' } })
  for (const { id } of active) {
    const { after } = await reputation.recompute(id)
    await prisma.worker.update({ where: { id }, data: { trustScorePrev: Math.max(0, after - (id === 'w-rehana' ? 5 : R.int(0, 4))) } })
  }
  // Counters hold the last number used: the next contract is SH-YYYY-0412, the next case C-1043.
  await prisma.counter.createMany({
    data: [
      { key: `contract:${TODAY.slice(0, 4)}`, value: Math.max(411, contractSeq) },
      { key: 'case', value: 1042 },
      { key: 'verification', value: verificationSeq },
      { key: 'sos', value: 14 },
    ],
    skipDuplicates: true,
  })
  await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"Worker"', 'plateNo'), (SELECT MAX("plateNo") FROM "Worker"))`)
  return active.length
}

async function main() {
  const existing = await prisma.user.count({ where: { OR: [{ role: null }, { role: { not: 'ADMIN' } }] } })
  if (existing > 0 && !RESET) {
    console.log('The database already has data. Run `npm run demo:reset` to rebuild the demo world.')
    return
  }
  const t0 = Date.now()
  if (RESET) await wipe()
  // Tanvir has just signed up: no booking yet, so the live booking flow starts clean.
  await makeHousehold('h-tanvir', '01710000001', 'তানভীর আহমেদ', 'Tanvir Ahmed', 'dhanmondi', at(addDays(TODAY, -2), '19:00'), false)
  await seedNamed()
  const generated = await seedGenerated(110)
  await seedQueue(generated)
  await seedOperations(generated)
  const activeWorkers = await finish()
  const rehana = await prisma.worker.findUniqueOrThrow({ where: { id: 'w-rehana' }, select: { trustScore: true, trustScorePrev: true, badge: true, tier: true } })
  const counts = { activeWorkers, households: await prisma.household.count(), contracts: await prisma.contract.count(), shifts: await prisma.shift.count(), reviews: await prisma.review.count() }
  console.log(`Seeded the synthetic demo world in ${((Date.now() - t0) / 1000).toFixed(1)}s:`, counts)
  console.log(`Rehana: trust ${rehana.trustScorePrev} -> ${rehana.trustScore}, ${rehana.badge}, tier ${rehana.tier}. Overtime day: ${rehanaOvertimeDate}.`)
  console.log('\nDemo sign-ins (in demo mode the code shows on screen):')
  console.log('  household, live booking   01710000001  Tanvir Ahmed')
  console.log('  household, attendance     01710000002  Farhana Rahman (Rehana works 14:00-18:00)')
  console.log('  worker                    01710000010  Rehana Akter')
  console.log('  admin                     npm run admin:create -- --phone 01XXXXXXXXX')
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
