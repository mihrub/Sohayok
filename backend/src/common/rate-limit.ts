import { type CanActivate, type ExecutionContext, Injectable, SetMetadata } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Response } from 'express'
import { tooMany } from './errors.js'
import { clientIp, type AppRequest } from './http.js'

export type RateRule = { name: string; limit: number; windowSec: number; by?: 'ip' | 'user' }
export const RATE_LIMIT_KEY = 'shohayok:rate-limit'
/** Per-route limits, on top of the global per-IP budget. */
export const RateLimit = (...rules: RateRule[]) => SetMetadata(RATE_LIMIT_KEY, rules)

type Bucket = { count: number; resetAt: number }

/**
 * Fixed-window counters in memory. Enough for one API instance; with several
 * instances, swap this class for a Redis-backed one with the same `hit` method.
 */
@Injectable()
export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>()
  private lastSweep = 0

  hit(key: string, limit: number, windowMs: number, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    if (now - this.lastSweep > 60_000) this.sweep(now)
    const b = this.buckets.get(key)
    if (!b || b.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + windowMs })
      return { allowed: true, retryAfterSec: 0 }
    }
    b.count += 1
    if (b.count > limit) return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) }
    return { allowed: true, retryAfterSec: 0 }
  }

  reset(): void {
    this.buckets.clear()
  }

  private sweep(now: number): void {
    this.lastSweep = now
    for (const [k, b] of this.buckets) if (b.resetAt <= now) this.buckets.delete(k)
  }
}

/** The global budget: generous for people, a wall for scripts. The limit is RATE_LIMIT_GLOBAL (default 600). */
export const GLOBAL_RULE: RateRule = { name: 'global', limit: 600, windowSec: 300 }

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly limiter: RateLimiter,
    private readonly reflector: Reflector,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AppRequest>()
    const res = ctx.switchToHttp().getResponse<Response>()
    // The global per-IP budget runs as middleware (bootstrap.ts), for every path.
    const rules = this.reflector.getAllAndOverride<RateRule[]>(RATE_LIMIT_KEY, [ctx.getHandler(), ctx.getClass()]) ?? []
    if (rules.length === 0) return true
    const ip = clientIp(req)
    for (const rule of rules) {
      const who = rule.by === 'user' && req.auth ? `u:${req.auth.userId}` : `ip:${ip}`
      const { allowed, retryAfterSec } = this.limiter.hit(`${rule.name}:${who}`, rule.limit, rule.windowSec * 1000)
      if (!allowed) {
        res.setHeader('Retry-After', String(retryAfterSec))
        throw tooMany()
      }
    }
    return true
  }
}
