import { z } from 'zod'

/** A secret must decode to at least 32 bytes (base64/base64url) or be at least 43 printable chars. */
const secret = (name: string) =>
  z
    .string({ error: `${name} is required` })
    .min(32, `${name} must be at least 32 characters of random data`)
    .refine((v) => new Set(v).size >= 16, `${name} looks weak (too few distinct characters)`)

const csv = z
  .string()
  .default('')
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )

const bool = z
  .enum(['true', 'false', '1', '0', ''])
  .default('false')
  .transform((v) => v === 'true' || v === '1')

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'log', 'debug', 'verbose']).default('log'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  FRONTEND_ORIGIN: csv.refine((list) => list.length > 0, 'FRONTEND_ORIGIN needs at least one origin'),
  TRUST_PROXY: z.string().default('loopback'),
  OTP_PEPPER: secret('OTP_PEPPER'),
  DATA_ENCRYPTION_KEY: secret('DATA_ENCRYPTION_KEY'),
  BLIND_INDEX_KEY: secret('BLIND_INDEX_KEY'),
  SIGNING_SECRET: secret('SIGNING_SECRET'),
  IVR_WEBHOOK_SECRET: secret('IVR_WEBHOOK_SECRET'),
  PAYMENT_WEBHOOK_SECRET: secret('PAYMENT_WEBHOOK_SECRET'),
  DEMO_MODE: bool,
  ADMIN_IP_ALLOWLIST: csv,
  /** Who carries login codes: the server log (development and the demo) or AwajDigital. */
  SMS_PROVIDER: z.enum(['console', 'awaj', '']).default('console').transform((v) => v || 'console'),
  /** Who asks helpers by phone: nobody really (demo) or AwajDigital. */
  CALL_PROVIDER: z.enum(['simulated', 'awaj', '']).default('simulated').transform((v) => v || 'simulated'),
  AWAJ_API_URL: z.string().default('').transform((v) => (v || 'https://api.awajdigital.com/api').replace(/\/+$/, '')),
  AWAJ_API_TOKEN: z.string().default(''),
  AWAJ_SMS_SENDER: z.string().default(''),
  AWAJ_CALL_SENDER: z.string().default(''),
  /** This API's own public address, where Awaj reports that a call ended. */
  PUBLIC_API_URL: z.string().default('').transform((v) => v.replace(/\/+$/, '')),
  /** One-time codes sent by real SMS in any 24 hours, all numbers together: a ceiling on the bill. */
  SMS_DAILY_LIMIT: z.coerce.number().int().min(1).default(500),
  /** Requests one client address may make in 5 minutes, across every path. */
  RATE_LIMIT_GLOBAL: z.coerce.number().int().min(60).default(600),
  /** Background jobs (overtime monitor). Off in tests, which call the jobs directly. */
  JOBS_ENABLED: z
    .enum(['true', 'false', ''])
    .optional()
    .transform((v) => (v === undefined || v === '' ? undefined : v === 'true')),
})

export type AppConfig = Omit<z.infer<typeof EnvSchema>, 'JOBS_ENABLED'> & {
  isProduction: boolean
  cookieSecure: boolean
  sessionCookieName: string
  jobsEnabled: boolean
}

export const CONFIG = Symbol('CONFIG')

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = EnvSchema.safeParse(env)
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.') || 'env'}: ${i.message}`).join('\n')
    throw new Error(`Invalid configuration:\n${problems}`)
  }
  const c = parsed.data
  const keys = [c.OTP_PEPPER, c.DATA_ENCRYPTION_KEY, c.BLIND_INDEX_KEY, c.SIGNING_SECRET, c.IVR_WEBHOOK_SECRET, c.PAYMENT_WEBHOOK_SECRET]
  if (new Set(keys).size !== keys.length) throw new Error('Invalid configuration:\n  - each secret must be different')
  for (const origin of c.FRONTEND_ORIGIN) {
    if (!/^https?:\/\/[^/\s]+$/.test(origin)) throw new Error(`Invalid configuration:\n  - FRONTEND_ORIGIN "${origin}" must be scheme://host[:port] with no path`)
  }
  const isProduction = c.NODE_ENV === 'production'
  const problems = [
    ...(c.SMS_PROVIDER === 'awaj' || c.CALL_PROVIDER === 'awaj' ? [!c.AWAJ_API_TOKEN && 'AWAJ_API_TOKEN is required to use Awaj', !/^https:\/\//.test(c.AWAJ_API_URL) && c.NODE_ENV !== 'test' && 'AWAJ_API_URL must use https'] : []),
    c.SMS_PROVIDER === 'awaj' && !c.AWAJ_SMS_SENDER && 'AWAJ_SMS_SENDER is required when SMS_PROVIDER=awaj',
    c.CALL_PROVIDER === 'awaj' && !c.AWAJ_CALL_SENDER && 'AWAJ_CALL_SENDER is required when CALL_PROVIDER=awaj',
    c.CALL_PROVIDER === 'awaj' && !/^https:\/\/[^/\s]+$/.test(c.PUBLIC_API_URL) && 'PUBLIC_API_URL must be this API\'s https address, with no path, when CALL_PROVIDER=awaj',
    isProduction && !c.DEMO_MODE && c.SMS_PROVIDER === 'console' && 'SMS_PROVIDER=awaj is required when DEMO_MODE is off: without it nobody receives a login code',
  ].filter((x): x is string => typeof x === 'string')
  if (problems.length) throw new Error(`Invalid configuration:\n${problems.map((x) => `  - ${x}`).join('\n')}`)
  if (isProduction && c.FRONTEND_ORIGIN.some((o) => o.startsWith('http://'))) {
    throw new Error('Invalid configuration:\n  - FRONTEND_ORIGIN must use https in production')
  }
  const { JOBS_ENABLED, ...rest } = c
  return {
    ...rest,
    isProduction,
    cookieSecure: isProduction,
    // The __Host- prefix makes the browser refuse the cookie unless it is Secure, host-only and Path=/.
    sessionCookieName: isProduction ? '__Host-sh_session' : 'sh_session',
    jobsEnabled: JOBS_ENABLED ?? c.NODE_ENV !== 'test',
  }
}
