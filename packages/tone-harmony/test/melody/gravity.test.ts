import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  adjustGravityForPhrase,
  applyPitchGravity,
  computeCenterPitch,
  computeDirectionalGravity,
  computeGravityBias,
  computeTessitura,
  filterByGravityRange,
  selectByGravity,
  sortByGravity,
} from '../../src/melody'

describe('melody/gravity', () => {
  describe('computeGravityBias', () => {
    it('returns 1 when at center', () => {
      expect(computeGravityBias(60, 60)).toBe(1)
    })

    it('returns value < 1 when away from center', () => {
      const bias = computeGravityBias(72, 60) // 12 semitones away
      expect(bias).toBeLessThan(1)
      expect(bias).toBeGreaterThan(0)
    })

    it('decays exponentially with distance', () => {
      const close = computeGravityBias(61, 60) // 1 semitone
      const far = computeGravityBias(72, 60) // 12 semitones
      expect(close).toBeGreaterThan(far)
    })

    it('stronger lambda means faster decay', () => {
      const weakLambda = computeGravityBias(65, 60, 0.01)
      const strongLambda = computeGravityBias(65, 60, 0.1)
      expect(weakLambda).toBeGreaterThan(strongLambda)
    })

    it('treats positive and negative distance equally', () => {
      const above = computeGravityBias(65, 60)
      const below = computeGravityBias(55, 60)
      expect(above).toBe(below)
    })
  })

  describe('sortByGravity', () => {
    it('sorts candidates with closest to center first', () => {
      const candidates = [48, 60, 72, 55, 65]
      const center = 60
      const sorted = sortByGravity(candidates, center)

      expect(sorted[0]).toBe(60) // At center
      expect(sorted.indexOf(55)).toBeLessThan(sorted.indexOf(48))
      expect(sorted.indexOf(65)).toBeLessThan(sorted.indexOf(72))
    })

    it('does not mutate original array', () => {
      const candidates = [72, 60, 48]
      const original = [...candidates]
      sortByGravity(candidates, 60)
      expect(candidates).toEqual(original)
    })

    it('handles empty array', () => {
      expect(sortByGravity([], 60)).toEqual([])
    })
  })

  describe('applyPitchGravity', () => {
    it('returns weights for each candidate', () => {
      const candidates = [60, 65, 72]
      const weights = applyPitchGravity(candidates, 60)

      expect(weights).toHaveLength(3)
      expect(weights[0]).toBe(1) // At center
      expect(weights[1]).toBeLessThan(weights[0] as number)
      expect(weights[2]).toBeLessThan(weights[1] as number)
    })

    it('handles empty array', () => {
      expect(applyPitchGravity([], 60)).toEqual([])
    })
  })

  describe('selectByGravity', () => {
    it('returns center when candidates is empty', () => {
      const rng = new Rng('empty-seed')
      expect(selectByGravity([], 60, 0.01, rng)).toBe(60)
    })

    it('selects from candidates based on weighted probability', () => {
      const candidates = [60, 65, 72]
      const rng = new Rng('select-seed')
      const selected = selectByGravity(candidates, 60, 0.01, rng)
      expect(candidates).toContain(selected)
    })

    it('generates deterministic results with same seed', () => {
      const candidates = [60, 65, 72]
      const rng1 = new Rng('deterministic-gravity')
      const rng2 = new Rng('deterministic-gravity')
      const selected1 = selectByGravity(candidates, 60, 0.01, rng1)
      const selected2 = selectByGravity(candidates, 60, 0.01, rng2)
      expect(selected1).toBe(selected2)
    })

    it('biases toward center', () => {
      const candidates = [60, 72] // 60 is at center, 72 is far
      const rng = new Rng('bias-test-seed')

      // Run multiple trials
      const results: number[] = []
      for (let i = 0; i < 100; i++) {
        results.push(selectByGravity(candidates, 60, 0.1, rng))
      }

      // Center note should be selected more often
      const centerCount = results.filter((r) => r === 60).length
      expect(centerCount).toBeGreaterThan(50) // More than half
    })

    it('handles extremely high lambda (near-zero weights)', () => {
      const candidates = [60, 72]
      const rng = new Rng('high-lambda-seed')
      // With lambda=1000, weights will be near zero for anything not at center
      const selected = selectByGravity(candidates, 60, 1000, rng)
      expect(candidates).toContain(selected)
    })
  })

  describe('computeCenterPitch', () => {
    it('computes C4 as MIDI 60', () => {
      expect(computeCenterPitch(0, 4)).toBe(60) // C4
    })

    it('computes A4 as MIDI 69', () => {
      expect(computeCenterPitch(9, 4)).toBe(69) // A4
    })

    it('handles different octaves', () => {
      expect(computeCenterPitch(0, 3)).toBe(48) // C3
      expect(computeCenterPitch(0, 5)).toBe(72) // C5
    })

    it('defaults to octave 4', () => {
      expect(computeCenterPitch(0)).toBe(60)
    })
  })

  describe('adjustGravityForPhrase', () => {
    it('returns base lambda at phrase start (0)', () => {
      const adjusted = adjustGravityForPhrase(0.01, 0)
      expect(adjusted).toBe(0.01)
    })

    it('returns max multiplied lambda at phrase end (1)', () => {
      const adjusted = adjustGravityForPhrase(0.01, 1, 3)
      expect(adjusted).toBe(0.03) // 0.01 * 3
    })

    it('returns intermediate value at middle', () => {
      const adjusted = adjustGravityForPhrase(0.01, 0.5, 3)
      expect(adjusted).toBe(0.02) // 0.01 * 2
    })

    it('uses default maxMultiplier of 3', () => {
      const adjusted = adjustGravityForPhrase(0.01, 1)
      expect(adjusted).toBe(0.03)
    })
  })

  describe('computeDirectionalGravity', () => {
    it('shifts center up when direction is 1', () => {
      const adjusted = computeDirectionalGravity(60, 1, 0.5)
      expect(adjusted).toBe(66) // 60 + 0.5 * 12
    })

    it('shifts center down when direction is -1', () => {
      const adjusted = computeDirectionalGravity(60, -1, 0.5)
      expect(adjusted).toBe(54) // 60 - 0.5 * 12
    })

    it('uses default strength of 0.3', () => {
      const adjusted = computeDirectionalGravity(60, 1)
      expect(adjusted).toBeCloseTo(63.6) // 60 + 0.3 * 12
    })
  })

  describe('filterByGravityRange', () => {
    it('filters candidates within maxDistance', () => {
      const candidates = [36, 48, 60, 72, 84]
      const filtered = filterByGravityRange(candidates, 60, 12)

      expect(filtered).toContain(48)
      expect(filtered).toContain(60)
      expect(filtered).toContain(72)
      expect(filtered).not.toContain(36)
      expect(filtered).not.toContain(84)
    })

    it('includes notes exactly at maxDistance', () => {
      const candidates = [48, 60, 72]
      const filtered = filterByGravityRange(candidates, 60, 12)
      expect(filtered).toContain(48) // Exactly 12 away
      expect(filtered).toContain(72) // Exactly 12 away
    })

    it('uses default maxDistance of 24', () => {
      const candidates = [36, 60, 84, 96]
      const filtered = filterByGravityRange(candidates, 60)

      expect(filtered).toContain(36) // 24 away
      expect(filtered).toContain(84) // 24 away
      expect(filtered).not.toContain(96) // 36 away
    })

    it('handles empty array', () => {
      expect(filterByGravityRange([], 60)).toEqual([])
    })
  })

  describe('computeTessitura', () => {
    it('computes floor and ceiling around center', () => {
      const tessitura = computeTessitura(60, 24)
      expect(tessitura.floor).toBe(48)
      expect(tessitura.ceiling).toBe(72)
    })

    it('uses default range of 24', () => {
      const tessitura = computeTessitura(60)
      expect(tessitura.floor).toBe(48)
      expect(tessitura.ceiling).toBe(72)
    })

    it('clamps floor to 0', () => {
      const tessitura = computeTessitura(10, 30)
      expect(tessitura.floor).toBe(0)
      expect(tessitura.ceiling).toBe(25)
    })

    it('clamps ceiling to 127', () => {
      const tessitura = computeTessitura(120, 30)
      expect(tessitura.floor).toBe(105)
      expect(tessitura.ceiling).toBe(127)
    })
  })
})
