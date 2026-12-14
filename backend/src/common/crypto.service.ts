import { Inject, Injectable } from '@nestjs/common'
import { CONFIG, type AppConfig } from '../config/env.js'
import { decrypt, deriveKey, encrypt, hmacHex, signToken, verifyToken } from './crypto.js'

/** Field encryption, blind indexes and signed tokens, each with its own derived key. */
@Injectable()
export class CryptoService {
  private readonly dataKey: Buffer
  private readonly indexKey: Buffer
  private readonly otpKey: Buffer
  private readonly signKeys = new Map<string, Buffer>()

  constructor(@Inject(CONFIG) private readonly config: AppConfig) {
    this.dataKey = deriveKey(config.DATA_ENCRYPTION_KEY, 'field-encryption')
    this.indexKey = deriveKey(config.BLIND_INDEX_KEY, 'blind-index')
    this.otpKey = deriveKey(config.OTP_PEPPER, 'otp')
  }

  encrypt(plaintext: string, field: string): string {
    return encrypt(this.dataKey, plaintext, field)
  }
  decrypt(ciphertext: string, field: string): string {
    return decrypt(this.dataKey, ciphertext, field)
  }
  encryptJson(value: unknown, field: string): string {
    return this.encrypt(JSON.stringify(value), field)
  }
  decryptJson<T>(ciphertext: string, field: string): T {
    return JSON.parse(this.decrypt(ciphertext, field)) as T
  }
  /** Deterministic HMAC so equal values can be found without storing them in clear. */
  blindIndex(value: string, purpose: string): string {
    return hmacHex(this.indexKey, `${purpose}:${value}`)
  }
  otpHash(challengeId: string, code: string): string {
    return hmacHex(this.otpKey, `${challengeId}:${code}`)
  }
  private signKey(purpose: string): Buffer {
    let k = this.signKeys.get(purpose)
    if (!k) {
      k = deriveKey(this.config.SIGNING_SECRET, `sign:${purpose}`)
      this.signKeys.set(purpose, k)
    }
    return k
  }
  sign(purpose: string, payload: Record<string, unknown>): string {
    return signToken(this.signKey(purpose), payload)
  }
  verify<T extends Record<string, unknown>>(purpose: string, token: string): T | null {
    return verifyToken<T>(this.signKey(purpose), token)
  }
  /** A per-object derived secret, e.g. the door code of one shift. */
  derive(purpose: string, id: string): string {
    return hmacHex(this.signKey(purpose), id)
  }
}
