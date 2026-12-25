import { describe, expect, it } from 'vite-plus/test'
import {
  buildFromFormula,
  buildPowerChord,
  buildRootlessVoicing,
  buildSeventh,
  buildSus2Voicing,
  buildSus4Voicing,
  buildTriad,
  setVoicingOctave,
  transposeVoicing,
} from '../../src/chords'

describe('chords/voicings', () => {
  describe('buildTriad', () => {
    it('builds major triad', () => {
      expect(buildTriad(60, 'major')).toEqual([60, 64, 67])
    })

    it('builds minor triad', () => {
      expect(buildTriad(60, 'minor')).toEqual([60, 63, 67])
    })

    it('builds diminished triad', () => {
      expect(buildTriad(60, 'diminished')).toEqual([60, 63, 66])
    })

    it('builds augmented triad', () => {
      expect(buildTriad(60, 'augmented')).toEqual([60, 64, 68])
    })

    it('builds suspended triad (sus4)', () => {
      expect(buildTriad(60, 'suspended')).toEqual([60, 65, 67])
    })

    it('builds triads from different roots', () => {
      // D major
      expect(buildTriad(62, 'major')).toEqual([62, 66, 69])
      // F minor
      expect(buildTriad(65, 'minor')).toEqual([65, 68, 72])
    })
  })

  describe('buildSeventh', () => {
    it('builds major 7th', () => {
      expect(buildSeventh(60, 'major')).toEqual([60, 64, 67, 71])
    })

    it('builds minor 7th', () => {
      expect(buildSeventh(60, 'minor')).toEqual([60, 63, 67, 70])
    })

    it('builds diminished 7th', () => {
      // Dim7 adds major 6th (9 semitones) to diminished triad
      expect(buildSeventh(60, 'diminished')).toEqual([60, 63, 66, 69])
    })

    it('builds augmented major 7th', () => {
      expect(buildSeventh(60, 'augmented')).toEqual([60, 64, 68, 71])
    })

    it('builds 7sus4', () => {
      expect(buildSeventh(60, 'suspended')).toEqual([60, 65, 67, 70])
    })
  })

  describe('buildFromFormula', () => {
    it('builds from maj7 formula', () => {
      expect(buildFromFormula(60, 'maj7')).toEqual([60, 64, 67, 71])
    })

    it('builds from 9 formula', () => {
      expect(buildFromFormula(60, '9')).toEqual([60, 64, 67, 70, 74])
    })

    it('builds from 13 formula', () => {
      expect(buildFromFormula(60, '13')).toEqual([60, 64, 67, 70, 74, 77, 81])
    })

    it('builds from m7b5 formula', () => {
      expect(buildFromFormula(60, 'm7b5')).toEqual([60, 63, 66, 70])
    })

    it('defaults to major for unknown formula', () => {
      expect(buildFromFormula(60, 'unknown')).toEqual([60, 64, 67])
    })

    it('works with different roots', () => {
      // G7
      expect(buildFromFormula(67, '7')).toEqual([67, 71, 74, 77])
    })
  })

  describe('buildSus2Voicing', () => {
    it('builds sus2', () => {
      expect(buildSus2Voicing(60)).toEqual([60, 62, 67])
    })

    it('builds sus2 from different root', () => {
      // Dsus2
      expect(buildSus2Voicing(62)).toEqual([62, 64, 69])
    })
  })

  describe('buildSus4Voicing', () => {
    it('builds sus4', () => {
      expect(buildSus4Voicing(60)).toEqual([60, 65, 67])
    })

    it('builds sus4 from different root', () => {
      // Gsus4
      expect(buildSus4Voicing(67)).toEqual([67, 72, 74])
    })
  })

  describe('buildPowerChord', () => {
    it('builds basic power chord', () => {
      expect(buildPowerChord(60)).toEqual([60, 67])
    })

    it('builds power chord with octave', () => {
      expect(buildPowerChord(60, true)).toEqual([60, 67, 72])
    })

    it('builds power chord from different root', () => {
      // E5
      expect(buildPowerChord(40)).toEqual([40, 47])
      expect(buildPowerChord(40, true)).toEqual([40, 47, 52])
    })
  })

  describe('buildRootlessVoicing', () => {
    it('removes lowest note', () => {
      expect(buildRootlessVoicing([60, 64, 67, 72])).toEqual([64, 67, 72])
    })

    it('handles unsorted input', () => {
      // Should sort first, then remove lowest
      expect(buildRootlessVoicing([67, 60, 64])).toEqual([64, 67])
    })

    it('handles single note', () => {
      expect(buildRootlessVoicing([60])).toEqual([60])
    })

    it('handles empty voicing', () => {
      expect(buildRootlessVoicing([])).toEqual([])
    })

    it('handles two notes', () => {
      expect(buildRootlessVoicing([60, 67])).toEqual([67])
    })
  })

  describe('transposeVoicing', () => {
    it('transposes up', () => {
      expect(transposeVoicing([60, 64, 67], 5)).toEqual([65, 69, 72])
    })

    it('transposes down', () => {
      expect(transposeVoicing([60, 64, 67], -3)).toEqual([57, 61, 64])
    })

    it('transposes by octave', () => {
      expect(transposeVoicing([60, 64, 67], 12)).toEqual([72, 76, 79])
    })

    it('handles empty voicing', () => {
      expect(transposeVoicing([], 5)).toEqual([])
    })
  })

  describe('setVoicingOctave', () => {
    it('moves voicing to target octave', () => {
      // C4 major → C5 major
      const result = setVoicingOctave([60, 64, 67], 5)
      expect(result).toEqual([72, 76, 79])
    })

    it('moves voicing down', () => {
      // C4 major → C3 major
      const result = setVoicingOctave([60, 64, 67], 3)
      expect(result).toEqual([48, 52, 55])
    })

    it('handles empty voicing', () => {
      expect(setVoicingOctave([], 5)).toEqual([])
    })

    it('handles voicing already in target octave', () => {
      // C4 major → C4 (no change)
      const result = setVoicingOctave([60, 64, 67], 4)
      expect(result).toEqual([60, 64, 67])
    })

    it('preserves intervals when moving octave', () => {
      const original = [60, 64, 67, 71] // Cmaj7
      const moved = setVoicingOctave(original, 3)

      // Check intervals are preserved
      const originalRoot = original[0] ?? 0
      const movedRoot = moved[0] ?? 0
      const originalIntervals = original.map((n) => n - originalRoot)
      const movedIntervals = moved.map((n) => n - movedRoot)
      expect(movedIntervals).toEqual(originalIntervals)
    })
  })
})
