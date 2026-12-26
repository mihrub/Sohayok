import { Body, Controller, Get, HttpCode, Inject, Patch, Post, Req, Res } from '@nestjs/common'
import type { Response } from 'express'
import { z } from 'zod'
import { CONFIG, type AppConfig } from '../config/env.js'
import { AuditService } from '../common/audit.service.js'
import { Clock } from '../common/clock.js'
import { CryptoService } from '../common/crypto.service.js'
import { badRequest, conflict, forbidden, unauthorized } from '../common/errors.js'
import { clientIp, type AppRequest, type AuthContext } from '../common/http.js'
import { isValidPhone, maskPhone, normalizePhone } from '../common/phone.js'
import { PrismaService } from '../common/prisma.service.js'
import { RateLimit } from '../common/rate-limit.js'
import { verifyTotp } from '../common/totp.js'
import { ZodPipe } from '../common/zod.pipe.js'
import { CurrentAuth, Public, SignedIn } from './access.js'
import { OtpService } from './otp.service.js'
import { SessionService } from './session.service.js'

export const CONSENT_VERSION = '2026-12-v1'

const PhoneSchema = z
  .string()
  .max(20)
  .transform(normalizePhone)
  .refine(isValidPhone, 'Enter a Bangladesh mobile number, 01 and 9 more digits')

const RequestOtp = z.object({ phone: PhoneSchema }).strict()
const VerifyOtp = z.object({ phone: PhoneSchema, code: z.string().regex(/^\d{6}$/) }).strict()
const ChooseRole = z.object({ role: z.enum(['household', 'worker']) }).strict()
const GiveConsent = z.object({ version: z.literal(CONSENT_VERSION), language: z.enum(['bn', 'en']) }).strict()
const Mfa = z.object({ code: z.string().regex(/^\d{6}$/) }).strict()
const Language = z.object({ language: z.enum(['bn', 'en']) }).strict()

