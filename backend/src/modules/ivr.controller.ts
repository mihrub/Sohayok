import { Body, Controller, Headers, HttpCode, Inject, Param, Post, Req } from '@nestjs/common'
import { z } from 'zod'
import { CONFIG, type AppConfig } from '../config/env.js'
import { CurrentAuth, Public, Roles } from '../auth/access.js'
import { Clock } from '../common/clock.js'
import { SignedWebhook } from '../common/csrf.guard.js'
import { ApiError, notFound, unauthorized } from '../common/errors.js'
import type { AppRequest, AuthContext } from '../common/http.js'
import { isValidPhone, normalizePhone } from '../common/phone.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { ZodPipe } from '../common/zod.pipe.js'
import { CallsService } from './calls.service.js'
import { IvrService } from './ivr.service.js'
import { Parties } from './parties.js'
import { verifySignature } from './payments.service.js'

const Keys = z.array(z.string().regex(/^[0-9*#]$/)).max(10)
const Simulate = z.object({ scenario: z.enum(['confirm', 'problem', 'checkin', 'sos']), keys: Keys.default([]), transcript: z.string().trim().max(1000).optional(), paid: z.boolean().optional(), safe: z.boolean().optional() }).strict()
const Webhook = z
  .object({ callId: z.string().regex(/^[A-Za-z0-9_-]{6,64}$/), from: z.string().max(20), event: z.enum(['missed_call', 'call_completed']), keys: Keys.default([]), transcript: z.string().max(1000).optional(), paid: z.boolean().optional(), safe: z.boolean().optional() })
  .strict()

@Controller()
export class IvrController {
  constructor(
    private readonly ivr: IvrService,
    private readonly calls: CallsService,
    private readonly parties: Parties,
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  /** The on-screen button phone. Demo mode only: in production the real phone call comes in through the webhook. */
  @Roles('WORKER')
  @Post('ivr/simulate')
  @HttpCode(200)
  @RateLimit({ name: 'ivr-sim', limit: 30, windowSec: 600, by: 'user' })
  async simulate(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Simulate)) body: z.infer<typeof Simulate>) {
    if (!this.config.DEMO_MODE) throw notFound()
    const w = await this.parties.worker(auth)
    return this.ivr.handle({ workerId: w.id, phone: auth.phone, ...body, source: 'simulator' })
  }

  /** The telephony provider's callback. The caller ID identifies the worker; the HMAC proves the provider sent it. */
  @Public()
  @SignedWebhook()
  @Post('webhooks/ivr')
  @HttpCode(200)
  @RateLimit({ name: 'webhook-ivr', limit: 300, windowSec: 60 })
  async webhook(@Req() req: AppRequest, @Headers('x-shohayok-signature') sig: string | undefined) {
    if (!verifySignature(this.config.IVR_WEBHOOK_SECRET, sig, req.rawBody, this.clock.now().getTime())) throw unauthorized('bad_signature', 'Signature check failed.')
    const body = new ZodPipe(Webhook).transform(req.body)
    const phone = normalizePhone(body.from)
    const user = isValidPhone(phone) ? await this.prisma.user.findUnique({ where: { phone }, include: { worker: true } }) : null
    // Unknown callers get the same "received" answer; nothing is recorded against anyone.
    if (!user?.worker || user.status !== 'ACTIVE') return { received: true, matched: false }
    const scenario = body.event === 'missed_call' ? 'checkin' : body.keys.includes('9') ? 'sos' : body.keys[0] === '2' || body.transcript ? 'problem' : 'confirm'
    try {
      const r = await this.ivr.handle({ workerId: user.worker.id, phone, scenario, keys: body.keys, transcript: body.transcript, paid: body.paid, safe: body.safe, source: 'ivr', providerCallId: body.callId })
      return { received: true, matched: true, result: 'result' in r ? r.result : 'duplicate' }
    } catch (err) {
      // "No shift today" or "already checked out" is an answer for the caller, not a failure:
      // an error status would make the provider retry a call that can never succeed.
      if (err instanceof ApiError && err.getStatus() < 500) return { received: true, matched: true, result: 'refused', reason: err.code }
      throw err
    }
  }
  /**
   * Awaj's "this call ended" message. Awaj documents no signature, so nothing in it is believed:
   * the token in the address finds our call, and the answer is fetched from Awaj with our own key.
   * Every caller gets the same reply, so the address cannot be used to test tokens.
   */
  @Public()
  @SignedWebhook()
  @Post('webhooks/awaj/:token')
  @HttpCode(200)
  @RateLimit({ name: 'webhook-awaj', limit: 300, windowSec: 60 })
  async awaj(@Param('token') token: string, @Body() body: unknown) {
    const id = (body as { survey_id?: unknown } | null | undefined)?.survey_id
    if (/^[A-Za-z0-9_-]{40,50}$/.test(token)) await this.calls.nudge(token, Number.isSafeInteger(id) && (id as number) > 0 ? (id as number) : null)
    return { received: true }
  }
}
