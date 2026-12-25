import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import { maybeOmit } from '../../src/humanization/omission.js'

describe('maybeOmit', () => {
  it('never omits when probability is 0', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      expect(maybeOmit(rng, 0)).toBe(false)
    }
  })

  it('always omits when probability is 1', () => {
    const rng = new Rng('test')
    for (let i = 0; i < 100; i++) {
      expect(maybeOmit(rng, 1)).toBe(true)
    }
  })

  it('reduces omission on strong beats', () => {
    // Run many trials and compare
    const rng1 = new Rng('test')
    const rng2 = new Rng('test')

    let weakOmits = 0
    let strongOmits = 0

    for (let i = 0; i < 1000; i++) {
      if (maybeOmit(rng1, 0.5, false)) weakOmits++
      if (maybeOmit(rng2, 0.5, true)) strongOmits++
    }

    // Strong beats should be omitted less often
    expect(strongOmits).toBeLessThan(weakOmits)
  })

  it('handles undefined isStrongBeat as false', () => {
    const rng1 = new Rng('test')
    const rng2 = new Rng('test')

    let undefinedOmits = 0
    let falseOmits = 0

    for (let i = 0; i < 1000; i++) {
      if (maybeOmit(rng1, 0.5, undefined)) undefinedOmits++
      if (maybeOmit(rng2, 0.5, false)) falseOmits++
    }

    // Should be very similar (same RNG seed, same effective probability)
    expect(undefinedOmits).toBe(falseOmits)
  })

  it('is reproducible with seeded RNG', () => {
    const results1: boolean[] = []
    const results2: boolean[] = []

    const rng1 = new Rng('seed')
    const rng2 = new Rng('seed')

    for (let i = 0; i < 100; i++) {
      results1.push(maybeOmit(rng1, 0.5))
      results2.push(maybeOmit(rng2, 0.5))
    }

    expect(results1).toEqual(results2)
  })
})
