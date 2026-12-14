// The one way screens talk to the Shohayok API. The browser only calls its own origin:
// Next.js forwards /api/* to the API, so the session cookie stays first-party.
// Server components use src/lib/server-api.ts instead.

export type Role = 'household' | 'worker' | 'admin'

/** What the API says about the signed-in person, and which login step comes next. */
export type SessionView = {
  user: { id: string; role: Role | null; phoneMasked: string; language: 'bn' | 'en'; consented: boolean; mfaRequired: boolean }
  next: 'role' | 'consent' | 'mfa' | 'home'
  demoMode: boolean
}

type ErrorBody = { error?: { code?: string; message?: string; details?: unknown }; requestId?: string }

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown
  readonly requestId?: string
  constructor(status: number, body: ErrorBody | null) {
    super(body?.error?.message ?? 'Something went wrong. Please try again.')
    this.name = 'ApiError'
    this.status = status
    this.code = body?.error?.code ?? (status === 0 ? 'network' : 'internal_error')
    this.details = body?.error?.details
    this.requestId = body?.requestId
  }
}

/** The API refuses state-changing requests without this header (CSRF defence). */
export const CSRF_HEADER = { 'X-Requested-With': 'shohayok' } as const

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function request<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown, extra?: Record<string, string>): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...extra, ...CSRF_HEADER }
  const init: RequestInit = { method, headers, credentials: 'same-origin', cache: 'no-store' }
  if (body instanceof FormData) {
    init.body = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  let res: Response
  try {
    res = await fetch(`/api${path}`, init)
  } catch {
    throw new ApiError(0, null)
  }
  const text = await res.text()
  const data = text ? parse(text) : null
  if (!res.ok) throw new ApiError(res.status, data as ErrorBody | null)
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) => request<T>('POST', path, body, headers),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
}

/**
 * Saves a signed-in person's language, so texts and hotline calls follow the screen.
 * Best effort: the screen has already switched, and a failure changes nothing there.
 */
export const saveLanguage = (language: 'bn' | 'en') => api.patch('/auth/language', { language }).then(() => undefined, () => undefined)

/** A fresh key for a payment, so a retried request cannot charge twice (16-64 URL-safe characters). */
export const idempotencyKey = () => crypto.randomUUID().replaceAll('-', '')

/** The privacy notice a person agrees to at sign-up. Must match the API's CONSENT_VERSION. */
export const CONSENT_VERSION = '2026-12-v1'

/** Where each role lands after logging in. */
export const ROLE_HOME: Record<Role, string> = { household: '/app', worker: '/partner', admin: '/admin' }

const AREAS: readonly (readonly [RegExp, Role])[] = [
  [/^\/admin(?:[/?#]|$)/, 'admin'],
  [/^\/app(?:[/?#]|$)/, 'household'],
  [/^\/partner(?:[/?#]|$)/, 'worker'],
]

/** Which role a page belongs to, or null for a public page. */
export function areaOf(path: string): Role | null {
  return AREAS.find(([re]) => re.test(path))?.[1] ?? null
}

/** A `next` path is followed only when it is our own page in the area this role may open. */
export function safeNext(next: string | null | undefined, role: Role | null): string | null {
  if (!next || !role || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null
  const area = areaOf(next)
  return area === null || area === role ? next : null
}
