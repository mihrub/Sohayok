import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common'
import type { Response } from 'express'
import { Prisma } from '../../generated/prisma/client.js'
import { ApiError } from './errors.js'
import type { AppRequest } from './http.js'

type Body = { code: string; message: string; details?: unknown }

const BY_STATUS: Record<number, Body> = {
  400: { code: 'bad_request', message: 'The request is not valid.' },
  401: { code: 'unauthenticated', message: 'Please sign in.' },
  403: { code: 'forbidden', message: 'You cannot do this.' },
  404: { code: 'not_found', message: 'Not found.' },
  405: { code: 'method_not_allowed', message: 'Method not allowed.' },
  413: { code: 'payload_too_large', message: 'The upload or request is too large.' },
  415: { code: 'unsupported_media_type', message: 'This file type is not accepted.' },
  429: { code: 'rate_limited', message: 'Too many requests. Please wait and try again.' },
}

/** One error shape for every failure. Internals, stack traces and inputs never reach the client. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly log = new Logger('Error')

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const res = ctx.getResponse<Response>()
    const req = ctx.getRequest<AppRequest>()
    let status = 500
    let body: Body = { code: 'internal_error', message: 'Something went wrong. Please try again.' }
    const e = exception as { type?: string; name?: string; code?: string; status?: number; statusCode?: number }

    if (exception instanceof ApiError) {
      status = exception.getStatus()
      body = { code: exception.code, message: (exception.getResponse() as Body).message, ...(exception.details ? { details: exception.details } : {}) }
    } else if (exception instanceof HttpException) {
      status = exception.getStatus()
      // Nest wraps body-parser errors; the original (with its type) is the cause.
      const cause = (exception as { cause?: { type?: string } }).cause
      body = cause?.type === 'entity.parse.failed' ? { code: 'invalid_json', message: 'The request body is not valid JSON.' } : (BY_STATUS[status] ?? (status < 500 ? BY_STATUS[400] : body))
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = 409
        body = { code: 'conflict', message: 'This already exists.' }
      } else if (exception.code === 'P2025') {
        status = 404
        body = BY_STATUS[404]
      }
    } else if (e?.type === 'entity.too.large' || e?.code === 'LIMIT_FILE_SIZE') {
      status = 413
      body = BY_STATUS[413]
    } else if (e?.type === 'entity.parse.failed') {
      status = 400
      body = { code: 'invalid_json', message: 'The request body is not valid JSON.' }
    } else if (e?.name === 'MulterError') {
      status = 400
      body = { code: 'upload_rejected', message: 'The upload was not accepted.' }
    } else if (typeof e?.status === 'number' && e.status >= 400 && e.status < 500) {
      status = e.status
      body = BY_STATUS[status] ?? BY_STATUS[400]
    }

    if (status >= 500) this.log.error(`${req.method} ${req.path} failed [${req.requestId ?? '-'}]`, exception instanceof Error ? exception.stack : String(exception))
    if (!res.headersSent) res.status(status).json({ error: body, requestId: req.requestId })
  }
}
