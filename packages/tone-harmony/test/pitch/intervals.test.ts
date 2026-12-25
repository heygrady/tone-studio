import { describe, expect, it } from 'vite-plus/test'

import { applyInterval, semitonesToInterval } from '../../src/pitch/intervals'

describe('intervals', () => {
  describe('applyInterval', () => {
    it('applies named interval', () => {
      expect(applyInterval(60, 'perfect5th')).toBe(67)
      expect(applyInterval(60, 'major3rd')).toBe(64)
      expect(applyInterval(60, 'octave')).toBe(72)
    })

    it('applies numeric interval', () => {
      expect(applyInterval(60, 7)).toBe(67)
      expect(applyInterval(60, -5)).toBe(55)
      expect(applyInterval(60, 0)).toBe(60)
    })

    it('works with compound intervals', () => {
      expect(applyInterval(60, 'major9th')).toBe(74)
      expect(applyInterval(60, 'major13th')).toBe(81)
    })

    it('handles edge cases', () => {
      expect(applyInterval(0, 'octave')).toBe(12)
      expect(applyInterval(127, -12)).toBe(115)
    })
  })

  describe('semitonesToInterval', () => {
    it('returns interval name for known simple intervals', () => {
      expect(semitonesToInterval(0)).toBe('unison')
      expect(semitonesToInterval(4)).toBe('major3rd')
      expect(semitonesToInterval(7)).toBe('perfect5th')
      expect(semitonesToInterval(12)).toBe('unison') // Normalized to 0
    })

    it('normalizes negative semitones', () => {
      expect(semitonesToInterval(-5)).toBe('perfect5th') // -5 → 7
      expect(semitonesToInterval(-12)).toBe('unison')
    })

    it('normalizes values greater than 12', () => {
      expect(semitonesToInterval(14)).toBe('major2nd') // 14 → 2
      expect(semitonesToInterval(24)).toBe('unison') // 24 → 0
    })

    it('returns first match for duplicate values', () => {
      // tritone, augmented4th, and diminished5th all equal 6
      // Should return the first one encountered
      const result = semitonesToInterval(6)
      expect(['tritone', 'augmented4th', 'diminished5th']).toContain(result)
    })
  })
})
