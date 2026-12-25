import { describe, expect, it } from 'vite-plus/test'
import {
  buildChordAlignedQuartal,
  buildClusterVoicing,
  buildQuartalVoicing,
  constrainToRange,
  spreadVoicing,
} from '../../../src/chords'

describe('chords/voicings/complex', () => {
  describe('buildQuartalVoicing', () => {
    it('builds stacked 4ths', () => {
      const result = buildQuartalVoicing(60, 4)
      expect(result).toEqual([60, 65, 70, 75])
    })

    it('builds 3-voice quartal', () => {
      const result = buildQuartalVoicing(60, 3)
      expect(result).toEqual([60, 65, 70])
    })

    it('builds 2-voice quartal', () => {
      const result = buildQuartalVoicing(60, 2)
      expect(result).toEqual([60, 65])
    })

    it('uses default 4 voices', () => {
      const result = buildQuartalVoicing(60)
      expect(result).toHaveLength(4)
    })

    it('works from different root', () => {
      // G quartal: G, C, F, Bb
      const result = buildQuartalVoicing(67, 4)
      expect(result).toEqual([67, 72, 77, 82])
    })
  })

  describe('buildClusterVoicing', () => {
    it('builds cluster around center', () => {
      const result = buildClusterVoicing(72, 4)
      expect(result).toEqual([70, 71, 72, 73, 74])
    })

    it('builds narrow cluster', () => {
      const result = buildClusterVoicing(60, 2)
      expect(result).toEqual([59, 60, 61])
    })

    it('builds wider cluster', () => {
      const result = buildClusterVoicing(60, 6)
      expect(result).toEqual([57, 58, 59, 60, 61, 62, 63])
    })

    it('uses default width of 4', () => {
      const result = buildClusterVoicing(60)
      expect(result).toHaveLength(5) // -2, -1, 0, 1, 2
    })
  })

  describe('buildChordAlignedQuartal', () => {
    it('builds quartal from 5th at low tension', () => {
      // C major: [60, 64, 67], low tension -> start from 5th (67)
      const result = buildChordAlignedQuartal([60, 64, 67], 3, 0.1)
      expect(result[0]).toBe(67) // G
      expect(result).toEqual([67, 72, 77])
    })

    it('builds quartal from 3rd at medium tension', () => {
      // C major: [60, 64, 67], medium tension -> start from 3rd (64)
      const result = buildChordAlignedQuartal([60, 64, 67], 3, 0.5)
      expect(result[0]).toBe(64) // E
      expect(result).toEqual([64, 69, 74])
    })

    it('builds quartal from 7th at high tension', () => {
      // Cmaj7: [60, 64, 67, 71], high tension -> start from 7th (71)
      const result = buildChordAlignedQuartal([60, 64, 67, 71], 3, 0.8)
      expect(result[0]).toBe(71) // B
      expect(result).toEqual([71, 76, 81])
    })

    it('handles empty chord', () => {
      const result = buildChordAlignedQuartal([], 3, 0.5)
      expect(result).toEqual([60, 65, 70]) // Default to C
    })

    it('uses default 3 voices', () => {
      const result = buildChordAlignedQuartal([60, 64, 67])
      expect(result).toHaveLength(3)
    })
  })

  describe('spreadVoicing', () => {
    it('spreads close voicing', () => {
      const result = spreadVoicing([60, 64, 67])
      // Odd indices moved up: [60, 76, 67]
      expect(result).toEqual([60, 76, 67])
    })

    it('returns unchanged if already spread enough', () => {
      // Current spread is 24+, no change needed
      const result = spreadVoicing([60, 64, 67, 84], 24)
      expect(result).toEqual([60, 64, 67, 84])
    })

    it('handles single note', () => {
      expect(spreadVoicing([60])).toEqual([60])
    })

    it('handles empty voicing', () => {
      expect(spreadVoicing([])).toEqual([])
    })

    it('uses custom target spread', () => {
      // Current spread is 7 (60-67), target is 10, should spread
      const result = spreadVoicing([60, 64, 67], 10)
      expect(result).toEqual([60, 76, 67])
    })
  })

  describe('constrainToRange', () => {
    it('shifts notes into range', () => {
      const result = constrainToRange([48, 60, 72], 55, 75)
      expect(result.every((n) => n >= 55 && n <= 75)).toBe(true)
    })

    it('shifts low notes up', () => {
      const result = constrainToRange([36, 48], 48, 72)
      expect(result[0]).toBeGreaterThanOrEqual(48)
    })

    it('shifts high notes down', () => {
      const result = constrainToRange([84, 96], 48, 72)
      expect(result.every((n) => n <= 72)).toBe(true)
    })

    it('handles notes already in range', () => {
      const result = constrainToRange([60, 64, 67], 48, 84)
      expect(result).toEqual([60, 64, 67])
    })

    it('handles empty voicing', () => {
      expect(constrainToRange([], 48, 72)).toEqual([])
    })
  })
})
