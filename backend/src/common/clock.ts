import { Injectable } from '@nestjs/common'

/** The current time. Tests replace it to move through a working day. */
@Injectable()
export class Clock {
  private offsetMs = 0
  private fixed: number | null = null
  now(): Date {
    return new Date((this.fixed ?? Date.now()) + this.offsetMs)
  }
  /** Test helpers. */
  setNow(at: Date | null): void {
    this.fixed = at ? at.getTime() : null
    this.offsetMs = 0
  }
  advance(ms: number): void {
    this.offsetMs += ms
  }
}
