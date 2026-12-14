import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// On Windows, ending the stack's process tree leaves its PostgreSQL running and holding the
// port. Stop it here (a fast shutdown); backend/scripts/e2e-stack.mjs deletes the folder next run.
export default async function teardown() {
  const data = join("backend", ".data");
  if (!existsSync(data)) return;
  for (const dir of readdirSync(data)) {
    const pidFile = join(data, dir, "postmaster.pid");
    if (!dir.startsWith("e2e-pg-") || !existsSync(pidFile)) continue;
    const pid = Number(readFileSync(pidFile, "utf8").split("\n")[0]);
    try {
      if (pid > 0) process.kill(pid, "SIGINT");
    } catch {
      // Already gone.
    }
  }
}
