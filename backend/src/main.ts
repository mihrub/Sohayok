import { Logger } from '@nestjs/common'
import { createApp } from './bootstrap.js'
import { loadConfig } from './config/env.js'

if (process.env['NODE_ENV'] !== 'production' && (await import('node:fs')).existsSync('.env')) process.loadEnvFile('.env')

const config = loadConfig()
const app = await createApp(config)
await app.listen(config.PORT, process.env['HOST'] ?? '127.0.0.1')
new Logger('Shohayok').log(`API listening on ${await app.getUrl()} (demo mode ${config.DEMO_MODE ? 'on' : 'off'})`)
