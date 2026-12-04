import { BrandMark, type OrnamentTone } from './Ornament'

type LogoSize = 'sm' | 'md' | 'lg'

const sizes: Record<LogoSize, { mark: string; bn: string; en: string; gap: string }> = {
  sm: { mark: 'size-7', bn: 'text-[1.45rem]', en: 'text-[1.3rem]', gap: 'gap-2' },
  md: { mark: 'size-8', bn: 'text-[1.75rem]', en: 'text-[1.55rem]', gap: 'gap-2.5' },
  lg: { mark: 'size-12', bn: 'text-[2.8rem]', en: 'text-[2.4rem]', gap: 'gap-3' },
}

type LogoProps = {
  size?: LogoSize
  /** Ground the logo sits on. The mark is peach on teal and teal on paper; text uses currentColor. */
  tone?: OrnamentTone
  className?: string
}

/** Wordmark: the mark, সহায়ক, and a lowercase shohayok set tight. */
export function Logo({ size = 'md', tone = 'green', className = '' }: LogoProps) {
  const s = sizes[size]
  return (
    <span className={`inline-flex items-center ${s.gap} ${className}`.trim()}>
      <BrandMark className={`${s.mark} shrink-0 ${tone === 'green' ? 'text-peach' : 'text-green-700'}`} />
      <span className="inline-flex items-baseline gap-[0.35em] leading-none">
        <span lang="bn" className={`${s.bn} font-bold tracking-[-0.01em]`}>
          সহায়ক
        </span>
        <span lang="en" className={`${s.en} font-extrabold tracking-[-0.055em] opacity-80`}>
          shohayok
        </span>
      </span>
    </span>
  )
}
