'use client'

import Link from 'next/link'
import type { ComponentProps, CSSProperties, ElementType, ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, type LucideIcon } from 'lucide-react'
import { DisplayText } from '@/components/brand/DisplayText'
import { Painted } from '@/components/features/landing/parts'
import { useLang } from '@/i18n/LanguageProvider'

/** The one content column for the public site: every band's edges line up with the nav. */
export const gutter = 'mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12'

/** Entrance delay for one element of the page's opening (see .rise in globals.css). */
export const delay = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as CSSProperties

export type Tone = 'teal' | 'deep' | 'paper' | 'light' | 'peach'

const GROUNDS: Record<Tone, string> = {
  teal: 'surface-dark bg-teal text-paper',
  deep: 'surface-dark bg-teal-deep text-paper',
  paper: 'bg-paper text-ink',
  light: 'bg-paper-light text-ink',
  peach: 'bg-peach text-teal-deep',
}

/** The second colour of a two-tone headline, per ground. Rust on peach is display-size only (4:1). */
const ACCENT: Record<Tone, string> = {
  teal: 'text-peach',
  deep: 'text-lime',
  paper: 'text-rust-deep',
  light: 'text-rust',
  peach: 'text-rust-deep',
}

/** Secondary text per ground, tinted from the ground rather than grey. */
export const MUTED: Record<Tone, string> = {
  teal: 'text-mist',
  deep: 'text-mist',
  paper: 'text-ink-muted',
  light: 'text-ink-muted',
  peach: 'text-teal-deep/85',
}

/** Hairline colour per ground. */
export const LINE: Record<Tone, string> = {
  teal: 'border-paper/25',
  deep: 'border-paper/25',
  paper: 'border-ink/20',
  light: 'border-ink/15',
  peach: 'border-teal-deep/35',
}

type BandProps = {
  tone: Tone
  as?: ElementType
  className?: string
  /** Vertical rhythm; most bands keep the default. */
  pad?: string
  children: ReactNode
} & Omit<ComponentProps<'section'>, 'className' | 'children'>

