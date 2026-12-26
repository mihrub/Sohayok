import { Logger } from '@nestjs/common'
import { createApp } from './bootstrap.js'
import { loadConfig } from './config/env.js'

if (process.env['NODE_ENV'] !== 'production' && (await import('node:fs')).existsSync('.env')) process.loadEnvFile('.env')

const config = loadConfig()
const app = await createApp(config)
// In production the host's router reaches the API from outside the machine; in development only this computer may.
await app.listen(config.PORT, process.env['HOST'] || (config.isProduction ? '0.0.0.0' : '127.0.0.1'))
new Logger('Shohayok').log(`API listening on ${await app.getUrl()} (demo mode ${config.DEMO_MODE ? 'on' : 'off'})`)
