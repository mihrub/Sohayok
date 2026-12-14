import { Logger } from '@nestjs/common'
import type { NextFunction, Response } from 'express'
import { randomToken } from './crypto.js'
import type { AppRequest } from './http.js'

const log = new Logger('HTTP')

/** Request id, no-store caching for every API answer, and one log line per request (no query, no body). */
export function requestContext(req: AppRequest, res: Response, next: NextFunction): void {
  const incoming = req.get('x-request-id')
  req.requestId = incoming && /^[A-Za-z0-9_-]{8,64}$/.test(incoming) ? incoming : randomToken(12)
  res.setHeader('X-Request-Id', req.requestId)
  res.setHeader('Cache-Control', 'no-store')
  const started = process.hrtime.bigint()
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - started) / 1e6
    const line = `${req.method} ${req.path} ${res.statusCode} ${ms.toFixed(1)}ms rid=${req.requestId}${req.auth ? ` uid=${req.auth.userId}` : ''}`
    if (res.statusCode >= 500) log.error(line)
    else if (res.statusCode >= 400) log.warn(line)
    else log.log(line)
  })
  next()
}
