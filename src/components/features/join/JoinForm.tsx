'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight, Baby, Banknote, BriefcaseBusiness, Building2, Cake, Check, Clock, CookingPot, HeartPulse, House,
  Languages, LoaderCircle, MapPin, Mic, PhoneCall, Sparkles, UserRound, UsersRound, Zap, type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { DisplayText } from '@/components/brand/DisplayText'
import { Tag, fill } from '@/components/features/landing/parts'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'
import { Progress } from '@/components/ui/Progress'
import { getAreas, getServices, type AreaId, type ServiceId } from '@/data'
import { toAsciiDigits } from '@/i18n/format'
import { useLang } from '@/i18n/LanguageProvider'
import { api } from '@/lib/api'
import { errorText } from '@/lib/errors'
import { dhakaDay } from '@/lib/time'
import type { WorkerMe } from '@/types/api'
import { Choice, Waveform } from './parts'
import { Col } from '@/components/features/booking/parts'
import { VoiceFieldButton } from './VoiceFieldButton'
import { EMPTY, PAINT_STAGGER_MS, heard, shown, typed, useVoice, type Spoken } from './voice'

/** What the simulated voice "hears": one sample answer, the same one the on-screen transcript shows. */
const SAMPLE = {
  name: { bn: 'রেহানা আক্তার', en: 'Rehana Akter' },
  age: 29,
  area: 'mohammadpur' as AreaId,
  skills: ['part-time', 'daily-cook', 'elderly-care'] as ServiceId[],
  experience: 6,
  languages: ['bangla'] as LangId[],
  hours: 'morning' as HoursId,
  wage: 8300,
}
const AREAS = getAreas()
const SERVICES = getServices()
const SERVICE_ICONS: Record<ServiceId, LucideIcon> = {
  'part-time': House,
  'daily-cook': CookingPot,
  japa: Baby,
  'elderly-care': HeartPulse,
  instant: Zap,
}

type LangId = 'bangla' | 'english' | 'sylheti'
type HoursId = 'morning' | 'afternoon' | 'fullDay' | 'liveIn'
const LANG_IDS: LangId[] = ['bangla', 'english', 'sylheti']
const HOURS_IDS: HoursId[] = ['morning', 'afternoon', 'fullDay', 'liveIn']
/** The API's language codes. */
const API_LANG: Record<LangId, 'bn' | 'en' | 'syl'> = { bangla: 'bn', english: 'en', sylheti: 'syl' }
/** Each choice of hours, as the working day the API stores. */
const HOURS: Record<HoursId, [string, string]> = { morning: ['08:00', '12:00'], afternoon: ['14:00', '18:00'], fullDay: ['08:00', '17:00'], liveIn: ['07:00', '21:00'] }
const hoursOf = (start: string, end: string) => HOURS_IDS.find((id) => HOURS[id][0] === start && HOURS[id][1] === end) ?? null
type Gender = 'female' | 'male'

type TextKey = 'name' | 'age' | 'experience' | 'wage'
type FieldKey = TextKey | 'area' | 'skills' | 'languages' | 'hours'
/** Screen order, and the order the voice paints a whole answer in. */
const FIELDS: FieldKey[] = ['name', 'age', 'area', 'skills', 'experience', 'languages', 'hours', 'wage']

/** A text answer: heard, typed, or still the one saved in her profile (shown in the current language). */
type Answer = Spoken & { profile?: boolean }

type State = {
  text: Record<TextKey, Answer>
  gender: Gender | null
  area: AreaId | null
  skills: ServiceId[]
  languages: LangId[]
  hours: HoursId | null
  /** Answers that came from the voice and have not been changed since. */
  fromVoice: FieldKey[]
  /** Counts each voice fill per field, so its paint flash replays. */
  painted: Partial<Record<FieldKey, number>>
  transcript: boolean
}

type Action =
  | { type: 'heard'; key: FieldKey }
  | { type: 'typed'; key: TextKey; text: string }
  | { type: 'area'; id: AreaId }
  | { type: 'skill'; id: ServiceId }
  | { type: 'language'; id: LangId }
  | { type: 'hours'; id: HoursId }
  | { type: 'gender'; id: Gender }
  | { type: 'transcript' }

