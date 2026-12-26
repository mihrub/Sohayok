import { Inject, Injectable, Logger } from '@nestjs/common'
import { CONFIG, type AppConfig } from '../config/env.js'
import { Clock } from '../common/clock.js'
import { randomDigits, safeEqual } from '../common/crypto.js'
import { CryptoService } from '../common/crypto.service.js'
import { ApiError, tooMany } from '../common/errors.js'
import { PrismaService } from '../common/prisma.service.js'
import type { OtpPurpose } from '../../generated/prisma/client.js'
import { SMS_PROVIDER, type SmsProvider } from './sms.provider.js'

export const OTP_POLICY = {
  length: 6,
  ttlMs: 5 * 60_000,
  maxAttempts: 5,
  cooldownMs: 60_000,
  perHour: 5,
} as const

@Injectable()
export class OtpService {
  private readonly log = new Logger('OTP')
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly clock: Clock,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * Issues a code. In demo mode the code is also returned so the screen can show it,
   * except to admin accounts, whose codes only ever travel by SMS. Once real SMS is on,
   * only the made-up demo accounts see it: anyone else must hold the phone they claim.
   */
  async issue(phone: string, purpose: OtpPurpose, opts: { contextId?: string; allowDemo: boolean; synthetic?: boolean; message: (code: string) => string }): Promise<{ expiresInSec: number; demoCode?: string }> {
    const now = this.clock.now()
    const hourAgo = new Date(now.getTime() - 3_600_000)
    const recent = await this.prisma.otpChallenge.findMany({
      where: { phone, purpose, createdAt: { gte: hourAgo } },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    })
    if (recent.length > 0 && now.getTime() - recent[0].createdAt.getTime() < OTP_POLICY.cooldownMs) throw tooMany('Please wait a minute before asking for a new code.')
    if (recent.length >= OTP_POLICY.perHour) throw tooMany('Too many codes for this number. Try again in an hour.')

    const synthetic = opts.synthetic ?? (await this.prisma.user.findUnique({ where: { phone }, select: { synthetic: true } }))?.synthetic ?? false
    const showOnScreen = this.config.DEMO_MODE && opts.allowDemo && (synthetic || !this.sms.live)
    // Synthetic demo accounts use made-up numbers: never text them, they may belong to someone.
    const text = !showOnScreen && !synthetic
    if (text && this.sms.live && (await this.prisma.otpChallenge.count({ where: { createdAt: { gte: new Date(now.getTime() - 24 * 3_600_000) } } })) >= this.config.SMS_DAILY_LIMIT) {
      this.log.error('SMS_DAILY_LIMIT reached: login codes are paused')
      throw tooMany('We cannot send more codes right now. Please try again later.')
    }

    const code = randomDigits(OTP_POLICY.length)
    const challengeId = await this.prisma.$transaction(async (tx) => {
      // Only the newest code works.
      await tx.otpChallenge.updateMany({ where: { phone, purpose, contextId: opts.contextId ?? null, consumedAt: null }, data: { consumedAt: now } })
      const ch = await tx.otpChallenge.create({
        data: { phone, purpose, contextId: opts.contextId ?? null, codeHash: 'pending', expiresAt: new Date(now.getTime() + OTP_POLICY.ttlMs), createdAt: now },
      })
      await tx.otpChallenge.update({ where: { id: ch.id }, data: { codeHash: this.crypto.otpHash(ch.id, code) } })
      return ch.id
    })

    if (text) {
      try {
        await this.sms.send(phone, opts.message(code), 'otp')
      } catch {
        // Nobody has this code, so it must not start the wait before the next one.
        await this.prisma.otpChallenge.delete({ where: { id: challengeId } })
        throw new ApiError(503, 'sms_failed', 'We could not send the code. Please try again in a moment.')
      }
    }
    return { expiresInSec: OTP_POLICY.ttlMs / 1000, ...(showOnScreen ? { demoCode: code } : {}) }
  }

  /** True once per code. Wrong guesses count; the fifth burns the code. */
  async verify(phone: string, purpose: OtpPurpose, code: string, contextId?: string): Promise<boolean> {
    if (!/^\d{6}$/.test(code)) return false
    const now = this.clock.now()
    const ch = await this.prisma.otpChallenge.findFirst({
      where: { phone, purpose, contextId: contextId ?? null, consumedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' },
    })
    if (!ch) return false
    // Count the attempt first, atomically, so parallel guesses cannot exceed the limit.
    const counted = await this.prisma.otpChallenge.updateMany({
      where: { id: ch.id, consumedAt: null, attempts: { lt: OTP_POLICY.maxAttempts } },
      data: { attempts: { increment: 1 } },
    })
    if (counted.count !== 1) return false
    const ok = safeEqual(this.crypto.otpHash(ch.id, code), ch.codeHash)
    if (!ok) {
      if (ch.attempts + 1 >= OTP_POLICY.maxAttempts) await this.prisma.otpChallenge.update({ where: { id: ch.id }, data: { consumedAt: now } })
      return false
    }
    const used = await this.prisma.otpChallenge.updateMany({ where: { id: ch.id, consumedAt: null }, data: { consumedAt: now } })
    return used.count === 1
  }
}
