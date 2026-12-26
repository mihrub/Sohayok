import type { AppConfig } from '../config/env.js'

const TIMEOUT_MS = 10_000

/** A refusal or failure from Awaj. `status` 0 means no answer came back, so the request may still have gone through. */
export class AwajError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`Awaj ${status || 'no answer'} ${code}`)
    this.name = 'AwajError'
  }
}

/** The one place that holds the AwajDigital API token. Errors carry a status and a code, never a phone number or a message. */
export class AwajClient {
  constructor(private readonly config: Pick<AppConfig, 'AWAJ_API_URL' | 'AWAJ_API_TOKEN'>) {}

  async request<T>(method: 'GET' | 'POST', path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
    let res: Response
    let text: string
    try {
      res = await fetch(`${this.config.AWAJ_API_URL}${path}`, {
        method,
        headers: { Authorization: `Bearer ${this.config.AWAJ_API_TOKEN}`, Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
        // The token must not follow a redirect to another host.
        redirect: 'error',
      })
      text = await res.text()
    } catch {
      throw new AwajError(0, 'unreachable')
    }
    let data: unknown = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      // Not JSON: handled below by status.
    }
    if (!res.ok) {
      const d = data as { code?: unknown; error?: { code?: unknown } } | null
      const code = d?.error?.code ?? d?.code
      throw new AwajError(res.status, typeof code === 'string' ? code.slice(0, 60) : 'refused')
    }
    if (data === null) throw new AwajError(res.status, 'bad_response')
    return data as T
  }
}
