import { describe, expect, it } from 'vite-plus/test'
import {
  filterByStability,
  getPitchClassStability,
  getSemiStablePitchClasses,
  getStablePitchClasses,
  getUnstablePitchClasses,
  isAppropriateForEnding,
  rankByStability,
} from '../../src/melody'

describe('melody/stability', () => {
  describe('getPitchClassStability', () => {
    it('returns correct stability for each pitch class', () => {
      expect(getPitchClassStability(0)).toBe('stable')
      expect(getPitchClassStability(2)).toBe('unstable')
      expect(getPitchClassStability(7)).toBe('stable')
      expect(getPitchClassStability(9)).toBe('semi-stable')
    })

    it('normalizes out-of-range pitch classes', () => {
      expect(getPitchClassStability(12)).toBe('stable') // Same as 0
      expect(getPitchClassStability(19)).toBe('stable') // Same as 7
      expect(getPitchClassStability(-1)).toBe('unstable') // Same as 11
    })
  })

  describe('isAppropriateForEnding', () => {
    describe('resolve target', () => {
      it('accepts stable pitch classes', () => {
        expect(isAppropriateForEnding(0, 'resolve')).toBe(true) // Root
        expect(isAppropriateForEnding(4, 'resolve')).toBe(true) // M3
        expect(isAppropriateForEnding(7, 'resolve')).toBe(true) // P5
      })

      it('rejects unstable and semi-stable', () => {
        expect(isAppropriateForEnding(2, 'resolve')).toBe(false) // M2
        expect(isAppropriateForEnding(5, 'resolve')).toBe(false) // P4
        expect(isAppropriateForEnding(8, 'resolve')).toBe(false) // m6
      })
    })

    describe('suspend target', () => {
      it('accepts unstable and semi-stable', () => {
        expect(isAppropriateForEnding(2, 'suspend')).toBe(true) // M2
        expect(isAppropriateForEnding(5, 'suspend')).toBe(true) // P4
        expect(isAppropriateForEnding(8, 'suspend')).toBe(true) // m6
        expect(isAppropriateForEnding(11, 'suspend')).toBe(true) // M7
      })

      it('rejects stable', () => {
        expect(isAppropriateForEnding(0, 'suspend')).toBe(false) // Root
        expect(isAppropriateForEnding(7, 'suspend')).toBe(false) // P5
      })
    })

    describe('any target', () => {
      it('accepts all pitch classes', () => {
        expect(isAppropriateForEnding(0, 'any')).toBe(true)
        expect(isAppropriateForEnding(5, 'any')).toBe(true)
        expect(isAppropriateForEnding(8, 'any')).toBe(true)
        expect(isAppropriateForEnding(11, 'any')).toBe(true)
      })
    })
  })

  describe('getStablePitchClasses', () => {
    it('returns correct pitch classes', () => {
      expect(getStablePitchClasses()).toEqual([0, 3, 4, 7])
    })
  })

  describe('getUnstablePitchClasses', () => {
    it('returns correct pitch classes', () => {
      expect(getUnstablePitchClasses()).toEqual([1, 2, 5, 6, 10, 11])
    })
  })

  describe('getSemiStablePitchClasses', () => {
    it('returns correct pitch classes', () => {
      expect(getSemiStablePitchClasses()).toEqual([8, 9])
    })
  })

  describe('filterByStability', () => {
    it('filters notes for resolve target in key of C', () => {
      // Key of C (pitch class 0)
      const notes = [60, 62, 64, 65, 67, 69, 71, 72] // C D E F G A B C
      const filtered = filterByStability(notes, 0, 'resolve')

      // Should include: C(60), E(64), G(67), C(72) - stable
      expect(filtered).toContain(60) // Root
      expect(filtered).toContain(64) // M3
      expect(filtered).toContain(67) // P5
      expect(filtered).toContain(72) // Root

      // Should exclude: D(62), F(65), A(69), B(71)
      expect(filtered).not.toContain(62) // M2
      expect(filtered).not.toContain(65) // P4
      expect(filtered).not.toContain(69) // M6 (semi-stable)
      expect(filtered).not.toContain(71) // M7
    })

    it('filters notes for suspend target', () => {
      const notes = [60, 62, 64, 65, 67, 69, 71]
      const filtered = filterByStability(notes, 0, 'suspend')

      // Should include unstable and semi-stable
      expect(filtered).toContain(62) // M2
      expect(filtered).toContain(65) // P4
      expect(filtered).toContain(69) // M6
      expect(filtered).toContain(71) // M7

      // Should exclude stable
      expect(filtered).not.toContain(60) // Root
      expect(filtered).not.toContain(64) // M3
      expect(filtered).not.toContain(67) // P5
    })

    it('handles non-C key', () => {
      // Key of A (pitch class 9)
      const notes = [69, 71, 72, 74, 76, 77, 79, 81] // A B C D E F G A
      const filtered = filterByStability(notes, 9, 'resolve')

      // Stable relative to A: A(root), C#(M3=+4), E(P5=+7), but we're in natural minor
      // Actually: A(69=0), C(72=+3=m3), E(76=+7=P5), A(81=0)
      expect(filtered).toContain(69) // A (root)
      expect(filtered).toContain(72) // C (m3)
      expect(filtered).toContain(76) // E (P5)
      expect(filtered).toContain(81) // A (root)
    })
  })

  describe('rankByStability', () => {
    it('sorts notes with stable first', () => {
      // Key of C
      const notes = [62, 60, 69, 67, 71] // D, C, A, G, B
      const ranked = rankByStability(notes, 0)

      // Expected order: stable (C=60, G=67), semi-stable (A=69), unstable (D=62, B=71)
      expect(ranked.indexOf(60)).toBeLessThan(ranked.indexOf(62))
      expect(ranked.indexOf(67)).toBeLessThan(ranked.indexOf(62))
      expect(ranked.indexOf(60)).toBeLessThan(ranked.indexOf(69))
      expect(ranked.indexOf(69)).toBeLessThan(ranked.indexOf(71))
    })

    it('preserves relative order within same stability', () => {
      const notes = [60, 64, 67] // All stable: C, E, G
      const ranked = rankByStability(notes, 0)

      // All are stable, order should be preserved
      expect(ranked[0]).toBe(60)
      expect(ranked[1]).toBe(64)
      expect(ranked[2]).toBe(67)
    })

    it('does not mutate original array', () => {
      const notes = [62, 60, 67]
      const original = [...notes]
      rankByStability(notes, 0)
      expect(notes).toEqual(original)
    })
  })
})
