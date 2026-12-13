// Starts a real PostgreSQL 18 for local development (no Docker needed) and keeps it running.
// Data lives in backend/.data/pg. Stop with Ctrl+C.
import EmbeddedPostgres from 'embedded-postgres'

const port = Number(process.env.LOCAL_PG_PORT ?? 54329)
const password = process.env.LOCAL_PG_PASSWORD ?? 'shohayok-local-only'
const pg = new EmbeddedPostgres({
  databaseDir: './.data/pg',
  user: 'postgres',
  password,
  port,
  persistent: true,
  authMethod: 'scram-sha-256',
  autoRehydrateSymlinks: true,
  onLog: () => {},
  onError: (e) => console.error('[postgres]', String(e).trim().slice(0, 300)),
})

const { existsSync } = await import('node:fs')
if (!existsSync('./.data/pg/PG_VERSION')) await pg.initialise()
await pg.start()
try {
  await pg.createDatabase('shohayok')
} catch {
  // already exists
}
console.log(`PostgreSQL ready: postgresql://postgres:${password}@localhost:${port}/shohayok`)
const stop = async () => {
  await pg.stop()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
setInterval(() => {}, 1 << 30)
