import { Body, Controller, Get, HttpCode, Inject, Param, Patch, Post, UploadedFiles, UseInterceptors } from '@nestjs/common'
import { FileFieldsInterceptor } from '@nestjs/platform-express'
import { z } from 'zod'
import { CurrentAuth, Roles } from '../auth/access.js'
import { SMS_PROVIDER, type SmsProvider } from '../auth/sms.provider.js'
import { AuditService } from '../common/audit.service.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { badRequest, conflict, forbidden, notFound } from '../common/errors.js'
import type { AuthContext } from '../common/http.js'
import { bnDigits, L, monthLabel, taka } from '../common/localized.js'
import { isValidPhone, maskPhone, normalizePhone } from '../common/phone.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { dateOnly, dhakaDate, isoDate } from '../common/time.js'
import { IdPipe, ZodPipe } from '../common/zod.pipe.js'
import { AREA_IDS, AREA_NAMES, LANGUAGE_IDS, SERVICE_IDS, SERVICES, VISIBLE_FIELDS, type AreaId } from '../domain/catalog.js'
import { benefitsFor, CLAIMABLE, type BenefitId } from '../domain/benefits.js'
import { grade, LESSON_IDS, LESSONS, suggestedLesson, type LessonId } from '../domain/lessons.js'
import { advanceLimit, loanLimit, nextStep, TIERS, trustScore } from '../domain/reputation.js'
import { MAX_IMAGE_BYTES } from '../ai/image.js'
import { GatePassService } from './gate-pass.service.js'
import { Parties } from './parties.js'
import { ReputationService } from './reputation.service.js'
import { SupportService } from './support.service.js'
import { maskNid, VerificationService, type Upload } from './verification.service.js'
import { WorkersService } from './workers.service.js'

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const Name = z.string().trim().min(2).max(80)
const Phone = z.string().max(20).transform(normalizePhone).refine(isValidPhone, 'Enter a Bangladesh mobile number')
const ISODATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const Contact = z.object({ name: Name, relation: z.string().trim().min(2).max(40), phone: Phone }).strict()
const Payout = z.object({ channel: z.enum(['bkash', 'nagad', 'dbbl']), account: z.string().regex(/^[0-9]{11,17}$/, 'Account number: digits only') }).strict()

const Join = z
  .object({
    nameBn: Name,
    nameEn: Name,
    gender: z.enum(['female', 'male']),
    area: z.enum(AREA_IDS),
    services: z.array(z.enum(SERVICE_IDS)).min(1).max(SERVICE_IDS.length),
    languages: z.array(z.enum(LANGUAGE_IDS)).min(1).max(LANGUAGE_IDS.length),
    yearsExperience: z.number().int().min(0).max(50),
    // No defaults below: when she edits her profile, what she leaves out stays as it was.
    // A new profile takes the database defaults instead.
    preferredStart: HHMM.optional(),
    preferredEnd: HHMM.optional(),
    expectedWage: z.number().int().min(1000).max(100_000),
    previousWage: z.number().int().min(0).max(100_000).optional(),
    availableFrom: ISODATE,
    visibleFields: z.array(z.enum(VISIBLE_FIELDS)).max(VISIBLE_FIELDS.length).optional(),
    onboardingChannel: z.enum(['app', 'phone_call', 'assisted_centre']).optional(),
    voiceOnboarded: z.boolean().optional(),
    // Self-reported until the ID check reads the birth date; 18 is the legal minimum (SDG 8.7).
    age: z.number().int().min(18, 'You must be 18 or older to work through Shohayok').max(80).optional(),
    // The spec collects the emergency contact during verification and the payout account in the
    // wallet, so joining works without them; PATCH /worker/me sets them later.
    emergencyContact: Contact.optional(),
    payout: Payout.optional(),
    /** She agrees to automatic calls about new work. Left out: her last choice stands. */
    acceptsCalls: z.boolean().optional(),
    isMother: z.boolean().optional(),
    childrenInSchool: z.number().int().min(0).max(10).optional(),
  })
  .strict()

const Prefs = z
  .object({ visibleFields: z.array(z.enum(VISIBLE_FIELDS)).max(VISIBLE_FIELDS.length), availableFrom: ISODATE, preferredStart: HHMM, preferredEnd: HHMM, expectedWage: z.number().int().min(1000).max(100_000), emergencyContact: Contact, payout: Payout, acceptsCalls: z.boolean() })
  .partial()
  .strict()
