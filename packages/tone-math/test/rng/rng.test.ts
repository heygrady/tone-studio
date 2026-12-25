import { describe, expect, it } from 'vite-plus/test'
import { Rng } from '../../src/rng/rng.js'

describe('Rng', () => {
  describe('constructor', () => {
    it('accepts string seed', () => {
      const rng = new Rng('test-seed')
      expect(rng.seed).toBe('test-seed')
    })

    it('accepts numeric seed', () => {
      const rng = new Rng(12345)
      expect(rng.seed).toBe('12345')
    })

    it('generates random seed when none provided', () => {
      const rng = new Rng()
      expect(rng.seed).toBeDefined()
      expect(rng.seed.length).toBeGreaterThan(0)
    })
  })

  describe('next', () => {
    it('produces deterministic sequence from same seed', () => {
      const rng1 = new Rng('test-seed')
      const rng2 = new Rng('test-seed')

      const seq1 = [rng1.next(), rng1.next(), rng1.next()]
      const seq2 = [rng2.next(), rng2.next(), rng2.next()]

      expect(seq1).toEqual(seq2)
    })

    it('produces different sequences for different seeds', () => {
      const rng1 = new Rng('seed-a')
      const rng2 = new Rng('seed-b')

      expect(rng1.next()).not.toBe(rng2.next())
    })

    it('returns values in [0, 1) range', () => {
      const rng = new Rng('range-test')
      for (let i = 0; i < 1000; i++) {
        const val = rng.next()
        expect(val).toBeGreaterThanOrEqual(0)
        expect(val).toBeLessThan(1)
      }
    })
  })

  describe('range', () => {
    it('returns integer in inclusive range', () => {
      const rng = new Rng('range-test')
      for (let i = 0; i < 100; i++) {
        const val = rng.range(5, 10)
        expect(val).toBeGreaterThanOrEqual(5)
        expect(val).toBeLessThanOrEqual(10)
        expect(Number.isInteger(val)).toBe(true)
      }
    })

    it('handles single-value range', () => {
      const rng = new Rng('single')
      expect(rng.range(5, 5)).toBe(5)
    })
  })

  describe('rangeFloat', () => {
    it('returns float in range', () => {
      const rng = new Rng('float-test')
      for (let i = 0; i < 100; i++) {
        const val = rng.rangeFloat(0.5, 1.5)
        expect(val).toBeGreaterThanOrEqual(0.5)
        expect(val).toBeLessThanOrEqual(1.5)
      }
    })
  })

  describe('pick', () => {
    it('returns element from array', () => {
      const rng = new Rng('pick-test')
      const items = ['a', 'b', 'c']
      for (let i = 0; i < 50; i++) {
        expect(items).toContain(rng.pick(items))
      }
    })

    it('throws on empty array', () => {
      const rng = new Rng('empty')
      expect(() => rng.pick([])).toThrow('Cannot pick from empty array')
    })
  })

  describe('pickWeighted', () => {
    it('respects weights', () => {
      const rng = new Rng('weighted-test')
      const items = ['rare', 'common']
      const weights = [0.1, 0.9]

      let rareCount = 0
      for (let i = 0; i < 1000; i++) {
        if (rng.pickWeighted(items, weights) === 'rare') rareCount++
      }

      // Should be roughly 10% (with tolerance)
      expect(rareCount).toBeGreaterThan(50)
      expect(rareCount).toBeLessThan(200)
    })

    it('throws on length mismatch', () => {
      const rng = new Rng('mismatch')
      expect(() => rng.pickWeighted(['a', 'b'], [1])).toThrow(
        'must have same length'
      )
    })

    it('throws on empty array', () => {
      const rng = new Rng('empty')
      expect(() => rng.pickWeighted([], [])).toThrow(
        'Cannot pick from empty array'
      )
    })
  })

  describe('variant', () => {
    it('returns values in [-1, 1] range', () => {
      const rng = new Rng('variant-test')
      for (let i = 0; i < 100; i++) {
        const val = rng.variant()
        expect(val).toBeGreaterThanOrEqual(-1)
        expect(val).toBeLessThanOrEqual(1)
      }
    })
  })

  describe('variantBiased', () => {
    it('returns values in [-1, 1] range', () => {
      const rng = new Rng('biased-test')
      for (let i = 0; i < 100; i++) {
        const val = rng.variantBiased()
        expect(val).toBeGreaterThanOrEqual(-1)
        expect(val).toBeLessThanOrEqual(1)
      }
    })

    it('clusters around 0', () => {
      const rng = new Rng('cluster-test')
      let nearZero = 0
      for (let i = 0; i < 1000; i++) {
        if (Math.abs(rng.variantBiased()) < 0.5) nearZero++
      }
      // Should have more values near 0 than edges
      expect(nearZero).toBeGreaterThan(500)
    })
  })

  describe('shuffle', () => {
    it('preserves array elements', () => {
      const rng = new Rng('shuffle-test')
      const arr = [1, 2, 3, 4, 5]
      const shuffled = rng.shuffle([...arr])
      expect(shuffled.toSorted((a, b) => a - b)).toEqual(arr)
    })

    it('modifies array in place', () => {
      const rng = new Rng('inplace-test')
      const arr = [1, 2, 3, 4, 5]
      const result = rng.shuffle(arr)
      expect(result).toBe(arr)
    })
  })

  describe('chance', () => {
    it('respects probability', () => {
      const rng = new Rng('chance-test')
      let trueCount = 0
      for (let i = 0; i < 1000; i++) {
        if (rng.chance(0.3)) trueCount++
      }
      // Should be roughly 30% (with tolerance)
      expect(trueCount).toBeGreaterThan(200)
      expect(trueCount).toBeLessThan(400)
    })

    it('returns false for 0 probability', () => {
      const rng = new Rng('zero')
      for (let i = 0; i < 100; i++) {
        expect(rng.chance(0)).toBe(false)
      }
    })

    it('returns true for 1 probability', () => {
      const rng = new Rng('one')
      for (let i = 0; i < 100; i++) {
        expect(rng.chance(1)).toBe(true)
      }
    })
  })
})
