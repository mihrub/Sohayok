import 'server-only'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { ApiError, type SessionView } from './api'
import { API_ORIGIN, PATH_HEADER } from './config'

/** Calls the API from the server as the visitor: their session cookie and address go along. */
async function forward(path: string): Promise<Response> {
  const incoming = await headers()
  const out = new Headers({ Accept: 'application/json' })
  for (const name of ['cookie', 'user-agent', 'x-forwarded-for']) {
    const value = incoming.get(name)
    if (value) out.set(name, value)
  }
  return fetch(`${API_ORIGIN}/api${path}`, { headers: out, cache: 'no-store' })
}

async function fail(res: Response): Promise<never> {
  const body = await res.json().catch(() => null)
  throw new ApiError(res.status, body)
}

/** The page the visitor asked for, so login can bring them back to it. */
export async function currentPath(): Promise<string> {
  return (await headers()).get(PATH_HEADER) ?? '/'
}

async function toLogin(): Promise<never> {
  redirect(`/login?next=${encodeURIComponent(await currentPath())}`)
}

/** GET for a page: signed out goes to login, missing renders the 404 page, anything else is an error. */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await forward(path)
  if (res.ok) return (await res.json()) as T
  if (res.status === 401) return toLogin()
  if (res.status === 404) notFound()
  return fail(res)
}

/** Like apiGet, but a missing record is `null` instead of the 404 page. */
export async function apiGetOptional<T>(path: string): Promise<T | null> {
  const res = await forward(path)
  if (res.ok) return (await res.json()) as T
  if (res.status === 404) return null
  if (res.status === 401) return toLogin()
  return fail(res)
}

/** Like apiGet, but an answer with this error code is `null`: for example a worker who has not joined yet. */
export async function apiGetUnless<T>(path: string, code: string): Promise<T | null> {
  const res = await forward(path)
  if (res.ok) return (await res.json()) as T
  if (res.status === 401) return toLogin()
  if (res.status === 404) notFound()
  const body = await res.json().catch(() => null)
  if ((body as { error?: { code?: string } } | null)?.error?.code === code) return null
  throw new ApiError(res.status, body)
}

/** The signed-in person, or null. Never redirects. */
export async function getSession(): Promise<SessionView | null> {
  try {
    const res = await forward('/auth/session')
    return res.ok ? ((await res.json()) as SessionView) : null
  } catch {
    return null
  }
}

/** A public read that never redirects: `null` when the API could not answer (refused, busy or down). */
export async function apiGetPublic<T>(path: string): Promise<T | null> {
  try {
    const res = await forward(path)
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}
