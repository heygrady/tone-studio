import { describe, expect, it } from 'vite-plus/test'
import {
  addExtension,
  buildAdd9Voicing,
  getExtensionProbability,
  getRegisterFromBrightness,
  selectAtmoVoicingStrategy,
} from '../../src/chords'

describe('chords/strategies', () => {
  describe('buildAdd9Voicing', () => {
    it('adds 9th to voicing', () => {
      const result = buildAdd9Voicing([60, 64, 67])
      expect(result).toEqual([60, 64, 67, 86]) // 9th is at octave offset 1
    })

    it('adds 9th with default octave offset', () => {
      // root (60) + major9th (14) + octaveOffset (12) = 86
      const result = buildAdd9Voicing([60, 64, 67])
      expect(result[3]).toBe(86)
    })

    it('adds 9th with custom octave offset', () => {
      // root (60) + major9th (14) + 0*12 = 74
      const result = buildAdd9Voicing([60, 64, 67], 0)
      expect(result).toEqual([60, 64, 67, 74])
    })

    it('finds correct root from unsorted voicing', () => {
      // Root should be 60 even though array is unsorted
      const result = buildAdd9Voicing([67, 60, 64], 0)
      expect(result).toContain(74) // 60 + 14 = 74
    })
  })

  describe('addExtension', () => {
    it('adds 9th', () => {
      // root (60) + major9th (14) + octaveOffset (12) = 86
      expect(addExtension([60, 64, 67], '9')).toEqual([60, 64, 67, 86])
    })

    it('adds 9th with zero offset', () => {
      expect(addExtension([60, 64, 67], '9', 0)).toEqual([60, 64, 67, 74])
    })

    it('adds 11th', () => {
      // root (60) + perfect11th (17) + octaveOffset (12) = 89
      expect(addExtension([60, 64, 67], '11')).toEqual([60, 64, 67, 89])
    })

    it('adds 11th with zero offset', () => {
      expect(addExtension([60, 64, 67], '11', 0)).toEqual([60, 64, 67, 77])
    })

    it('adds 13th', () => {
      // root (60) + major13th (21) + octaveOffset (12) = 93
      expect(addExtension([60, 64, 67], '13')).toEqual([60, 64, 67, 93])
    })

    it('adds 13th with zero offset', () => {
      expect(addExtension([60, 64, 67], '13', 0)).toEqual([60, 64, 67, 81])
    })

    it('handles empty voicing', () => {
      expect(addExtension([], '9')).toEqual([])
    })
  })

  describe('selectAtmoVoicingStrategy', () => {
    it('returns cluster for call state with high tension', () => {
      expect(selectAtmoVoicingStrategy('call', 0.7, 0.5)).toBe('cluster')
    })

    it('returns sus4 for response state late in phrase', () => {
      expect(selectAtmoVoicingStrategy('response', 0.3, 0.8)).toBe('sus4')
    })

    it('returns extended for medium-high tension', () => {
      expect(selectAtmoVoicingStrategy('call', 0.55, 0.5)).toBe('extended')
    })

    it('returns quartal as default', () => {
      expect(selectAtmoVoicingStrategy('response', 0.3, 0.3)).toBe('quartal')
    })
  })

  describe('getExtensionProbability', () => {
    it('returns higher probability for call state', () => {
      const callProb = getExtensionProbability(0.5, 'call')
      const responseProb = getExtensionProbability(0.5, 'response')
      expect(callProb).toBeGreaterThan(responseProb)
    })

    it('caps at 0.7', () => {
      expect(getExtensionProbability(1.0, 'call')).toBeLessThanOrEqual(0.7)
    })

    it('returns low probability at low tension', () => {
      expect(getExtensionProbability(0.1, 'response')).toBeLessThan(0.1)
    })

    it('scales with tension', () => {
      const low = getExtensionProbability(0.2, 'call')
      const high = getExtensionProbability(0.8, 'call')
      expect(high).toBeGreaterThan(low)
    })
  })

  describe('getRegisterFromBrightness', () => {
    it('returns lower register for low brightness', () => {
      const result = getRegisterFromBrightness(0)
      expect(result.minPitch).toBe(48)
      expect(result.maxPitch).toBe(72)
      expect(result.targetOctave).toBe(4)
    })

    it('returns higher register for high brightness', () => {
      const result = getRegisterFromBrightness(1)
      expect(result.minPitch).toBe(60)
      expect(result.maxPitch).toBe(84)
      expect(result.targetOctave).toBe(5)
    })

    it('returns mid register for mid brightness', () => {
      const result = getRegisterFromBrightness(0.5)
      expect(result.minPitch).toBe(54)
      expect(result.maxPitch).toBe(78)
    })

    it('clamps values below 0', () => {
      const result = getRegisterFromBrightness(-0.5)
      expect(result.minPitch).toBe(48)
    })

    it('clamps values above 1', () => {
      const result = getRegisterFromBrightness(1.5)
      expect(result.minPitch).toBe(60)
    })
  })
})
