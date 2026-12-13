// Starts a throwaway PostgreSQL for the test run (its own port and folder, deleted
// afterwards), applies the real migrations and hands the URL to the tests.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import EmbeddedPostgres from 'embedded-postgres'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string
  }
}

export default async function setup(project: TestProject) {
  const port = Number(process.env['TEST_PG_PORT'] ?? 54339)
  const password = 'shohayok-test-only'
  mkdirSync('.data', { recursive: true })
  const dir = mkdtempSync(join('.data', 'test-pg-'))
  const pg = new EmbeddedPostgres({
    databaseDir: dir,
    user: 'postgres',
    password,
    port,
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--no-locale'],
    onLog: () => {},
    onError: () => {},
  })
  await pg.initialise()
  await pg.start()
  await pg.createDatabase('shohayok_test')
  const url = `postgresql://postgres:${password}@localhost:${port}/shohayok_test`
  execFileSync(process.execPath, [join('node_modules', 'prisma', 'build', 'index.js'), 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' })
  project.provide('databaseUrl', url)
  return async () => {
    await pg.stop()
    rmSync(dir, { recursive: true, force: true })
  }
}
