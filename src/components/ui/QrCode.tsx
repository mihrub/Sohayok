/** The quiet zone the QR standard asks for around the code, in modules. */
const QUIET = 4

type Props = {
  /** The code as the API draws it: one string per row, '1' for a dark module. */
  rows: string[]
  /** Accessible name, e.g. "Door pass QR code". */
  label: string
  className?: string
}

/** A scannable QR code, drawn as one SVG path so it stays sharp at any size. */
export function QrCode({ rows, label, className = '' }: Props) {
  let d = ''
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === '1') d += `M${x} ${y}h1v1h-1z`
  })
  const box = rows.length + QUIET * 2
  return (
    <svg role="img" aria-label={label} viewBox={`${-QUIET} ${-QUIET} ${box} ${box}`} shapeRendering="crispEdges" className={`block bg-tin-50 ${className}`.trim()}>
      <path d={d} fill="var(--color-ink)" />
    </svg>
  )
}
