import 'reflect-metadata'
import { type LogLevel } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import cookieParser from 'cookie-parser'
import type { NextFunction, Request, Response } from 'express'
import helmet from 'helmet'
import { AppModule } from './app.module.js'
import type { AppConfig } from './config/env.js'
import type { CoreOptions } from './core.module.js'
import { tooMany } from './common/errors.js'
import { clientIp } from './common/http.js'
import { GLOBAL_RULE, RateLimiter } from './common/rate-limit.js'
import { requestContext } from './common/request-context.js'

const LEVELS: LogLevel[] = ['fatal', 'error', 'warn', 'log', 'debug', 'verbose']

function trustProxy(value: string): boolean | number | string {
  if (value === 'true') return true
  if (value === 'false' || value === '') return false
  if (/^\d+$/.test(value)) return Number(value)
  return value
}

export async function createApp(config: AppConfig, opts: CoreOptions & { logger?: false } = {}): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(config, { sms: opts.sms, calls: opts.calls }), {
    bodyParser: false,
    rawBody: true,
    logger: opts.logger === false ? false : LEVELS.slice(0, LEVELS.indexOf(config.LOG_LEVEL) + 1),
  })
  app.set('trust proxy', trustProxy(config.TRUST_PROXY))
  app.disable('x-powered-by')
  app.set('etag', false)
  app.use(
    helmet({
      contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'same-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      referrerPolicy: { policy: 'no-referrer' },
      strictTransportSecurity: config.isProduction ? { maxAge: 31_536_000, includeSubDomains: true, preload: true } : false,
    }),
  )
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
    next()
  })
  app.use(requestContext)
  // One budget per client IP for every path, known or not, before any other work.
  const limiter = app.get(RateLimiter)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const { allowed, retryAfterSec } = limiter.hit(`${GLOBAL_RULE.name}:ip:${clientIp(req)}`, config.RATE_LIMIT_GLOBAL, GLOBAL_RULE.windowSec * 1000)
    if (allowed) return next()
    res.setHeader('Retry-After', String(retryAfterSec))
    next(tooMany())
  })
  app.use(cookieParser())
  app.useBodyParser('json', { limit: '64kb' })
  app.setGlobalPrefix('api')
  app.enableShutdownHooks()
  return app
}
