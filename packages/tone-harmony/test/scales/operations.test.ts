import { describe, expect, it } from 'vite-plus/test'

import {
  getParallelScale,
  getRelativeScale,
  getScale,
  getScaleDegree,
  getScaleNotes,
  isInScale,
  quantizeToScale,
  SCALES,
} from '../../src/scales'

describe('scales', () => {
  describe('getScaleNotes', () => {
    it('returns C major scale from C4', () => {
      const notes = getScaleNotes(60, 'major')
      expect(notes).toEqual([60, 62, 64, 65, 67, 69, 71])
    })

    it('returns A minor scale from A4', () => {
      const notes = getScaleNotes(69, 'minor')
      expect(notes).toEqual([69, 71, 72, 74, 76, 77, 79])
    })

    it('returns multiple octaves', () => {
      const notes = getScaleNotes(60, 'major', 2)
      expect(notes).toHaveLength(14)
      expect(notes[7]).toBe(72) // C5
      expect(notes[13]).toBe(83) // B5
    })

    it('accepts interval array', () => {
      const notes = getScaleNotes(60, [0, 2, 4])
      expect(notes).toEqual([60, 62, 64])
    })

    it('defaults to major for unknown scale name', () => {
      const notes = getScaleNotes(60, 'unknown' as never)
      expect(notes).toEqual([60, 62, 64, 65, 67, 69, 71])
    })

    it('returns pentatonic scale correctly', () => {
      const notes = getScaleNotes(60, 'minorPentatonic')
      expect(notes).toEqual([60, 63, 65, 67, 70])
    })
  })

  describe('getScaleDegree', () => {
    it('returns degree for scale tones', () => {
      expect(getScaleDegree(60, 60, 'major')).toBe(1) // C is 1st
      expect(getScaleDegree(62, 60, 'major')).toBe(2) // D is 2nd
      expect(getScaleDegree(64, 60, 'major')).toBe(3) // E is 3rd
      expect(getScaleDegree(65, 60, 'major')).toBe(4) // F is 4th
      expect(getScaleDegree(67, 60, 'major')).toBe(5) // G is 5th
      expect(getScaleDegree(69, 60, 'major')).toBe(6) // A is 6th
      expect(getScaleDegree(71, 60, 'major')).toBe(7) // B is 7th
    })

    it('returns 0 for non-scale tones', () => {
      expect(getScaleDegree(61, 60, 'major')).toBe(0) // C#
      expect(getScaleDegree(63, 60, 'major')).toBe(0) // Eb
      expect(getScaleDegree(66, 60, 'major')).toBe(0) // F#
    })

    it('handles octave equivalence', () => {
      expect(getScaleDegree(72, 60, 'major')).toBe(1) // C5 is still 1st
      expect(getScaleDegree(74, 60, 'major')).toBe(2) // D5 is still 2nd
      expect(getScaleDegree(48, 60, 'major')).toBe(1) // C3 is still 1st
    })

    it('works with interval array', () => {
      expect(getScaleDegree(60, 60, [0, 2, 4])).toBe(1)
      expect(getScaleDegree(62, 60, [0, 2, 4])).toBe(2)
      expect(getScaleDegree(64, 60, [0, 2, 4])).toBe(3)
      expect(getScaleDegree(65, 60, [0, 2, 4])).toBe(0) // Not in scale
    })
  })

  describe('isInScale', () => {
    it('returns true for scale tones', () => {
      expect(isInScale(60, 60, 'major')).toBe(true)
      expect(isInScale(62, 60, 'major')).toBe(true)
      expect(isInScale(64, 60, 'major')).toBe(true)
    })

    it('returns false for non-scale tones', () => {
      expect(isInScale(61, 60, 'major')).toBe(false)
      expect(isInScale(63, 60, 'major')).toBe(false)
      expect(isInScale(66, 60, 'major')).toBe(false)
    })

    it('handles different scales', () => {
      // C minor: C, D, Eb, F, G, Ab, Bb
      expect(isInScale(63, 60, 'minor')).toBe(true) // Eb
      expect(isInScale(64, 60, 'minor')).toBe(false) // E
    })

    it('handles octave equivalence', () => {
      expect(isInScale(72, 60, 'major')).toBe(true) // C5
      expect(isInScale(73, 60, 'major')).toBe(false) // C#5
    })
  })

  describe('quantizeToScale', () => {
    it('returns pitch unchanged if in scale', () => {
      expect(quantizeToScale(60, 60, 'major')).toBe(60)
      expect(quantizeToScale(62, 60, 'major')).toBe(62)
      expect(quantizeToScale(64, 60, 'major')).toBe(64)
    })

    it('snaps to nearest scale tone (up preferred)', () => {
      // C# is 1 semitone from C and D, prefers up → D
      expect(quantizeToScale(61, 60, 'major')).toBe(62)
      // Eb is 1 from D and E, prefers up → E
      expect(quantizeToScale(63, 60, 'major')).toBe(64)
    })

    it('respects preferUp parameter', () => {
      // C# (61) - equidistant from C(60) and D(62)
      expect(quantizeToScale(61, 60, 'major', true)).toBe(62) // → D
      expect(quantizeToScale(61, 60, 'major', false)).toBe(60) // → C
    })

    it('snaps to closer note when not equidistant', () => {
      // F# (66) is 1 from G, 2 from F → snaps to G
      expect(quantizeToScale(66, 60, 'major')).toBe(67)
    })

    it('handles octave boundaries', () => {
      expect(quantizeToScale(73, 60, 'major')).toBe(74) // C#5 → D5
    })

    it('handles pitches below root', () => {
      // C#3 (49) is equidistant from C3 (48) and D3 (50)
      // With preferUp=true (default), snaps to D3
      expect(quantizeToScale(49, 60, 'major')).toBe(50)
      // With preferUp=false, snaps to C3
      expect(quantizeToScale(49, 60, 'major', false)).toBe(48)
    })

    it('works with different scales', () => {
      // In C minor, E natural (64) is equidistant from Eb (63) and F (65)
      // With preferUp=true (default), snaps to F
      expect(quantizeToScale(64, 60, 'minor')).toBe(65)
      // With preferUp=false, snaps to Eb
      expect(quantizeToScale(64, 60, 'minor', false)).toBe(63)
    })
  })

  describe('getScale', () => {
    it('returns scale by name', () => {
      expect(getScale('minor')).toEqual([0, 2, 3, 5, 7, 8, 10])
      expect(getScale('major')).toEqual([0, 2, 4, 5, 7, 9, 11])
    })

    it('returns major for unknown scales', () => {
      expect(getScale('unknown')).toEqual(SCALES.major)
    })

    it('returns all defined scales', () => {
      expect(getScale('dorian')).toEqual(SCALES.dorian)
      expect(getScale('blues')).toEqual(SCALES.blues)
      expect(getScale('wholeTone')).toEqual(SCALES.wholeTone)
    })
  })

  describe('getRelativeScale', () => {
    it('returns relative minor of major', () => {
      const result = getRelativeScale(60, 'major') // C major
      expect(result.root).toBe(57) // A
      expect(result.scale).toBe('minor')
    })

    it('returns relative major of minor', () => {
      const result = getRelativeScale(57, 'minor') // A minor
      expect(result.root).toBe(60) // C
      expect(result.scale).toBe('major')
    })

    it('handles ionian as major', () => {
      const result = getRelativeScale(60, 'ionian')
      expect(result.root).toBe(57)
      expect(result.scale).toBe('minor')
    })

    it('handles aeolian as minor', () => {
      const result = getRelativeScale(57, 'aeolian')
      expect(result.root).toBe(60)
      expect(result.scale).toBe('major')
    })

    it('works with different roots', () => {
      // G major → E minor
      const result = getRelativeScale(67, 'major')
      expect(result.root).toBe(64)
      expect(result.scale).toBe('minor')
    })
  })

  describe('getParallelScale', () => {
    it('returns parallel minor', () => {
      const result = getParallelScale(60, 'major')
      expect(result.root).toBe(60)
      expect(result.scale).toBe('minor')
    })

    it('returns parallel major', () => {
      const result = getParallelScale(60, 'minor')
      expect(result.root).toBe(60)
      expect(result.scale).toBe('major')
    })

    it('preserves root pitch', () => {
      const result = getParallelScale(67, 'major') // G major → G minor
      expect(result.root).toBe(67)
      expect(result.scale).toBe('minor')
    })
  })
})
