import type { Request } from 'express'
import type { Lang, Role } from '../../generated/prisma/client.js'

export type AuthContext = {
  userId: string
  sessionId: string
  role: Role | null
  phone: string
  language: Lang
  consented: boolean
  /** Admin sessions only count once the TOTP step has passed. */
  mfaVerified: boolean
}

export type AppRequest = Request & { auth?: AuthContext; requestId: string; rawBody?: Buffer }

/** The client IP as Express resolved it under the configured `trust proxy` setting. */
export function clientIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? 'unknown'
}
