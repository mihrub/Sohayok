// Development: tsc in watch mode plus node --watch on its output.
// (The API needs decorator metadata, which tsc emits and esbuild-based runners do not.)
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const win = process.platform === 'win32'
const tsc = spawn(win ? 'npx.cmd' : 'npx', ['tsc', '-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput'], { stdio: 'inherit', shell: win })
let app = null
const start = () => {
  if (app || !existsSync('dist/src/main.js')) return
  app = spawn(process.execPath, ['--watch-path=dist', '--enable-source-maps', 'dist/src/main.js'], { stdio: 'inherit' })
}
const wait = setInterval(() => {
  if (existsSync('dist/src/main.js')) {
    clearInterval(wait)
    setTimeout(start, 1500)
  }
}, 500)
const stop = () => {
  tsc.kill()
  app?.kill()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
