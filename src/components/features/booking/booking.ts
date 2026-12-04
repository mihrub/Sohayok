import { useMemo, useSyncExternalStore } from 'react'
import { DEMO_BOOKING, FLAT_FACTORS, TASK_LABELS, getAreas, getServices } from '@/data'
import type { AreaId, BookingRequest, FlatSize, Schedule, ServiceId, TaskId } from '@/data'

/** The booking the household made, kept for this tab so matches and the contract can read it. */
export const BOOKING_KEY = 'shohayok.booking'

export const SERVICE_IDS = getServices().map((s) => s.id)
export const AREA_IDS = getAreas().map((a) => a.id)
export const FLATS = Object.keys(FLAT_FACTORS) as FlatSize[]
export const TASK_IDS = Object.keys(TASK_LABELS) as TaskId[]
export const SCHEDULES: Schedule[] = ['part-time', 'full-time', 'live-in', 'instant']
export const LANGUAGES: BookingRequest['language'][] = ['bn', 'en', 'any']
export const GENDERS: BookingRequest['genderPreference'][] = ['female', 'male', 'any']

/** The work each service card stands for, used when a link names a service but no tasks. */
export const SERVICE_TASKS: Record<ServiceId, TaskId[]> = {
  'part-time': ['sweep-mop', 'dishes'],
  'daily-cook': ['cooking'],
  japa: ['baby-care'],
  'elderly-care': ['elderly-care'],
  instant: ['sweep-mop'],
}

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : null

/** A fresh, editable copy of the demo booking (the original is frozen). */
export const demoBooking = (): BookingRequest => ({ ...DEMO_BOOKING, services: [...DEMO_BOOKING.services], tasks: [...DEMO_BOOKING.tasks] })

/** Services in the list's order, unknown ids and repeats dropped; null when none is left. */
const cleanServices = (v: unknown): ServiceId[] | null => {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []
  const services = SERVICE_IDS.filter((s) => list.includes(s))
  return services.length > 0 ? services : null
}

/** The work a set of services stands for, in the calculator's task order. */
export const tasksFor = (services: readonly ServiceId[]): TaskId[] =>
  TASK_IDS.filter((t) => services.some((s) => SERVICE_TASKS[s].includes(t)))

/**
 * Ticks or unticks one service. Ticking adds that service's work; unticking
 * removes only the work no other ticked service needs, so tasks the person
 * added by hand stay. Instant help brings the instant schedule with it.
 */
export function toggleService(b: BookingRequest, id: ServiceId): BookingRequest {
  const on = b.services.includes(id)
  const services = SERVICE_IDS.filter((s) => (s === id ? !on : b.services.includes(s)))
  const keep = tasksFor(services)
  const tasks = on
    ? b.tasks.filter((t) => keep.includes(t) || !SERVICE_TASKS[id].includes(t))
    : TASK_IDS.filter((t) => b.tasks.includes(t) || SERVICE_TASKS[id].includes(t))
  const schedule = id === 'instant' ? (on ? (b.schedule === 'instant' ? 'part-time' : b.schedule) : 'instant') : b.schedule
  return { ...b, services, tasks, schedule }
}

/** Tasks in the calculator's order, unknown ids dropped. */
const cleanTasks = (v: unknown): TaskId[] | null => {
  if (!Array.isArray(v)) return null
  const tasks = TASK_IDS.filter((t) => v.includes(t))
  return tasks.length > 0 ? tasks : null
}

const cleanHours = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 12 ? n : null
}

/**
 * Reads `area`, `flat`, `hours`, and `tasks` and `service` (both comma-separated) from a
 * link (the landing calculator or a service card), plus `gender` and `language`
 * when the matches screen links back to edit. Each invalid or missing value
 * falls back to the demo booking on its own.
 */
export function bookingFromParams(p: URLSearchParams): BookingRequest {
  const d = DEMO_BOOKING
  const services = cleanServices(p.get('service'))
  const tasks = cleanTasks(p.get('tasks')?.split(',') ?? null)
  return {
    ...d,
    services: services ?? [...d.services],
    schedule: services?.includes('instant') ? 'instant' : d.schedule,
    area: oneOf<AreaId>(AREA_IDS, p.get('area')) ?? d.area,
    flat: oneOf(FLATS, p.get('flat')) ?? d.flat,
    tasks: tasks ?? (services ? tasksFor(services) : [...d.tasks]),
    hoursPerDay: cleanHours(p.get('hours')) ?? d.hoursPerDay,
    specialNeeds: null,
    language: oneOf(LANGUAGES, p.get('language')) ?? d.language,
    genderPreference: oneOf(GENDERS, p.get('gender')) ?? d.genderPreference,
  }
}

export function bookingToParams(b: BookingRequest): string {
  return new URLSearchParams({
    service: b.services.join(','),
    area: b.area,
    flat: b.flat,
    tasks: b.tasks.join(','),
    hours: String(b.hoursPerDay),
    gender: b.genderPreference,
    language: b.language,
  }).toString()
}

/** Whether a link carried any booking values (the form then says it was prefilled). */
export function hasBookingParams(p: URLSearchParams): boolean {
  return ['area', 'flat', 'tasks', 'hours', 'service'].some((k) => p.has(k))
}

/** Parses what the form stored. Anything missing or broken falls back to the demo booking. */
export function parseStoredBooking(raw: string | null): BookingRequest {
  const d = DEMO_BOOKING
  let v: Record<string, unknown>
  try {
    v = raw ? JSON.parse(raw) : null
  } catch {
    return demoBooking()
  }
  if (!v || typeof v !== 'object') return demoBooking()
  const area = oneOf<AreaId>(AREA_IDS, v.area)
  // A stored booking without a valid area is not ours: use the demo booking whole.
  if (!area) return demoBooking()
  const needs = v.specialNeeds as { bn?: unknown; en?: unknown } | null
  return {
    // `service` (one id) is how bookings were stored before several services could be ticked.
    services: cleanServices(v.services) ?? cleanServices(v.service) ?? [...d.services],
    schedule: oneOf(SCHEDULES, v.schedule) ?? d.schedule,
    area,
    flat: oneOf(FLATS, v.flat) ?? d.flat,
    tasks: cleanTasks(v.tasks) ?? [...d.tasks],
    hoursPerDay: cleanHours(v.hoursPerDay) ?? d.hoursPerDay,
    startTime: d.startTime,
    specialNeeds: needs && typeof needs.bn === 'string' && typeof needs.en === 'string' ? { bn: needs.bn, en: needs.en } : null,
    language: oneOf(LANGUAGES, v.language) ?? d.language,
    genderPreference: oneOf(GENDERS, v.genderPreference) ?? d.genderPreference,
  }
}

export function saveBooking(b: BookingRequest) {
  try {
    window.sessionStorage.setItem(BOOKING_KEY, JSON.stringify(b))
  } catch {
    // Storage blocked: the next screens fall back to the demo booking.
  }
}

const noSubscribe = () => () => {}
const readStored = () => {
  try {
    return window.sessionStorage.getItem(BOOKING_KEY)
  } catch {
    return null
  }
}

/**
 * The saved booking, or the demo booking on a cold visit. The static HTML and
 * the first client render both use the demo booking, so hydration matches.
 */
export function useStoredBooking(): BookingRequest {
  const raw = useSyncExternalStore(noSubscribe, readStored, () => null)
  return useMemo(() => parseStoredBooking(raw), [raw])
}
