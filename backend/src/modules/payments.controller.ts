import { Body, Controller, Headers, HttpCode, Inject, Param, Post, Req } from '@nestjs/common'
import { z } from 'zod'
import { CONFIG, type AppConfig } from '../config/env.js'
import { CurrentAuth, Public, Roles } from '../auth/access.js'
import { SignedWebhook } from '../common/csrf.guard.js'
import { notFound } from '../common/errors.js'
import type { AppRequest, AuthContext } from '../common/http.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { IdPipe, ZodPipe } from '../common/zod.pipe.js'
import { Parties } from './parties.js'
import { PaymentsService } from './payments.service.js'

const Checkout = z.object({ method: z.enum(['bkash', 'nagad', 'card']) }).strict()
const IdemKey = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/, 'Send an Idempotency-Key header (16-64 url-safe characters)')
const SandboxOutcome = z.object({ outcome: z.enum(['succeeded', 'failed']) }).strict()
const Webhook = z.object({ providerRef: z.string().max(64), status: z.enum(['succeeded', 'failed']), amount: z.number().int().positive(), currency: z.literal('BDT') }).strict()

@Controller()
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly parties: Parties,
    private readonly prisma: PrismaService,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  @Roles('HOUSEHOLD')
  @Post('contracts/:id/checkout')
  @HttpCode(200)
  @RateLimit({ name: 'checkout', limit: 20, windowSec: 3600, by: 'user' })
  async subscribe(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Checkout)) body: z.infer<typeof Checkout>, @Headers('idempotency-key') key: string | undefined) {
    const h = await this.parties.household(auth)
    return this.payments.startSubscription(h.id, id, body.method, new ZodPipe(IdemKey).transform(key))
  }

  @Roles('HOUSEHOLD')
  @Post('contracts/:id/salary')
  @HttpCode(200)
  @RateLimit({ name: 'salary', limit: 20, windowSec: 3600, by: 'user' })
  async salary(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(Checkout)) body: z.infer<typeof Checkout>, @Headers('idempotency-key') key: string | undefined) {
    const h = await this.parties.household(auth)
    return this.payments.startSalary(h.id, id, body.method, new ZodPipe(IdemKey).transform(key))
  }

  /**
   * Sandbox only: stands in for the gateway's hosted payment page and its callback.
   * It does not exist when DEMO_MODE is off.
   */
  @Roles('HOUSEHOLD')
  @Post('payments/:id/sandbox')
  @HttpCode(200)
  async sandbox(@CurrentAuth() auth: AuthContext, @Param('id', IdPipe) id: string, @Body(new ZodPipe(SandboxOutcome)) body: z.infer<typeof SandboxOutcome>) {
    if (!this.config.DEMO_MODE) throw notFound()
    const h = await this.parties.household(auth)
    const p = await this.prisma.payment.findFirst({ where: { id, householdId: h.id } })
    if (!p) throw notFound()
    return this.payments.settle(p.providerRef, body.outcome, p.amount, { source: 'sandbox', userId: auth.userId })
  }

  /** Gateway callback, authenticated by its HMAC signature instead of a session. */
  @Public()
  @SignedWebhook()
  @Post('webhooks/payments')
  @HttpCode(200)
  @RateLimit({ name: 'webhook-pay', limit: 120, windowSec: 60 })
  async webhook(@Req() req: AppRequest, @Headers('x-shohayok-signature') sig: string | undefined) {
    this.payments.verifyWebhook(sig, req.rawBody)
    const body = new ZodPipe(Webhook).transform(req.body)
    const p = await this.payments.settle(body.providerRef, body.status, body.amount, { source: 'webhook' })
    return { received: true, status: p.status }
  }
}
