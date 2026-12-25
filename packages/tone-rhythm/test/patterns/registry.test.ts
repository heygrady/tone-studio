import { beforeEach, describe, expect, it } from 'vite-plus/test'

import { PatternRegistry } from '../../src/patterns/registry.js'
import type { PatternEntry, PatternFeatures } from '../../src/patterns/types.js'

describe('PatternRegistry', () => {
  let registry: PatternRegistry

  beforeEach(() => {
    registry = new PatternRegistry()
  })

  describe('register', () => {
    it('registers a single pattern', () => {
      const pattern: PatternEntry = {
        id: 'test',
        features: { density: 0.5, variation: 0.5, syncopation: 0.5 },
        grid: [1, 0, 1, 0],
      }
      registry.register(pattern)
      expect(registry.has('test')).toBe(true)
    })

    it('registers multiple patterns', () => {
      const patterns: PatternEntry[] = [
        {
          id: 'a',
          features: { density: 0.3, variation: 0, syncopation: 0 },
          grid: [1, 0],
        },
        {
          id: 'b',
          features: { density: 0.7, variation: 0, syncopation: 0 },
          grid: [1, 1],
        },
      ]
      registry.register(patterns)
      expect(registry.size()).toBe(2)
    })

    it('overwrites existing pattern with same id', () => {
      const pattern1: PatternEntry = {
        id: 'test',
        features: { density: 0.3, variation: 0, syncopation: 0 },
        grid: [1],
      }
      const pattern2: PatternEntry = {
        id: 'test',
        features: { density: 0.7, variation: 0, syncopation: 0 },
        grid: [0],
      }
      registry.register(pattern1)
      registry.register(pattern2)
      expect(registry.size()).toBe(1)
      expect(registry.get('test')?.features.density).toBe(0.7)
    })
  })

  describe('get', () => {
    it('returns pattern by ID', () => {
      const pattern: PatternEntry = {
        id: 'test',
        features: { density: 0.5, variation: 0.5, syncopation: 0.5 },
        grid: [1, 0, 1, 0],
      }
      registry.register(pattern)
      expect(registry.get('test')).toEqual(pattern)
    })

    it('returns undefined for unknown ID', () => {
      expect(registry.get('unknown')).toBeUndefined()
    })
  })

  describe('has', () => {
    it('returns true for registered pattern', () => {
      registry.register({
        id: 'test',
        features: { density: 0.5, variation: 0.5, syncopation: 0.5 },
        grid: [1],
      })
      expect(registry.has('test')).toBe(true)
    })

    it('returns false for unregistered pattern', () => {
      expect(registry.has('test')).toBe(false)
    })
  })

  describe('all', () => {
    it('returns empty array for empty registry', () => {
      expect(registry.all()).toEqual([])
    })

    it('returns all registered patterns', () => {
      registry.register([
        {
          id: 'a',
          features: { density: 0.3, variation: 0, syncopation: 0 },
          grid: [1],
        },
        {
          id: 'b',
          features: { density: 0.7, variation: 0, syncopation: 0 },
          grid: [0],
        },
      ])
      const all = registry.all()
      expect(all.length).toBe(2)
      expect(all.map((p) => p.id).sort()).toEqual(['a', 'b'])
    })
  })

  describe('size', () => {
    it('returns 0 for empty registry', () => {
      expect(registry.size()).toBe(0)
    })

    it('returns correct count', () => {
      registry.register([
        {
          id: 'a',
          features: { density: 0.3, variation: 0, syncopation: 0 },
          grid: [1],
        },
        {
          id: 'b',
          features: { density: 0.7, variation: 0, syncopation: 0 },
          grid: [0],
        },
      ])
      expect(registry.size()).toBe(2)
    })
  })

  describe('findNearest', () => {
    it('returns undefined for empty registry', () => {
      const target: PatternFeatures = {
        density: 0.5,
        variation: 0.5,
        syncopation: 0.5,
      }
      expect(registry.findNearest(target)).toBeUndefined()
    })

    it('finds exact match', () => {
      const pattern: PatternEntry = {
        id: 'exact',
        features: { density: 0.5, variation: 0.5, syncopation: 0.5 },
        grid: [1, 0],
      }
      registry.register(pattern)

      const result = registry.findNearest({
        density: 0.5,
        variation: 0.5,
        syncopation: 0.5,
      })
      expect(result?.id).toBe('exact')
    })

    it('finds closest match', () => {
      registry.register([
        {
          id: 'low',
          features: { density: 0.2, variation: 0, syncopation: 0 },
          grid: [1, 0],
        },
        {
          id: 'high',
          features: { density: 0.8, variation: 0, syncopation: 0 },
          grid: [1, 1],
        },
      ])

      const result = registry.findNearest({
        density: 0.7,
        variation: 0,
        syncopation: 0,
      })
      expect(result?.id).toBe('high')
    })

    it('considers all dimensions', () => {
      registry.register([
        {
          id: 'density-close',
          features: { density: 0.5, variation: 0, syncopation: 0 },
          grid: [1],
        },
        {
          id: 'all-close',
          features: { density: 0.4, variation: 0.4, syncopation: 0.4 },
          grid: [1],
        },
      ])

      const result = registry.findNearest({
        density: 0.5,
        variation: 0.5,
        syncopation: 0.5,
      })
      expect(result?.id).toBe('all-close')
    })
  })

  describe('findWithinRadius', () => {
    it('returns empty array for empty registry', () => {
      const results = registry.findWithinRadius(
        { density: 0.5, variation: 0.5, syncopation: 0.5 },
        0.5
      )
      expect(results).toEqual([])
    })

    it('returns patterns within distance threshold', () => {
      registry.register([
        {
          id: 'close',
          features: { density: 0.5, variation: 0.5, syncopation: 0.5 },
          grid: [1],
        },
        {
          id: 'far',
          features: { density: 0, variation: 0, syncopation: 0 },
          grid: [0],
        },
      ])

      const results = registry.findWithinRadius(
        { density: 0.5, variation: 0.5, syncopation: 0.5 },
        0.5
      )
      expect(results).toHaveLength(1)
      expect(results[0]?.id).toBe('close')
    })

    it('sorts results by distance', () => {
      registry.register([
        {
          id: 'far',
          features: { density: 0.8, variation: 0.5, syncopation: 0.5 },
          grid: [1],
        },
        {
          id: 'close',
          features: { density: 0.5, variation: 0.5, syncopation: 0.5 },
          grid: [1],
        },
        {
          id: 'medium',
          features: { density: 0.6, variation: 0.5, syncopation: 0.5 },
          grid: [1],
        },
      ])

      const results = registry.findWithinRadius(
        { density: 0.5, variation: 0.5, syncopation: 0.5 },
        0.5
      )
      expect(results.map((p) => p.id)).toEqual(['close', 'medium', 'far'])
    })

    it('includes patterns at exactly the radius', () => {
      registry.register([
        {
          id: 'at-radius',
          features: { density: 1.0, variation: 0, syncopation: 0 },
          grid: [1],
        },
      ])

      const results = registry.findWithinRadius(
        { density: 0, variation: 0, syncopation: 0 },
        1.0
      )
      expect(results).toHaveLength(1)
    })
  })

  describe('clear', () => {
    it('removes all patterns', () => {
      registry.register({
        id: 'test',
        features: { density: 0.5, variation: 0.5, syncopation: 0.5 },
        grid: [1],
      })
      registry.clear()
      expect(registry.size()).toBe(0)
      expect(registry.has('test')).toBe(false)
    })
  })
})
