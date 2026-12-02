import { Rosette, type OrnamentTone } from './Ornament'

type LogoSize = 'sm' | 'md' | 'lg'

const sizes: Record<LogoSize, { mark: string; bn: string; en: string; gap: string }> = {
  sm: { mark: 'size-7', bn: 'text-[1.6rem]', en: 'text-[0.8rem]', gap: 'gap-1.5' },
  md: { mark: 'size-9', bn: 'text-[2.1rem]', en: 'text-[1rem]', gap: 'gap-2' },
  lg: { mark: 'size-14', bn: 'text-[3.4rem]', en: 'text-[1.55rem]', gap: 'gap-3' },
}

type LogoProps = {
  size?: LogoSize
  /** Ground the logo sits on; sets the rosette's leaf paint. Text uses currentColor. */
  tone?: OrnamentTone
  className?: string
}

/** Wordmark: a rosette, সহায়ক hand-lettered in Galada, Shohayok in Shrikhand. */
export function Logo({ size = 'md', tone = 'green', className = '' }: LogoProps) {
  const s = sizes[size]
  return (
    <span className={`inline-flex items-center ${s.gap} ${className}`.trim()}>
      <Rosette tone={tone} className={`${s.mark} shrink-0`} />
      <span className="inline-flex items-baseline gap-[0.4em]">
        <span lang="bn" className={`font-display-bn ${s.bn} leading-[1.3]`}>
          সহায়ক
        </span>
        <span lang="en" className={`font-display-en ${s.en} leading-none tracking-[0.01em] opacity-90`}>
          Shohayok
        </span>
      </span>
    </span>
  )
}
