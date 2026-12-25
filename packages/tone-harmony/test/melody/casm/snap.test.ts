import { describe, expect, it } from 'vite-plus/test'
import type { CasmScale } from '../../../src/melody/casm'
import {
  isInCasmScale,
  snapToScale,
  toCasmScale,
} from '../../../src/melody/casm'

describe('melody/casm/snap', () => {
  describe('isInCasmScale', () => {
    const cmajor: CasmScale = { root: 0, intervals: [0, 2, 4, 5, 7, 9, 11] }

    it('returns true for scale tones', () => {
      expect(isInCasmScale(60, cmajor)).toBe(true) // C
      expect(isInCasmScale(62, cmajor)).toBe(true) // D
      expect(isInCasmScale(64, cmajor)).toBe(true) // E
      expect(isInCasmScale(65, cmajor)).toBe(true) // F
      expect(isInCasmScale(67, cmajor)).toBe(true) // G
      expect(isInCasmScale(69, cmajor)).toBe(true) // A
      expect(isInCasmScale(71, cmajor)).toBe(true) // B
    })

    it('returns false for non-scale tones', () => {
      expect(isInCasmScale(61, cmajor)).toBe(false) // C#
      expect(isInCasmScale(63, cmajor)).toBe(false) // D#
      expect(isInCasmScale(66, cmajor)).toBe(false) // F#
      expect(isInCasmScale(68, cmajor)).toBe(false) // G#
      expect(isInCasmScale(70, cmajor)).toBe(false) // A#
    })

    it('works across octaves', () => {
      expect(isInCasmScale(48, cmajor)).toBe(true) // C3
      expect(isInCasmScale(72, cmajor)).toBe(true) // C5
      expect(isInCasmScale(73, cmajor)).toBe(false) // C#5
    })

    it('works with non-C root', () => {
      const gmajor: CasmScale = { root: 7, intervals: [0, 2, 4, 5, 7, 9, 11] }
      expect(isInCasmScale(67, gmajor)).toBe(true) // G
      expect(isInCasmScale(69, gmajor)).toBe(true) // A
      expect(isInCasmScale(71, gmajor)).toBe(true) // B
      expect(isInCasmScale(68, gmajor)).toBe(false) // G#
    })
  })

  describe('snapToScale', () => {
    const cmajor: CasmScale = { root: 0, intervals: [0, 2, 4, 5, 7, 9, 11] }

    it('returns same pitch if already in scale', () => {
      expect(snapToScale(60, cmajor)).toBe(60) // C
      expect(snapToScale(62, cmajor)).toBe(62) // D
      expect(snapToScale(64, cmajor)).toBe(64) // E
    })

    describe('nearest direction', () => {
      it('snaps to nearest scale tone', () => {
        // C#(61) is between C(60) and D(62), equidistant, prefers lower
        expect(snapToScale(61, cmajor, 'nearest')).toBe(60)

        // G#(68) is between G(67) and A(69), equidistant, prefers lower
        expect(snapToScale(68, cmajor, 'nearest')).toBe(67)
      })

      it('prefers lower when equidistant', () => {
        // F#(66) is 1 from F(65) and 1 from G(67), prefers lower
        expect(snapToScale(66, cmajor, 'nearest')).toBe(65)
        // Eb(63) is 1 from D(62) and 1 from E(64), prefers lower
        expect(snapToScale(63, cmajor, 'nearest')).toBe(62)
      })
    })

    describe('up direction', () => {
      it('snaps to next scale tone above', () => {
        expect(snapToScale(61, cmajor, 'up')).toBe(62) // C# -> D
        expect(snapToScale(63, cmajor, 'up')).toBe(64) // D# -> E
        expect(snapToScale(66, cmajor, 'up')).toBe(67) // F# -> G
      })

      it('wraps to next octave if needed', () => {
        // B#/C(72) wraps - A#(70) should go to B(71)
        expect(snapToScale(70, cmajor, 'up')).toBe(71)
      })
    })

    describe('down direction', () => {
      it('snaps to next scale tone below', () => {
        expect(snapToScale(61, cmajor, 'down')).toBe(60) // C# -> C
        expect(snapToScale(63, cmajor, 'down')).toBe(62) // D# -> D
        expect(snapToScale(66, cmajor, 'down')).toBe(65) // F# -> F
      })
    })

    it('handles non-C root', () => {
      const dminor: CasmScale = { root: 2, intervals: [0, 2, 3, 5, 7, 8, 10] }
      // D(62) E(64) F(65) G(67) A(69) Bb(70) C(72)
      // Eb(63) is 1 from D(62) and 1 from E(64), prefers lower
      expect(snapToScale(63, dminor, 'nearest')).toBe(62) // Eb -> D
      // F#(66) is 1 from F(65) and 1 from G(67), prefers lower
      expect(snapToScale(66, dminor, 'nearest')).toBe(65) // F# -> F
    })
  })

  describe('toCasmScale', () => {
    it('creates major scale', () => {
      const scale = toCasmScale(0, 'major')
      expect(scale.root).toBe(0)
      expect(scale.intervals).toEqual([0, 2, 4, 5, 7, 9, 11])
    })

    it('creates minor scale', () => {
      const scale = toCasmScale(9, 'minor')
      expect(scale.root).toBe(9) // A
      expect(scale.intervals).toEqual([0, 2, 3, 5, 7, 8, 10])
    })

    it('creates dorian scale', () => {
      const scale = toCasmScale(2, 'dorian')
      expect(scale.root).toBe(2) // D
      expect(scale.intervals).toEqual([0, 2, 3, 5, 7, 9, 10])
    })

    it('creates phrygian scale', () => {
      const scale = toCasmScale(4, 'phrygian')
      expect(scale.root).toBe(4) // E
      expect(scale.intervals).toEqual([0, 1, 3, 5, 7, 8, 10])
    })

    it('creates lydian scale', () => {
      const scale = toCasmScale(5, 'lydian')
      expect(scale.root).toBe(5) // F
      expect(scale.intervals).toEqual([0, 2, 4, 6, 7, 9, 11])
    })

    it('creates mixolydian scale', () => {
      const scale = toCasmScale(7, 'mixolydian')
      expect(scale.root).toBe(7) // G
      expect(scale.intervals).toEqual([0, 2, 4, 5, 7, 9, 10])
    })

    it('creates aeolian scale', () => {
      const scale = toCasmScale(9, 'aeolian')
      expect(scale.root).toBe(9) // A
      expect(scale.intervals).toEqual([0, 2, 3, 5, 7, 8, 10])
    })

    it('creates locrian scale', () => {
      const scale = toCasmScale(11, 'locrian')
      expect(scale.root).toBe(11) // B
      expect(scale.intervals).toEqual([0, 1, 3, 5, 6, 8, 10])
    })

    it('defaults to major for unknown scale type', () => {
      const scale = toCasmScale(0, 'unknown')
      expect(scale.intervals).toEqual([0, 2, 4, 5, 7, 9, 11])
    })
  })
})
