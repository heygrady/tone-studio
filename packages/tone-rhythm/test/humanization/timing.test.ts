import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import { getTimingOffset } from '../../src/humanization/timing.js'

describe('getTimingOffset', () => {
  it('returns smaller offset for downbeats', () => {
    const rng1 = new Rng('test')
    const rng2 = new Rng('test')

    // Collect absolute offsets
    let downbeatTotal = 0
    let offbeatTotal = 0

    for (let i = 0; i < 1000; i++) {
      downbeatTotal += Math.abs(getTimingOffset(0, rng1))
      offbeatTotal += Math.abs(getTimingOffset(2, rng2))
    }

    // Downbeats should have smaller average offset
    expect(downbeatTotal).toBeLessThan(offbeatTotal)
  })

  it('treats step 8 as a downbeat', () => {
    const rng1 = new Rng('test')
    const rng2 = new Rng('test')

    let step0Total = 0
    let step8Total = 0

    for (let i = 0; i < 1000; i++) {
      step0Total += Math.abs(getTimingOffset(0, rng1))
      step8Total += Math.abs(getTimingOffset(8, rng2))
    }

    // Both should have similar (smaller) offsets
    const ratio = step0Total / step8Total
    expect(ratio).toBeGreaterThan(0.8)
    expect(ratio).toBeLessThan(1.2)
  })

  it('respects maxOffset parameter', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      const offset = getTimingOffset(1, rng, 0.01)
      expect(Math.abs(offset)).toBeLessThanOrEqual(0.01)
    }
  })

  it('returns offset centered around 0', () => {
    const rng = new Rng('test')
    let total = 0
    for (let i = 0; i < 1000; i++) {
      total += getTimingOffset(1, rng)
    }
    // Average should be close to 0
    expect(Math.abs(total / 1000)).toBeLessThan(0.002)
  })

  it('returns 0 when maxOffset is 0', () => {
    const rng = new Rng('test')
    expect(getTimingOffset(1, rng, 0)).toBe(0)
    expect(getTimingOffset(5, rng, 0)).toBe(0)
  })

  it('returns 0 when maxOffset is negative', () => {
    const rng = new Rng('test')
    expect(getTimingOffset(1, rng, -0.01)).toBe(0)
  })

  it('handles wrapping for steps > 15', () => {
    const rng1 = new Rng('test')
    const rng2 = new Rng('test')

    // Step 16 wraps to 0 (downbeat)
    // Step 17 wraps to 1 (offbeat)
    let step16Total = 0
    let step17Total = 0

    for (let i = 0; i < 100; i++) {
      step16Total += Math.abs(getTimingOffset(16, rng1))
      step17Total += Math.abs(getTimingOffset(17, rng2))
    }

    // Step 16 (wraps to 0) should have smaller offset than step 17 (wraps to 1)
    expect(step16Total).toBeLessThan(step17Total)
  })

  it('is reproducible with seeded RNG', () => {
    const results1: number[] = []
    const results2: number[] = []

    const rng1 = new Rng('seed')
    const rng2 = new Rng('seed')

    for (let i = 0; i < 50; i++) {
      results1.push(getTimingOffset(i % 16, rng1))
      results2.push(getTimingOffset(i % 16, rng2))
    }

    expect(results1).toEqual(results2)
  })
})
