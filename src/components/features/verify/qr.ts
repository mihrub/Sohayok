/**
 * A QR-like gate-pass pattern, generated deterministically from a worker id.
 * It is a picture of a QR code for the demo, not an encoded one: the three
 * finder squares, the timing rows and the dark module sit where a real
 * version-1 code (21×21) has them, and every other module comes from a
 * seeded pseudo-random stream, so one id always draws the same pass.
 */
export const QR_SIZE = 21
const FINDER = 7

/** FNV-1a: a small, stable 32-bit string hash. */
export function hashSeed(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32: a seeded generator in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The 21×21 grid, row by row; `true` is a dark module. */
export function gatePassModules(seed: string): boolean[][] {
  const n = QR_SIZE
  const dark = Array.from({ length: n }, () => Array<boolean>(n).fill(false))
  const fixed = Array.from({ length: n }, () => Array<boolean>(n).fill(false))

  // Finder squares at three corners, each with a one-module light separator.
  for (const [r0, c0] of [
    [0, 0],
    [0, n - FINDER],
    [n - FINDER, 0],
  ]) {
    for (let r = r0 - 1; r <= r0 + FINDER; r++) {
      for (let c = c0 - 1; c <= c0 + FINDER; c++) {
        if (r < 0 || c < 0 || r >= n || c >= n) continue
        fixed[r][c] = true
        const y = r - r0
        const x = c - c0
        const inside = y >= 0 && x >= 0 && y < FINDER && x < FINDER
        const ring = y === 0 || x === 0 || y === FINDER - 1 || x === FINDER - 1
        const core = y >= 2 && y <= 4 && x >= 2 && x <= 4
        dark[r][c] = inside && (ring || core)
      }
    }
  }

  // Timing patterns between the finders, and the fixed dark module.
  for (let i = FINDER + 1; i < n - FINDER - 1; i++) {
    fixed[6][i] = fixed[i][6] = true
    dark[6][i] = dark[i][6] = i % 2 === 0
  }
  fixed[n - FINDER - 1][8] = true
  dark[n - FINDER - 1][8] = true

  const next = mulberry32(hashSeed(seed))
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!fixed[r][c]) dark[r][c] = next() < 0.5
    }
  }
  return dark
}

/** One SVG path for all dark modules, in module units. */
export function gatePassPath(seed: string): string {
  const grid = gatePassModules(seed)
  let d = ''
  grid.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) d += `M${x} ${y}h1v1h-1z`
    }),
  )
  return d
}