const SAVED: Answer = { ...EMPTY, profile: true }

/** An empty form, or the answers already in her profile. */
function initial(existing: WorkerMe | null): State {
  return {
    text: existing ? { name: SAVED, age: existing.age ? SAVED : EMPTY, experience: SAVED, wage: SAVED } : { name: EMPTY, age: EMPTY, experience: EMPTY, wage: EMPTY },
    gender: existing?.gender ?? null,
    area: existing?.areaId ?? null,
    skills: existing ? [...existing.services] : [],
    languages: existing ? LANG_IDS.filter((id) => existing.languages.some((l) => l.en.toLowerCase() === id)) : [],
    hours: existing ? hoursOf(existing.private.preferredStart, existing.private.preferredEnd) : null,
    fromVoice: [],
    painted: {},
    transcript: false,
  }
}

/** A typed number, in either script, or null when there is none. */
function num(text: string): number | null {
  const digits = toAsciiDigits(text).replace(/[^0-9]/g, '')
  return digits ? Number(digits) : null
}

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

function reducer(s: State, a: Action): State {
  const without = (k: FieldKey) => s.fromVoice.filter((x) => x !== k)
  switch (a.type) {
    case 'heard': {
      const base = { ...s, fromVoice: [...without(a.key), a.key], painted: { ...s.painted, [a.key]: (s.painted[a.key] ?? 0) + 1 } }
      if (a.key === 'area') return { ...base, area: SAMPLE.area }
      if (a.key === 'skills') return { ...base, skills: [...SAMPLE.skills] }
      if (a.key === 'languages') return { ...base, languages: [...SAMPLE.languages] }
      if (a.key === 'hours') return { ...base, hours: SAMPLE.hours }
      return { ...base, text: { ...s.text, [a.key]: heard } }
    }
    case 'typed':
      return { ...s, fromVoice: without(a.key), text: { ...s.text, [a.key]: typed(a.text) } }
    case 'area':
      return { ...s, fromVoice: without('area'), area: a.id }
    case 'skill':
      return { ...s, fromVoice: without('skills'), skills: toggle(s.skills, a.id) }
    case 'language':
      return { ...s, fromVoice: without('languages'), languages: toggle(s.languages, a.id) }
    case 'hours':
      return { ...s, fromVoice: without('hours'), hours: a.id }
    case 'gender':
      return { ...s, gender: a.id }
    case 'transcript':
      return { ...s, transcript: true }
  }
}

const body = 'text-[16px] leading-relaxed [&:lang(bn)]:text-[17px]'
const textInput = `${inputClass} min-h-12! text-[17px]! font-semibold`

/**
 * Joining (Guide Step 2): her profile, by voice or by typing. Saving creates the
 * profile, or updates it when she already joined, then verification comes next.
 */
