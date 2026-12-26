import { Inject, Injectable, Logger } from '@nestjs/common'
import type { PaymentMethod } from '../../generated/prisma/client.js'
import { CONFIG, type AppConfig } from '../config/env.js'
import { AuditService } from '../common/audit.service.js'
import { Clock } from '../common/clock.js'
import { hmacHex, randomToken, safeEqual } from '../common/crypto.js'
import { conflict, notFound, unauthorized } from '../common/errors.js'
import { PrismaService } from '../common/prisma.service.js'
import { dhakaDate } from '../common/time.js'
import { PLAN } from '../domain/catalog.js'
import { ContractsService } from './contracts.service.js'

const DAY = 86_400_000
/** A webhook older or newer than this is refused, so a captured one cannot be replayed later. */
export const WEBHOOK_TOLERANCE_SEC = 300

/** Verifies `t=<unix seconds>,v1=<hex HMAC-SHA256 of "t.body">`, the scheme bKash/SSLCommerz-style gateways and our IVR use. */
export function verifySignature(secret: string, header: string | undefined, rawBody: Buffer | undefined, nowMs: number): boolean {
  if (!header || !rawBody) return false
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.trim().split('=', 2) as [string, string]))
  const t = Number(parts['t'])
  const v1 = parts['v1']
  if (!Number.isInteger(t) || !v1 || !/^[0-9a-f]{64}$/.test(v1)) return false
  if (Math.abs(nowMs / 1000 - t) > WEBHOOK_TOLERANCE_SEC) return false
  const expected = hmacHex(Buffer.from(secret, 'utf8'), `${t}.${rawBody.toString('utf8')}`)
  return safeEqual(expected, v1)
}

export function signPayload(secret: string, body: string, nowMs: number): string {
  const t = Math.floor(nowMs / 1000)
  return `t=${t},v1=${hmacHex(Buffer.from(secret, 'utf8'), `${t}.${body}`)}`
}

/**
 * Payments run through a gateway (bKash / Nagad / card via SSLCommerz). Amounts are
 * always set here, never by the client, and every state change is idempotent.
 */
