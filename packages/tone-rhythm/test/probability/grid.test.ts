import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'

import {
  DRUM_PATTERNS,
  getProbability,
  gridFromPattern,
  interpolateGrids,
  shouldTrigger,
  shouldTriggerStep,
} from '../../src/probability/index.js'

describe('shouldTrigger', () => {
  it('always triggers for probability 1.0', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      expect(shouldTrigger(1.0, rng)).toBe(true)
    }
  })

  it('never triggers for probability 0.0', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      expect(shouldTrigger(0.0, rng)).toBe(false)
    }
  })

  it('handles negative probability as 0', () => {
    const rng = new Rng('test')
    expect(shouldTrigger(-0.5, rng)).toBe(false)
  })

  it('handles probability > 1 as 1', () => {
    const rng = new Rng('test')
    expect(shouldTrigger(1.5, rng)).toBe(true)
  })

  it('produces consistent results with same seed', () => {
    const rng1 = new Rng('same-seed')
    const rng2 = new Rng('same-seed')

    const results1: boolean[] = []
    const results2: boolean[] = []

    for (let i = 0; i < 20; i++) {
      results1.push(shouldTrigger(0.5, rng1))
      results2.push(shouldTrigger(0.5, rng2))
    }

    expect(results1).toEqual(results2)
  })

  it('produces different results with different seeds', () => {
    const rng1 = new Rng('seed-1')
    const rng2 = new Rng('seed-2')

    const results1: boolean[] = []
    const results2: boolean[] = []

    for (let i = 0; i < 100; i++) {
      results1.push(shouldTrigger(0.5, rng1))
      results2.push(shouldTrigger(0.5, rng2))
    }

    // Statistically very unlikely to be identical
    expect(results1).not.toEqual(results2)
  })
})

describe('shouldTriggerStep', () => {
  it('uses grid probability scaled by intensity', () => {
    const rng = new Rng('test')
    const grid = [1.0, 0.5, 0.0]

    // Step 0 with intensity 1.0 -> probability 1.0
    expect(shouldTriggerStep(grid, 0, 1.0, rng)).toBe(true)

    // Step 2 with any intensity -> probability 0.0
    expect(shouldTriggerStep(grid, 2, 1.0, rng)).toBe(false)
  })

  it('scales probability by intensity', () => {
    const rng = new Rng('test')
    const grid = [1.0]

    // Intensity 0 means no triggers
    expect(shouldTriggerStep(grid, 0, 0.0, rng)).toBe(false)
  })

  it('clamps intensity to 0-1', () => {
    const rng = new Rng('test')
    const grid = [1.0]

    // Negative intensity treated as 0
    expect(shouldTriggerStep(grid, 0, -0.5, rng)).toBe(false)

    // Intensity > 1 treated as 1
    expect(shouldTriggerStep(grid, 0, 1.5, rng)).toBe(true)
  })
})

describe('getProbability', () => {
  it('returns the value at the step index', () => {
    const grid = [0.1, 0.5, 0.9]
    expect(getProbability(grid, 0)).toBe(0.1)
    expect(getProbability(grid, 1)).toBe(0.5)
    expect(getProbability(grid, 2)).toBe(0.9)
  })

  it('wraps around for out of bounds indices', () => {
    const grid = [0.1, 0.5, 0.9]
    expect(getProbability(grid, 3)).toBe(0.1)
    expect(getProbability(grid, 4)).toBe(0.5)
    expect(getProbability(grid, 6)).toBe(0.1)
  })

  it('handles negative indices', () => {
    const grid = [0.1, 0.5, 0.9]
    expect(getProbability(grid, -1)).toBe(0.9)
    expect(getProbability(grid, -2)).toBe(0.5)
    expect(getProbability(grid, -3)).toBe(0.1)
  })

  it('returns 0 for empty grid', () => {
    expect(getProbability([], 0)).toBe(0)
  })
})

