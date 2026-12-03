import { QR_SIZE, gatePassPath } from './qr'

const QUIET = 2

type Props = {
  /** The worker id; the same id always draws the same pattern. */
  seed: string
  /** Accessible name, e.g. "Gate pass QR code for Rehana Akter". */
  label: string
  className?: string
}

/** The gate-pass code: a deterministic 21×21 module grid with the three finder squares. */
export function GatePassQr({ seed, label, className = '' }: Props) {
  const box = QR_SIZE + QUIET * 2
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${-QUIET} ${-QUIET} ${box} ${box}`}
      shapeRendering="crispEdges"
      className={`block bg-tin-50 ${className}`.trim()}
    >
      <path d={gatePassPath(seed)} fill="var(--color-ink)" />
    </svg>
  )
}
