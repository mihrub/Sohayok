// The API for the browser tests (`npm run e2e` at the repo root starts it): a throwaway
// PostgreSQL with its own port and folder (deleted afterwards), the real migrations, the
// labelled demo seed, one admin, and the API in demo mode on port 4100.
//
// Every variable the API reads is set here. A .env file only fills in variables that are
// unset, so backend/.env cannot point this run at the development database.
//
// So the tests can sign in the way a person would, it writes to backend/.data/e2e/ (ignored by git):
//   admin.json  the admin's phone number and authenticator secret (this database only)
//   sms.log     every SMS the API "sends" (the console provider writes them to its log)
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import EmbeddedPostgres from 'embedded-postgres'

/** True while the process runs (signal 0 only checks; EPERM means it runs as someone else). */
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err.code === 'EPERM'
  }
}

const PG_PORT = Number(process.env.E2E_PG_PORT ?? 54349)
const API_PORT = Number(process.env.E2E_API_PORT ?? 4100)
const WEB_ORIGIN = process.env.E2E_WEB_ORIGIN ?? 'http://localhost:3100'
const ADMIN_PHONE = '01700000999'
const OUT = join('.data', 'e2e')
const password = 'shohayok-e2e-only'

mkdirSync(OUT, { recursive: true })
// A run that was killed (Windows ends the process tree without a signal) leaves its folder
// behind, and can leave its PostgreSQL running on the port: stop that one, then delete the folder.
for (const old of readdirSync('.data')) {
  if (!old.startsWith('e2e-pg-')) continue
  const folder = join('.data', old)
  const pid = existsSync(join(folder, 'postmaster.pid')) ? Number(readFileSync(join(folder, 'postmaster.pid'), 'utf8').split('\n')[0]) : 0
  if (pid > 0 && alive(pid)) {
    process.kill(pid, 'SIGINT')
    for (let i = 0; i < 50 && alive(pid); i++) await sleep(200)
  }
  try {
    rmSync(folder, { recursive: true, force: true })
  } catch {
    // A file still held open: the folder goes with the next run.
  }
}
writeFileSync(join(OUT, 'sms.log'), '')
const dir = mkdtempSync(join('.data', 'e2e-pg-'))
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: 'postgres',
  password,
  port: PG_PORT,
  persistent: false,
  initdbFlags: ['--encoding=UTF8', '--no-locale'],
  onLog: () => {},
  onError: () => {},
})

let api = null
let stopping = false
async function stop(code = 0) {
  if (stopping) return
  stopping = true
  api?.kill()
  await pg.stop().catch(() => {})
  rmSync(dir, { recursive: true, force: true })
  process.exit(code)
}
process.on('SIGINT', () => void stop())
process.on('SIGTERM', () => void stop())

const key = () => randomBytes(32).toString('base64url')
const env = {
  ...process.env,
  NODE_ENV: 'development',
  HOST: '127.0.0.1',
  PORT: String(API_PORT),
  LOG_LEVEL: 'log',
  NO_COLOR: '1',
  DATABASE_URL: `postgresql://postgres:${password}@localhost:${PG_PORT}/shohayok_e2e`,
  FRONTEND_ORIGIN: WEB_ORIGIN,
  TRUST_PROXY: 'loopback',
  OTP_PEPPER: key(),
  DATA_ENCRYPTION_KEY: key(),
  BLIND_INDEX_KEY: key(),
  SIGNING_SECRET: key(),
  IVR_WEBHOOK_SECRET: key(),
  PAYMENT_WEBHOOK_SECRET: key(),
  DEMO_MODE: 'true',
  ADMIN_IP_ALLOWLIST: '',
  // Every browser in the run reaches the API through one site server, so from one address:
  // the per-address budget a person never comes near is a few minutes of this suite.
  RATE_LIMIT_GLOBAL: '100000',
  JOBS_ENABLED: 'false',
}
const node = (args) => execFileSync(process.execPath, args, { env, stdio: ['ignore', 'pipe', 'inherit'] }).toString()
const prisma = (...args) => node([join('node_modules', 'prisma', 'build', 'index.js'), ...args])
const tsx = (...args) => node([join('node_modules', 'tsx', 'dist', 'cli.mjs'), ...args])

try {
  await pg.initialise()
  await pg.start()
  await pg.createDatabase('shohayok_e2e')
  prisma('migrate', 'deploy')
  console.log(tsx(join('prisma', 'seed.ts')).split('\n')[0])
  const created = tsx(join('scripts', 'admin-create.ts'), '--phone', ADMIN_PHONE)
  const secret = /Authenticator secret \(shown once\): (\S+)/.exec(created)?.[1]
  if (!secret) throw new Error('admin:create printed no authenticator secret')
  writeFileSync(join(OUT, 'admin.json'), JSON.stringify({ phone: ADMIN_PHONE, secret }))
  prisma('generate')
  node([join('node_modules', 'typescript', 'bin', 'tsc'), '-p', 'tsconfig.build.json'])
} catch (err) {
  // embedded-postgres rejects with nothing when the server will not start, usually a taken port.
  console.error(err ?? `PostgreSQL did not start. Is port ${PG_PORT} taken? Set E2E_PG_PORT to use another.`)
  await stop(1)
}

api = spawn(process.execPath, [join('dist', 'src', 'main.js')], { env, stdio: ['ignore', 'pipe', 'pipe'] })
for (const stream of [api.stdout, api.stderr]) {
  let rest = ''
  stream.setEncoding('utf8')
  stream.on('data', (chunk) => {
    process.stdout.write(chunk)
    const lines = (rest + chunk).split('\n')
    rest = lines.pop() ?? ''
    for (const line of lines) if (line.includes('[SMS]')) appendFileSync(join(OUT, 'sms.log'), `${line}\n`)
  })
}
api.on('exit', (code) => void stop(code ?? 1))
