import { describe, expect, it } from 'vite-plus/test'
import {
  globalPhraseRegistry,
  type HarmonicPhraseEntry,
  harmonicFeatureDistance,
  selectPhrase,
  selectPhraseCandidates,
  selectPhraseFrom,
  selectPhrasesByBrightness,
} from '../../../src/progression/phrases'

describe('progression/phrases/selection', () => {
  describe('harmonicFeatureDistance', () => {
    it('returns 0 for identical features', () => {
      const features = { tension: 0.5, brightness: 0.5, complexity: 0.5 }
      expect(harmonicFeatureDistance(features, features)).toBe(0)
    })

    it('calculates distance correctly', () => {
      const a = { tension: 0, brightness: 0, complexity: 0 }
      const b = { tension: 1, brightness: 1, complexity: 1 }
      expect(harmonicFeatureDistance(a, b)).toBeCloseTo(Math.sqrt(3), 5)
    })
  })

  describe('selectPhrase', () => {
    // Global registry is pre-populated with BRIGHT, BALANCED, DARK phrases
    it('returns a phrase for balanced features', () => {
      const phrase = selectPhrase({
        tension: 0.5,
        brightness: 0.5,
        complexity: 0.5,
      })

      expect(phrase).not.toBeNull()
      expect(phrase?.progression.length).toBeGreaterThan(0)
    })

    it('returns bright phrase for high brightness', () => {
      const phrase = selectPhrase({
        tension: 0.3,
        brightness: 0.8,
        complexity: 0.4,
      })

      expect(phrase).not.toBeNull()
      // Should be a bright phrase
      expect(phrase?.features.brightness).toBeGreaterThan(0.6)
    })

    it('returns dark phrase for low brightness', () => {
      const phrase = selectPhrase({
        tension: 0.7,
        brightness: 0.25,
        complexity: 0.4,
      })

      expect(phrase).not.toBeNull()
      // Should be a dark phrase
      expect(phrase?.features.brightness).toBeLessThan(0.4)
    })

    it('adjusts features based on macros', () => {
      // Start with balanced features, push toward bright
      const phrase = selectPhrase(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { brightness: 1.0 } // Push toward bright
      )

      expect(phrase).not.toBeNull()
      // Should favor brighter phrases
      expect(phrase?.features.brightness).toBeGreaterThan(0.4)
    })

    it('returns null for empty registry', () => {
      // Save current phrases
      const savedPhrases = globalPhraseRegistry.all()

      // Clear and test
      globalPhraseRegistry.clear()

      const phrase = selectPhrase({
        tension: 0.5,
        brightness: 0.5,
        complexity: 0.5,
      })

      expect(phrase).toBeNull()

      // Restore phrases for subsequent tests
      globalPhraseRegistry.registerMany(savedPhrases)
    })
  })

  describe('selectPhraseCandidates', () => {
    it('returns multiple candidates', () => {
      const candidates = selectPhraseCandidates(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { maxResults: 5 }
      )

      expect(candidates.length).toBeGreaterThan(0)
      expect(candidates.length).toBeLessThanOrEqual(5)
    })

    it('respects style filter', () => {
      const candidates = selectPhraseCandidates(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { style: 'synthwave', maxResults: 10 }
      )

      for (const phrase of candidates) {
        expect(phrase.metadata?.style).toBe('synthwave')
      }
    })

    it('sorts by distance (closest first)', () => {
      const target = { tension: 0.5, brightness: 0.5, complexity: 0.5 }
      const candidates = selectPhraseCandidates(target, { maxResults: 10 })

      // Verify sorted order
      for (let i = 1; i < candidates.length; i++) {
        const prevFeatures = candidates[i - 1]?.features
        const currFeatures = candidates[i]?.features
        if (!prevFeatures || !currFeatures) {
          throw new Error('Expected candidates to include harmonic features')
        }
        const prevDistance = harmonicFeatureDistance(prevFeatures, target)
        const currDistance = harmonicFeatureDistance(currFeatures, target)
        expect(currDistance).toBeGreaterThanOrEqual(prevDistance)
      }
    })
  })

  describe('selectPhraseFrom', () => {
    const customPhrases: HarmonicPhraseEntry[] = [
      {
        progression: ['I', 'IV', 'V', 'I'],
        features: { tension: 0.2, brightness: 0.9, complexity: 0.2 },
        metadata: { name: 'Very Bright' },
      },
      {
        progression: ['i', 'iv', 'v', 'i'],
        features: { tension: 0.8, brightness: 0.1, complexity: 0.3 },
        metadata: { name: 'Very Dark' },
      },
    ]

    it('returns best match from custom list', () => {
      const phrase = selectPhraseFrom(customPhrases, {
        tension: 0.2,
        brightness: 0.9,
        complexity: 0.2,
      })

      expect(phrase?.metadata?.name).toBe('Very Bright')
    })

    it('returns null for empty list', () => {
      const phrase = selectPhraseFrom([], {
        tension: 0.5,
        brightness: 0.5,
        complexity: 0.5,
      })

      expect(phrase).toBeNull()
    })

    it('finds closest match even when not exact', () => {
      const phrase = selectPhraseFrom(customPhrases, {
        tension: 0.5,
        brightness: 0.5,
        complexity: 0.25,
      })

      // Both are equidistant-ish, but one should be returned
      expect(phrase).not.toBeNull()
    })
  })

  describe('selectPhrasesByBrightness', () => {
    it('returns bright phrases for "bright" category', () => {
      const phrases = selectPhrasesByBrightness('bright', { maxResults: 5 })

      expect(phrases.length).toBeGreaterThan(0)
      // All should be relatively bright
      for (const phrase of phrases) {
        expect(phrase.features.brightness).toBeGreaterThan(0.5)
      }
    })

    it('returns dark phrases for "dark" category', () => {
      const phrases = selectPhrasesByBrightness('dark', { maxResults: 5 })

      expect(phrases.length).toBeGreaterThan(0)
      // All should be relatively dark
      for (const phrase of phrases) {
        expect(phrase.features.brightness).toBeLessThan(0.5)
      }
    })

    it('returns balanced phrases for "balanced" category', () => {
      const phrases = selectPhrasesByBrightness('balanced', { maxResults: 5 })

      expect(phrases.length).toBeGreaterThan(0)
    })
  })
})
