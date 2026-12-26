import type { Lang, Messages } from '@/i18n/types'
import { ApiError } from './api'

/**
 * What to tell the person when a call fails. The API words its refusals in English,
 * so English readers get its exact reason; Bangla readers get a plain Bangla line.
 */
export function errorText(err: unknown, t: Messages, lang: Lang): string {
  if (!(err instanceof ApiError)) return t.errors.generic
  if (err.code === 'network') return t.errors.network
  if (err.status === 429) return t.errors.rateLimited
  if (err.status === 401) return t.errors.signIn
  if (err.code === 'sms_failed') return t.errors.smsFailed
  if (err.status >= 500) return t.errors.generic
  if (lang === 'en') return err.message
  return err.status === 403 ? t.errors.notAllowed : t.errors.generic
}
