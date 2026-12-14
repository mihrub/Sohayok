import { type CanActivate, type ExecutionContext, Inject, Injectable, SetMetadata } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { CONFIG, type AppConfig } from '../config/env.js'
import { forbidden } from './errors.js'
import type { AppRequest } from './http.js'

export const CSRF_HEADER = 'x-requested-with'
export const CSRF_HEADER_VALUE = 'shohayok'
const SKIP_CSRF = 'shohayok:skip-csrf'
/** Server-to-server callbacks authenticate with an HMAC signature instead. */
export const SignedWebhook = () => SetMetadata(SKIP_CSRF, true)

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Cross-site request forgery defence for cookie sessions:
 * 1. a custom header, which a cross-site page cannot send without a CORS preflight we never allow;
 * 2. when the browser sends Origin, it must be our frontend.
 * SameSite=Lax on the cookie is the third layer.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly allowed: Set<string>
  constructor(
    @Inject(CONFIG) config: AppConfig,
    private readonly reflector: Reflector,
  ) {
    this.allowed = new Set(config.FRONTEND_ORIGIN)
  }

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AppRequest>()
    if (SAFE.has(req.method)) return true
    if (this.reflector.getAllAndOverride<boolean>(SKIP_CSRF, [ctx.getHandler(), ctx.getClass()])) return true
    if (req.get(CSRF_HEADER) !== CSRF_HEADER_VALUE) throw forbidden('csrf_failed', 'This request was refused.')
    const origin = req.get('origin')
    if (origin !== undefined && !this.allowed.has(origin)) throw forbidden('csrf_failed', 'This request was refused.')
    const site = req.get('sec-fetch-site')
    if (site !== undefined && site !== 'same-origin' && site !== 'none') throw forbidden('csrf_failed', 'This request was refused.')
    return true
  }
}
