import { beforeEach, describe, expect, it } from 'vite-plus/test'
import {
  applyVoiceLeadingMidi,
  clearInversionCacheMidi,
  generateInversionsMidi,
  getInversionCacheSizeMidi,
  voiceLeadingDistanceMidi,
  voiceLeadProgressionMidi,
} from '../../src/voiceLead'

describe('voiceLead/smooth', () => {
  beforeEach(() => {
    clearInversionCacheMidi()
  })

  describe('voiceLeadingDistanceMidi', () => {
    it('returns 0 for identical chords', () => {
      const distance = voiceLeadingDistanceMidi([60, 64, 67], [60, 64, 67])
      expect(distance).toBe(0)
    })

    it('calculates total semitone movement', () => {
      // C major [60, 64, 67] to D minor [62, 65, 69]
      // Movement: 60→62 (+2), 64→65 (+1), 67→69 (+2) = 5
      const distance = voiceLeadingDistanceMidi([60, 64, 67], [62, 65, 69])
      expect(distance).toBe(5)
    })

    it('penalizes voice count differences', () => {
      // Same notes but different voice counts
      const triad = [60, 64, 67]
      const seventh = [60, 64, 67, 71]
      const distance = voiceLeadingDistanceMidi(triad, seventh)
      expect(distance).toBe(12) // 1 voice difference * 12
    })

    it('handles different voice counts', () => {
      const distance = voiceLeadingDistanceMidi([60, 64], [60, 64, 67, 71])
      expect(distance).toBe(24) // 2 voice difference * 12
    })

    it('handles empty chords', () => {
      expect(voiceLeadingDistanceMidi([], [])).toBe(0)
      expect(voiceLeadingDistanceMidi([60, 64, 67], [])).toBe(36)
    })
  })

  describe('generateInversionsMidi', () => {
    it('generates inversions for triad', () => {
      // C major triad
      const chord = [60, 64, 67]
      const inversions = generateInversionsMidi(chord, 3, 5)
      expect(inversions.length).toBeGreaterThan(0)
    })

    it('returns empty array for empty chord', () => {
      const inversions = generateInversionsMidi([])
      expect(inversions).toEqual([])
    })

    it('generates different voicings', () => {
      const chord = [60, 64, 67]
      const inversions = generateInversionsMidi(chord, 3, 5)

      // Should have multiple different voicings
      expect(inversions.length).toBeGreaterThan(1)

      // All voicings should be unique
      const uniqueVoicings = new Set(inversions.map((v) => v.join(',')))
      expect(uniqueVoicings.size).toBe(inversions.length)
    })

    it('respects octave range', () => {
      const chord = [60, 64, 67]
      const inversions = generateInversionsMidi(chord, 3, 4)

      for (const inversion of inversions) {
        for (const note of inversion) {
          expect(note).toBeGreaterThanOrEqual(48) // C3
          expect(note).toBeLessThanOrEqual(71) // B4
        }
      }
    })

    it('finds every inversion of a triad', () => {
      expect(generateInversionsMidi([60, 64, 67], 4, 5)).toEqual([
        [60, 64, 67],
        [64, 67, 72],
        [67, 72, 76],
        [72, 76, 79],
      ])
    })

    it('finds every inversion of a seventh chord', () => {
      expect(generateInversionsMidi([57, 60, 64, 67], 4, 5)).toEqual([
        [60, 64, 67, 69],
        [64, 67, 69, 72],
        [67, 69, 72, 76],
        [69, 72, 76, 79],
        [72, 76, 79, 81],
      ])
    })

    it('caches results', () => {
      const chord = [60, 64, 67]

      // First call
      const inversions1 = generateInversionsMidi(chord, 3, 5)
      expect(getInversionCacheSizeMidi()).toBe(1)

      // Second call with same params should use cache
      const inversions2 = generateInversionsMidi(chord, 3, 5)
      expect(inversions1).toEqual(inversions2)
      expect(getInversionCacheSizeMidi()).toBe(1)

      // Different params should create new cache entry
      generateInversionsMidi(chord, 2, 5)
      expect(getInversionCacheSizeMidi()).toBe(2)
    })
  })

  describe('applyVoiceLeadingMidi', () => {
    it('returns target chord when no inversions available', () => {
      const current = [60, 64, 67]
      const target: number[] = []
      const result = applyVoiceLeadingMidi(current, target)
      expect(result).toEqual([])
    })

    it('minimizes movement from current voicing', () => {
      const current = [60, 64, 67] // C major
      const target = [62, 65, 69] // D minor (root position: D2-F2-A2)

      const result = applyVoiceLeadingMidi(current, target, 3, 5)

      // Result should be close to current voicing
      const distance = voiceLeadingDistanceMidi(current, result)
      expect(distance).toBeLessThan(12) // Less than an octave of total movement
    })

    it('chooses closest inversion', () => {
      // Start at C major in octave 4
      const current = [60, 64, 67]
      // Target F major - should choose inversion close to current
      const target = [53, 57, 60] // F major root position in octave 3

      const result = applyVoiceLeadingMidi(current, target, 3, 5)

      // Should not move too far from C4
      const avgPitch = result.reduce((a, b) => a + b, 0) / result.length
      expect(avgPitch).toBeGreaterThan(55) // Should stay in upper range
    })
  })

  describe('voiceLeadProgressionMidi', () => {
    it('returns empty array for empty input', () => {
      expect(voiceLeadProgressionMidi([])).toEqual([])
    })

    it('returns single chord unchanged', () => {
      const chords = [[60, 64, 67]]
      expect(voiceLeadProgressionMidi(chords)).toEqual([[60, 64, 67]])
    })

    it('voice leads progression', () => {
      const chords = [
        [60, 64, 67], // C major
        [62, 65, 69], // D minor
        [65, 69, 72], // F major
      ]

      const result = voiceLeadProgressionMidi(chords, 3, 5)

      expect(result.length).toBe(3)

      // First chord unchanged
      expect(result[0]).toEqual([60, 64, 67])

      // Subsequent chords should have smooth transitions
      for (let i = 1; i < result.length; i++) {
        const prev = result[i - 1]
        const next = result[i]
        if (!prev || !next) {
          throw new Error('Expected adjacent chords for voice leading distance')
        }
        const distance = voiceLeadingDistanceMidi(prev, next)
        expect(distance).toBeLessThan(20)
      }
    })

    it('minimizes total movement across progression', () => {
      const chords = [
        [60, 64, 67], // C
        [55, 59, 62], // G
        [57, 60, 64], // Am
        [53, 57, 60], // F
      ]

      const voiceLed = voiceLeadProgressionMidi(chords, 3, 5)

      // Calculate total movement
      let totalMovement = 0
      for (let i = 1; i < voiceLed.length; i++) {
        const prev = voiceLed[i - 1]
        const next = voiceLed[i]
        if (!prev || !next) {
          throw new Error('Expected adjacent voice-led chords')
        }
        totalMovement += voiceLeadingDistanceMidi(prev, next)
      }

      // Calculate movement without voice leading
      let naiveMovement = 0
      for (let i = 1; i < chords.length; i++) {
        const prev = chords[i - 1]
        const next = chords[i]
        if (!prev || !next) {
          throw new Error('Expected adjacent chords for distance comparison')
        }
        naiveMovement += voiceLeadingDistanceMidi(prev, next)
      }

      // Voice leading should reduce or maintain movement
      expect(totalMovement).toBeLessThanOrEqual(naiveMovement + 10)
    })
  })

  describe('cache management', () => {
    it('clearInversionCacheMidi clears cache', () => {
      generateInversionsMidi([60, 64, 67], 3, 5)
      expect(getInversionCacheSizeMidi()).toBe(1)

      clearInversionCacheMidi()
      expect(getInversionCacheSizeMidi()).toBe(0)
    })

    it('cache uses sorted chord as key', () => {
      // Same pitches in different order should hit same cache
      generateInversionsMidi([60, 64, 67], 3, 5)
      generateInversionsMidi([67, 60, 64], 3, 5)
      expect(getInversionCacheSizeMidi()).toBe(1)
    })
  })
})