const VerifyFields = z.object({ documentType: z.enum(['smart', 'legacy', 'birth', 'passport']), name: Name, nid: z.string().max(30), dob: ISODATE, fatherName: Name }).strict()
const Extras = z.object({ policeClearance: z.boolean().optional(), reference: z.object({ name: Name, phone: Phone, relation: z.string().trim().min(2).max(40) }).strict().optional() }).strict()
const Quiz = z.object({ answers: z.array(z.number().int().min(0).max(1)).length(3) }).strict()
const Appeal = z.object({ text: z.string().trim().min(10).max(600) }).strict()
const Finance = z.object({ kind: z.enum(['advance', 'loan']), amount: z.number().int().min(500).max(20_000), consentToDeduct: z.literal(true) }).strict()
const HouseholdRate = z.object({ contractId: z.string().max(40), safe: z.boolean(), respectful: z.boolean(), paysOnTime: z.boolean(), rating: z.number().int().min(1).max(5) }).strict()
const LessonParam = z.enum(LESSON_IDS)
const BenefitParam = z.enum(['education', 'hygiene', 'medicine'])

@Controller('worker')
@Roles('WORKER')
export class WorkerController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly parties: Parties,
    private readonly workers: WorkersService,
    private readonly verification: VerificationService,
    private readonly reputation: ReputationService,
    private readonly gatePass: GatePassService,
    private readonly support: SupportService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider,
  ) {}

  /** Encrypted columns for the contact and payout account, only for what was sent. */
  private privateData(p: { emergencyContact?: z.infer<typeof Contact>; payout?: z.infer<typeof Payout> }) {
    return {
      ...(p.emergencyContact ? { emergencyContactEnc: this.crypto.encryptJson(p.emergencyContact, 'worker.emergencyContact') } : {}),
      ...(p.payout ? { payoutChannel: p.payout.channel, payoutAccountEnc: this.crypto.encrypt(p.payout.account, 'worker.payoutAccount') } : {}),
    }
  }

  /**
   * Wages follow the payout account, so a change is the prize in an account takeover: it is
   * audited, and the worker gets an SMS about it on her own number.
   */
  private async payoutChanged(auth: AuthContext, workerId: string, before: string | null, channel: string) {
    await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: before ? 'worker.payout.changed' : 'worker.payout.set', targetType: 'worker', targetId: workerId, meta: { channel } })
    if (!before) return
    const synthetic = (await this.prisma.user.findUnique({ where: { id: auth.userId }, select: { synthetic: true } }))?.synthetic
    // The change is saved and audited; a text that fails is logged by the SMS provider.
    if (!(this.sms.live && synthetic)) await this.sms.send(auth.phone, `Shohayok: your wage account was changed to ${channel}. Not you? Call 16XXX now. / শোহায়ক: আপনার মজুরির অ্যাকাউন্ট বদলানো হয়েছে। আপনি না করলে এখনই ১৬XXX-এ ফোন করুন।`).catch(() => undefined)
  }

  /** The time she agreed is kept. Saying yes again does not move it; saying no clears it. */
  private callsAllowed(accepts: boolean | undefined, before: Date | null | undefined) {
    return accepts === undefined ? undefined : accepts ? (before ?? this.clock.now()) : null
  }

  /** Joining (Guide Step 2): the profile she builds, by app or by voice with an agent. */
  @Post('profile')
  @RateLimit({ name: 'join', limit: 10, windowSec: 3600, by: 'user' })
  async join(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Join)) j: z.infer<typeof Join>) {
    const existing = await this.prisma.worker.findUnique({ where: { userId: auth.userId } })
    const start = j.preferredStart ?? existing?.preferredStart ?? '08:00'
    const end = j.preferredEnd ?? existing?.preferredEnd ?? '17:00'
    if (start >= end) throw badRequest('bad_hours', 'The day must end after it starts.')
    const initials = j.nameEn.split(/\s+/).filter((p) => /^[A-Za-z]/.test(p) && !/^md\.?$/i.test(p)).map((p) => p[0].toUpperCase()).join('').slice(0, 2) || j.nameEn.slice(0, 2).toUpperCase()
    const data = {
      nameBn: j.nameBn,
      nameEn: j.nameEn,
      initials,
      gender: j.gender,
      areaId: j.area,
      services: SERVICE_IDS.filter((s) => j.services.includes(s)),
      languages: j.languages,
      yearsExperience: j.yearsExperience,
      preferredStart: j.preferredStart,
      preferredEnd: j.preferredEnd,
      expectedWage: j.expectedWage,
      previousWage: j.previousWage,
      availableFrom: dateOnly(j.availableFrom),
      visibleFields: j.visibleFields,
      onboardingChannel: j.onboardingChannel,
      voiceOnboarded: j.voiceOnboarded,
      ...this.privateData(j),
      callsAllowedAt: this.callsAllowed(j.acceptsCalls, existing?.callsAllowedAt),
      isMother: j.isMother,
      childrenInSchool: j.childrenInSchool,
    }
    // Once the ID check has read her birth date, that age wins over what she typed.
    const age = j.age !== undefined && !existing?.verifiedAt ? { age: j.age } : {}
    const w = existing
      ? await this.prisma.worker.update({ where: { id: existing.id }, data: { ...data, ...age } })
      : await this.prisma.worker.create({ data: { ...data, visibleFields: j.visibleFields ?? ['photo'], age: j.age ?? 0, userId: auth.userId, createdAt: this.clock.now() } })
    if (j.payout) await this.payoutChanged(auth, w.id, existing?.payoutAccountEnc ?? null, j.payout.channel)
    await this.prisma.user.update({ where: { id: auth.userId }, data: { displayName: j.nameEn } })
    return this.me(auth, w.id)
  }

  @Get('me')
  async me(@CurrentAuth() auth: AuthContext, knownId?: string) {
    const w = knownId ? await this.prisma.worker.findUniqueOrThrow({ where: { id: knownId } }) : await this.parties.worker(auth)
    const view = await this.workers.view(w.id, 'self')
    const contact = w.emergencyContactEnc ? this.crypto.decryptJson<{ name: string; relation: string; phone: string }>(w.emergencyContactEnc, 'worker.emergencyContact') : null
    const account = w.payoutAccountEnc ? this.crypto.decrypt(w.payoutAccountEnc, 'worker.payoutAccount') : null
    return {
      ...view,
      status: w.status,
      phoneMasked: maskPhone(auth.phone),
      private: {
        emergencyContact: contact ? { name: contact.name, relation: contact.relation, phoneMasked: maskPhone(contact.phone) } : null,
        payout: w.payoutChannel ? { channel: w.payoutChannel, accountMasked: account ? `${'•'.repeat(Math.max(0, account.length - 3))}${account.slice(-3)}` : null } : null,
        preferredStart: w.preferredStart,
        preferredEnd: w.preferredEnd,
        acceptsCalls: w.callsAllowedAt !== null,
      },
    }
  }

  @Patch('me')
  async prefs(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Prefs)) p: z.infer<typeof Prefs>) {
    const w = await this.parties.worker(auth)
    if (p.preferredStart && p.preferredEnd && p.preferredStart >= p.preferredEnd) throw badRequest('bad_hours', 'The day must end after it starts.')
    await this.prisma.worker.update({
      where: { id: w.id },
      data: { visibleFields: p.visibleFields, availableFrom: p.availableFrom ? dateOnly(p.availableFrom) : undefined, preferredStart: p.preferredStart, preferredEnd: p.preferredEnd, expectedWage: p.expectedWage, callsAllowedAt: this.callsAllowed(p.acceptsCalls, w.callsAllowedAt), ...this.privateData(p) },
    })
    if (p.emergencyContact) await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: 'worker.contact.set', targetType: 'worker', targetId: w.id })
    if (p.payout) await this.payoutChanged(auth, w.id, w.payoutAccountEnc, p.payout.channel)
    return this.me(auth)
  }

  /** ID verification (Guide Step 3): the document and a selfie, as multipart form data. */
  @Post('verification')
  @RateLimit({ name: 'verify', limit: 5, windowSec: 3600, by: 'user' })
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'document', maxCount: 1 }, { name: 'selfie', maxCount: 1 }], {
      // fieldSize is in bytes: an 80-letter Bangla name is up to 240 bytes of UTF-8.
      limits: { fileSize: MAX_IMAGE_BYTES, files: 2, fields: 8, fieldSize: 512, parts: 10 },
    }),
  )
  async verify(@CurrentAuth() auth: AuthContext, @UploadedFiles() files: { document?: Upload[]; selfie?: Upload[] } | undefined, @Body() raw: unknown) {
    const w = await this.parties.worker(auth)
    const pending = await this.prisma.verificationCase.findFirst({ where: { workerId: w.id, status: { in: ['needs_review', 'blocked_review'] } }, select: { id: true } })
    if (pending) throw conflict('verification_pending', 'Your documents are with a reviewer. We will call you.')
    const done = await this.prisma.verificationCase.findFirst({ where: { workerId: w.id, status: { in: ['auto_approved', 'approved'] } }, select: { id: true } })
    if (done) throw conflict('already_verified', 'You are already verified.')
    const fields = new ZodPipe(VerifyFields).transform(raw)
    return this.verification.submit(w.id, fields, files?.document?.[0], files?.selfie?.[0])
  }

  @Get('verification')
  async verificationStatus(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const vc = await this.prisma.verificationCase.findFirst({ where: { workerId: w.id }, orderBy: { submittedAt: 'desc' } })
    return { badge: w.badge, tier: w.tier, case: vc ? this.verification.view(vc) : null }
  }

  /** Police clearance and a local reference raise the badge to silver (Guide Step 4). */
  @Post('verification/extras')
  @HttpCode(200)
  async extras(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Extras)) body: z.infer<typeof Extras>) {
    const w = await this.parties.worker(auth)
    const vc = await this.prisma.verificationCase.findFirst({ where: { workerId: w.id, status: { in: ['auto_approved', 'approved'] } }, orderBy: { submittedAt: 'desc' } })
    if (!vc) throw conflict('not_verified', 'Finish the ID check first.')
    const now = this.clock.now()
    await this.prisma.verificationCase.update({
      where: { id: vc.id },
      data: {
        ...(body.policeClearance ? { policeClearanceAt: vc.policeClearanceAt ?? now } : {}),
        ...(body.reference ? { localReferenceAt: now, localReferenceEnc: this.crypto.encryptJson(body.reference, 'verification.reference') } : {}),
      },
    })
    await this.reputation.recompute(w.id)
    return this.verificationStatus(auth)
  }

  @Get('gate-pass')
  async pass(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    if (w.status !== 'ACTIVE' || !w.badge) throw conflict('not_verified', 'Your gate pass is ready once you are verified.')
    return this.gatePass.issue(w.id)
  }

  /** What the printed police-verification form needs, filled from her records. */
  @Get('police-form')
  async policeForm(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const vc = await this.prisma.verificationCase.findFirst({ where: { workerId: w.id, status: { in: ['auto_approved', 'approved'] } }, orderBy: { submittedAt: 'desc' } })
    if (!vc) throw conflict('not_verified', 'Finish the ID check first.')
    const nid = vc.nidEnc ? this.crypto.decrypt(vc.nidEnc, 'verification.nid') : ''
    const father = vc.parentNameEnc ? this.crypto.decrypt(vc.parentNameEnc, 'verification.parentName') : ''
    const contact = w.emergencyContactEnc ? this.crypto.decryptJson<{ name: string; relation: string; phone: string }>(w.emergencyContactEnc, 'worker.emergencyContact') : null
    return {
      name: L(w.nameBn, w.nameEn),
      father: L(father, father),
      nid: L(maskNid(nid, true), maskNid(nid, false)),
      age: w.age,
      area: AREA_NAMES[w.areaId as AreaId],
      services: SERVICES.filter((s) => w.services.includes(s.id)).map((s) => s.name),
      emergencyContact: contact ? { name: contact.name, relation: contact.relation, phoneMasked: maskPhone(contact.phone) } : null,
      badge: w.badge,
      generatedAt: this.clock.now().toISOString(),
    }
  }

  /** Trust and Skill Score (Guide Step 9), with every component and what moves it. */
  @Get('score')
  async score(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const r = await this.reputation.inputs(w.id)
    const s = trustScore(r.inputs)
    const tier = (w.tier as 1 | 2 | 3) ?? 1
    const done = await this.prisma.certificate.findMany({ where: { workerId: w.id, lessonId: { not: null } }, select: { lessonId: true } })
    const suggestion = suggestedLesson(w.services, done.map((d) => d.lessonId!))
    const [reviews, flagged] = await Promise.all([
      this.prisma.review.findMany({ where: { workerId: w.id, status: 'published' }, orderBy: { date: 'desc' }, take: 5 }),
      this.prisma.review.findFirst({ where: { workerId: w.id, status: 'flagged' }, orderBy: { date: 'desc' } }),
    ])
    let next = nextStep(tier, { confirmedShifts: r.confirmedShifts, rating: r.rating, certificates: r.certificates })
    if (tier === 2 && r.certificates < 3 && suggestion) next = L(`${suggestion.title.bn} কোর্সটি শেষ করলে টিয়ার ৩-এর দিকে এগোবেন`, `Complete the ${suggestion.title.en} course to move toward Tier 3`)
    return {
      before: w.trustScorePrev ?? w.trustScore,
      after: w.trustScore,
      live: s.score,
      components: s.components,
      tier,
      tiers: TIERS,
      nextStep: next,
      rating: r.rating,
      confirmedShifts: r.confirmedShifts,
      reviews: reviews.map((x) => ({ id: x.id, author: L(x.authorBn, x.authorEn), rating: x.rating, text: L(x.textBn, x.textEn), date: isoDate(x.date) })),
      flaggedReview: flagged
        ? { id: flagged.id, author: L('একটি পরিবার', 'A household'), rating: flagged.rating, text: L(flagged.textBn, flagged.textEn), date: isoDate(flagged.date), reason: ((flagged.flagReason as unknown as { bn: string; en: string }[] | null) ?? [])[0] ?? L('মানুষ পর্যালোচনা করছেন', 'A person is reviewing it'), status: 'under-review' as const, appealed: flagged.appealedAt !== null }
        : null,
      appealable: true,
      /** The course that most helps her toward the next tier, for the "go to the course" button. */
      suggestion: suggestion?.id ?? null,
    }
  }

  /** Appeal any review she thinks is unfair. A person on the review panel decides. */
  @Post('reviews/:id/appeal')
  @RateLimit({ name: 'appeal', limit: 5, windowSec: 86_400, by: 'user' })
  async appeal(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Appeal)) body: z.infer<typeof Appeal>) {
    const w = await this.parties.worker(auth)
    const r = await this.prisma.review.findFirst({ where: { id, workerId: w.id, status: { in: ['published', 'flagged'] } } })
    if (!r) throw notFound()
    if (r.appealedAt) throw conflict('already_appealed', 'You already appealed this review.')
    const now = this.clock.now()
    await this.prisma.review.update({ where: { id: r.id }, data: { appealedAt: now, appealText: body.text, status: 'flagged' } })
    const opened = await this.support.open({ type: 'appeal', description: body.text, openedById: auth.userId, workerId: w.id, contractId: r.contractId, source: 'review' })
    await this.reputation.recompute(w.id)
    return { status: 'under-review', case: opened }
  }

  @Get('training')
  async training(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const [certs, attempts] = await Promise.all([
      this.prisma.certificate.findMany({ where: { workerId: w.id, lessonId: { not: null } } }),
      this.prisma.lessonAttempt.findMany({ where: { workerId: w.id } }),
    ])
    return LESSONS.map((l) => {
      const cert = certs.find((c) => c.lessonId === l.id)
      const best = attempts.filter((a) => a.lessonId === l.id).reduce<number | null>((m, a) => (m === null || a.score > m ? a.score : m), null)
      return { id: l.id, title: l.title, minutes: l.minutes, completed: !!cert, score: best, certificate: cert ? L(cert.titleBn, cert.titleEn) : null }
    })
  }

  /** The server grades the quiz; passing issues the certificate once. */
  @Post('training/:lessonId/attempts')
  @RateLimit({ name: 'quiz', limit: 20, windowSec: 3600, by: 'user' })
  async attempt(@CurrentAuth() auth: AuthContext, @Param('lessonId', new ZodPipe(LessonParam)) lessonId: LessonId, @Body(new ZodPipe(Quiz)) body: z.infer<typeof Quiz>) {
    const w = await this.parties.worker(auth)
    const g = grade(lessonId, body.answers)
    const lesson = LESSONS.find((l) => l.id === lessonId)!
    const now = this.clock.now()
    const before = w.tier
    await this.prisma.lessonAttempt.create({ data: { workerId: w.id, lessonId, score: g.score, passed: g.passed, createdAt: now } })
    if (g.passed) {
      await this.prisma.certificate.createMany({ data: [{ workerId: w.id, lessonId, titleBn: lesson.certificate.bn, titleEn: lesson.certificate.en, issuedAt: now }], skipDuplicates: true })
    }
    const score = await this.reputation.recompute(w.id)
    const after = await this.prisma.worker.findUniqueOrThrow({ where: { id: w.id }, select: { tier: true, badge: true } })
    return { ...g, certificate: g.passed ? lesson.certificate : null, trustScore: score, tier: { before, after: after.tier }, badge: after.badge }
  }

  /** Wallet (Guide Step 8): every taka paid, with zero deductions, and the help she can ask for. */
  @Get('wallet')
  async wallet(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const month = dhakaDate(this.clock.now()).slice(0, 7)
    const [payouts, payslips, open, earned] = await Promise.all([
      this.prisma.payout.findMany({ where: { workerId: w.id }, orderBy: { createdAt: 'desc' }, take: 12, include: { payment: { select: { contractId: true, period: true } } } }),
      this.prisma.payslip.findMany({
        where: { workerId: w.id },
        orderBy: [{ month: 'desc' }, { createdAt: 'desc' }],
        take: 6,
        include: { contract: { select: { code: true, household: { select: { nameBn: true, nameEn: true } } } } },
      }),
      this.prisma.financeRequest.findMany({ where: { workerId: w.id, status: { in: ['pending', 'approved'] } }, select: { kind: true, amount: true, status: true, createdAt: true, id: true } }),
      this.earnedUnpaid(w.id, month),
    ])
    const confirmed = await this.prisma.shift.count({ where: { workerId: w.id, confirmationAt: { not: null } } })
    const verified = w.status === 'ACTIVE'
    const adv = advanceLimit({ earnedUnpaid: earned, verified, openAdvance: open.some((f) => f.kind === 'advance') })
    const loan = loanLimit({ trustScore: w.trustScore, confirmedShifts: confirmed, verified, openLoan: open.some((f) => f.kind === 'loan') })
    const thisMonth = payouts.filter((p) => isoDate(p.paidAt ?? p.createdAt).startsWith(month)).reduce((s, p) => s + p.amount, 0)
    return {
      balance: thisMonth,
      savings: w.savingsBalance,
      payouts: payouts.map((p) => ({ id: p.id, date: isoDate(p.paidAt ?? p.createdAt), amount: p.amount, channel: p.channel, status: p.status })),
      payslips: payslips.map((p) => {
        const m = monthLabel(p.month)
        const t = taka(p.net)
        // Where this month's pay landed: the payout of the salary payment for this contract and month.
        const paid = payouts.find((o) => o.payment?.contractId === p.contractId && o.payment.period === p.month)
        return {
          month: p.month,
          contract: { id: p.contract.code, household: L(p.contract.household.nameBn || 'একটি পরিবার', p.contract.household.nameEn || 'A household') },
          paidAt: (paid?.paidAt ?? p.createdAt).toISOString(),
          channel: paid?.channel ?? null,
          synthetic: p.synthetic,
          gross: p.gross,
          deductions: p.deductions,
          net: p.net,
          confirmedDays: p.confirmedDays,
          voiceReceipt: L(`${m.bn}: আপনি পুরো মজুরি ${bnDigits(p.net.toLocaleString('en-US'))} টাকা পেয়েছেন। কোনো টাকা কাটা হয়নি।`, `${m.en}: you received your full wage of ${p.net.toLocaleString('en-US')} taka. Nothing was deducted.`),
          amountLabel: t,
        }
      }),
      advance: { eligible: adv > 0, limit: adv },
      loan: { eligible: loan > 0, limit: loan, interest: 0 },
      requests: open.map((f) => ({ id: f.id, kind: f.kind, amount: f.amount, status: f.status, createdAt: f.createdAt.toISOString() })),
    }
  }

  /** Interest-free advance or loan request; a person approves it. The limit is checked here again. */
  @Post('finance')
  @RateLimit({ name: 'finance', limit: 5, windowSec: 86_400, by: 'user' })
  async finance(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Finance)) body: z.infer<typeof Finance>) {
    const wallet = await this.wallet(auth)
    const w = await this.parties.worker(auth)
    const limit = body.kind === 'advance' ? wallet.advance.limit : wallet.loan.limit
    if (limit <= 0) throw forbidden('not_eligible', 'You cannot ask for this yet.')
    if (body.amount > limit) throw badRequest('over_limit', `You can ask for up to Tk ${limit}.`)
    const row = await this.prisma.financeRequest.create({ data: { workerId: w.id, kind: body.kind, amount: body.amount, consentToDeduct: true, createdAt: this.clock.now() } })
    await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: `finance.${body.kind}.requested`, targetType: 'finance', targetId: row.id, meta: { amount: body.amount } })
    return { id: row.id, kind: row.kind, amount: row.amount, status: row.status, interest: 0 }
  }

  @Get('benefits')
  async benefits(@CurrentAuth() auth: AuthContext) {
    const w = await this.parties.worker(auth)
    const wallet = await this.wallet(auth)
    const [confirmed, grants] = await Promise.all([
      this.prisma.shift.count({ where: { workerId: w.id, confirmationAt: { not: null } } }),
      this.prisma.benefitGrant.findMany({ where: { workerId: w.id }, select: { kind: true, createdAt: true } }),
    ])
    return benefitsFor({ gender: w.gender, confirmedShifts: confirmed, tier: (w.tier as 1 | 2 | 3) ?? 1, trustScore: w.trustScore, advanceLimit: wallet.advance.limit, loanLimit: wallet.loan.limit, grants, now: this.clock.now() })
  }

  @Post('benefits/:id/claim')
  @HttpCode(200)
  @RateLimit({ name: 'claim', limit: 10, windowSec: 86_400, by: 'user' })
  async claim(@CurrentAuth() auth: AuthContext, @Param('id', new ZodPipe(BenefitParam)) id: BenefitId) {
    const list = await this.benefits(auth)
    const b = list.find((x) => x.id === id)
    if (!b || !CLAIMABLE.includes(id)) throw notFound()
    if (b.status !== 'eligible') throw conflict('not_eligible', b.status === 'active' ? 'Already given.' : 'Not available yet.')
    const w = await this.parties.worker(auth)
    const amounts: Partial<Record<BenefitId, number>> = { education: 1500, hygiene: 350, medicine: 600 }
    await this.prisma.benefitGrant.create({ data: { workerId: w.id, kind: id, amount: amounts[id] ?? 0, createdAt: this.clock.now() } })
    await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: 'benefit.claimed', targetType: 'benefit', targetId: id })
    return (await this.benefits(auth)).find((x) => x.id === id)
  }

  /** Two-way rating: once a month she rates the household too (safe, respectful, pays on time). */
  @Post('household-ratings')
  async rateHousehold(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(HouseholdRate)) body: z.infer<typeof HouseholdRate>) {
    const w = await this.parties.worker(auth)
    const c = await this.prisma.contract.findFirst({ where: { id: body.contractId, workerId: w.id, status: { in: ['active', 'ended', 'replaced'] } } })
    if (!c) throw notFound()
    const month = dhakaDate(this.clock.now()).slice(0, 7)
    const row = await this.prisma.householdRating.upsert({
      where: { contractId_month: { contractId: c.id, month } },
      update: { safe: body.safe, respectful: body.respectful, paysOnTime: body.paysOnTime, rating: body.rating },
      create: { contractId: c.id, workerId: w.id, month, safe: body.safe, respectful: body.respectful, paysOnTime: body.paysOnTime, rating: body.rating },
    })
    if (!body.safe) await this.support.open({ type: 'unsafe', description: null, openedById: auth.userId, workerId: w.id, contractId: c.id, source: 'app' })
    return { month: row.month, rating: row.rating }
  }

  /** Wages earned this month on confirmed days and not yet paid: the base of an earned-wage advance. */
  private async earnedUnpaid(workerId: string, month: string): Promise<number> {
    const contracts = await this.prisma.contract.findMany({ where: { workerId, status: 'active' }, select: { id: true, wage: true } })
    let total = 0
    for (const c of contracts) {
      const paid = await this.prisma.payment.findFirst({ where: { contractId: c.id, kind: 'salary', period: month, status: 'succeeded' }, select: { id: true } })
      if (paid) continue
      const days = await this.prisma.shift.count({ where: { contractId: c.id, confirmationAt: { not: null }, date: { gte: dateOnly(`${month}-01`) } } })
      total += Math.round((c.wage / 26) * days)
    }
    return total
  }
}
