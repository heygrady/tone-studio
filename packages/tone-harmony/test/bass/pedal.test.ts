import { describe, expect, it } from 'vite-plus/test'
import {
  calculatePedalHold,
  computePowerPedal,
  findBestPedal,
  findPedalCandidates,
  getRecommendedPedal,
  hasParallelMotion,
  isPedalCompatible,
  shouldChangePedal,
} from '../../src/bass'

describe('bass/pedal', () => {
  describe('isPedalCompatible', () => {
    it('returns true for empty chord', () => {
      expect(isPedalCompatible(36, [])).toBe(true)
    })

    it('root pedal is always compatible', () => {
      const chord = [60, 64, 67] // C major
      expect(isPedalCompatible(48, chord)).toBe(true) // C
      expect(isPedalCompatible(36, chord)).toBe(true) // C lower
      expect(isPedalCompatible(60, chord)).toBe(true) // C same octave
    })

    it('fifth pedal is compatible', () => {
      const chord = [60, 64, 67] // C major
      expect(isPedalCompatible(55, chord)).toBe(true) // G
      expect(isPedalCompatible(43, chord)).toBe(true) // G lower
    })

    it('semitone clash is incompatible', () => {
      const chord = [60, 64, 67] // C major
      expect(isPedalCompatible(61, chord)).toBe(false) // C# clashes with C
      expect(isPedalCompatible(63, chord)).toBe(false) // D# clashes with E
      expect(isPedalCompatible(66, chord)).toBe(false) // F# clashes with G
    })

    it('non-clashing tones are compatible', () => {
      const chord = [60, 64, 67] // C major (C, E, G)
      expect(isPedalCompatible(62, chord)).toBe(true) // D (no clash - 2 away from C, E)
      expect(isPedalCompatible(69, chord)).toBe(true) // A (no clash - 2 away from G)
      expect(isPedalCompatible(70, chord)).toBe(true) // Bb (2 away from C, 3 away from G)
    })

    it('handles minor chords', () => {
      const chord = [60, 63, 67] // C minor
      expect(isPedalCompatible(48, chord)).toBe(true) // C root
      expect(isPedalCompatible(55, chord)).toBe(true) // G fifth
      expect(isPedalCompatible(61, chord)).toBe(false) // C# clashes
      expect(isPedalCompatible(64, chord)).toBe(false) // E clashes with Eb
    })
  })

  describe('findPedalCandidates', () => {
    it('finds common pedals between chords', () => {
      const chordA = [60, 64, 67] // C major
      const chordB = [55, 59, 62] // G major
      const candidates = findPedalCandidates(chordA, chordB)

      expect(candidates).toContain(7) // G works for both
    })

    it('returns empty for incompatible chords', () => {
      const chordA = [60, 64, 67] // C major
      const chordB = [61, 65, 68] // C# major
      const candidates = findPedalCandidates(chordA, chordB)

      // Should have very few candidates due to semitone clashes
      expect(candidates.length).toBeLessThan(12)
    })

    it('returns all pitch classes for empty chords', () => {
      const candidates = findPedalCandidates([], [])
      expect(candidates.length).toBe(12)
    })
  })

  describe('findBestPedal', () => {
    it('returns 0 for empty progression', () => {
      expect(findBestPedal([])).toBe(0)
    })

    it('finds pedal for progression', () => {
      const progression = [
        [60, 64, 67], // C
        [65, 69, 72], // F
        [67, 71, 74], // G
        [60, 64, 67], // C
      ]

      const pedal = findBestPedal(progression)
      expect(typeof pedal).toBe('number')
      expect(pedal).toBeGreaterThanOrEqual(0)
      expect(pedal).toBeLessThan(12)
    })

    it('prefers root of first chord', () => {
      const progression = [
        [60, 64, 67], // C major
        [60, 64, 67], // C major
      ]

      // C (pitch class 0) should work for all
      const pedal = findBestPedal(progression)
      expect(pedal).toBe(0)
    })
  })

  describe('shouldChangePedal', () => {
    it('returns true for incompatible pedal', () => {
      const pedal = 61 // C#
      const chord = [60, 64, 67] // C major
      expect(shouldChangePedal(pedal, chord)).toBe(true)
    })

    it('returns false for root pedal when preferring root', () => {
      const pedal = 48 // C
      const chord = [60, 64, 67] // C major
      expect(shouldChangePedal(pedal, chord)).toBe(false)
    })

    it('returns true for non-root pedal when preferring root', () => {
      const pedal = 55 // G (fifth)
      const chord = [60, 64, 67] // C major
      expect(shouldChangePedal(pedal, chord, true)).toBe(true)
    })

    it('returns false for compatible non-root when not preferring root', () => {
      const pedal = 55 // G (fifth)
      const chord = [60, 64, 67] // C major
      expect(shouldChangePedal(pedal, chord, false)).toBe(false)
    })
  })

  describe('getRecommendedPedal', () => {
    it('returns C for empty chord', () => {
      const pedal = getRecommendedPedal([], 2)
      expect(pedal % 12).toBe(0) // C
    })

    it('returns root in specified octave', () => {
      const chord = [60, 64, 67] // C major
      const pedal = getRecommendedPedal(chord, 2)
      expect(pedal % 12).toBe(0) // C
      expect(Math.floor(pedal / 12) - 1).toBe(2) // Octave 2
    })

    it('returns root of minor chord', () => {
      const chord = [57, 60, 64] // A minor
      const pedal = getRecommendedPedal(chord, 1)
      expect(pedal % 12).toBe(9) // A
    })

    it('handles different octaves', () => {
      const chord = [60, 64, 67] // C major
      expect(getRecommendedPedal(chord, 0)).toBe(12) // C0
      expect(getRecommendedPedal(chord, 1)).toBe(24) // C1
      expect(getRecommendedPedal(chord, 3)).toBe(48) // C3
    })
  })

  describe('computePowerPedal', () => {
    it('returns root and fifth', () => {
      const result = computePowerPedal(60, 1)
      const [root, fifth] = result
      expect(root).toBeDefined()
      expect(fifth).toBeDefined()
      if (root === undefined || fifth === undefined) {
        throw new Error('Expected power pedal to include root and fifth')
      }
      expect(root % 12).toBe(0) // C
      expect(fifth % 12).toBe(7) // G
    })

    it('handles different roots', () => {
      // A (pitch class 9)
      const result = computePowerPedal(69, 1)
      const [root, fifth] = result
      expect(root).toBeDefined()
      expect(fifth).toBeDefined()
      if (root === undefined || fifth === undefined) {
        throw new Error('Expected power pedal to include root and fifth')
      }
      expect(root % 12).toBe(9) // A
      expect(fifth % 12).toBe(4) // E (9 + 7 = 16 % 12 = 4)
    })

    it('respects octave parameter', () => {
      const result = computePowerPedal(60, 2)
      // Octave 2 means base 36 (12 * 3)
      expect(result[0]).toBe(36) // C2
      expect(result[1]).toBe(43) // G2
    })
  })

  describe('calculatePedalHold', () => {
    it('returns 0 for empty array', () => {
      expect(calculatePedalHold(36, [])).toBe(0)
    })

    it('counts compatible chords', () => {
      const pedal = 36 // C
      const chords = [
        [60, 64, 67], // C major - compatible
        [65, 69, 72], // F major - compatible (C is 5th)
        [61, 65, 68], // C# major - incompatible
      ]

      expect(calculatePedalHold(pedal, chords)).toBe(2)
    })

    it('stops at first incompatible chord', () => {
      const pedal = 36 // C
      const chords = [
        [60, 64, 67], // C major - compatible
        [61, 65, 68], // C# major - incompatible
        [60, 64, 67], // C major - compatible but after break
      ]

      expect(calculatePedalHold(pedal, chords)).toBe(1)
    })

    it('counts all if all compatible', () => {
      const pedal = 36 // C
      const chords = [
        [60, 64, 67], // C major
        [60, 64, 67], // C major
        [60, 64, 67], // C major
      ]

      expect(calculatePedalHold(pedal, chords)).toBe(3)
    })
  })

  describe('hasParallelMotion', () => {
    it('detects parallel fifths', () => {
      // C to D (pedal), G to A (bass) - both move up 2 semitones
      expect(hasParallelMotion(36, 38, 43, 45)).toBe(true)
    })

    it('detects parallel octaves', () => {
      // C to D (pedal), C to D (bass) - both move up 2 semitones
      expect(hasParallelMotion(36, 38, 48, 50)).toBe(true)
    })

    it('allows contrary motion', () => {
      // C to D (pedal up), G to F (bass down)
      expect(hasParallelMotion(36, 38, 43, 41)).toBe(false)
    })

    it('allows oblique motion', () => {
      // C stays (pedal), G to A (bass)
      expect(hasParallelMotion(36, 36, 43, 45)).toBe(false)
    })

    it('allows similar motion in non-perfect intervals', () => {
      // C to D (pedal), E to F# (bass) - M3 parallel
      expect(hasParallelMotion(36, 38, 40, 42)).toBe(false)
    })

    it('handles same-direction different-distance motion', () => {
      // C to D (up 2), G to B (up 4) - not parallel
      expect(hasParallelMotion(36, 38, 43, 47)).toBe(false)
    })
  })
})
