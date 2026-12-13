import { type CanActivate, type ExecutionContext, Inject, Injectable, SetMetadata, createParamDecorator } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { CONFIG, type AppConfig } from '../config/env.js'
import { forbidden, notFound, unauthorized } from '../common/errors.js'
import { clientIp, type AppRequest, type AuthContext } from '../common/http.js'
import type { Role } from '../../generated/prisma/client.js'

export const ACCESS_KEY = 'shohayok:access'

export type Access =
  | { kind: 'public' }
  | { kind: 'user'; noRole?: boolean; noConsent?: boolean; mfaPending?: boolean }
  | { kind: 'roles'; roles: Role[] }
  | { kind: 'admin' }

/** Anyone, signed in or not. */
export const Public = () => SetMetadata(ACCESS_KEY, { kind: 'public' } satisfies Access)
/** Any signed-in person, optionally before they pick a role or give consent (the login steps). */
export const SignedIn = (opts: { noRole?: boolean; noConsent?: boolean; mfaPending?: boolean } = {}) => SetMetadata(ACCESS_KEY, { kind: 'user', ...opts } satisfies Access)
/** Households and/or workers who have given consent. Admins are not implied. */
export const Roles = (...roles: Role[]) => SetMetadata(ACCESS_KEY, { kind: 'roles', roles } satisfies Access)
/** Admins who passed TOTP. Everyone else gets 404, so the admin API cannot be discovered. */
export const AdminOnly = () => SetMetadata(ACCESS_KEY, { kind: 'admin' } satisfies Access)

export const CurrentAuth = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthContext => {
  const auth = ctx.switchToHttp().getRequest<AppRequest>().auth
  if (!auth) throw unauthorized()
  return auth
})

/** Fails closed: a route without an access rule needs a signed-in, consented user with a role. */
@Injectable()
export class AccessGuard implements CanActivate {
  private readonly adminIps: Set<string>
  constructor(
    private readonly reflector: Reflector,
    @Inject(CONFIG) config: AppConfig,
  ) {
    this.adminIps = new Set(config.ADMIN_IP_ALLOWLIST)
  }

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<AppRequest>()
    const rule = this.reflector.getAllAndOverride<Access>(ACCESS_KEY, [ctx.getHandler(), ctx.getClass()]) ?? { kind: 'user' }
    const auth = req.auth
    if (rule.kind === 'public') return true

    if (rule.kind === 'admin') {
      const ipOk = this.adminIps.size === 0 || this.adminIps.has(clientIp(req))
      if (!auth || auth.role !== 'ADMIN' || !auth.mfaVerified || !ipOk) throw notFound()
      return true
    }

    if (!auth) throw unauthorized()
    // A half-finished admin login (OTP passed, TOTP not yet) may only finish or abandon the login.
    if (auth.role === 'ADMIN' && !auth.mfaVerified && !(rule.kind === 'user' && rule.mfaPending)) throw unauthorized('mfa_required', 'Finish signing in first.')

    if (rule.kind === 'user') {
      if (!auth.role && !rule.noRole) throw forbidden('role_required', 'Choose how you will use Shohayok first.')
      if (!auth.consented && !rule.noConsent && auth.role !== 'ADMIN') throw forbidden('consent_required', 'Please read and accept the consent first.')
      return true
    }

    // kind === 'roles'
    if (!auth.role || !rule.roles.includes(auth.role)) throw forbidden()
    if (!auth.consented) throw forbidden('consent_required', 'Please read and accept the consent first.')
    return true
  }
}