describe('gridFromPattern', () => {
  it('converts x to 1.0 and . to 0.0', () => {
    expect(gridFromPattern('x...')).toEqual([1, 0, 0, 0])
  })

  it('handles uppercase X', () => {
    expect(gridFromPattern('X...')).toEqual([1, 0, 0, 0])
  })

  it('handles numbers as decimals', () => {
    expect(gridFromPattern('x5..')).toEqual([1, 0.5, 0, 0])
  })

  it('handles all digits 0-9', () => {
    expect(gridFromPattern('0123456789')).toEqual([
      0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9,
    ])
  })

  it('treats unknown characters as 0', () => {
    expect(gridFromPattern('x?!a')).toEqual([1, 0, 0, 0])
  })

  it('creates 16-step patterns', () => {
    const grid = gridFromPattern('x...x...x...x...')
    expect(grid.length).toBe(16)
    expect(grid[0]).toBe(1)
    expect(grid[4]).toBe(1)
    expect(grid[8]).toBe(1)
    expect(grid[12]).toBe(1)
  })
})

describe('interpolateGrids', () => {
  it('returns gridA when blend is 0', () => {
    const a = [1, 0, 0.5, 0]
    const b = [0, 1, 0.5, 1]
    expect(interpolateGrids(a, b, 0)).toEqual(a)
  })

  it('returns gridB when blend is 1', () => {
    const a = [1, 0, 0.5, 0]
    const b = [0, 1, 0.5, 1]
    expect(interpolateGrids(a, b, 1)).toEqual(b)
  })

  it('blends values at 0.5', () => {
    const a = [1, 0]
    const b = [0, 1]
    expect(interpolateGrids(a, b, 0.5)).toEqual([0.5, 0.5])
  })

  it('handles grids of different lengths', () => {
    const a = [1, 0]
    const b = [0, 1, 0.5, 0.5]

    // Uses longer grid length (4)
    // a wraps: [1, 0, 1, 0]
    // b: [0, 1, 0.5, 0.5]
    expect(interpolateGrids(a, b, 0.5)).toEqual([0.5, 0.5, 0.75, 0.25])
  })

  it('clamps blend to 0-1', () => {
    const a = [1]
    const b = [0]
    expect(interpolateGrids(a, b, -0.5)).toEqual([1])
    expect(interpolateGrids(a, b, 1.5)).toEqual([0])
  })
})

describe('DRUM_PATTERNS', () => {
  it('has fourOnFloor with kicks on 0, 4, 8, 12', () => {
    const pattern = DRUM_PATTERNS.fourOnFloor
    expect(pattern.length).toBe(16)
    expect(pattern[0]).toBe(1)
    expect(pattern[4]).toBe(1)
    expect(pattern[8]).toBe(1)
    expect(pattern[12]).toBe(1)
    expect(pattern[1]).toBe(0)
  })

  it('has backbeat with snares on 4 and 12', () => {
    const pattern = DRUM_PATTERNS.backbeat
    expect(pattern.length).toBe(16)
    expect(pattern[4]).toBe(1)
    expect(pattern[12]).toBe(1)
    expect(pattern[0]).toBe(0)
  })

  it('has eighthHat with hits on even steps', () => {
    const pattern = DRUM_PATTERNS.eighthHat
    expect(pattern.length).toBe(16)
    expect(pattern[0]).toBe(1)
    expect(pattern[2]).toBe(1)
    expect(pattern[1]).toBe(0)
  })

  it('has sixteenthHat with all hits', () => {
    const pattern = DRUM_PATTERNS.sixteenthHat
    expect(pattern.length).toBe(16)
    expect(pattern.every((p) => p === 1)).toBe(true)
  })

  it('has offbeatHat with hits on odd steps', () => {
    const pattern = DRUM_PATTERNS.offbeatHat
    expect(pattern.length).toBe(16)
    expect(pattern[0]).toBe(0)
    expect(pattern[1]).toBe(1)
    expect(pattern[2]).toBe(0)
    expect(pattern[3]).toBe(1)
  })
})
