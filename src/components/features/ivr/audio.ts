import type { Lang } from '@/i18n/types'
import type { Key } from './call'

/**
 * The call's sounds: real DTMF tones on each key, the beep before speaking, a
 * soft ring, and the hotline's Bangla voice through the browser's speech.
 * Everything runs only after a press (a user gesture) and quietly does
 * nothing where the browser lacks the API.
 */

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx ??= new Ctor()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** One or two sine tones together, with a short fade so they never click. */
function tone(freqs: number[], ms: number, gain = 0.05, at = 0) {
  const c = audio()
  if (!c) return
  try {
    const start = c.currentTime + at
    const end = start + ms / 1000
    const g = c.createGain()
    g.gain.setValueAtTime(0, start)
    g.gain.linearRampToValueAtTime(gain, start + 0.012)
    g.gain.setValueAtTime(gain, end - 0.02)
    g.gain.linearRampToValueAtTime(0, end)
    g.connect(c.destination)
    for (const f of freqs) {
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      o.connect(g)
      o.start(start)
      o.stop(end + 0.01)
    }
  } catch {
    // audio unavailable: the screen still shows every step
  }
}

const ROW: Record<string, number> = { '1': 697, '2': 697, '3': 697, '4': 770, '5': 770, '6': 770, '7': 852, '8': 852, '9': 852, '*': 941, '0': 941, '#': 941 }
const COL: Record<string, number> = { '1': 1209, '4': 1209, '7': 1209, '*': 1209, '2': 1336, '5': 1336, '8': 1336, '0': 1336, '3': 1477, '6': 1477, '9': 1477, '#': 1477 }

/** The key's real dual tone (what the hotline actually hears). */
export const dtmf = (k: Key) => tone([ROW[k], COL[k]], 130, 0.04)

/** The beep before the worker speaks. */
export const beep = () => tone([1000], 260, 0.05)

/** One ring burst: two short pulses of the local ring tone. */
export function ring() {
  tone([440, 480], 380, 0.03)
  tone([440, 480], 380, 0.03, 0.55)
}

function synth(): SpeechSynthesis | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') return undefined
  return window.speechSynthesis
}

/**
 * Speaks a line in the active language (bn-BD or en-US). Lines queue, so a prompt
 * is never cut off by the next one. If the browser lists voices but none matches
 * the target language, it stays silent rather than reading with the wrong voice.
 */
export function speak(text: string, { agent = false, lang = 'bn' }: { agent?: boolean; lang?: Lang } = {}) {
  const s = synth()
  if (!s) return
  try {
    const voices = s.getVoices()
    const prefix = lang === 'bn' ? 'bn' : 'en'
    const voice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
    if (voices.length > 0 && !voice) return
    const u = new window.SpeechSynthesisUtterance(text)
    u.lang = lang === 'bn' ? 'bn-BD' : 'en-US'
    u.rate = 0.95
    u.pitch = agent ? 1.1 : 0.95
    if (voice) u.voice = voice
    s.speak(u)
  } catch {
    // no speech: the transcript carries every word
  }
}

export function hush() {
  try {
    synth()?.cancel()
  } catch {
    // nothing to stop
  }
}
