import { describe, expect, it } from 'vite-plus/test'
import type {
  CasmChordVoicing,
  CasmScale,
  PatternData,
} from '../../../src/melody/casm'
import {
  isCasmChordTone,
  notesToCasmChord,
  snapToChordTones,
  transposeToChord,
} from '../../../src/melody/casm'

describe('melody/casm/transpose', () => {
  describe('transposeToChord', () => {
    const cmajorChord: CasmChordVoicing = { root: 0, intervals: [0, 4, 7] }
    const gmajorChord: CasmChordVoicing = { root: 7, intervals: [0, 4, 7] }
    const cmajorScale: CasmScale = {
      root: 0,
      intervals: [0, 2, 4, 5, 7, 9, 11],
    }

    const pattern: PatternData = {
      events: [
        { pitch: 60, time: 0, duration: 0.5, velocity: 100 },
        { pitch: 64, time: 0.5, duration: 0.5, velocity: 100 },
        { pitch: 67, time: 1, duration: 0.5, velocity: 100 },
      ],
    }

    describe('root-trans mode', () => {
      it('transposes pattern relative to chord root', () => {
        const result = transposeToChord(
          pattern,
          gmajorChord,
          cmajorScale,
          'root-trans'
        )

        // Original: C(60), E(64), G(67)
        // G is +7 from C, so transpose all by +7
        expect(result.events[0]?.pitch).toBe(67) // C -> G
        expect(result.events[1]?.pitch).toBe(71) // E -> B
        expect(result.events[2]?.pitch).toBe(74) // G -> D
      })

      it('preserves other event properties', () => {
        const result = transposeToChord(
          pattern,
          gmajorChord,
          cmajorScale,
          'root-trans'
        )

        expect(result.events[0]?.time).toBe(0)
        expect(result.events[0]?.duration).toBe(0.5)
        expect(result.events[0]?.velocity).toBe(100)
      })
    })

    describe('root-fixed mode', () => {
      it('keeps pitch unchanged', () => {
        const result = transposeToChord(
          pattern,
          gmajorChord,
          cmajorScale,
          'root-fixed'
        )

        expect(result.events[0]?.pitch).toBe(60)
        expect(result.events[1]?.pitch).toBe(64)
        expect(result.events[2]?.pitch).toBe(67)
      })
    })

    describe('guitar mode', () => {
      it('maps pitches to nearest chord tones', () => {
        const patternWithNonChordTones: PatternData = {
          events: [
            { pitch: 62, time: 0, duration: 0.5, velocity: 100 }, // D (non-chord tone)
          ],
        }

        const result = transposeToChord(
          patternWithNonChordTones,
          cmajorChord, // C E G
          cmajorScale,
          'guitar'
        )

        // D(62) should snap to C(60) or E(64), nearest is C(60) by pitch class distance
        expect([60, 64]).toContain(result.events[0]?.pitch)
      })
    })

    it('handles empty pattern', () => {
      const emptyPattern: PatternData = { events: [] }
      const result = transposeToChord(
        emptyPattern,
        cmajorChord,
        cmajorScale,
        'root-trans'
      )
      expect(result.events).toEqual([])
    })
  })

  describe('isCasmChordTone', () => {
    const cmajor: CasmChordVoicing = { root: 0, intervals: [0, 4, 7] }

    it('returns true for chord tones', () => {
      expect(isCasmChordTone(60, cmajor)).toBe(true) // C
      expect(isCasmChordTone(64, cmajor)).toBe(true) // E
      expect(isCasmChordTone(67, cmajor)).toBe(true) // G
    })

    it('returns true for chord tones in different octaves', () => {
      expect(isCasmChordTone(48, cmajor)).toBe(true) // C3
      expect(isCasmChordTone(72, cmajor)).toBe(true) // C5
      expect(isCasmChordTone(76, cmajor)).toBe(true) // E5
    })

    it('returns false for non-chord tones', () => {
      expect(isCasmChordTone(62, cmajor)).toBe(false) // D
      expect(isCasmChordTone(65, cmajor)).toBe(false) // F
      expect(isCasmChordTone(69, cmajor)).toBe(false) // A
    })
  })

  describe('snapToChordTones', () => {
    const cmajor: CasmChordVoicing = { root: 0, intervals: [0, 4, 7] }

    it('returns same pitch if already chord tone', () => {
      expect(snapToChordTones(60, cmajor)).toBe(60) // C
      expect(snapToChordTones(64, cmajor)).toBe(64) // E
    })

    it('snaps to nearest chord tone', () => {
      // D(62) - equidistant from C(60) and E(64), snaps to nearest by pitch class
      const snapped = snapToChordTones(62, cmajor)
      expect([60, 64]).toContain(snapped)
    })

    it('preserves octave', () => {
      // D5(74) should snap to C5(72) or E5(76)
      const snapped = snapToChordTones(74, cmajor)
      expect(snapped).toBeGreaterThanOrEqual(72)
      expect(snapped).toBeLessThanOrEqual(79)
    })
  })

  describe('notesToCasmChord', () => {
    it('extracts root and intervals from MIDI notes', () => {
      const notes = [60, 64, 67] // C E G
      const chord = notesToCasmChord(notes)

      expect(chord.root).toBe(0) // C
      expect(chord.intervals).toEqual([0, 4, 7])
    })

    it('sorts notes before processing', () => {
      const notes = [67, 60, 64] // G C E (unsorted)
      const chord = notesToCasmChord(notes)

      expect(chord.root).toBe(0) // C (lowest)
      expect(chord.intervals).toEqual([0, 4, 7])
    })

    it('handles notes across octaves', () => {
      const notes = [48, 64, 79] // C3, E4, G5
      const chord = notesToCasmChord(notes)

      expect(chord.root).toBe(0)
      expect(chord.intervals).toEqual([0, 4, 7])
    })

    it('returns default major chord for empty input', () => {
      const chord = notesToCasmChord([])

      expect(chord.root).toBe(0)
      expect(chord.intervals).toEqual([0, 4, 7])
    })

    it('handles minor chord', () => {
      const notes = [57, 60, 64] // A C E (Am)
      const chord = notesToCasmChord(notes)

      expect(chord.root).toBe(9) // A
      expect(chord.intervals).toEqual([0, 3, 7])
    })
  })
})