/** A full-bleed colour band: the page is a stack of these, each owning its ground. */
export function Band({ tone, as: Tag = 'section', className = '', pad = 'py-20 md:py-28 lg:py-32', children, ...rest }: BandProps) {
  return (
    <Tag className={`${GROUNDS[tone]} ${pad} ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  )
}

const SIZES = {
  hero: { en: 'text-[clamp(2.9rem,5.7vw,5.75rem)]', bn: 'text-[clamp(2.4rem,4.5vw,4.4rem)]' },
  statement: { en: 'text-[clamp(2.7rem,5.4vw,5.3rem)]', bn: 'text-[clamp(2.2rem,4.3vw,4.25rem)]' },
  section: { en: 'text-[clamp(2.4rem,4.35vw,4.35rem)]', bn: 'text-[clamp(2rem,3.5vw,3.5rem)]' },
  small: { en: 'text-[clamp(1.9rem,2.8vw,2.75rem)]', bn: 'text-[clamp(1.7rem,2.4vw,2.4rem)]' },
} as const

type HeadlineProps = {
  as?: 'h1' | 'h2' | 'h3' | 'p'
  id?: string
  /** Dictionary text; **marked** runs take the ground's accent colour. */
  text: string
  tone: Tone
  size?: keyof typeof SIZES
  className?: string
  style?: CSSProperties
}

/** A two-tone display headline, set tight. */
export function Headline({ as = 'h2', id, text, tone, size = 'section', className = '', style }: HeadlineProps) {
  const { lang } = useLang()
  return (
    <DisplayText as={as} id={id} style={style} className={`${SIZES[size][lang]} ${className}`.trim()}>
      <Painted text={text} className={ACCENT[tone]} />
    </DisplayText>
  )
}

type PillVariant = 'peach' | 'outline' | 'ink'

const PILLS: Record<PillVariant, string> = {
  peach: 'bg-peach text-teal-deep hover:bg-peach-hover',
  // Outline takes the ground's text colour, and fills with it on hover
  outline: 'border border-current/55 hover:border-transparent hover:bg-paper hover:text-teal',
  ink: 'bg-teal-deep text-paper hover:bg-teal',
}

type PillProps = {
  href: string
  variant?: PillVariant
  /** `out` points the arrow up-right, for a jump to another part of the product. */
  arrow?: 'next' | 'out' | 'none'
  size?: 'md' | 'lg'
  className?: string
  children: ReactNode
} & Omit<ComponentProps<typeof Link>, 'href' | 'className' | 'children'>

/** The site's one button shape: a full pill with a small arrow that steps on hover. */
export function Pill({ href, variant = 'peach', arrow = 'next', size = 'lg', className = '', children, ...rest }: PillProps) {
  const Icon = arrow === 'out' ? ArrowUpRight : ArrowRight
  const dims =
    size === 'lg'
      ? 'min-h-[58px] gap-5 px-6 text-[16px] [&:lang(bn)]:text-[17px]'
      : 'min-h-11 gap-2 px-[18px] text-[14px] [&:lang(bn)]:text-[15px]'
  return (
    <Link
      href={href}
      className={`press group inline-flex items-center justify-center rounded-full font-extrabold leading-tight whitespace-nowrap no-underline transition-[transform,background-color,color,border-color] duration-[250ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:-translate-y-[3px] ${dims} ${PILLS[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
      {arrow === 'none' ? null : (
        <Icon
          aria-hidden
          className={`shrink-0 transition-transform duration-200 ease-out ${size === 'lg' ? 'size-[17px]' : 'size-3.5'} ${
            arrow === 'out' ? 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5' : 'group-hover:translate-x-1'
          }`}
          strokeWidth={2.4}
        />
      )}
    </Link>
  )
}

/** A quiet text link with an arrow: the second door beside a pill. */
export function TextLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={`press group inline-flex min-h-11 items-center gap-2 text-[16px] font-bold underline decoration-current/40 decoration-1 underline-offset-[0.3em] transition-colors hover:decoration-current [&:lang(bn)]:text-[17px] ${className}`.trim()}
    >
      {children}
      <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1" strokeWidth={2.4} />
    </Link>
  )
}

export type RowItem = { icon?: LucideIcon; title: ReactNode; body?: ReactNode; href?: string; aside?: ReactNode }

/**
 * Hairline rows: an icon, a bold line and one sentence. The list form of a
 * set of promises, services or principles, instead of a grid of cards.
 */
export function Rows({ items, tone, className = '' }: { items: RowItem[]; tone: Tone; className?: string }) {
  const iconColour = tone === 'teal' || tone === 'deep' ? 'text-lime' : tone === 'peach' ? 'text-teal-deep' : 'text-green-700'
  return (
    <ul className={`border-t ${LINE[tone]} ${className}`.trim()}>
      {items.map((it, i) => {
        const Icon = it.icon
        const inner = (
          <>
            {Icon ? <Icon aria-hidden className={`mt-0.5 size-[28px] ${iconColour}`} strokeWidth={1.5} /> : <span aria-hidden />}
            <span className="grid min-w-0 gap-1">
              <span className="text-[17px] leading-snug font-bold [&:lang(bn)]:text-[18px]">{it.title}</span>
              {it.body ? (
                <span className={`max-w-[60ch] text-[15px] leading-[1.5] [&:lang(bn)]:text-[16px] ${MUTED[tone]}`}>{it.body}</span>
              ) : null}
            </span>
            {it.href ? (
              <ArrowRight
                aria-hidden
                className="mt-1 size-5 shrink-0 opacity-60 transition-[transform,opacity] duration-200 ease-out group-hover:translate-x-1 group-hover:opacity-100"
                strokeWidth={2}
              />
            ) : (
              it.aside ?? null
            )}
          </>
        )
        const grid = 'grid grid-cols-[37px_minmax(0,1fr)_auto] gap-x-[18px] py-5'
        return (
          <li key={i} className={`border-b ${LINE[tone]}`}>
            {it.href ? (
              <Link href={it.href} className={`group ${grid} no-underline transition-colors duration-200 hover:bg-current/[0.04]`}>
                {inner}
              </Link>
            ) : (
              <div className={grid}>{inner}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

type NoteProps = {
  label?: string
  title: ReactNode
  children?: ReactNode
  className?: string
  /** Turn in degrees; notes sit crooked like they were stuck on by hand. */
  tilt?: number
} & Omit<ComponentProps<'aside'>, 'title' | 'className' | 'children'>

/** A lime sticky note with a strip of paper tape: a definition, a fact, a footnote. */
export function StickyNote({ label, title, children, className = '', tilt = -6, style, ...rest }: NoteProps) {
  return (
    <aside
      className={`relative bg-lime px-6 pt-[22px] pb-6 text-teal-deep shadow-note transition-transform duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`.trim()}
      style={{ transform: `rotate(${tilt}deg)`, ...style }}
      {...rest}
    >
      <span aria-hidden className="absolute -top-[7px] left-[34px] h-3.5 w-[27px] rotate-[-4deg] bg-paper/85" />
      {label ? (
        <span className="mb-2.5 block text-[10.5px] leading-[1.4] font-extrabold tracking-[0.12em] uppercase [&:lang(bn)]:text-[12px] [&:lang(bn)]:tracking-normal">
          {label}
        </span>
      ) : null}
      <strong className="mb-2 block font-serif text-[28px] leading-[1.05] font-bold">{title}</strong>
      {children ? <div className="text-[14px] leading-[1.4] [&:lang(bn)]:text-[15px]">{children}</div> : null}
    </aside>
  )
}

type PageHeroProps = {
  id: string
  title: string
  sub: string
  actions: ReactNode
  /** Right-hand column: usually a sticky note carrying the page's one fact. */
  aside?: ReactNode
}

/** The opening of every inner page: teal ground, a two-tone h1 at left, the page's fact pinned at right. */
export function PageHero({ id, title, sub, actions, aside }: PageHeroProps) {
  return (
    <section aria-labelledby={id} className="surface-dark bg-teal text-paper">
      <div className={`${gutter} grid items-center gap-x-[6vw] gap-y-14 pt-14 pb-20 md:pt-20 md:pb-28 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]`}>
        <div className="grid content-start">
          <Headline as="h1" id={id} text={title} tone="teal" size="hero" className="rise max-w-[15ch] [&:lang(bn)]:max-w-[17ch]" style={delay(0)} />
          <p className="rise mt-7 max-w-[34rem] text-[clamp(17px,1.33vw,20px)] leading-[1.53] text-paper/95" style={delay(90)}>
            {sub}
          </p>
          <div className="rise mt-9 flex flex-wrap items-center gap-x-7 gap-y-4" style={delay(170)}>
            {actions}
          </div>
        </div>
        {aside ? (
          <div className="rise-note justify-self-center lg:justify-self-end" style={delay(260)}>
            {aside}
          </div>
        ) : null}
      </div>
    </section>
  )
}

/** A source line under a figure: small, ground-tinted, never louder than the number. */
export function Source({ children, tone }: { children: ReactNode; tone: Tone }) {
  return <span className={`text-[12.5px] leading-snug font-semibold [&:lang(bn)]:text-[13.5px] ${MUTED[tone]}`}>{children}</span>
}
