import { beforeEach, describe, expect, it } from 'vite-plus/test'
import {
  type HarmonicPhraseEntry,
  PhraseRegistry,
} from '../../../../src/progression/phrases'

describe('progression/phrases/registry/management', () => {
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

  describe('register', () => {
    it('adds a phrase to the registry', () => {
      registry.register(testPhrase)
      expect(registry.size()).toBe(1)
    })

    it('allows multiple registrations', () => {
      registry.register(testPhrase)
      registry.register({
        ...testPhrase,
        progression: ['I', 'IV'],
        metadata: { name: 'Second', style: 'pop' },
      })
      expect(registry.size()).toBe(2)
    })

    it('auto-generates id if not provided', () => {
      registry.register(testPhrase)
      const all = registry.all()
      expect(all[0]?.id).toBeDefined()
      expect(all[0]?.id).toBe('pop-I-V-vi-IV')
    })

    it('uses provided id if given', () => {
      registry.register({ ...testPhrase, id: 'custom-id' })
      const all = registry.all()
      expect(all[0]?.id).toBe('custom-id')
    })
  })

  describe('registerMany', () => {
    it('adds multiple phrases', () => {
      const phrases: HarmonicPhraseEntry[] = [
        testPhrase,
        {
          ...testPhrase,
          progression: ['I', 'IV'],
          metadata: { name: 'Second' },
        },
        {
          ...testPhrase,
          progression: ['V', 'I'],
          metadata: { name: 'Third' },
        },
      ]
      registry.registerMany(phrases)
      expect(registry.size()).toBe(3)
    })
  })

  describe('get', () => {
    it('returns phrase by ID', () => {
      registry.register(testPhrase)
      const all = registry.all()
      const id = all[0]?.id
      expect(id).toBeDefined()
      expect(registry.get(id ?? '')).toBeDefined()
      expect(registry.get(id ?? '')?.progression).toEqual([
        'I',
        'V',
        'vi',
        'IV',
      ])
    })

    it('returns undefined for unknown ID', () => {
      expect(registry.get('unknown')).toBeUndefined()
    })
  })

  describe('has', () => {
    it('returns true for registered phrase', () => {
      registry.register(testPhrase)
      const id = registry.all()[0]?.id
      expect(id).toBeDefined()
      expect(registry.has(id ?? '')).toBe(true)
    })

    it('returns false for unknown ID', () => {
      expect(registry.has('unknown')).toBe(false)
    })
  })

  describe('all', () => {
    it('returns all registered phrases', () => {
      registry.register(testPhrase)
      const all = registry.all()
      expect(all.length).toBe(1)
      expect(all[0]?.progression).toEqual(testPhrase.progression)
    })

    it('returns a copy (not the original array)', () => {
      registry.register(testPhrase)
      const all = registry.all()
      all.push(testPhrase)
      expect(registry.size()).toBe(1) // Original unchanged
    })
  })

  describe('size', () => {
    it('returns 0 for empty registry', () => {
      expect(registry.size()).toBe(0)
    })

    it('returns count of registered phrases', () => {
      registry.registerMany([
        {
          progression: ['I'],
          features: { tension: 0.1, brightness: 0.5, complexity: 0.2 },
        },
        {
          progression: ['V'],
          features: { tension: 0.3, brightness: 0.6, complexity: 0.4 },
        },
      ])
      expect(registry.size()).toBe(2)
    })
  })

  describe('clear', () => {
    it('removes all phrases', () => {
      registry.register(testPhrase)
      expect(registry.size()).toBe(1)
      registry.clear()
      expect(registry.size()).toBe(0)
      expect(registry.all()).toEqual([])
    })
  })
})
