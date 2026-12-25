import { describe, expect, it } from 'vite-plus/test'
import {
  BALANCED_PHRASES,
  BRIGHT_PHRASES,
  DARK_PHRASES,
} from '../../../src/progression/phrases'

describe('progression/phrases/data', () => {
  describe('BRIGHT_PHRASES', () => {
    it('has at least 4 phrases', () => {
      expect(BRIGHT_PHRASES.length).toBeGreaterThanOrEqual(4)
    })

    it('all have high brightness values', () => {
      for (const phrase of BRIGHT_PHRASES) {
        expect(phrase.features.brightness).toBeGreaterThanOrEqual(0.7)
      }
    })

    it('all have valid progressions', () => {
      for (const phrase of BRIGHT_PHRASES) {
        expect(phrase.progression.length).toBeGreaterThanOrEqual(3)
      }
    })

    it('all have metadata', () => {
      for (const phrase of BRIGHT_PHRASES) {
        expect(phrase.metadata).toBeDefined()
        expect(phrase.metadata?.name).toBeDefined()
        expect(phrase.metadata?.style).toBeDefined()
        expect(phrase.metadata?.tags?.length).toBeGreaterThan(0)
      }
    })

    it('features are in valid range', () => {
      for (const phrase of BRIGHT_PHRASES) {
        expect(phrase.features.tension).toBeGreaterThanOrEqual(0)
        expect(phrase.features.tension).toBeLessThanOrEqual(1)
        expect(phrase.features.brightness).toBeGreaterThanOrEqual(0)
        expect(phrase.features.brightness).toBeLessThanOrEqual(1)
        expect(phrase.features.complexity).toBeGreaterThanOrEqual(0)
        expect(phrase.features.complexity).toBeLessThanOrEqual(1)
      }
    })
  })

  describe('BALANCED_PHRASES', () => {
    it('has at least 4 phrases', () => {
      expect(BALANCED_PHRASES.length).toBeGreaterThanOrEqual(4)
    })

    it('all have medium brightness values', () => {
      for (const phrase of BALANCED_PHRASES) {
        expect(phrase.features.brightness).toBeGreaterThanOrEqual(0.4)
        expect(phrase.features.brightness).toBeLessThanOrEqual(0.6)
      }
    })

    it('all have valid progressions', () => {
      for (const phrase of BALANCED_PHRASES) {
        expect(phrase.progression.length).toBeGreaterThanOrEqual(3)
      }
    })

    it('all have metadata', () => {
      for (const phrase of BALANCED_PHRASES) {
        expect(phrase.metadata).toBeDefined()
        expect(phrase.metadata?.name).toBeDefined()
        expect(phrase.metadata?.style).toBeDefined()
        expect(phrase.metadata?.tags?.length).toBeGreaterThan(0)
      }
    })

    it('uses synthwave style', () => {
      for (const phrase of BALANCED_PHRASES) {
        expect(phrase.metadata?.style).toBe('synthwave')
      }
    })
  })

  describe('DARK_PHRASES', () => {
    it('has at least 4 phrases', () => {
      expect(DARK_PHRASES.length).toBeGreaterThanOrEqual(4)
    })

    it('all have low brightness values', () => {
      for (const phrase of DARK_PHRASES) {
        expect(phrase.features.brightness).toBeLessThanOrEqual(0.35)
      }
    })

    it('all have higher tension values', () => {
      for (const phrase of DARK_PHRASES) {
        expect(phrase.features.tension).toBeGreaterThanOrEqual(0.5)
      }
    })

    it('all have valid progressions', () => {
      for (const phrase of DARK_PHRASES) {
        expect(phrase.progression.length).toBeGreaterThanOrEqual(3)
      }
    })

    it('all have metadata', () => {
      for (const phrase of DARK_PHRASES) {
        expect(phrase.metadata).toBeDefined()
        expect(phrase.metadata?.name).toBeDefined()
        expect(phrase.metadata?.style).toBeDefined()
        expect(phrase.metadata?.tags?.length).toBeGreaterThan(0)
      }
    })

    it('uses darkwave style', () => {
      for (const phrase of DARK_PHRASES) {
        expect(phrase.metadata?.style).toBe('darkwave')
      }
    })
  })

  describe('Total phrases', () => {
    it('has at least 12 phrases across all categories', () => {
      const total =
        BRIGHT_PHRASES.length + BALANCED_PHRASES.length + DARK_PHRASES.length
      expect(total).toBeGreaterThanOrEqual(12)
    })
  })
})
