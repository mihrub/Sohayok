import type { Tx } from './prisma.service.js'

/**
 * Atomic sequence for human-readable codes (SH-2026-0413, C-1043).
 * One SQL statement, so two requests can never get the same number.
 */
export async function nextNumber(db: Tx, key: string, start: number): Promise<number> {
  const rows = await db.$queryRaw<{ value: number }[]>`
    INSERT INTO "Counter" ("key", "value") VALUES (${key}, ${start})
    ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1
    RETURNING "value"`
  return Number(rows[0].value)
}
