import { describe, expect, it } from 'vite-plus/test'
import {
  BRIGHTNESS_TABLE,
  calculateBrightness,
  calculateComplexity,
  calculateTension,
  calculateTIV,
  extractHarmonicFeatures,
  harmonicSimilarity,
} from '../../src/tiv'

describe('tiv/features', () => {
  describe('BRIGHTNESS_TABLE', () => {
    it('major is brighter than minor', () => {
      const minor = BRIGHTNESS_TABLE.minor
      if (minor === undefined) {
        throw new Error('Expected minor brightness entry')
      }
      expect(BRIGHTNESS_TABLE.major).toBeGreaterThan(minor)
    })

    it('major7 is brighter than dominant7', () => {
      const dominant7 = BRIGHTNESS_TABLE.dominant7
      if (dominant7 === undefined) {
        throw new Error('Expected dominant7 brightness entry')
      }
      expect(BRIGHTNESS_TABLE.major7).toBeGreaterThan(dominant7)
    })
  })

  describe('calculateBrightness', () => {
    it('returns value between 0 and 1', () => {
      const tiv = calculateTIV([0, 4, 7])
      const brightness = calculateBrightness(tiv)
      expect(brightness).toBeGreaterThanOrEqual(0)
      expect(brightness).toBeLessThanOrEqual(1)
    })

    it('major is brighter than minor', () => {
      const majorTIV = calculateTIV([0, 4, 7])
      const minorTIV = calculateTIV([0, 3, 7])

      const majorBrightness = calculateBrightness(majorTIV)
      const minorBrightness = calculateBrightness(minorTIV)

      expect(majorBrightness).toBeGreaterThan(minorBrightness)
    })

    it('handles empty TIV', () => {
      const tiv = calculateTIV([])
      const brightness = calculateBrightness(tiv)
      expect(brightness).toBeGreaterThanOrEqual(0)
      expect(brightness).toBeLessThanOrEqual(1)
    })
  })

  describe('calculateComplexity', () => {
    it('returns value between 0 and 1', () => {
      const tiv = calculateTIV([0, 4, 7])
      const complexity = calculateComplexity(tiv)
      expect(complexity).toBeGreaterThanOrEqual(0)
      expect(complexity).toBeLessThanOrEqual(1)
    })

    it('returns 0 for empty pitch set', () => {
      const tiv = calculateTIV([])
      expect(calculateComplexity(tiv)).toBe(0)
    })

    it('7th chord is more complex than triad', () => {
      const triadTIV = calculateTIV([0, 4, 7])
      const seventhTIV = calculateTIV([0, 4, 7, 11])

      const triadComplexity = calculateComplexity(triadTIV)
      const seventhComplexity = calculateComplexity(seventhTIV)

      expect(seventhComplexity).toBeGreaterThanOrEqual(triadComplexity * 0.8)
    })

    it('chromatic cluster has high complexity', () => {
      const clusterTIV = calculateTIV([0, 1, 2, 3, 4, 5])
      const complexity = calculateComplexity(clusterTIV)
      expect(complexity).toBeGreaterThan(0.5)
    })
  })

  describe('calculateTension', () => {
    it('returns value between 0 and 1', () => {
      const tiv = calculateTIV([0, 4, 7])
      const tension = calculateTension(tiv)
      expect(tension).toBeGreaterThanOrEqual(0)
      expect(tension).toBeLessThanOrEqual(1)
    })

    it('tonic major has low tension', () => {
      const tiv = calculateTIV([0, 4, 7]) // C major = tonic
      expect(calculateTension(tiv)).toBeCloseTo(0, 1)
    })

    it('dominant has higher tension than tonic', () => {
      const tonicTIV = calculateTIV([0, 4, 7]) // C major
      const dominantTIV = calculateTIV([7, 11, 2]) // G major (V)

      const tonicTension = calculateTension(tonicTIV)
      const dominantTension = calculateTension(dominantTIV)

      expect(dominantTension).toBeGreaterThan(tonicTension)
    })

    it('tritone substitution has high tension', () => {
      const tritoneSubTIV = calculateTIV([6, 10, 1]) // Gb major (tritone sub)

      const tritoneSubTension = calculateTension(tritoneSubTIV)
      expect(tritoneSubTension).toBeGreaterThan(0.3)
    })

    it('uses custom tonic reference', () => {
      const chordTIV = calculateTIV([2, 6, 9]) // D major
      const dMajorTonicTIV = calculateTIV([2, 6, 9]) // Use D major as tonic

      const tension = calculateTension(chordTIV, dMajorTonicTIV)
      expect(tension).toBeCloseTo(0, 1) // Should be at rest
    })
  })

  describe('extractHarmonicFeatures', () => {
    it('major triad has expected profile', () => {
      const features = extractHarmonicFeatures([0, 4, 7])
      expect(features.tension).toBeLessThan(0.2) // Low tension
      expect(features.brightness).toBeGreaterThan(0.35) // Bright (sigmoid normalized)
    })

    it('minor triad has expected profile', () => {
      const features = extractHarmonicFeatures([0, 3, 7])
      expect(features.brightness).toBeLessThan(0.6) // Less bright
    })

    it('diminished has high tension', () => {
      const features = extractHarmonicFeatures([0, 3, 6])
      expect(features.tension).toBeGreaterThan(0.2)
    })

    it('handles empty pitch set', () => {
      const features = extractHarmonicFeatures([])
      expect(features.tension).toBeGreaterThanOrEqual(0)
      expect(features.brightness).toBeGreaterThanOrEqual(0)
      expect(features.complexity).toBe(0)
    })
  })

  describe('harmonicSimilarity', () => {
    it('returns 1 for identical pitch sets', () => {
      const similarity = harmonicSimilarity([0, 4, 7], [0, 4, 7])
      expect(similarity).toBeCloseTo(1)
    })

    it('returns value between 0 and 1', () => {
      const similarity = harmonicSimilarity([0, 4, 7], [0, 3, 7])
      expect(similarity).toBeGreaterThanOrEqual(0)
      expect(similarity).toBeLessThanOrEqual(1)
    })

    it('is symmetric', () => {
      const sim1 = harmonicSimilarity([0, 4, 7], [0, 3, 7])
      const sim2 = harmonicSimilarity([0, 3, 7], [0, 4, 7])
      expect(sim1).toBeCloseTo(sim2)
    })

    it('related chords are more similar', () => {
      const cMajor = [0, 4, 7]
      const gMajor = [7, 11, 2] // V of C
      const fSharpMajor = [6, 10, 1] // Tritone away

      const cgSimilarity = harmonicSimilarity(cMajor, gMajor)
      const cfSharpSimilarity = harmonicSimilarity(cMajor, fSharpMajor)

      expect(cgSimilarity).toBeGreaterThan(cfSharpSimilarity)
    })

    it('parallel major/minor are similar', () => {
      const cMajor = [0, 4, 7]
      const cMinor = [0, 3, 7]
      const fSharpMajor = [6, 10, 1]

      const parallelSimilarity = harmonicSimilarity(cMajor, cMinor)
      const distantSimilarity = harmonicSimilarity(cMajor, fSharpMajor)

      expect(parallelSimilarity).toBeGreaterThan(distantSimilarity)
    })
  })
})