@Injectable()
export class PaymentsService {
  private readonly log = new Logger('Payments')
  constructor(
    private readonly prisma: PrismaService,
    private readonly contracts: ContractsService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  /** Demo payments settle themselves in the sandbox. Without it, a person confirms the money arrived. */
  private newRef() {
    return this.config.DEMO_MODE ? { provider: 'sandbox', providerRef: `sbx_${randomToken(12)}` } : { provider: 'manual', providerRef: `man_${randomToken(12)}` }
  }

  /** Starts the quarterly subscription payment for a signed contract (or links a carried-over quarter). */
  async startSubscription(householdId: string, contractId: string, method: PaymentMethod, idempotencyKey: string) {
    const now = this.clock.now()
    return this.prisma.$transaction(async (tx) => {
      const c = await tx.contract.findFirst({ where: { id: contractId, householdId }, include: { subscription: true } })
      if (!c) throw notFound()
      if (!['signed', 'active'].includes(c.status)) throw conflict('not_signed', 'Sign the contract first.')
      if (c.subscription?.status === 'active') return { status: 'already_active' as const, subscriptionId: c.subscription.id, payment: null }

      // A quarter left over from a replaced contract covers this one: no second charge.
      const carried = await tx.subscription.findFirst({ where: { householdId, contractId: null, status: 'active', endsAt: { gt: now } } })
      if (carried) {
        await tx.subscription.update({ where: { id: carried.id }, data: { contractId: c.id } })
        await this.contracts.activateIfReady(tx, c.id)
        return { status: 'already_active' as const, subscriptionId: carried.id, payment: null }
      }

      const same = await tx.payment.findUnique({ where: { idempotencyKey } })
      if (same) {
        if (same.householdId !== householdId) throw conflict('idempotency_conflict', 'This payment key was already used.')
        return { status: 'pending' as const, subscriptionId: same.subscriptionId, payment: this.paymentView(same) }
      }
      const sub = c.subscription ?? (await tx.subscription.create({ data: { householdId, contractId: c.id, pricePerQuarter: PLAN.pricePerQuarter, welfareShare: PLAN.welfareFundPerQuarter, createdAt: now } }))
      const open = await tx.payment.findFirst({ where: { subscriptionId: sub.id, status: 'initiated' } })
      if (open) return { status: 'pending' as const, subscriptionId: sub.id, payment: this.paymentView(open) }
      const p = await tx.payment.create({
        data: { householdId, contractId: c.id, subscriptionId: sub.id, kind: 'subscription', method, amount: PLAN.pricePerQuarter, ...this.newRef(), idempotencyKey, createdAt: now },
      })
      return { status: 'pending' as const, subscriptionId: sub.id, payment: this.paymentView(p) }
    })
  }

  /** Starts this month's salary payment. 100% goes to the worker; the platform takes nothing. */
  async startSalary(householdId: string, contractId: string, method: PaymentMethod, idempotencyKey: string) {
    const now = this.clock.now()
    const month = dhakaDate(now).slice(0, 7)
    return this.prisma.$transaction(async (tx) => {
      const c = await tx.contract.findFirst({ where: { id: contractId, householdId, status: 'active' } })
      if (!c) throw notFound()
      const paid = await tx.payment.findFirst({ where: { contractId: c.id, kind: 'salary', period: month, status: 'succeeded' } })
      if (paid) throw conflict('already_paid', 'This month’s wage is already paid.')
      const same = await tx.payment.findUnique({ where: { idempotencyKey } })
      if (same) {
        if (same.householdId !== householdId) throw conflict('idempotency_conflict', 'This payment key was already used.')
        return this.paymentView(same)
      }
      const open = await tx.payment.findFirst({ where: { contractId: c.id, kind: 'salary', period: month, status: 'initiated' } })
      if (open) return this.paymentView(open)
      const p = await tx.payment.create({
        data: { householdId, contractId: c.id, kind: 'salary', method, amount: c.wage, period: month, ...this.newRef(), idempotencyKey, createdAt: now },
      })
      return this.paymentView(p)
    })
  }

  /**
   * The gateway's answer. Safe to receive twice, and the amount must match what we asked
   * for, so a forged or replayed callback cannot mark anything paid.
   */
  async settle(providerRef: string, outcome: 'succeeded' | 'failed', amount: number, actor: { source: 'webhook' | 'sandbox' | 'manual'; userId?: string; reference?: string }) {
    const now = this.clock.now()
    // Checked before the transaction, so the audit record of a mismatch is kept (a throw
    // inside the transaction would roll it back).
    const pre = await this.prisma.payment.findUnique({ where: { providerRef }, select: { id: true, amount: true, status: true } })
    if (!pre) throw notFound()
    if (pre.status === 'initiated' && amount !== pre.amount) {
      this.log.warn(`amount mismatch on ${pre.id}`)
      await this.audit.record({ action: 'payment.amount_mismatch', targetType: 'payment', targetId: pre.id, meta: { expected: pre.amount, got: amount, source: actor.source } })
      throw conflict('amount_mismatch', 'The amount does not match.')
    }
    return this.prisma.$transaction(async (tx) => {
      const p = await tx.payment.findUnique({ where: { providerRef }, include: { contract: { include: { worker: true } } } })
      if (!p) throw notFound()
      if (p.status !== 'initiated') return this.paymentView(p)
      const n = await tx.payment.updateMany({ where: { id: p.id, status: 'initiated' }, data: { status: outcome, completedAt: now } })
      if (n.count !== 1) return this.paymentView((await tx.payment.findUniqueOrThrow({ where: { id: p.id } })))
      await this.audit.record({ actorId: actor.userId ?? null, action: `payment.${outcome}`, targetType: 'payment', targetId: p.id, meta: { kind: p.kind, amount: p.amount, source: actor.source, ...(actor.reference ? { reference: actor.reference } : {}) } }, tx)
      if (outcome === 'succeeded' && p.kind === 'subscription' && p.subscriptionId) {
        await tx.subscription.update({ where: { id: p.subscriptionId }, data: { status: 'active', startsAt: now, endsAt: new Date(now.getTime() + PLAN.quarterDays * DAY) } })
        if (p.contractId) await this.contracts.activateIfReady(tx, p.contractId)
      }
      if (outcome === 'succeeded' && p.kind === 'salary' && p.contract) {
        const w = p.contract.worker
        const month = p.period ?? dhakaDate(now).slice(0, 7)
        const confirmedDays = await tx.shift.count({ where: { contractId: p.contract.id, confirmationAt: { not: null }, date: { gte: new Date(`${month}-01T00:00:00Z`) } } })
        await tx.payout.create({ data: { workerId: w.id, paymentId: p.id, amount: p.amount, channel: w.payoutChannel ?? 'bkash', status: 'paid', paidAt: now, createdAt: now } })
        await tx.payslip.upsert({
          where: { contractId_month: { contractId: p.contract.id, month } },
          update: { gross: { increment: p.amount }, net: { increment: p.amount }, confirmedDays },
          create: { workerId: w.id, contractId: p.contract.id, month, gross: p.amount, deductions: 0, net: p.amount, confirmedDays, createdAt: now },
        })
        await tx.worker.update({ where: { id: w.id }, data: { walletBalance: { increment: p.amount } } })
      }
      return this.paymentView((await tx.payment.findUniqueOrThrow({ where: { id: p.id } })))
    })
  }

  verifyWebhook(header: string | undefined, raw: Buffer | undefined): void {
    if (!verifySignature(this.config.PAYMENT_WEBHOOK_SECRET, header, raw, this.clock.now().getTime())) throw unauthorized('bad_signature', 'Signature check failed.')
  }

  paymentView(p: { id: string; provider: string; kind: string; method: string; amount: number; currency: string; status: string; period: string | null; createdAt: Date; completedAt: Date | null }) {
    return { id: p.id, kind: p.kind, method: p.method, amount: p.amount, currency: p.currency, status: p.status, period: p.period, createdAt: p.createdAt.toISOString(), completedAt: p.completedAt?.toISOString() ?? null, sandbox: p.provider === 'sandbox' }
  }
}
