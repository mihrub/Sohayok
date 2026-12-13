import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// Node loads .env itself (no dotenv dependency). Real deployments set the variables directly.
if (existsSync('.env')) process.loadEnvFile('.env')

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env['DATABASE_URL'] ?? '',
  },
})
