import { Inject, Injectable } from '@nestjs/common'
import type { CookieOptions, Response } from 'express'
import { CONFIG, type AppConfig } from '../config/env.js'
import { Clock } from '../common/clock.js'
import { randomToken, sha256 } from '../common/crypto.js'
import { PrismaService } from '../common/prisma.service.js'
import type { AuthContext } from '../common/http.js'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** Lifetimes per kind of session. Admin sessions are short and expire when idle. */
export const SESSION_POLICY = {
  member: { absolute: 30 * DAY, idle: 7 * DAY },
  adminPending: { absolute: 10 * MINUTE, idle: 10 * MINUTE },
  admin: { absolute: 8 * HOUR, idle: 30 * MINUTE },
} as const

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  async create(userId: string, kind: keyof typeof SESSION_POLICY, userAgent?: string): Promise<{ token: string; expiresAt: Date }> {
    const token = randomToken(32)
    const now = this.clock.now()
    const expiresAt = new Date(now.getTime() + SESSION_POLICY[kind].absolute)
    await this.prisma.session.create({
      data: {
        tokenHash: sha256(token),
        userId,
        mfaVerifiedAt: kind === 'admin' ? now : null,
        userAgent: userAgent?.slice(0, 200) ?? null,
        createdAt: now,
        lastSeenAt: now,
        expiresAt,
      },
    })
    return { token, expiresAt }
  }

  /** Looks a cookie token up. Expired, idle or revoked sessions resolve to null. */
  async resolve(token: string | undefined): Promise<AuthContext | null> {
    if (!token || token.length > 100) return null
    const s = await this.prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } })
    if (!s || s.revokedAt) return null
    const now = this.clock.now()
    const policy = s.user.role === 'ADMIN' ? (s.mfaVerifiedAt ? SESSION_POLICY.admin : SESSION_POLICY.adminPending) : SESSION_POLICY.member
    if (s.expiresAt <= now || now.getTime() - s.lastSeenAt.getTime() > policy.idle || s.user.status !== 'ACTIVE') return null
    // Sliding idle window, written at most once a minute.
    if (now.getTime() - s.lastSeenAt.getTime() > MINUTE) {
      await this.prisma.session.update({ where: { id: s.id }, data: { lastSeenAt: now } })
    }
    return {
      userId: s.userId,
      sessionId: s.id,
      role: s.user.role,
      phone: s.user.phone,
      language: s.user.language,
      consented: s.user.consentAt !== null,
      mfaVerified: s.mfaVerifiedAt !== null,
    }
  }

  async revoke(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: this.clock.now() } })
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: this.clock.now() } })
  }

  cookieOptions(expiresAt?: Date): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.cookieSecure,
      sameSite: 'lax',
      path: '/',
      // A relative lifetime (Max-Age): a phone with a wrong clock still keeps the cookie for
      // exactly as long as the server will accept the session.
      ...(expiresAt ? { maxAge: Math.max(0, expiresAt.getTime() - this.clock.now().getTime()) } : {}),
    }
  }

  setCookie(res: Response, token: string, expiresAt: Date): void {
    res.cookie(this.config.sessionCookieName, token, this.cookieOptions(expiresAt))
  }

  clearCookie(res: Response): void {
    res.clearCookie(this.config.sessionCookieName, this.cookieOptions())
  }

  get cookieName(): string {
    return this.config.sessionCookieName
  }
}
