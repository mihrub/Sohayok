import { Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common'
import { z } from 'zod'
import { AdminOnly, CurrentAuth } from '../auth/access.js'
import { AuditService } from '../common/audit.service.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { badRequest, conflict, notFound } from '../common/errors.js'
import type { AuthContext } from '../common/http.js'
import { L, type Localized } from '../common/localized.js'
import { PrismaService } from '../common/prisma.service.js'
import { dateOnly, dhakaDate, dhakaTime } from '../common/time.js'
import { IdPipe, ZodPipe } from '../common/zod.pipe.js'
import { AREA_NAMES, PLAN, type AreaId } from '../domain/catalog.js'
import { CASE_TYPES, type CaseTypeId } from '../domain/roster.js'
import { ImpactService } from './impact.service.js'
import { PaymentsService } from './payments.service.js'
import { ReputationService } from './reputation.service.js'
import { caseView } from './support.service.js'
import { VerificationService } from './verification.service.js'

const Code = new ZodPipe(z.string().regex(/^[A-Za-z]{1,4}-?\d{1,6}$|^[a-z0-9]{20,40}$/i))
const VDecision = z.object({ decision: z.enum(['approve', 'reject', 'resubmit']), note: z.string().trim().max(500).default('') }).strict().refine((d) => d.decision === 'approve' || d.note.length >= 5, { path: ['note'], message: 'Say why, for the worker and the record' })
const CaseUpdate = z.object({ status: z.enum(['open', 'in-progress', 'resolved']) }).strict()
const ReviewDecision = z.object({ decision: z.enum(['publish', 'remove']), note: z.string().trim().max(500).default('') }).strict()
const FinanceDecision = z.object({ decision: z.enum(['approve', 'reject']), note: z.string().trim().max(500).default('') }).strict()
const PaymentConfirm = z.object({ reference: z.string().trim().min(4).max(60) }).strict()

/** The operations console API. Every route answers 404 unless the caller is an admin who passed TOTP. */
@Controller('admin')
@AdminOnly()
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly impact: ImpactService,
    private readonly verification: VerificationService,
    private readonly reputation: ReputationService,
    private readonly payments: PaymentsService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  @Get('overview')
  async overview() {
    const now = this.clock.now()
    const today = dateOnly(dhakaDate(now))
    const [pending, autoCleared, needsReview, liveBookings, activeShifts, sos, complaints, dupes, flagged, grants, loans] = await Promise.all([
      this.prisma.verificationCase.count({ where: { status: { in: ['needs_review', 'blocked_review'] } } }),
      this.prisma.verificationCase.count({ where: { status: 'auto_approved' } }),
      this.prisma.verificationCase.count({ where: { status: 'needs_review' } }),
      this.prisma.contract.count({ where: { status: 'active' } }),
      this.prisma.shift.count({ where: { date: today, checkInAt: { not: null }, checkOutAt: null } }),
      this.prisma.sosAlert.findMany({ orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], take: 6, include: { worker: { select: { nameBn: true, nameEn: true } } } }),
      this.prisma.supportCase.findMany({ where: { status: { in: ['open', 'in_progress'] } }, orderBy: { createdAt: 'asc' }, take: 8 }),
      this.prisma.verificationCase.findMany({ where: { duplicate: 'possible', status: { in: ['needs_review', 'blocked_review'] } }, take: 5, select: { id: true, code: true } }),
      this.prisma.review.findMany({ where: { status: 'flagged' }, take: 5, select: { id: true, flagReason: true } }),
      this.prisma.benefitGrant.groupBy({ by: ['kind'], _sum: { amount: true } }),
      this.prisma.financeRequest.aggregate({ where: { kind: 'loan', status: { in: ['approved', 'repaid'] } }, _sum: { amount: true } }),
    ])
    const activeSubs = await this.prisma.subscription.count({ where: { status: 'active', endsAt: { gt: now } } })
    const used = (k: string[]) => grants.filter((g) => k.includes(g.kind)).reduce((s, g) => s + (g._sum.amount ?? 0), 0)
    return {
      queue: { pending, autoCleared, needsReview },
      liveBookings,
      activeShifts,
      sos: sos.map((s) => ({ id: s.code, worker: L(s.worker.nameBn, s.worker.nameEn), area: AREA_NAMES[(s.areaId ?? 'dhanmondi') as AreaId], time: dhakaDate(s.createdAt) === dhakaDate(now) ? dhakaTime(s.createdAt) : `${dhakaDate(s.createdAt)} ${dhakaTime(s.createdAt)}`, status: s.status })),
      complaints: complaints.map((c) => ({ id: c.code, type: CASE_TYPES[c.type as CaseTypeId]?.label ?? L(c.type, c.type), status: c.status === 'in_progress' ? ('in-progress' as const) : c.status, ageHours: Math.round((now.getTime() - c.createdAt.getTime()) / 3_600_000) })),
      fraudFlags: [
        ...dupes.map((d) => ({ id: d.code, kind: L('সম্ভাব্য ডুপ্লিকেট এনআইডি', 'Possible duplicate NID'), detail: L('একই এনআইডি দুটি প্রোফাইলে। মানুষ দেখবেন', 'The same NID on two profiles. A person will check'), severity: 'high' as const })),
        ...flagged.map((r) => ({ id: r.id, kind: L('অস্বাভাবিক রিভিউ', 'Unusual review'), detail: ((r.flagReason as Localized[] | null) ?? [])[0] ?? L('রেকর্ডের সঙ্গে মেলে না', 'Does not match the record'), severity: 'medium' as const })),
      ],
      revenue: {
        subscriptions: activeSubs,
        quarterRevenue: activeSubs * PLAN.pricePerQuarter,
        welfareFund: activeSubs * PLAN.welfareFundPerQuarter,
        welfareUsed: { insurance: used(['insurance']), kits: used(['hygiene', 'medicine']), loans: loans._sum.amount ?? 0, education: used(['education']) },
      },
    }
  }

  @Get('impact')
  impactDashboard() {
    return this.impact.compute()
  }

  @Get('verification')
  async queue() {
    const rows = await this.prisma.verificationCase.findMany({
      orderBy: { submittedAt: 'desc' },
      take: 60,
      include: { worker: { select: { nameBn: true, nameEn: true, services: true } } },
    })
    const order = { blocked_review: 0, needs_review: 1, auto_approved: 2, approved: 3, rejected: 4 } as const
    return rows
      .sort((a, b) => order[a.status] - order[b.status] || b.submittedAt.getTime() - a.submittedAt.getTime())
      .map((v) => ({ ...this.verification.view(v), workerName: L(v.worker.nameBn, v.worker.nameEn), service: v.worker.services[0] ?? 'part-time', decisionNote: v.decisionNote, decidedAt: v.decidedAt?.toISOString() ?? null }))
  }

  /** A person decides. An under-18 case can never be approved (SDG 8.7). */
  @Post('verification/:code/decision')
  @HttpCode(200)
  async decide(@CurrentAuth() auth: AuthContext, @Param('code', Code) code: string, @Body(new ZodPipe(VDecision)) body: z.infer<typeof VDecision>) {
    const v = await this.prisma.verificationCase.findUnique({ where: { code } })
    if (!v) throw notFound()
    if (!['needs_review', 'blocked_review'].includes(v.status)) throw conflict('already_decided', 'This case is already decided.')
    if (body.decision === 'approve' && (v.status === 'blocked_review' || v.age < 18)) throw badRequest('under_age', 'A person under 18 cannot be approved for work.')
    const now = this.clock.now()
    await this.prisma.$transaction(async (tx) => {
      const n = await tx.verificationCase.updateMany({
        where: { id: v.id, status: v.status },
        data: { status: body.decision === 'approve' ? 'approved' : 'rejected', decidedAt: now, decidedById: auth.userId, decisionNote: body.decision === 'resubmit' ? `resubmit: ${body.note}` : body.note || null },
      })
      if (n.count !== 1) throw conflict('already_decided', 'This case is already decided.')
      await tx.worker.update({
        where: { id: v.workerId },
        data: body.decision === 'approve' ? { status: 'ACTIVE', verifiedAt: now } : { status: body.decision === 'resubmit' ? 'DRAFT' : 'SUSPENDED' },
      })
      await this.audit.record({ actorId: auth.userId, actorRole: 'ADMIN', action: `verification.${body.decision}`, targetType: 'verification', targetId: v.id, meta: { code } }, tx)
    })
    await this.reputation.recompute(v.workerId)
    return { id: code, status: body.decision === 'approve' ? 'approved' : 'rejected' }
  }

  @Get('hotline')
  async hotline() {
    const today = dhakaDate(this.clock.now())
    const rows = await this.prisma.hotlineCall.findMany({
      where: { createdAt: { gte: new Date(`${today}T00:00:00+06:00`) } },
      orderBy: { createdAt: 'asc' },
      take: 200,
      include: { worker: { select: { nameBn: true, nameEn: true } } },
    })
    return rows.map((c) => {
      const text = c.transcript ? this.crypto.decrypt(c.transcript, 'hotline.transcript') : null
      return {
        id: c.id,
        time: dhakaTime(c.createdAt),
        worker: c.worker ? L(c.worker.nameBn, c.worker.nameEn) : L('অজানা নম্বর', 'Unknown number'),
        key: c.key,
        ...(text ? { transcript: L(text, text) } : {}),
        ...(c.sentiment ? { sentiment: c.sentiment } : {}),
        handoff: c.handoff,
        outcome: c.outcome as Localized,
        caseId: c.caseId,
      }
    })
  }

  @Get('sos')
  async sosList() {
    const rows = await this.prisma.sosAlert.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { worker: { select: { nameBn: true, nameEn: true } } } })
    return rows.map((s) => ({ id: s.code, worker: L(s.worker.nameBn, s.worker.nameEn), area: AREA_NAMES[(s.areaId ?? 'dhanmondi') as AreaId], at: s.createdAt.toISOString(), status: s.status, source: s.source, hasLocation: s.lat !== null, contactNotified: s.emergencyContactNotifiedAt !== null }))
  }

  @Post('sos/:code/handle')
  @HttpCode(200)
  async handleSos(@CurrentAuth() auth: AuthContext, @Param('code', Code) code: string) {
    const n = await this.prisma.sosAlert.updateMany({ where: { code, status: 'open' }, data: { status: 'handled', handledAt: this.clock.now(), assignedToId: auth.userId } })
    if (n.count !== 1) throw notFound()
    await this.audit.record({ actorId: auth.userId, actorRole: 'ADMIN', action: 'sos.handled', targetType: 'sos', targetId: code })
    return { id: code, status: 'handled' }
  }

  @Get('cases')
  async cases() {
    const rows = await this.prisma.supportCase.findMany({ orderBy: [{ status: 'asc' }, { deadline: 'asc' }], take: 100 })
    return rows.map((c) => ({ ...caseView(c), priority: c.priority, source: c.source, overdue: c.status !== 'resolved' && c.deadline < this.clock.now(), description: c.descriptionEnc ? this.crypto.decrypt(c.descriptionEnc, 'case.description') : null }))
  }

  @Patch('cases/:code')
  async updateCase(@CurrentAuth() auth: AuthContext, @Param('code', Code) code: string, @Body(new ZodPipe(CaseUpdate)) body: z.infer<typeof CaseUpdate>) {
    const status = body.status === 'in-progress' ? 'in_progress' : body.status
    const c = await this.prisma.supportCase.update({ where: { code }, data: { status, resolvedAt: status === 'resolved' ? this.clock.now() : null } }).catch(() => null)
    if (!c) throw notFound()
    await this.audit.record({ actorId: auth.userId, actorRole: 'ADMIN', action: 'case.status', targetType: 'case', targetId: code, meta: { status } })
    return caseView(c)
  }

  @Get('reviews')
  async flaggedReviews() {
    const rows = await this.prisma.review.findMany({ where: { status: 'flagged' }, orderBy: { createdAt: 'desc' }, take: 50, include: { worker: { select: { nameBn: true, nameEn: true } } } })
    return rows.map((r) => ({ id: r.id, worker: L(r.worker.nameBn, r.worker.nameEn), rating: r.rating, text: L(r.textBn, r.textEn), date: r.date.toISOString().slice(0, 10), reasons: (r.flagReason as Localized[] | null) ?? [], appeal: r.appealText }))
  }

  /** Publishing makes the review count; removing keeps it out of her score for good. */
  @Post('reviews/:id/decision')
  @HttpCode(200)
  async decideReview(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(ReviewDecision)) body: z.infer<typeof ReviewDecision>) {
    const n = await this.prisma.review.updateMany({ where: { id, status: 'flagged' }, data: { status: body.decision === 'publish' ? 'published' : 'removed', decidedAt: this.clock.now(), decidedById: auth.userId } })
    if (n.count !== 1) throw notFound()
    const r = await this.prisma.review.findUniqueOrThrow({ where: { id } })
    await this.reputation.recompute(r.workerId)
    await this.audit.record({ actorId: auth.userId, actorRole: 'ADMIN', action: `review.${body.decision}`, targetType: 'review', targetId: id, meta: { note: body.note } })
    return { id, status: r.status }
  }

  /** Payments made outside a gateway (bKash to our number, cash) that wait for a person to see the money. */
  @Get('payments')
  async openPayments() {
    const rows = await this.prisma.payment.findMany({ where: { status: 'initiated', provider: 'manual' }, orderBy: { createdAt: 'asc' }, take: 50, include: { household: { select: { nameBn: true, nameEn: true, user: { select: { phone: true } } } }, contract: { select: { code: true } } } })
    return rows.map((p) => ({ id: p.id, kind: p.kind, method: p.method, amount: p.amount, household: L(p.household.nameBn || 'একটি পরিবার', p.household.nameEn || 'A household'), phone: p.household.user.phone, contract: p.contract?.code ?? null, createdAt: p.createdAt.toISOString() }))
  }

  /** The money is here. The reference (bKash transaction id or receipt number) goes into the audit log. */
  @Post('payments/:id/confirm')
  @HttpCode(200)
  async confirmPayment(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(PaymentConfirm)) body: z.infer<typeof PaymentConfirm>) {
    const p = await this.prisma.payment.findUnique({ where: { id } })
    if (!p || p.provider !== 'manual') throw notFound()
    if (p.status !== 'initiated') throw conflict('already_decided', 'This payment is already settled.')
    return this.payments.settle(p.providerRef, 'succeeded', p.amount, { source: 'manual', userId: auth.userId, reference: body.reference })
  }

  /** "Call me back" requests from the public site, oldest first. The number is shown only here, to the person who calls. */
  @Get('callbacks')
  async callbacks() {
    const rows = await this.prisma.callbackRequest.findMany({ where: { status: 'open' }, orderBy: { createdAt: 'asc' }, take: 50 })
    return rows.map((c) => ({ id: c.id, phone: this.crypto.decrypt(c.phoneEnc, 'callback.phone'), preferredTime: c.preferredTime, createdAt: c.createdAt.toISOString() }))
  }

  @Post('callbacks/:id/done')
  @HttpCode(200)
  async callbackDone(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string) {
    const n = await this.prisma.callbackRequest.updateMany({ where: { id, status: 'open' }, data: { status: 'called' } })
    if (n.count !== 1) throw notFound()
    await this.audit.record({ actorId: auth.userId, actorRole: 'ADMIN', action: 'callback.called', targetType: 'callback', targetId: id })
    return { id, status: 'called' }
  }

  @Get('finance')
  async financeQueue() {
    const rows = await this.prisma.financeRequest.findMany({ where: { status: 'pending' }, orderBy: { createdAt: 'asc' }, include: { worker: { select: { nameBn: true, nameEn: true, trustScore: true } } } })
    return rows.map((f) => ({ id: f.id, kind: f.kind, amount: f.amount, worker: L(f.worker.nameBn, f.worker.nameEn), trustScore: f.worker.trustScore, createdAt: f.createdAt.toISOString(), interest: 0 }))
  }

  @Post('finance/:id/decision')
  @HttpCode(200)
  async decideFinance(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(FinanceDecision)) body: z.infer<typeof FinanceDecision>) {
    const now = this.clock.now()
    const out = await this.prisma.$transaction(async (tx) => {
      const n = await tx.financeRequest.updateMany({ where: { id, status: 'pending' }, data: { status: body.decision === 'approve' ? 'approved' : 'rejected', decidedAt: now, decidedById: auth.userId, note: body.note || null } })
      if (n.count !== 1) throw notFound()
      const f = await tx.financeRequest.findUniqueOrThrow({ where: { id }, include: { worker: { select: { payoutChannel: true } } } })
      if (body.decision === 'approve') await tx.payout.create({ data: { workerId: f.workerId, amount: f.amount, channel: f.worker.payoutChannel ?? 'bkash', status: 'paid', paidAt: now, createdAt: now } })
      await this.audit.record({ actorId: auth.userId, actorRole: 'ADMIN', action: `finance.${body.decision}`, targetType: 'finance', targetId: id, meta: { amount: f.amount, kind: f.kind } }, tx)
      return f
    })
    return { id, status: out.status }
  }

  @Get('alerts')
  async alerts() {
    const rows = await this.prisma.safetyAlert.findMany({ where: { status: 'open' }, orderBy: { createdAt: 'desc' }, take: 50 })
    const workers = await this.prisma.worker.findMany({ where: { id: { in: rows.flatMap((r) => (r.workerId ? [r.workerId] : [])) } }, select: { id: true, nameBn: true, nameEn: true } })
    return rows.map((a) => {
      const w = workers.find((x) => x.id === a.workerId)
      return { id: a.id, kind: a.kind, severity: a.severity, detail: a.detail as Localized, worker: w ? L(w.nameBn, w.nameEn) : null, at: a.createdAt.toISOString() }
    })
  }

  @Post('alerts/:id/resolve')
  @HttpCode(200)
  async resolveAlert(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string) {
    const n = await this.prisma.safetyAlert.updateMany({ where: { id, status: 'open' }, data: { status: 'handled', resolvedAt: this.clock.now(), resolvedById: auth.userId } })
    if (n.count !== 1) throw notFound()
    await this.audit.record({ actorId: auth.userId, actorRole: 'ADMIN', action: 'alert.resolved', targetType: 'alert', targetId: id })
    return { id, status: 'handled' }
  }

  @Get('audit')
  async auditLog() {
    const rows = await this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
    return rows.map((r) => ({ id: r.id, at: r.createdAt.toISOString(), actorRole: r.actorRole, action: r.action, targetType: r.targetType, targetId: r.targetId }))
  }
}