export type SessionView = {
  user: { id: string; role: 'household' | 'worker' | 'admin' | null; phoneMasked: string; language: 'bn' | 'en'; consented: boolean; mfaRequired: boolean }
  next: 'role' | 'consent' | 'mfa' | 'home'
  demoMode: boolean
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otp: OtpService,
    private readonly sessions: SessionService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  /** Same answer for every valid number, registered or not. */
  @Public()
  @Post('otp/request')
  @HttpCode(202)
  @RateLimit({ name: 'otp-request-ip', limit: 10, windowSec: 600 })
  async requestOtp(@Body(new ZodPipe(RequestOtp)) body: z.infer<typeof RequestOtp>) {
    const existing = await this.prisma.user.findUnique({ where: { phone: body.phone }, select: { role: true, synthetic: true } })
    const result = await this.otp.issue(body.phone, 'LOGIN', {
      allowDemo: existing?.role !== 'ADMIN',
      synthetic: existing?.synthetic ?? false,
      message: (code) => `Shohayok code: ${code}. Valid 5 minutes. Never share it. / শোহায়ক কোড: ${code}। কাউকে বলবেন না।`,
    })
    return { sent: true, ...result }
  }

  @Public()
  @Post('otp/verify')
  @HttpCode(200)
  @RateLimit({ name: 'otp-verify-ip', limit: 20, windowSec: 600 })
  async verifyOtp(@Body(new ZodPipe(VerifyOtp)) body: z.infer<typeof VerifyOtp>, @Req() req: AppRequest, @Res({ passthrough: true }) res: Response): Promise<SessionView> {
    const ok = await this.otp.verify(body.phone, 'LOGIN', body.code)
    if (!ok) throw badRequest('otp_invalid', 'That code is wrong or has expired.')
    const now = this.clock.now()
    const user = await this.prisma.user.upsert({
      where: { phone: body.phone },
      update: { lastLoginAt: now },
      create: { phone: body.phone, lastLoginAt: now },
    })
    if (user.status !== 'ACTIVE') throw forbidden('account_suspended', 'This account is paused. Please call the hotline.')
    // Any older session presented with this request is replaced (session fixation).
    if (req.auth) await this.sessions.revoke(req.auth.sessionId)
    const isAdmin = user.role === 'ADMIN'
    const { token, expiresAt } = await this.sessions.create(user.id, isAdmin ? 'adminPending' : 'member', req.get('user-agent'))
    this.sessions.setCookie(res, token, expiresAt)
    return this.view({ role: user.role, consentAt: user.consentAt, language: user.language, id: user.id, phone: user.phone }, isAdmin ? false : true)
  }

  @SignedIn({ noRole: true, noConsent: true, mfaPending: true })
  @Get('session')
  async session(@CurrentAuth() auth: AuthContext): Promise<SessionView> {
    return this.view({ id: auth.userId, role: auth.role, consentAt: auth.consented ? new Date() : null, language: auth.language, phone: auth.phone }, auth.mfaVerified || auth.role !== 'ADMIN')
  }

  /** Households and workers pick once. The admin role is never offered: admins are made on the server. */
  @SignedIn({ noRole: true, noConsent: true })
  @Post('role')
  @HttpCode(200)
  async chooseRole(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(ChooseRole)) body: z.infer<typeof ChooseRole>): Promise<SessionView> {
    if (auth.role) {
      if (auth.role === (body.role === 'household' ? 'HOUSEHOLD' : 'WORKER')) return this.view({ id: auth.userId, role: auth.role, consentAt: auth.consented ? new Date() : null, language: auth.language, phone: auth.phone }, true)
      throw conflict('role_already_set', 'This number is already registered for the other side. Use another number, or call support.')
    }
    const role = body.role === 'household' ? 'HOUSEHOLD' : 'WORKER'
    const updated = await this.prisma.user.updateMany({ where: { id: auth.userId, role: null }, data: { role } })
    if (updated.count !== 1) throw conflict('role_already_set', 'This number already has a role.')
    if (role === 'HOUSEHOLD') {
      await this.prisma.household.upsert({ where: { userId: auth.userId }, update: {}, create: { userId: auth.userId, nameBn: '', nameEn: '', areaId: 'dhanmondi' } })
    }
    return this.view({ id: auth.userId, role, consentAt: auth.consented ? new Date() : null, language: auth.language, phone: auth.phone }, true)
  }

  @SignedIn({ noConsent: true })
  @Post('consent')
  @HttpCode(200)
  async consent(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(GiveConsent)) body: z.infer<typeof GiveConsent>): Promise<SessionView> {
    if (!auth.role || auth.role === 'ADMIN') throw forbidden()
    const now = this.clock.now()
    await this.prisma.$transaction([
      this.prisma.consent.create({ data: { userId: auth.userId, version: body.version, role: auth.role, language: body.language, createdAt: now } }),
      this.prisma.user.update({ where: { id: auth.userId }, data: { consentVersion: body.version, consentAt: now, language: body.language } }),
    ])
    return this.view({ id: auth.userId, role: auth.role, consentAt: now, language: body.language, phone: auth.phone }, true)
  }

  /** Second factor for admins. Wrong codes count against the pending session, which dies after 5. */
  @SignedIn({ noConsent: true, mfaPending: true })
  @Post('mfa/verify')
  @HttpCode(200)
  @RateLimit({ name: 'mfa-ip', limit: 10, windowSec: 600 })
  async mfa(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Mfa)) body: z.infer<typeof Mfa>, @Req() req: AppRequest, @Res({ passthrough: true }) res: Response): Promise<SessionView> {
    const fail = async () => {
      const key = `mfa-fail:${auth.sessionId}`
      const n = (this.mfaFailures.get(key) ?? 0) + 1
      // Pending sessions live 10 minutes, so this map stays small; the cap is a backstop.
      if (this.mfaFailures.size > 10_000) this.mfaFailures.clear()
      this.mfaFailures.set(key, n)
      if (n >= 5) {
        this.mfaFailures.delete(key)
        await this.sessions.revoke(auth.sessionId)
        this.sessions.clearCookie(res)
      }
      await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: 'admin.mfa_failed', meta: { ip: clientIp(req) } })
      return unauthorized('mfa_invalid', 'That code did not work.')
    }
    if (auth.role !== 'ADMIN' || auth.mfaVerified) throw unauthorized('mfa_invalid', 'That code did not work.')
    const ipAllowed = this.config.ADMIN_IP_ALLOWLIST.length === 0 || this.config.ADMIN_IP_ALLOWLIST.includes(clientIp(req))
    const user = await this.prisma.user.findUnique({ where: { id: auth.userId } })
    if (!ipAllowed || !user?.totpSecretEnc) throw await fail()
    const secret = this.crypto.decrypt(user.totpSecretEnc, `user.totp:${user.id}`)
    const step = verifyTotp(secret, body.code, this.clock.now().getTime(), user.totpLastStep)
    if (step === null) throw await fail()
    // Record the step so the same code cannot be used twice.
    const claimed = await this.prisma.user.updateMany({ where: { id: user.id, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] }, data: { totpLastStep: step } })
    if (claimed.count !== 1) throw await fail()
    await this.sessions.revoke(auth.sessionId)
    const { token, expiresAt } = await this.sessions.create(user.id, 'admin', req.get('user-agent'))
    this.sessions.setCookie(res, token, expiresAt)
    await this.audit.record({ actorId: user.id, actorRole: 'ADMIN', action: 'admin.login', meta: { ip: clientIp(req) } })
    return this.view({ id: user.id, role: 'ADMIN', consentAt: user.consentAt, language: user.language, phone: user.phone }, true)
  }
  private readonly mfaFailures = new Map<string, number>()

  @SignedIn({ noRole: true, noConsent: true, mfaPending: true })
  @Post('logout')
  @HttpCode(200)
  async logout(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revoke(auth.sessionId)
    this.sessions.clearCookie(res)
    return { ok: true }
  }

  /** For a lost or shared phone: ends every session of this person, this one included. */
  @SignedIn({ noRole: true, noConsent: true })
  @Post('logout-all')
  @HttpCode(200)
  async logoutAll(@CurrentAuth() auth: AuthContext, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revokeAllForUser(auth.userId)
    this.sessions.clearCookie(res)
    await this.audit.record({ actorId: auth.userId, actorRole: auth.role, action: 'auth.logout_all' })
    return { ok: true }
  }

  @SignedIn({ noConsent: true })
  @Patch('language')
  async language(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(Language)) body: z.infer<typeof Language>) {
    await this.prisma.user.update({ where: { id: auth.userId }, data: { language: body.language } })
    return { language: body.language }
  }

  private view(u: { id: string; role: AuthContext['role']; consentAt: Date | null; language: 'bn' | 'en'; phone: string }, mfaDone: boolean): SessionView {
    const role = u.role === 'HOUSEHOLD' ? 'household' : u.role === 'WORKER' ? 'worker' : u.role === 'ADMIN' ? 'admin' : null
    const mfaRequired = u.role === 'ADMIN' && !mfaDone
    const next = mfaRequired ? 'mfa' : !role ? 'role' : role !== 'admin' && !u.consentAt ? 'consent' : 'home'
    return {
      user: { id: u.id, role, phoneMasked: maskPhone(u.phone), language: u.language, consented: u.consentAt !== null, mfaRequired },
      next,
      demoMode: this.config.DEMO_MODE,
    }
  }
}
