import { describe, expect, it } from 'vite-plus/test'

import {
  // Harmony-specific
  getInterval,
  // Re-exported from tone-midi
  getOctave,
  getPitchClass,
  type MidiNote,
  midiToNoteName,
  midiToOctave,
  midiToPitchClass,
  noteNameToMidi,
  setOctave,
  transposeNote,
} from '../../src/pitch'

describe('notes', () => {
  // Note: Core note conversion is tested in @heygrady/tone-midi
  // These tests focus on harmony-specific additions and re-export verification

  describe('re-exports from tone-midi', () => {
    it('noteNameToMidi converts C4 to 60', () => {
      expect(noteNameToMidi('C4')).toBe(60)
    })

    it('midiToNoteName converts 60 to C4', () => {
      expect(midiToNoteName(60 as MidiNote)).toBe('C4')
    })

    it('transposeNote works', () => {
      expect(transposeNote(60 as MidiNote, 7)).toBe(67)
    })

    it('getPitchClass extracts pitch class', () => {
      expect(getPitchClass(61 as MidiNote)).toBe(1) // C#
    })

    it('getOctave extracts octave', () => {
      expect(getOctave(60 as MidiNote)).toBe(4)
    })
  })

  describe('setOctave (harmony-specific)', () => {
    it('changes octave of note string', () => {
      expect(setOctave('C#4', 5)).toBe('C#5')
      expect(setOctave('Bb2', 6)).toBe('Bb6')
    })

    it('handles lowercase note names', () => {
      expect(setOctave('c4', 5)).toBe('c5')
    })

    it('handles notes without accidentals', () => {
      expect(setOctave('A3', 4)).toBe('A4')
    })
  })

  describe('getInterval (harmony-specific)', () => {
    it('calculates interval between note strings', () => {
      expect(getInterval('C4', 'G4')).toBe(7)
      expect(getInterval('C4', 'C5')).toBe(12)
      expect(getInterval('G4', 'C4')).toBe(-7)
    })

    it('handles accidentals', () => {
      expect(getInterval('C4', 'C#4')).toBe(1)
      expect(getInterval('C4', 'Db4')).toBe(1)
    })
  })

  describe('midiToPitchClass (harmony-specific)', () => {
    it('extracts pitch class from MIDI', () => {
      expect(midiToPitchClass(60)).toBe(0) // C
      expect(midiToPitchClass(61)).toBe(1) // C#
      expect(midiToPitchClass(72)).toBe(0) // C (octave higher)
    })

    it('handles negative values correctly', () => {
      // Ensures modulo handles negatives
      expect(midiToPitchClass(-1)).toBe(11) // B
      expect(midiToPitchClass(-12)).toBe(0) // C
    })

    it('handles all pitch classes', () => {
      for (let pc = 0; pc < 12; pc++) {
        expect(midiToPitchClass(60 + pc)).toBe(pc)
      }
    })
  })

  describe('midiToOctave (harmony-specific)', () => {
    it('extracts octave from MIDI', () => {
      expect(midiToOctave(60)).toBe(4)
      expect(midiToOctave(72)).toBe(5)
      expect(midiToOctave(0)).toBe(-1)
    })

    it('handles standard piano range', () => {
      expect(midiToOctave(21)).toBe(0) // A0
      expect(midiToOctave(108)).toBe(8) // C8
    })
  })
})
