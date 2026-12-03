import { describe, expect, it } from 'vitest'
import { QR_SIZE, gatePassModules, gatePassPath } from '@/components/features/verify/qr'

describe('gate-pass QR pattern', () => {
  it('is a 21×21 grid', () => {
    const g = gatePassModules('w-rehana')
    expect(g).toHaveLength(QR_SIZE)
    for (const row of g) expect(row).toHaveLength(QR_SIZE)
  })

  it('draws the same pattern for the same worker and a different one for another', () => {
    expect(gatePassPath('w-rehana')).toBe(gatePassPath('w-rehana'))
    expect(gatePassPath('w-rehana')).not.toBe(gatePassPath('w-shamima'))
  })

  it('has the three finder squares with light separators', () => {
    const g = gatePassModules('w-rehana')
    const n = QR_SIZE
    for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
      // dark outer ring, light inner ring, dark 3×3 core
      expect(g[r0][c0]).toBe(true)
      expect(g[r0 + 6][c0 + 6]).toBe(true)
      expect(g[r0 + 1][c0 + 1]).toBe(false)
      expect(g[r0 + 3][c0 + 3]).toBe(true)
    }
    expect(g[7][7]).toBe(false)
    expect(g[7][n - 8]).toBe(false)
    expect(g[n - 8][7]).toBe(false)
  })

  it('fills the data area with a mix of dark and light modules', () => {
    const cells = gatePassModules('w-rehana').flat()
    const share = cells.filter(Boolean).length / cells.length
    expect(share).toBeGreaterThan(0.3)
    expect(share).toBeLessThan(0.7)
  })
})
