import { describe, expect, it } from 'vite-plus/test'
import { getCachedFeatures, getTIV, numeralToPitchClasses } from '../../src/tiv'

describe('tiv/constants', () => {
  describe('numeralToPitchClasses', () => {
    it('converts I to C major pitch classes', () => {
      const pitchClasses = numeralToPitchClasses('I')
      expect(pitchClasses).toEqual([0, 4, 7])
    })

    it('converts ii to D minor pitch classes', () => {
      const pitchClasses = numeralToPitchClasses('ii')
      // D minor = [2, 5, 9] (D, F, A)
      expect(pitchClasses).toEqual([2, 5, 9])
    })

    it('converts IV to F major pitch classes', () => {
      const pitchClasses = numeralToPitchClasses('IV')
      // F major = [5, 9, 0] (F, A, C)
      expect(pitchClasses).toEqual([5, 9, 0])
    })

    it('converts V to G major pitch classes', () => {
      const pitchClasses = numeralToPitchClasses('V')
      // G major = [7, 11, 2] (G, B, D)
      expect(pitchClasses).toEqual([7, 11, 2])
    })

    it('converts vi to A minor pitch classes', () => {
      const pitchClasses = numeralToPitchClasses('vi')
      // A minor = [9, 0, 4] (A, C, E)
      expect(pitchClasses).toEqual([9, 0, 4])
    })

    it('converts vii to B diminished pitch classes', () => {
      const pitchClasses = numeralToPitchClasses('vii')
      // B diminished = [11, 2, 5] (B, D, F)
      expect(pitchClasses).toEqual([11, 2, 5])
    })

    it('handles flat accidentals', () => {
      const pitchClasses = numeralToPitchClasses('bVII')
      // Bb major = [10, 2, 5] (Bb, D, F)
      expect(pitchClasses).toEqual([10, 2, 5])
    })

    it('handles sharp accidentals', () => {
      const pitchClasses = numeralToPitchClasses('#IV')
      // F# major = [6, 10, 1] (F#, A#, C#)
      expect(pitchClasses).toEqual([6, 10, 1])
    })

    it('handles 7th chord numerals', () => {
      const pitchClasses = numeralToPitchClasses('V7')
      // G7 = [7, 11, 2, 5] (G, B, D, F)
      expect(pitchClasses).toEqual([7, 11, 2, 5])
    })

    it('returns default for invalid numeral', () => {
      const pitchClasses = numeralToPitchClasses('invalid')
      expect(pitchClasses).toEqual([0, 4, 7]) // Default to C major
    })
  })

  describe('getTIV', () => {
    it('returns different TIVs for different numerals', () => {
      const iTIV = getTIV('I')
      const vTIV = getTIV('V')
      expect(iTIV.m1.re).not.toBe(vTIV.m1.re)
    })
  })

  describe('getCachedFeatures', () => {
    it('caches results (same reference)', () => {
      const features1 = getCachedFeatures('V')
      const features2 = getCachedFeatures('V')
      expect(features1).toBe(features2)
    })

    it('I has low tension', () => {
      const features = getCachedFeatures('I')
      expect(features.tension).toBeLessThan(0.2)
    })

    it('V has higher tension than I', () => {
      const iFeatures = getCachedFeatures('I')
      const vFeatures = getCachedFeatures('V')
      expect(vFeatures.tension).toBeGreaterThan(iFeatures.tension)
    })

    it('vii has high tension', () => {
      const features = getCachedFeatures('vii')
      expect(features.tension).toBeGreaterThan(0.2)
    })
  })
})
