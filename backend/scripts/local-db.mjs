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
  // UTF-8 with the C locale on every OS. Without this, Windows creates the cluster in
  // WIN1252 and Bangla text cannot be stored.
  initdbFlags: ['--encoding=UTF8', '--no-locale'],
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
const client = pg.getPgClient('shohayok', 'localhost')
await client.connect()
const { rows } = await client.query('SHOW server_encoding')
await client.end()
if (rows[0].server_encoding !== 'UTF8') {
  console.error(`The local cluster in .data/pg uses ${rows[0].server_encoding}, not UTF8. Stop this script, delete backend/.data/pg and start it again.`)
  await pg.stop()
  process.exit(1)
}
console.log(`PostgreSQL ready: postgresql://postgres:${password}@localhost:${port}/shohayok`)
const stop = async () => {
  await pg.stop()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
setInterval(() => {}, 1 << 30)
