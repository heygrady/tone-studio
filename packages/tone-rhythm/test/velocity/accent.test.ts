import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  accentPattern,
  crescendo,
  decrescendo,
  getChordBoundaryAccent,
  getVelocityFromGrid,
  humanizeVelocity,
} from '../../src/velocity/accent.js'

describe('getChordBoundaryAccent', () => {
  it('returns accent on step 0 when new chord', () => {
    expect(getChordBoundaryAccent(0, true)).toBe(0.1)
  })

  it('returns 0 on step 0 when not new chord', () => {
    expect(getChordBoundaryAccent(0, false)).toBe(0)
  })

  it('returns 0 on other steps even when new chord', () => {
    expect(getChordBoundaryAccent(4, true)).toBe(0)
    expect(getChordBoundaryAccent(8, true)).toBe(0)
  })

  it('uses custom accent amount', () => {
    expect(getChordBoundaryAccent(0, true, 0.2)).toBe(0.2)
  })

  it('uses custom accent amount of 0', () => {
    expect(getChordBoundaryAccent(0, true, 0)).toBe(0)
  })
})

describe('humanizeVelocity', () => {
  it('adds beat emphasis to downbeats', () => {
    const rng = new Rng('test')
    const downbeat = humanizeVelocity(0.8, 0, 0, rng)
    const rng2 = new Rng('test')
    const offbeat = humanizeVelocity(0.8, 1, 0, rng2)
    expect(downbeat).toBeGreaterThan(offbeat)
  })

  it('adds random variation when amount > 0', () => {
    const rng1 = new Rng('seed-a')
    const rng2 = new Rng('seed-b')
    const results1: number[] = []
    const results2: number[] = []
    // Collect multiple samples with different seeds
    for (let i = 0; i < 10; i++) {
      results1.push(humanizeVelocity(0.5, 1, 0.2, rng1))
      results2.push(humanizeVelocity(0.5, 1, 0.2, rng2))
    }
    // Different seeds produce different sequences
    const allEqual = results1.every((v, i) => v === results2[i])
    expect(allEqual).toBe(false)
  })

  it('clamps to valid range', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      const v = humanizeVelocity(0.9, 0, 0.3, rng)
      expect(v).toBeGreaterThanOrEqual(0.1)
      expect(v).toBeLessThanOrEqual(1)
    }
  })

  it('is reproducible with same seed', () => {
    const rng1 = new Rng('reproduce')
    const rng2 = new Rng('reproduce')
    const v1 = humanizeVelocity(0.7, 5, 0.2, rng1)
    const v2 = humanizeVelocity(0.7, 5, 0.2, rng2)
    expect(v1).toBe(v2)
  })

  it('emphasizes all downbeats (0, 4, 8, 12)', () => {
    const downbeats = [0, 4, 8, 12]
    for (const step of downbeats) {
      const v = humanizeVelocity(0.5, step, 0, new Rng('test'))
      expect(v).toBeCloseTo(0.6) // 0.5 base + 0.1 emphasis
    }
  })
})

describe('accentPattern', () => {
  it('returns value from default pattern at step', () => {
    expect(accentPattern(0)).toBe(1)
    expect(accentPattern(1)).toBe(0.7)
  })

  it('uses custom pattern', () => {
    const pattern = [0.5, 0.5, 0.5, 0.5]
    expect(accentPattern(0, pattern)).toBe(0.5)
  })

  it('wraps for steps beyond pattern length', () => {
    expect(accentPattern(4)).toBe(accentPattern(0))
    expect(accentPattern(5)).toBe(accentPattern(1))
  })

  it('handles negative steps by wrapping', () => {
    expect(accentPattern(-1)).toBe(accentPattern(3))
  })

  it('returns 1 for empty pattern', () => {
    expect(accentPattern(0, [])).toBe(1)
  })
})

describe('getVelocityFromGrid', () => {
  it('maps probability to velocity range', () => {
    const grid = [1, 0, 0.5, 0]
    expect(getVelocityFromGrid(grid, 0)).toBeCloseTo(1.0)
    expect(getVelocityFromGrid(grid, 1)).toBeCloseTo(0.4)
    expect(getVelocityFromGrid(grid, 2)).toBeCloseTo(0.7)
  })

  it('uses custom min/max', () => {
    const grid = [1, 0]
    expect(getVelocityFromGrid(grid, 0, 0.5, 0.9)).toBe(0.9)
    expect(getVelocityFromGrid(grid, 1, 0.5, 0.9)).toBe(0.5)
  })

  it('wraps for steps beyond grid length', () => {
    const grid = [1, 0]
    expect(getVelocityFromGrid(grid, 2)).toBeCloseTo(1.0)
    expect(getVelocityFromGrid(grid, 3)).toBeCloseTo(0.4)
  })

  it('handles negative steps by wrapping', () => {
    const grid = [1, 0, 0.5, 0.25]
    expect(getVelocityFromGrid(grid, -1)).toBe(getVelocityFromGrid(grid, 3))
  })

  it('returns minVelocity for empty grid', () => {
    expect(getVelocityFromGrid([], 0)).toBe(0.4)
    expect(getVelocityFromGrid([], 0, 0.2, 0.8)).toBe(0.2)
  })
})

describe('crescendo', () => {
  it('starts at startVelocity', () => {
    expect(crescendo(0, 8, 0.3, 1.0)).toBe(0.3)
  })

  it('ends at endVelocity', () => {
    expect(crescendo(8, 8, 0.3, 1.0)).toBe(1.0)
  })

  it('increases linearly', () => {
    const mid = crescendo(4, 8, 0.0, 1.0)
    expect(mid).toBeCloseTo(0.5)
  })

  it('clamps at endVelocity for steps beyond total', () => {
    expect(crescendo(16, 8, 0.3, 1.0)).toBe(1.0)
  })

  it('uses default velocities', () => {
    expect(crescendo(0, 10)).toBe(0.4)
    expect(crescendo(10, 10)).toBe(1.0)
  })

  it('handles zero totalSteps', () => {
    expect(crescendo(0, 0, 0.3, 1.0)).toBe(1.0)
  })

  it('handles negative steps by clamping', () => {
    expect(crescendo(-5, 8, 0.3, 1.0)).toBe(0.3)
  })
})

describe('decrescendo', () => {
  it('starts at startVelocity and decreases', () => {
    expect(decrescendo(0, 8, 1.0, 0.3)).toBe(1.0)
    expect(decrescendo(8, 8, 1.0, 0.3)).toBeCloseTo(0.3)
  })

  it('decreases linearly', () => {
    const mid = decrescendo(4, 8, 1.0, 0.0)
    expect(mid).toBeCloseTo(0.5)
  })

  it('uses default velocities', () => {
    expect(decrescendo(0, 10)).toBe(1.0)
    expect(decrescendo(10, 10)).toBeCloseTo(0.4)
  })

  it('handles steps beyond total', () => {
    expect(decrescendo(16, 8, 1.0, 0.3)).toBeCloseTo(0.3)
  })

  it('handles zero totalSteps', () => {
    expect(decrescendo(0, 0, 1.0, 0.3)).toBeCloseTo(0.3)
  })
})
