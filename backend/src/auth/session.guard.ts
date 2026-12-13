import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common'
import type { AppRequest } from '../common/http.js'
import { SessionService } from './session.service.js'

/** Attaches `req.auth` when the session cookie is valid. Never rejects: AccessGuard decides. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AppRequest>()
    const token = (req.cookies as Record<string, string> | undefined)?.[this.sessions.cookieName]
    const auth = await this.sessions.resolve(token)
    if (auth) req.auth = auth
    return true
  }
}
