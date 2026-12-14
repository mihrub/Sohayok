/**
 * Creates or updates an operations admin. This is the only way an admin account can
 * exist: there is no sign-up path, no seed admin and no admin role in the app.
 *
 *   npm run admin:create -- --phone 01XXXXXXXXX [--rotate] [--disable]
 *
 * Prints the TOTP secret once. Add it to an authenticator app, then sign in at /login
 * with the phone number: the code arrives by SMS (never on screen), then the app asks
 * for the 6-digit authenticator code.
 */
import { existsSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { PrismaPg } from '@prisma/adapter-pg'
import qrcode from 'qrcode-generator'
import { PrismaClient } from '../generated/prisma/client.js'
import { loadConfig } from '../src/config/env.js'
import { deriveKey, encrypt } from '../src/common/crypto.js'
import { isValidPhone, maskPhone, normalizePhone } from '../src/common/phone.js'
import { generateTotpSecret, otpauthUri } from '../src/common/totp.js'

if (existsSync('.env')) process.loadEnvFile('.env')
const config = loadConfig()
const { values } = parseArgs({ options: { phone: { type: 'string' }, rotate: { type: 'boolean', default: false }, disable: { type: 'boolean', default: false } } })
const phone = normalizePhone(values.phone ?? '')
if (!isValidPhone(phone)) {
  console.error('Usage: npm run admin:create -- --phone 01XXXXXXXXX [--rotate] [--disable]')
  process.exit(1)
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.DATABASE_URL }) })
try {
  const existing = await prisma.user.findUnique({ where: { phone } })
  if (existing && existing.role && existing.role !== 'ADMIN') {
    console.error(`${maskPhone(phone)} is a ${existing.role.toLowerCase()} account. Use a separate number for admin work.`)
    process.exit(1)
  }
  if (values.disable) {
    if (!existing) throw new Error('No such admin.')
    await prisma.$transaction([
      prisma.user.update({ where: { id: existing.id }, data: { status: 'SUSPENDED', totpSecretEnc: null, totpLastStep: null } }),
      prisma.session.updateMany({ where: { userId: existing.id, revokedAt: null }, data: { revokedAt: new Date() } }),
      prisma.auditLog.create({ data: { action: 'admin.disabled', targetType: 'user', targetId: existing.id, meta: { via: 'cli' } } }),
    ])
    console.log(`Admin ${maskPhone(phone)} disabled and signed out everywhere.`)
    process.exit(0)
  }
  if (existing?.role === 'ADMIN' && existing.totpSecretEnc && !values.rotate) {
    console.error(`${maskPhone(phone)} is already an admin. Pass --rotate to issue a new authenticator secret.`)
    process.exit(1)
  }
  const secret = generateTotpSecret()
  const key = deriveKey(config.DATA_ENCRYPTION_KEY, 'field-encryption')
  const user = existing ?? (await prisma.user.create({ data: { phone, role: 'ADMIN', language: 'en' } }))
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN', status: 'ACTIVE', totpSecretEnc: encrypt(key, secret, `user.totp:${user.id}`), totpLastStep: null } }),
    // A new secret ends every session made with the old one.
    prisma.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    prisma.auditLog.create({ data: { action: existing ? 'admin.totp_rotated' : 'admin.created', targetType: 'user', targetId: user.id, meta: { via: 'cli' } } }),
  ])
  const uri = otpauthUri(secret, maskPhone(phone))
  const qr = qrcode(0, 'L')
  qr.addData(uri)
  qr.make()
  console.log(`\nAdmin ready for ${maskPhone(phone)}.\n`)
  console.log(qr.createASCII(1, 1))
  console.log(`Authenticator secret (shown once): ${secret}`)
  console.log(`otpauth URI: ${uri}\n`)
  console.log('Sign in at /login with this number. The SMS code is printed by the API server log in development.')
} finally {
  await prisma.$disconnect()
}
