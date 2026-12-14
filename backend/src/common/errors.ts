import { HttpException, HttpStatus } from '@nestjs/common'

/** Every API error has a stable machine code and a short, safe message. Never echo input. */
export class ApiError extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super({ code, message }, status)
  }
}

export const badRequest = (code: string, message = 'The request is not valid.', details?: unknown) => new ApiError(HttpStatus.BAD_REQUEST, code, message, details)
export const unauthorized = (code = 'unauthenticated', message = 'Please sign in.') => new ApiError(HttpStatus.UNAUTHORIZED, code, message)
export const forbidden = (code = 'forbidden', message = 'You cannot do this.') => new ApiError(HttpStatus.FORBIDDEN, code, message)
export const notFound = (code = 'not_found', message = 'Not found.') => new ApiError(HttpStatus.NOT_FOUND, code, message)
export const conflict = (code: string, message: string) => new ApiError(HttpStatus.CONFLICT, code, message)
export const tooMany = (message = 'Too many requests. Please wait and try again.') => new ApiError(HttpStatus.TOO_MANY_REQUESTS, 'rate_limited', message)
export const unprocessable = (code: string, message: string, details?: unknown) => new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, code, message, details)