export function JoinForm({ existing, demo }: { existing: WorkerMe | null; demo: boolean }) {
  const { t, lang, pick, fmt } = useLang()
  const j = t.join
  const router = useRouter()
  const [s, dispatch] = useReducer(reducer, existing, initial)
  const paintTimers = useRef<number[]>([])
  const [announce, setAnnounce] = useState('')
  const [busy, setBusy] = useState(false)
  // Agreeing to calls is her choice: never ticked for her.
  const [acceptsCalls, setAcceptsCalls] = useState(existing?.private.acceptsCalls ?? false)
  const [error, setError] = useState<string | null>(null)
  const verified = Boolean(existing?.verification.nid)

  const { listening, listen } = useVoice<FieldKey | 'all'>((key) => {
    if (key !== 'all') {
      dispatch({ type: 'heard', key })
      return setAnnounce(j.voice.heard)
    }
    dispatch({ type: 'transcript' })
    setAnnounce(j.voice.heard)
    FIELDS.forEach((k, i) => {
      paintTimers.current.push(window.setTimeout(() => dispatch({ type: 'heard', key: k }), i * PAINT_STAGGER_MS))
    })
  })
  useEffect(() => () => paintTimers.current.forEach((id) => window.clearTimeout(id)), [])

  const voiceText: Record<TextKey, string> = {
    name: pick(SAMPLE.name),
    age: fmt.num(SAMPLE.age),
    experience: fmt.num(SAMPLE.experience),
    wage: fmt.num(SAMPLE.wage),
  }
  const savedText: Record<TextKey, string> = {
    name: existing ? pick(existing.name) : '',
    age: existing?.age ? fmt.num(existing.age) : '',
    experience: existing ? fmt.num(existing.yearsExperience) : '',
    wage: existing ? fmt.num(existing.monthlyRate) : '',
  }
  const value = (k: TextKey) => (s.text[k].profile ? savedText[k] : shown(s.text[k], voiceText[k]))
  const filled = FIELDS.filter((k) => {
    if (k === 'area') return s.area !== null
    if (k === 'hours') return s.hours !== null
    if (k === 'skills') return s.skills.length > 0
    if (k === 'languages') return s.languages.length > 0
    return value(k).trim().length > 0
  }).length

  /** Both spellings of her name: heard (the sample has both), kept, or typed in the script on screen. */
  const names = (): { nameBn: string; nameEn: string } => {
    const a = s.text.name
    if (a.heard) return { nameBn: SAMPLE.name.bn, nameEn: SAMPLE.name.en }
    if (a.profile && existing) return { nameBn: existing.name.bn, nameEn: existing.name.en }
    const typedName = a.text.trim()
    if (!existing) return { nameBn: typedName, nameEn: typedName }
    return lang === 'bn' ? { nameBn: typedName, nameEn: existing.name.en } : { nameBn: existing.name.bn, nameEn: typedName }
  }

  async function save() {
    setError(null)
    const missing = [
      ...(value('name').trim().length < 2 ? [j.fields.name] : []),
      ...(s.gender ? [] : [j.fields.gender]),
      ...(s.area ? [] : [j.fields.area]),
      ...(s.skills.length ? [] : [j.fields.skills]),
      ...(value('experience').trim() ? [] : [j.fields.experience]),
      ...(s.languages.length ? [] : [j.fields.languages]),
      ...(s.hours ? [] : [j.fields.hours]),
      ...(value('wage').trim() ? [] : [j.fields.wage]),
    ]
    if (missing.length) return setError(fill(j.errors.missing, { fields: missing.join(', ') }))
    const age = verified ? null : num(value('age'))
    const years = num(value('experience'))
    const wage = num(value('wage'))
    if (age !== null && age < 18) return setError(j.errors.tooYoung)
    if (years === null || years > 50) return setError(j.errors.badYears)
    if (wage === null || wage < 1000 || wage > 100_000) return setError(j.errors.badWage)
    const [preferredStart, preferredEnd] = HOURS[s.hours!]
    setBusy(true)
    try {
      await api.post('/worker/profile', {
        ...names(),
        gender: s.gender,
        area: s.area,
        services: s.skills,
        languages: s.languages.map((l) => API_LANG[l]),
        yearsExperience: years,
        preferredStart,
        preferredEnd,
        expectedWage: wage,
        ...(age !== null && age <= 80 ? { age } : {}),
        availableFrom: existing?.availableFrom ?? dhakaDay(new Date().toISOString()),
        acceptsCalls,
        ...(s.fromVoice.length ? { voiceOnboarded: true } : {}),
      })
      toast.success(j.saved)
      router.push(verified ? '/partner' : '/partner/verify')
      router.refresh()
    } catch (e) {
      setError(errorText(e, t, lang))
      setBusy(false)
    }
  }

  const label = (k: FieldKey) => j.fields[k]
  const mic = (k: FieldKey) => (
    <VoiceFieldButton
      field={label(k)}
      listening={listening === k}
      disabled={listening !== null}
      onClick={() => {
        setAnnounce(`${label(k)}: ${j.voice.listening}`)
        listen(k)
      }}
    />
  )
  const common = (k: FieldKey) => ({
    id: `join-${k}`,
    label: label(k),
    mic: demo ? mic(k) : null,
    voiced: s.fromVoice.includes(k),
    paint: s.painted[k] ?? 0,
  })
  const textProps = (k: TextKey) => ({
    id: `join-${k}`,
    value: value(k),
    placeholder: listening === k || listening === 'all' ? j.voice.listening : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => dispatch({ type: 'typed', key: k, text: e.target.value }),
  })

  return (
    <div className="app-screen grid gap-5">
      <header className="grid gap-1">
        <DisplayText as="h1" className={`${lang === 'bn' ? 'text-[2.1rem]' : 'text-[1.85rem]'} text-green-700`}>
          {j.title}
        </DisplayText>
        <p className={`${body} max-w-[40ch] text-ink-muted`}>{j.lede}</p>
      </header>

      {demo ? (
      <Col side sticky>
      <section aria-labelledby="join-voice-title" className="surface-dark rounded-2xl bg-green-900 px-4 pt-3.5 pb-3 shadow-raised">
        <div className="flex items-start gap-3.5">
          <span aria-hidden className="relative inline-flex size-[52px] shrink-0 items-center justify-center rounded-full bg-marigold text-ink shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_25%,transparent)]">
            {listening === 'all' ? <span className="mic-ring absolute inset-0 rounded-full border-2 border-marigold opacity-0" /> : null}
            <Mic className="size-7" strokeWidth={2.25} />
          </span>
          <div className="grid min-w-0 gap-0.5 pt-0.5">
            <h2 id="join-voice-title" className="text-[1.2rem] leading-snug font-bold [&:lang(bn)]:text-[1.3rem]">
              {j.voice.title}
            </h2>
            <p className="text-[15px] leading-relaxed text-tin/85 [&:lang(bn)]:text-[16px]">{j.voice.body}</p>
          </div>
        </div>

        {listening === 'all' ? (
          <div className="mt-4 flex min-h-14 items-center gap-3 rounded-xl border border-tin/20 bg-green-800/70 px-4">
            <Waveform />
            <span className="text-[17px] font-bold text-marigold">{j.voice.listening}</span>
          </div>
        ) : s.transcript ? (
          <figure className="mt-4 rounded-xl border border-tin/20 bg-green-800/70 px-4 py-3">
            <figcaption className="text-[13px] leading-snug font-semibold text-marigold [&:lang(bn)]:text-[14px]">{j.voice.heard}</figcaption>
            <blockquote className="mt-1 text-[15.5px] leading-relaxed text-tin [&:lang(bn)]:text-[16.5px]">{j.voice.transcript}</blockquote>
          </figure>
        ) : null}

        <Button size="lg" className="mt-3.5 w-full" disabled={listening !== null} onClick={() => listen('all')}>
          <Mic aria-hidden />
          {s.transcript ? j.voice.again : j.voice.fillAll}
        </Button>
        <p className="mt-2 text-center text-[13px] leading-snug text-balance text-tin/75 [&:lang(bn)]:text-[14px]">{j.voice.demo}</p>
      </section>

      </Col>
      ) : null}

      <p role="status" className="sr-only">
        {announce}
      </p>

      <Col>
      <Group id="join-you" title={j.groups.you}>
        <Question icon={UserRound} {...common('name')}>
          <input type="text" autoComplete="name" className={textInput} {...textProps('name')} />
        </Question>
        <Question icon={UsersRound} group id="join-gender" label={j.fields.gender} mic={null} voiced={false} paint={0}>
          <div className="grid grid-cols-2 gap-2">
            {(['female', 'male'] as const).map((id) => (
              <Choice key={id} type="radio" name="join-gender" checked={s.gender === id} onChange={() => dispatch({ type: 'gender', id })}>
                {j.genders[id]}
              </Choice>
            ))}
          </div>
        </Question>
        <Question icon={Cake} hint={verified ? j.fields.ageFromId : undefined} {...common('age')}>
          <Unit unit={j.fields.years}>
            <input type="text" inputMode="numeric" disabled={verified} className={`${textInput} tabular w-28!`} {...textProps('age')} />
          </Unit>
        </Question>
        <Question icon={MapPin} group {...common('area')}>
          <div className="grid grid-cols-2 gap-2">
            {AREAS.map((a) => (
              <Choice key={a.id} type="radio" name="join-area" checked={s.area === a.id} onChange={() => dispatch({ type: 'area', id: a.id })}>
                {pick(a.name)}
              </Choice>
            ))}
          </div>
        </Question>
      </Group>

      <Group id="join-work" title={j.groups.work}>
        <Question icon={Sparkles} group hint={j.fields.skillsHint} {...common('skills')}>
          <div className="grid gap-2">
            {SERVICES.map((svc) => (
              <Choice
                key={svc.id}
                type="checkbox"
                icon={SERVICE_ICONS[svc.id]}
                checked={s.skills.includes(svc.id)}
                onChange={() => dispatch({ type: 'skill', id: svc.id })}
              >
                {pick(svc.name)}
              </Choice>
            ))}
          </div>
        </Question>
        <Question icon={BriefcaseBusiness} {...common('experience')}>
          <Unit unit={j.fields.years}>
            <input type="text" inputMode="numeric" className={`${textInput} tabular w-28!`} {...textProps('experience')} />
          </Unit>
        </Question>
        <Question icon={Languages} group {...common('languages')}>
          <div className="flex flex-wrap gap-2">
            {LANG_IDS.map((id) => (
              <Choice key={id} type="checkbox" checked={s.languages.includes(id)} onChange={() => dispatch({ type: 'language', id })}>
                {j.langs[id]}
              </Choice>
            ))}
          </div>
        </Question>
      </Group>

      <Group id="join-terms" title={j.groups.terms}>
        <Question icon={Clock} group {...common('hours')}>
          <div className="grid gap-2">
            {HOURS_IDS.map((id) => (
              <Choice key={id} type="radio" name="join-hours" checked={s.hours === id} onChange={() => dispatch({ type: 'hours', id })}>
                {j.hours[id]}
              </Choice>
            ))}
          </div>
        </Question>
        <Question icon={Banknote} hint={j.fields.wageHint} {...common('wage')}>
          <Unit unit={j.fields.perMonth}>
            <div className="relative w-40">
              <span aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[17px] font-semibold text-ink-muted">
                {lang === 'bn' ? '৳' : 'Tk'}
              </span>
              <input
                type="text"
                inputMode="numeric"
                aria-describedby="join-wage-hint"
                className={`${textInput} tabular ${lang === 'bn' ? 'pl-8!' : 'pl-11!'}`}
                {...textProps('wage')}
              />
            </div>
          </Unit>
        </Question>
        <Question icon={PhoneCall} group id="join-calls" label={j.fields.calls} hint={j.fields.callsHint} mic={null} voiced={false} paint={0}>
          <Choice type="checkbox" checked={acceptsCalls} onChange={() => setAcceptsCalls((x) => !x)}>
            {j.fields.callsYes}
          </Choice>
        </Question>
      </Group>

      <section aria-label={verified ? j.save : j.continue} className="grid gap-3.5 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card">
        <Progress value={filled + (s.gender ? 1 : 0)} max={FIELDS.length + 1} label={j.answered} />
        {error ? (
          <p role="alert" className="text-[15px] leading-snug font-semibold text-alert-700 [&:lang(bn)]:text-[16px]">
            {error}
          </p>
        ) : null}
        <Button size="lg" className="w-full" disabled={busy || listening !== null} onClick={() => void save()}>
          {verified ? j.save : j.continue}
          {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />}
        </Button>
        {verified ? null : <p className="text-center text-[15px] leading-snug text-balance text-ink-muted [&:lang(bn)]:text-[16px]">{j.after}</p>}
      </section>

      <section aria-labelledby="join-other" className="grid gap-3">
        <h2 id="join-other" className="text-[1.15rem] leading-snug font-bold [&:lang(bn)]:text-[1.25rem]">
          {j.other.title}
        </h2>

        <div className="grid gap-3.5 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card">
          <div className="flex items-start gap-3">
            <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-green-700 text-marigold">
              <PhoneCall className="size-6" />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <h3 className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{j.other.phone.title}</h3>
              <p className="text-[15px] leading-relaxed text-ink-muted [&:lang(bn)]:text-[16px]">{j.other.phone.body}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-[3.75rem]">
            <span className="tabular text-[2rem] leading-none font-bold tracking-wide text-green-700">{t.landing.nav.hotline}</span>
            <Tag>{t.landing.nav.hotlineLabel}</Tag>
          </div>
          <Button variant="secondary" className="w-full" onClick={() => toast.info(j.other.phone.toast)}>
            <PhoneCall aria-hidden />
            {j.other.phone.call}
          </Button>
        </div>

        <div className="grid gap-3 rounded-2xl border border-tin-300 bg-tin-50 p-4 shadow-card">
          <div className="flex items-start gap-3">
            <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-green-700 text-marigold">
              <Building2 className="size-6" />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <h3 className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{j.other.centres.title}</h3>
              <p className="text-[15px] leading-relaxed text-ink-muted [&:lang(bn)]:text-[16px]">{j.other.centres.body}</p>
            </div>
          </div>
          <ul className="grid gap-2">
            {j.other.centres.items.map((item) => (
              <li key={item} className="flex min-h-12 items-center gap-3 rounded-xl border border-tin-300 bg-tin px-3.5 py-2 text-[16px] leading-snug font-semibold [&:lang(bn)]:text-[17px]">
                <MapPin aria-hidden className="size-5 shrink-0 text-pink-700" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
      </Col>
    </div>
  )
}

function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid rounded-2xl border border-tin-300 bg-tin-50 px-4 pt-3.5 pb-4 shadow-card">
      <h2 id={id} className="pb-3 text-[1.15rem] leading-snug font-bold [&:lang(bn)]:text-[1.25rem]">
        {title}
      </h2>
      {children}
    </section>
  )
}

type QuestionProps = {
  id: string
  icon: LucideIcon
  label: string
  mic: ReactNode
  /** Filled from the voice and untouched since: the icon tile turns green with a tick. */
  voiced: boolean
  /** Bumps on each voice fill; replays the marigold paint flash. */
  paint: number
  /** A choice group (radios, checkboxes) instead of one input. */
  group?: boolean
  hint?: string
  children: ReactNode
}

function Question({ id, icon: Icon, label, mic, voiced, paint, group, hint, children }: QuestionProps) {
  const labelId = `${id}-label`
  const hintId = hint ? `${id}-hint` : undefined
  const labelClass = 'text-[16.5px] leading-snug font-bold [&:lang(bn)]:text-[17.5px]'
  const hintLine = (
    <p id={hintId} className="text-[14px] leading-snug text-ink-muted [&:lang(bn)]:text-[15px]">
      {hint}
    </p>
  )
  return (
    <div className="grid gap-2.5 border-t border-tin-200 py-4 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className={`relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${
              voiced ? 'bg-ok text-tin-50' : 'bg-green-700/10 text-green-700'
            }`}
          >
            <Icon className="size-[22px]" />
            {voiced ? (
              <span className="absolute -right-1 -bottom-1 inline-flex size-[18px] items-center justify-center rounded-full border-2 border-tin-50 bg-marigold text-ink">
                <Check className="size-2.5" strokeWidth={3.5} />
              </span>
            ) : null}
          </span>
          {group ? (
            <span id={labelId} className={labelClass}>
              {label}
            </span>
          ) : (
            <label id={labelId} htmlFor={id} className={labelClass}>
              {label}
            </label>
          )}
        </div>
        {mic}
      </div>
      {hint && group ? hintLine : null}
      <div
        className="relative"
        {...(group ? { role: 'group', 'aria-labelledby': labelId, 'aria-describedby': hintId } : {})}
      >
        {paint > 0 ? <span key={paint} aria-hidden className="field-paint pointer-events-none absolute -inset-1.5 z-10 rounded-[12px]" /> : null}
        {children}
      </div>
      {hint && !group ? hintLine : null}
    </div>
  )
}

function Unit({ unit, children }: { unit: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {children}
      <span className="text-[16px] font-semibold text-ink-muted [&:lang(bn)]:text-[17px]">{unit}</span>
    </div>
  )
}
