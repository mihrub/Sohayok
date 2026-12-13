import { Injectable, Logger } from '@nestjs/common'
import { maskPhone } from '../common/phone.js'

export const SMS_PROVIDER = Symbol('SMS_PROVIDER')

export interface SmsProvider {
  readonly name: string
  send(phone: string, message: string): Promise<void>
}

/**
 * Writes the SMS to the server log. Development and hackathon deployments only:
 * plug a Bangladesh SMS gateway in here (same interface) for the pilot.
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
