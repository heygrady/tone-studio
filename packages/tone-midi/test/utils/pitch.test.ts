import { describe, expect, test } from 'vite-plus/test'

import {
  A440_MIDI,
  frequencyToMidi,
  frequencyToMidiWithCents,
  getOctave,
  getPitchClass,
  MIDDLE_C,
  type MidiNote,
  midiToFrequency,
  midiToNoteName,
  noteNameToMidi,
  parseNoteName,
  transposeNote,
} from '../../src/index.js'

describe('noteConversion', () => {
  describe('midiToFrequency', () => {
    test('converts A440 correctly', () => {
      expect(midiToFrequency(A440_MIDI)).toBeCloseTo(440, 2)
    })

    test('converts middle C correctly', () => {
      expect(midiToFrequency(MIDDLE_C)).toBeCloseTo(261.63, 2)
    })

    test('handles edge cases', () => {
      // MIDI 0 = C-1
      expect(midiToFrequency(0 as MidiNote)).toBeCloseTo(8.18, 2)
      // MIDI 127 = G9
      expect(midiToFrequency(127 as MidiNote)).toBeCloseTo(12543.85, 2)
    })

    test('octave doubling', () => {
      // A5 should be exactly 2x A4
      const a4 = midiToFrequency(69 as MidiNote)
      const a5 = midiToFrequency(81 as MidiNote)
      expect(a5).toBeCloseTo(a4 * 2, 2)
    })
  })

  describe('frequencyToMidi', () => {
    test('converts A440 correctly', () => {
      expect(frequencyToMidi(440)).toBe(A440_MIDI)
    })

    test('converts middle C correctly', () => {
      expect(frequencyToMidi(261.63)).toBe(MIDDLE_C)
    })

    test('rounds to nearest semitone', () => {
      // 450 Hz is between A4 (440) and A#4 (466.16)
      // log2(450/440) = 0.0325, so 69 + 12*0.0325 = 69.39
      // Rounds to 69 (A4)
      expect(frequencyToMidi(450)).toBe(69)

      // 470 Hz is closer to A#4 (466.16)
      expect(frequencyToMidi(470)).toBe(70)
    })

    test('clamps to valid MIDI range', () => {
      expect(frequencyToMidi(1)).toBe(0)
      expect(frequencyToMidi(20000)).toBe(127)
    })

    test('round-trip conversion', () => {
      // Keeping one representative round-trip test as per pruning plan
      const midi = 69 as MidiNote
      const freq = midiToFrequency(midi)
      const back = frequencyToMidi(freq)
      expect(back).toBe(midi)
    })
  })

  describe('frequencyToMidiWithCents', () => {
    test('exact semitones have zero cents', () => {
      const result = frequencyToMidiWithCents(440)
      expect(result.note).toBe(69)
      expect(result.cents).toBeCloseTo(0, 1)
    })

    test('slightly sharp frequencies', () => {
      // 445 Hz is slightly sharp of A4
      const result = frequencyToMidiWithCents(445)
      expect(result.note).toBe(69)
      expect(result.cents).toBeGreaterThan(0)
      expect(result.cents).toBeLessThan(50)
    })

    test('slightly flat frequencies', () => {
      // 435 Hz is slightly flat of A4
      const result = frequencyToMidiWithCents(435)
      expect(result.note).toBe(69)
      expect(result.cents).toBeLessThan(0)
      expect(result.cents).toBeGreaterThan(-50)
    })

    test('cents stay within -50 to +50 range', () => {
      // Slightly sharp of A4
      const sharp = frequencyToMidiWithCents(440 * 1.01)
      expect(sharp.cents).toBeGreaterThan(0)
      expect(sharp.cents).toBeLessThan(50)

      // Slightly flat of A4
      const flat = frequencyToMidiWithCents(440 * 0.99)
      expect(flat.cents).toBeLessThan(0)
      expect(flat.cents).toBeGreaterThan(-50)

      // Extreme edge cases (approaching +/- 50 cents)
      const sharpEdge = frequencyToMidiWithCents(440 * 1.029)
      expect(sharpEdge.cents).toBeLessThan(50)

      const flatEdge = frequencyToMidiWithCents(440 * 0.972)
      expect(flatEdge.cents).toBeGreaterThan(-50)
    })
  })

  describe('midiToNoteName', () => {
    test('converts middle C', () => {
      expect(midiToNoteName(MIDDLE_C)).toBe('C4')
    })

    test('converts A440', () => {
      expect(midiToNoteName(A440_MIDI)).toBe('A4')
    })

    test('supports sharps and flats', () => {
      expect(midiToNoteName(61 as MidiNote)).toBe('C#4')
      expect(midiToNoteName(61 as MidiNote, true)).toBe('Db4')
    })

    test('handles octave boundaries', () => {
      expect(midiToNoteName(0 as MidiNote)).toBe('C-1')
      expect(midiToNoteName(12 as MidiNote)).toBe('C0')
      expect(midiToNoteName(24 as MidiNote)).toBe('C1')
      expect(midiToNoteName(127 as MidiNote)).toBe('G9')
    })

    test('chromatic notes match expected names', () => {
      // Test representative sharp and flat cases
      expect(midiToNoteName(60 as MidiNote)).toBe('C4')
      expect(midiToNoteName(61 as MidiNote)).toBe('C#4')
      expect(midiToNoteName(61 as MidiNote, true)).toBe('Db4')
      expect(midiToNoteName(71 as MidiNote)).toBe('B4')
    })
  })

  describe('parseNoteName', () => {
    test('parses simple note names', () => {
      expect(parseNoteName('C4')).toEqual({
        pitchClass: 0,
        octave: 4,
      })
      expect(parseNoteName('A4')).toEqual({
        pitchClass: 9,
        octave: 4,
      })
    })

    test('parses sharps', () => {
      expect(parseNoteName('C#4')).toEqual({
        pitchClass: 1,
        octave: 4,
      })
      expect(parseNoteName('F#4')).toEqual({
        pitchClass: 6,
        octave: 4,
      })
    })

    test('parses flats', () => {
      expect(parseNoteName('Db4')).toEqual({
        pitchClass: 1,
        octave: 4,
      })
      expect(parseNoteName('Bb4')).toEqual({
        pitchClass: 10,
        octave: 4,
      })
    })

    test('handles negative octaves', () => {
      expect(parseNoteName('C-1')).toEqual({
        pitchClass: 0,
        octave: -1,
      })
    })

    test('is case-insensitive', () => {
      expect(parseNoteName('c4')).toEqual({
        pitchClass: 0,
        octave: 4,
      })
      expect(parseNoteName('C4')).toEqual({
        pitchClass: 0,
        octave: 4,
      })
    })

    test('throws on invalid format', () => {
      expect(() => parseNoteName('X4')).toThrow('Invalid note name')
      expect(() => parseNoteName('C')).toThrow('Invalid note name')
      expect(() => parseNoteName('4')).toThrow('Invalid note name')
      expect(() => parseNoteName('')).toThrow('Invalid note name')
    })

    test('throws on out-of-range octave', () => {
      expect(() => parseNoteName('C-2')).toThrow('Octave out of range')
      expect(() => parseNoteName('C10')).toThrow('Octave out of range')
    })

    test('handles enharmonic wrapping', () => {
      // E# wraps to F (pitch class 5)
      expect(parseNoteName('E#4')).toEqual({
        pitchClass: 5,
        octave: 4,
      })

      // Cb wraps to B (pitch class 11)
      expect(parseNoteName('Cb4')).toEqual({
        pitchClass: 11,
        octave: 4,
      })
    })
  })

  describe('noteNameToMidi', () => {
    test('converts note names to MIDI', () => {
      expect(noteNameToMidi('C4')).toBe(60)
      expect(noteNameToMidi('A4')).toBe(69)
    })

    test('handles sharps and flats', () => {
      expect(noteNameToMidi('C#4')).toBe(61)
      expect(noteNameToMidi('Db4')).toBe(61)
    })

    test('handles negative octaves', () => {
      expect(noteNameToMidi('C-1')).toBe(0)
    })

    test('is case-insensitive', () => {
      expect(noteNameToMidi('c4')).toBe(60)
      expect(noteNameToMidi('C4')).toBe(60)
    })

    test('handles all octaves', () => {
      expect(noteNameToMidi('C-1')).toBe(0)
      expect(noteNameToMidi('C0')).toBe(12)
      expect(noteNameToMidi('C1')).toBe(24)
      expect(noteNameToMidi('C4')).toBe(60)
      expect(noteNameToMidi('G9')).toBe(127)
    })

    test('throws on out-of-range notes', () => {
      // C-2 fails at octave validation
      expect(() => noteNameToMidi('C-2')).toThrow('Octave out of range')
      // G#9 = MIDI 128 (out of range)
      expect(() => noteNameToMidi('G#9')).toThrow('out of MIDI range')
    })

    test('round-trip conversion', () => {
      // Keeping one representative round-trip test as per pruning plan
      const midi = 60 as MidiNote
      const name = midiToNoteName(midi)
      const back = noteNameToMidi(name)
      expect(back).toBe(midi)
    })
  })

  describe('transposeNote', () => {
    test('transposes up', () => {
      expect(transposeNote(60 as MidiNote, 12)).toBe(72)
      expect(transposeNote(60 as MidiNote, 7)).toBe(67)
    })

    test('transposes down', () => {
      expect(transposeNote(60 as MidiNote, -12)).toBe(48)
      expect(transposeNote(60 as MidiNote, -7)).toBe(53)
    })

    test('clamps to max', () => {
      expect(transposeNote(120 as MidiNote, 20)).toBe(127)
      expect(transposeNote(127 as MidiNote, 1)).toBe(127)
    })

    test('clamps to min', () => {
      expect(transposeNote(10 as MidiNote, -20)).toBe(0)
      expect(transposeNote(0 as MidiNote, -1)).toBe(0)
    })

    test('rounds fractional semitones', () => {
      expect(transposeNote(60 as MidiNote, 0.7)).toBe(61)
      expect(transposeNote(60 as MidiNote, 0.3)).toBe(60)
      expect(transposeNote(60 as MidiNote, -0.7)).toBe(59)
    })

    test('zero transpose returns same note', () => {
      expect(transposeNote(60 as MidiNote, 0)).toBe(60)
      expect(transposeNote(0 as MidiNote, 0)).toBe(0)
      expect(transposeNote(127 as MidiNote, 0)).toBe(127)
    })
  })

  describe('getPitchClass', () => {
    test('returns correct pitch class for C notes', () => {
      expect(getPitchClass(0 as MidiNote)).toBe(0) // C-1
      expect(getPitchClass(12 as MidiNote)).toBe(0) // C0
      expect(getPitchClass(60 as MidiNote)).toBe(0) // C4
      expect(getPitchClass(120 as MidiNote)).toBe(0) // C9
    })

    test('returns correct pitch class for all chromatic notes', () => {
      // C4 octave: C=0, C#=1, D=2, D#=3, E=4, F=5, F#=6, G=7, G#=8, A=9, A#=10, B=11
      expect(getPitchClass(60 as MidiNote)).toBe(0) // C
      expect(getPitchClass(61 as MidiNote)).toBe(1) // C#
      expect(getPitchClass(62 as MidiNote)).toBe(2) // D
      expect(getPitchClass(63 as MidiNote)).toBe(3) // D#
      expect(getPitchClass(64 as MidiNote)).toBe(4) // E
      expect(getPitchClass(65 as MidiNote)).toBe(5) // F
      expect(getPitchClass(66 as MidiNote)).toBe(6) // F#
      expect(getPitchClass(67 as MidiNote)).toBe(7) // G
      expect(getPitchClass(68 as MidiNote)).toBe(8) // G#
      expect(getPitchClass(69 as MidiNote)).toBe(9) // A
      expect(getPitchClass(70 as MidiNote)).toBe(10) // A#
      expect(getPitchClass(71 as MidiNote)).toBe(11) // B
    })

    test('wraps correctly across all octaves', () => {
      // A4 = 69, A5 = 81, A3 = 57 - all should be pitch class 9
      expect(getPitchClass(69 as MidiNote)).toBe(9)
      expect(getPitchClass(81 as MidiNote)).toBe(9)
      expect(getPitchClass(57 as MidiNote)).toBe(9)
    })
  })

  describe('getOctave', () => {
    test('returns correct octave for C notes', () => {
      expect(getOctave(0 as MidiNote)).toBe(-1) // C-1
      expect(getOctave(12 as MidiNote)).toBe(0) // C0
      expect(getOctave(24 as MidiNote)).toBe(1) // C1
      expect(getOctave(60 as MidiNote)).toBe(4) // C4
      expect(getOctave(120 as MidiNote)).toBe(9) // C9
    })

    test('returns correct octave for various notes', () => {
      expect(getOctave(69 as MidiNote)).toBe(4) // A4
      expect(getOctave(127 as MidiNote)).toBe(9) // G9
      expect(getOctave(11 as MidiNote)).toBe(-1) // B-1
    })

    test('octave boundary is at C', () => {
      // B3 = 59 (octave 3), C4 = 60 (octave 4)
      expect(getOctave(59 as MidiNote)).toBe(3)
      expect(getOctave(60 as MidiNote)).toBe(4)
    })
  })
})
