import { randomUUID } from 'node:crypto'
import { Injectable, Logger } from '@nestjs/common'
import { maskPhone } from '../common/phone.js'
import type { AppConfig } from '../config/env.js'
import { AwajClient, AwajError } from '../telephony/awaj.client.js'

export const SMS_PROVIDER = Symbol('SMS_PROVIDER')

export type SmsKind = 'otp' | 'notice'

export interface SmsProvider {
  readonly name: string
  /** True when messages reach real phones. */
  readonly live?: boolean
  send(phone: string, message: string, kind?: SmsKind): Promise<void>
}

/**
 * Writes the SMS to the server log. For development and the demo only: the API will not
 * start in production with this one once demo mode is off, because nobody could log in.
 * The log line is the only place an admin's login code appears.
 */
@Injectable()
export class ConsoleSmsProvider implements SmsProvider {
  readonly name = 'console'
  private readonly log = new Logger('SMS')
  async send(phone: string, message: string): Promise<void> {
    this.log.log(`to ${maskPhone(phone)}: ${message}`)
  }
}

/** AwajDigital SMS. https://awajdigital.com/api-docs/sms/otp */
export class AwajSmsProvider implements SmsProvider {
  readonly name = 'awaj'
  readonly live = true
  private readonly log = new Logger('SMS')
  constructor(
    private readonly awaj: AwajClient,
    private readonly config: Pick<AppConfig, 'AWAJ_SMS_SENDER'>,
  ) {}

  async send(phone: string, message: string, kind: SmsKind = 'notice'): Promise<void> {
    // One key for both tries: Awaj sends the message once however often it hears this key.
    const headers = { 'Idempotency-Key': randomUUID() }
    const path = kind === 'otp' ? '/v1/sms/otp' : '/v1/sms/messages'
    const body = { from: this.config.AWAJ_SMS_SENDER, to: phone, body: message }
    try {
      await this.awaj.request('POST', path, body, headers).catch((err: unknown) => {
        if (err instanceof AwajError && (err.status === 0 || err.status === 503)) return this.awaj.request('POST', path, body, headers)
        throw err
      })
    } catch (err) {
      this.log.error(`${kind} to ${maskPhone(phone)} not sent: ${err instanceof Error ? err.message : 'unknown error'}`)
      throw err
    }
  }
}
