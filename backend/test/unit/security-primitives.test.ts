import { describe, expect, it } from 'vitest'
import { decrypt, deriveKey, encrypt, hmacHex, randomDigits, randomToken, safeEqual, sha256, signToken, verifyToken } from '../../src/common/crypto.js'
import { isValidPhone, maskPhone, normalizePhone } from '../../src/common/phone.js'
import { base32Decode, base32Encode, generateTotpSecret, hotp, otpauthUri, totpStep, verifyTotp } from '../../src/common/totp.js'

const key = deriveKey('a-long-test-secret-0123456789abcdefghij', 'field-encryption')

describe('field encryption (AES-256-GCM)', () => {
  it('round-trips, and the same value never encrypts the same way twice', () => {
    const a = encrypt(key, '1997482106', 'verification.nid')
    const b = encrypt(key, '1997482106', 'verification.nid')
    expect(a).not.toBe(b)
    expect(a.split('.')[0]).toBe('v1')
    expect(decrypt(key, a, 'verification.nid')).toBe('1997482106')
    expect(decrypt(key, encrypt(key, 'রেহানা আক্তার', 'x'), 'x')).toBe('রেহানা আক্তার')
  })

  it('refuses a ciphertext copied into another field', () => {
    const a = encrypt(key, 'secret', 'verification.nid')
    expect(() => decrypt(key, a, 'verification.dob')).toThrow()
  })

  it('refuses a tampered ciphertext or tag', () => {
    const parts = encrypt(key, 'pay 8300', 'f').split('.')
    const ct = Buffer.from(parts[3], 'base64url')
    ct[0] ^= 1
    expect(() => decrypt(key, [parts[0], parts[1], parts[2], ct.toString('base64url')].join('.'), 'f')).toThrow()
    const tag = Buffer.from(parts[2], 'base64url')
    tag[0] ^= 1
    expect(() => decrypt(key, [parts[0], parts[1], tag.toString('base64url'), parts[3]].join('.'), 'f')).toThrow()
  })

  it('refuses another key and unknown versions', () => {
    const other = deriveKey('a-long-test-secret-0123456789abcdefghij', 'something-else')
    const a = encrypt(key, 'secret', 'f')
    expect(() => decrypt(other, a, 'f')).toThrow()
    expect(() => decrypt(key, a.replace(/^v1/, 'v0'), 'f')).toThrow()
  })

  it('derives different keys per purpose', () => {
    expect(deriveKey('s'.repeat(40), 'a').equals(deriveKey('s'.repeat(40), 'b'))).toBe(false)
    expect(deriveKey('s'.repeat(40), 'a')).toHaveLength(32)
  })
})

describe('signed tokens', () => {
  it('verifies an untouched token and refuses any change', () => {
    const t = signToken(key, { w: 'w-rehana', e: 123 })
    expect(verifyToken(key, t)).toEqual({ w: 'w-rehana', e: 123 })
    const [body, mac] = t.split('.')
    const forged = Buffer.from(JSON.stringify({ w: 'w-other', e: 123 })).toString('base64url')
    expect(verifyToken(key, `${forged}.${mac}`)).toBeNull()
    expect(verifyToken(key, `${body}.${mac.slice(0, -2)}xx`)).toBeNull()
    expect(verifyToken(deriveKey('x'.repeat(40), 'y'), t)).toBeNull()
  })

  it('refuses malformed and oversized input', () => {
    expect(verifyToken(key, '')).toBeNull()
    expect(verifyToken(key, 'a.b.c')).toBeNull()
    expect(verifyToken(key, 'x'.repeat(3000))).toBeNull()
    const arr = Buffer.from('[1,2]').toString('base64url')
    expect(verifyToken(key, `${arr}.${createMac(arr)}`)).toBeNull()
  })
})

/** A valid MAC for any body, to show the payload itself is checked too. */
const createMac = (body: string) => Buffer.from(hmacHex(key, body), 'hex').toString('base64url')

describe('helpers', () => {
  it('compares in constant time and handles different lengths', () => {
    expect(safeEqual('abc', 'abc')).toBe(true)
    expect(safeEqual('abc', 'abd')).toBe(false)
    expect(safeEqual('abc', 'abcd')).toBe(false)
  })
  it('makes random tokens and digit codes of the right shape', () => {
    expect(randomToken()).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(new Set(Array.from({ length: 50 }, () => randomToken())).size).toBe(50)
    for (let i = 0; i < 200; i++) expect(randomDigits(6)).toMatch(/^\d{6}$/)
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})

describe('TOTP (RFC 6238)', () => {
  // RFC 6238 appendix B, SHA-1, secret "12345678901234567890".
  const secret = Buffer.from('12345678901234567890', 'ascii')
  const b32 = base32Encode(secret)

  it('matches the RFC test vectors', () => {
    expect(b32).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ')
    expect(base32Decode(b32).equals(secret)).toBe(true)
    expect(hotp(secret, totpStep(59_000), 8)).toBe('94287082')
    expect(hotp(secret, totpStep(1_111_111_109_000), 8)).toBe('07081804')
    expect(hotp(secret, totpStep(1_234_567_890_000), 8)).toBe('89005924')
    expect(hotp(secret, totpStep(2_000_000_000_000), 8)).toBe('69279037')
  })

  it('accepts one step of clock drift, not two', () => {
    const now = 1_765_000_000_000
    const step = totpStep(now)
    expect(verifyTotp(b32, hotp(secret, step), now, null)).toBe(step)
    expect(verifyTotp(b32, hotp(secret, step - 1), now, null)).toBe(step - 1)
    expect(verifyTotp(b32, hotp(secret, step + 1), now, null)).toBe(step + 1)
    expect(verifyTotp(b32, hotp(secret, step - 2), now, null)).toBeNull()
    expect(verifyTotp(b32, hotp(secret, step + 2), now, null)).toBeNull()
  })

  it('refuses a replayed code and malformed input', () => {
    const now = 1_765_000_000_000
    const step = totpStep(now)
    const code = hotp(secret, step)
    expect(verifyTotp(b32, code, now, step)).toBeNull()
    expect(verifyTotp(b32, code, now, step - 1)).toBe(step)
    expect(verifyTotp(b32, '12345', now, null)).toBeNull()
    expect(verifyTotp(b32, '12345a', now, null)).toBeNull()
  })

  it('generates 160-bit secrets and a standard otpauth URI', () => {
    const s = generateTotpSecret()
    expect(base32Decode(s)).toHaveLength(20)
    expect(otpauthUri(s, '017******99')).toMatch(/^otpauth:\/\/totp\/.+\?secret=[A-Z2-7]+&issuer=/)
  })
})

describe('phone numbers', () => {
  it('normalises the ways people write a Bangladesh number', () => {
    expect(normalizePhone('+8801711000000')).toBe('01711000000')
    expect(normalizePhone('8801711000000')).toBe('01711000000')
    expect(normalizePhone('017-1100 0000')).toBe('01711000000')
    expect(normalizePhone('০১৭১১০০০০০০')).toBe('01711000000')
  })
  it('accepts operator digits 3 to 9 only, 11 digits', () => {
    expect(isValidPhone('01711000000')).toBe(true)
    expect(isValidPhone('01311000000')).toBe(true)
    expect(isValidPhone('01211000000')).toBe(false)
    expect(isValidPhone('0171100000')).toBe(false)
    expect(isValidPhone('017110000001')).toBe(false)
  })
  it('masks all but the operator prefix and last two digits', () => {
    expect(maskPhone('01711000099')).toBe('017******99')
  })
})
