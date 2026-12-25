import { beforeEach, describe, expect, it } from 'vite-plus/test'
import {
  type HarmonicPhraseEntry,
  PhraseRegistry,
} from '../../../../src/progression/phrases'

describe('progression/phrases/registry/search', () => {
  let registry: PhraseRegistry
  const testPhrase: HarmonicPhraseEntry = {
    progression: ['I', 'V', 'vi', 'IV'],
    features: { tension: 0.3, brightness: 0.8, complexity: 0.4 },
    metadata: {
      name: 'Test Phrase',
      style: 'pop',
      tags: ['test', 'uplifting'],
    },
  }

  beforeEach(() => {
    registry = new PhraseRegistry()
  })

  describe('findNearest', () => {
    it('returns single closest phrase', () => {
      registry.registerMany([
        {
          progression: ['I'],
          features: { tension: 0.1, brightness: 0.1, complexity: 0.1 },
        },
        {
          progression: ['V'],
          features: { tension: 0.9, brightness: 0.9, complexity: 0.9 },
        },
      ])

      const nearest = registry.findNearest({
        tension: 0.15,
        brightness: 0.15,
        complexity: 0.15,
      })
      expect(nearest?.progression).toEqual(['I'])
    })

    it('returns undefined for empty registry', () => {
      expect(
        registry.findNearest({
          tension: 0.5,
          brightness: 0.5,
          complexity: 0.5,
        })
      ).toBeUndefined()
    })
  })

  describe('findWithinRadius', () => {
    it('returns phrases within distance threshold', () => {
      registry.registerMany([
        {
          progression: ['I'],
          features: { tension: 0.0, brightness: 0.0, complexity: 0.0 },
        },
        {
          progression: ['V'],
          features: { tension: 1.0, brightness: 1.0, complexity: 1.0 },
        },
      ])

      const results = registry.findWithinRadius(
        { tension: 0.1, brightness: 0.1, complexity: 0.1 },
        0.5
      )
      expect(results.length).toBe(1)
      expect(results[0]?.progression).toEqual(['I'])
    })

    it('returns empty array when no phrases within radius', () => {
      registry.register({
        progression: ['V'],
        features: { tension: 1.0, brightness: 1.0, complexity: 1.0 },
      })

      const results = registry.findWithinRadius(
        { tension: 0.0, brightness: 0.0, complexity: 0.0 },
        0.1
      )
      expect(results.length).toBe(0)
    })
  })

  describe('findByFeatures', () => {
    const phrases: HarmonicPhraseEntry[] = [
      {
        progression: ['I', 'V', 'vi', 'IV'],
        features: { tension: 0.3, brightness: 0.8, complexity: 0.4 },
        metadata: { name: 'Bright', style: 'pop', tags: ['bright'] },
      },
      {
        progression: ['i', 'III', 'VI', 'VII'],
        features: { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        metadata: {
          name: 'Balanced',
          style: 'synthwave',
          tags: ['balanced'],
        },
      },
      {
        progression: ['i', 'iv', 'i', 'v'],
        features: { tension: 0.7, brightness: 0.25, complexity: 0.4 },
        metadata: { name: 'Dark', style: 'darkwave', tags: ['dark'] },
      },
    ]

    beforeEach(() => {
      registry.registerMany(phrases)
    })

    it('returns closest matching phrase first', () => {
      const results = registry.findByFeatures({
        tension: 0.5,
        brightness: 0.5,
        complexity: 0.5,
      })

      expect(results[0]?.metadata?.name).toBe('Balanced')
    })

    it('respects maxResults', () => {
      const results = registry.findByFeatures(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { maxResults: 2 }
      )

      expect(results.length).toBe(2)
    })

    it('filters by maxDistance', () => {
      const results = registry.findByFeatures(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { maxDistance: 0.1 }
      )

      expect(results.length).toBe(1)
      expect(results[0]?.metadata?.name).toBe('Balanced')
    })

    it('filters by tags', () => {
      const results = registry.findByFeatures(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { tags: ['dark'] }
      )

      expect(results.length).toBe(1)
      expect(results[0]?.metadata?.name).toBe('Dark')
    })

    it('filters by style', () => {
      const results = registry.findByFeatures(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { style: 'pop' }
      )

      expect(results.length).toBe(1)
      expect(results[0]?.metadata?.name).toBe('Bright')
    })

    it('combines filters', () => {
      const results = registry.findByFeatures(
        { tension: 0.5, brightness: 0.5, complexity: 0.5 },
        { style: 'darkwave', maxDistance: 1 }
      )

      expect(results.length).toBe(1)
      expect(results[0]?.metadata?.style).toBe('darkwave')
    })
  })

  describe('findByTag', () => {
    it('returns phrases with matching tag', () => {
      registry.register(testPhrase)
      const results = registry.findByTag('test')
      expect(results.length).toBe(1)
    })

    it('returns empty array for no matches', () => {
      registry.register(testPhrase)
      const results = registry.findByTag('nonexistent')
      expect(results.length).toBe(0)
    })
  })

  describe('findByStyle', () => {
    it('returns phrases with matching style', () => {
      registry.register(testPhrase)
      const results = registry.findByStyle('pop')
      expect(results.length).toBe(1)
    })

    it('returns empty array for no matches', () => {
      registry.register(testPhrase)
      const results = registry.findByStyle('jazz')
      expect(results.length).toBe(0)
    })
  })
})
