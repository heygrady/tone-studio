import { describe, expect, it } from 'vite-plus/test'
import {
  extractHarmonicFeatures,
  getTIV,
  numeralToPitchClasses,
  selectPhrase,
  selectPhraseCandidates,
  tivDistance,
} from '../../src'

describe('integration/feature-analysis', () => {
  describe('TIV-based harmonic analysis', () => {
    it('extracts consistent features from roman numerals', () => {
      const iFeatures = extractHarmonicFeatures(numeralToPitchClasses('i'))
      const IVFeatures = extractHarmonicFeatures(numeralToPitchClasses('IV'))
      const VFeatures = extractHarmonicFeatures(numeralToPitchClasses('V'))

      // All features should be in 0-1 range
      expect(iFeatures.tension).toBeGreaterThanOrEqual(0)
      expect(iFeatures.tension).toBeLessThanOrEqual(1)
      expect(iFeatures.brightness).toBeGreaterThanOrEqual(0)
      expect(iFeatures.brightness).toBeLessThanOrEqual(1)

      expect(IVFeatures.tension).toBeGreaterThanOrEqual(0)
      expect(IVFeatures.tension).toBeLessThanOrEqual(1)
      expect(IVFeatures.brightness).toBeGreaterThanOrEqual(0)
      expect(IVFeatures.brightness).toBeLessThanOrEqual(1)

      expect(VFeatures.tension).toBeGreaterThanOrEqual(0)
      expect(VFeatures.tension).toBeLessThanOrEqual(1)
      expect(VFeatures.brightness).toBeGreaterThanOrEqual(0)
      expect(VFeatures.brightness).toBeLessThanOrEqual(1)

      // Features should be consistent (same numeral produces same features)
      const iFeatures2 = extractHarmonicFeatures(numeralToPitchClasses('i'))
      expect(iFeatures.tension).toBe(iFeatures2.tension)
      expect(iFeatures.brightness).toBe(iFeatures2.brightness)
    })

    it('computes TIV distance for smooth transitions', () => {
      const iTIV = getTIV('i')
      const IIITIV = getTIV('III')
      const IVTIV = getTIV('IV')

      const iToIII = tivDistance(iTIV, IIITIV)
      const iToIV = tivDistance(iTIV, IVTIV)

      // Distances should be reasonable (typically 0-6 range)
      expect(iToIII).toBeGreaterThan(0)
      expect(iToIII).toBeLessThan(10)
      expect(iToIV).toBeGreaterThan(0)
      expect(iToIV).toBeLessThan(10)
    })
  })

  describe('Phrase registry integration', () => {
    it('selects appropriate phrase for features', () => {
      const phrase = selectPhrase({
        tension: 0.5,
        brightness: 0.5,
        complexity: 0.5,
      })

      expect(phrase).not.toBeNull()
      expect(phrase?.progression.length).toBeGreaterThan(0)
    })

    it('selects bright phrase for high brightness target', () => {
      const phrase = selectPhrase({
        tension: 0.3,
        brightness: 0.85,
        complexity: 0.3,
      })

      expect(phrase).not.toBeNull()
      expect(phrase?.features.brightness).toBeGreaterThan(0.6)
    })

    it('selects dark phrase for low brightness target', () => {
      const phrase = selectPhrase({
        tension: 0.7,
        brightness: 0.2,
        complexity: 0.5,
      })

      expect(phrase).not.toBeNull()
      expect(phrase?.features.brightness).toBeLessThan(0.4)
    })

    it('finds multiple candidates for balanced features', () => {
      const candidates = selectPhraseCandidates(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { maxResults: 5 }
      )

      expect(candidates.length).toBeGreaterThan(0)
      expect(candidates.length).toBeLessThanOrEqual(5)
    })
  })
})
