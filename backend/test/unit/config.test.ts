import { describe, expect, it } from 'vitest'
import { loadConfig } from '../../src/config/env.js'
import { SECRETS } from '../helpers.js'

const PROD = { NODE_ENV: 'production', DATABASE_URL: 'postgresql://x', FRONTEND_ORIGIN: 'https://shohayok.example', ...SECRETS }
const AWAJ = { SMS_PROVIDER: 'awaj', CALL_PROVIDER: 'awaj', AWAJ_API_TOKEN: 'x', AWAJ_SMS_SENDER: '0961', AWAJ_CALL_SENDER: '880961', PUBLIC_API_URL: 'https://api.shohayok.example/' }

describe('configuration', () => {
  it('will not start for real people without a way to send login codes', () => {
    expect(() => loadConfig(PROD)).toThrow(/SMS_PROVIDER=awaj is required/)
    expect(loadConfig({ ...PROD, DEMO_MODE: 'true' }).SMS_PROVIDER).toBe('console')
    expect(loadConfig({ ...PROD, ...AWAJ })).toMatchObject({ SMS_PROVIDER: 'awaj', CALL_PROVIDER: 'awaj', PUBLIC_API_URL: 'https://api.shohayok.example', AWAJ_API_URL: 'https://api.awajdigital.com/api' })
  })
  it('names every missing Awaj setting, and refuses plain http', () => {
    expect(() => loadConfig({ ...PROD, SMS_PROVIDER: 'awaj', CALL_PROVIDER: 'awaj' })).toThrow(/AWAJ_API_TOKEN[\s\S]*AWAJ_SMS_SENDER[\s\S]*AWAJ_CALL_SENDER[\s\S]*PUBLIC_API_URL/)
    expect(() => loadConfig({ ...PROD, ...AWAJ, PUBLIC_API_URL: 'http://api.example' })).toThrow(/PUBLIC_API_URL/)
    expect(() => loadConfig({ ...PROD, ...AWAJ, AWAJ_API_URL: 'http://awaj.example' })).toThrow(/https/)
  })
  it('treats settings left blank in .env as not set', () => {
    expect(loadConfig({ ...PROD, DEMO_MODE: 'true', SMS_PROVIDER: '', CALL_PROVIDER: '', PUBLIC_API_URL: '' })).toMatchObject({ SMS_PROVIDER: 'console', CALL_PROVIDER: 'simulated' })
  })
})
