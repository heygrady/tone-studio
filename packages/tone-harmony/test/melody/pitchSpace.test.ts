import { describe, expect, it } from 'vite-plus/test'
import { midiToPitchClass, SCALE_INTERVALS } from '../../src'
import {
  AVOID_NOTES_BY_MODE,
  computeAvailableChordTones,
  computeAvailableScaleTones,
  computeAvailableTensions,
  computePitchSpace,
  computeScalePitchClasses,
  getAvoidNotes,
  isChordTone,
  keyToPitchClass,
  voicingToPitchClasses,
} from '../../src/melody'

describe('melody/pitchSpace', () => {
  describe('keyToPitchClass', () => {
    it('converts note names to pitch classes', () => {
      expect(keyToPitchClass('C')).toBe(0)
      expect(keyToPitchClass('C#')).toBe(1)
      expect(keyToPitchClass('Db')).toBe(1)
      expect(keyToPitchClass('D')).toBe(2)
      expect(keyToPitchClass('A')).toBe(9)
      expect(keyToPitchClass('B')).toBe(11)
    })

    it('returns 0 for unknown keys', () => {
      expect(keyToPitchClass('X')).toBe(0)
    })
  })

  describe('voicingToPitchClasses', () => {
    it('extracts unique pitch classes from voicing', () => {
      // Am7: A C E G (MIDI 57, 60, 64, 67)
      const voicing = [57, 60, 64, 67]
      const pitchClasses = voicingToPitchClasses(voicing)
      expect(pitchClasses).toEqual([0, 4, 7, 9]) // C, E, G, A sorted
    })

    it('removes duplicates', () => {
      // Voicing with octave doubling
      const voicing = [48, 60, 72] // All C
      const pitchClasses = voicingToPitchClasses(voicing)
      expect(pitchClasses).toEqual([0])
    })

    it('returns sorted array', () => {
      const voicing = [67, 60, 64] // G, C, E
      const pitchClasses = voicingToPitchClasses(voicing)
      expect(pitchClasses).toEqual([0, 4, 7]) // C, E, G sorted
    })
  })

  describe('AVOID_NOTES_BY_MODE', () => {
    it('major alias has same avoid notes as ionian', () => {
      expect(AVOID_NOTES_BY_MODE.major).toEqual(AVOID_NOTES_BY_MODE.ionian)
    })

    it('minor alias has same avoid notes as aeolian', () => {
      expect(AVOID_NOTES_BY_MODE.minor).toEqual(AVOID_NOTES_BY_MODE.aeolian)
    })

    it('major avoids the 4th (pitch class 5)', () => {
      expect(AVOID_NOTES_BY_MODE.major).toEqual([5])
    })

    it('minor avoids the b6 (pitch class 8)', () => {
      expect(AVOID_NOTES_BY_MODE.minor).toEqual([8])
    })
  })

  describe('getAvoidNotes', () => {
    it('returns mode avoid notes for minor quality', () => {
      expect(getAvoidNotes('dorian', 'minor')).toEqual([])
      expect(getAvoidNotes('aeolian', 'minor')).toEqual([8])
    })

    it('returns same avoid notes for major alias as ionian', () => {
      expect(getAvoidNotes('major', 'minor')).toEqual(
        getAvoidNotes('ionian', 'minor')
      )
    })

    it('returns same avoid notes for minor alias as aeolian', () => {
      expect(getAvoidNotes('minor', 'minor')).toEqual(
        getAvoidNotes('aeolian', 'minor')
      )
    })

    it('adds 4th for major quality in modes without it', () => {
      // Dorian has no avoid notes, but add 4th for major chords
      expect(getAvoidNotes('dorian', 'major')).toEqual([5])
    })

    it('does not add 4th for lydian major', () => {
      // Lydian already avoids nothing and its #4 is characteristic
      expect(getAvoidNotes('lydian', 'major')).toEqual([])
    })
  })

  describe('computeScalePitchClasses', () => {
    it('computes C ionian (major) scale', () => {
      const scale = computeScalePitchClasses(0, 'ionian')
      expect(scale).toEqual([0, 2, 4, 5, 7, 9, 11]) // C D E F G A B
    })

    it('computes A aeolian (natural minor) scale', () => {
      const scale = computeScalePitchClasses(9, 'aeolian')
      // A(9) + [0,2,3,5,7,8,10] = [9,11,0,2,4,5,7]
      expect(scale).toEqual([9, 11, 0, 2, 4, 5, 7])
    })

    it('computes D dorian scale', () => {
      const scale = computeScalePitchClasses(2, 'dorian')
      // D(2) + [0,2,3,5,7,9,10] = [2,4,5,7,9,11,0]
      expect(scale).toEqual([2, 4, 5, 7, 9, 11, 0])
    })

    it('major alias produces same pitch classes as ionian', () => {
      const major = computeScalePitchClasses(0, 'major')
      const ionian = computeScalePitchClasses(0, 'ionian')
      expect(major).toEqual(ionian)
    })

    it('minor alias produces same pitch classes as aeolian', () => {
      const minor = computeScalePitchClasses(9, 'minor')
      const aeolian = computeScalePitchClasses(9, 'aeolian')
      expect(minor).toEqual(aeolian)
    })

    it('uses SCALE_INTERVALS from scales module', () => {
      // Verify it uses the shared constant
      const scale = computeScalePitchClasses(0, 'ionian')
      expect(scale).toEqual(SCALE_INTERVALS.ionian.map((i) => i % 12))
    })
  })

  describe('computeAvailableChordTones', () => {
    it('returns chord tones within range', () => {
      // C major triad: C E G (0, 4, 7)
      const voicing = [48, 52, 55] // C3, E3, G3
      const chordTones = computeAvailableChordTones(voicing, 60, 72)
      // Should include C4(60), E4(64), G4(67), C5(72)
      expect(chordTones).toContain(60)
      expect(chordTones).toContain(64)
      expect(chordTones).toContain(67)
      expect(chordTones).toContain(72)
    })

    it('respects floor and ceiling', () => {
      const voicing = [48, 52, 55] // C major
      const chordTones = computeAvailableChordTones(voicing, 60, 65)
      expect(chordTones).toContain(60) // C4
      expect(chordTones).toContain(64) // E4
      expect(chordTones).not.toContain(67) // G4 is above ceiling
    })
  })

  describe('computeAvailableScaleTones', () => {
    it('returns scale tones minus avoid notes', () => {
      // C ionian, avoid F(5)
      const scaleTones = computeAvailableScaleTones(
        0,
        'ionian',
        'minor',
        60,
        72
      )
      expect(scaleTones).toContain(60) // C
      expect(scaleTones).toContain(62) // D
      expect(scaleTones).toContain(64) // E
      expect(scaleTones).not.toContain(65) // F is avoid note
      expect(scaleTones).toContain(67) // G
      expect(scaleTones).toContain(69) // A
      expect(scaleTones).toContain(71) // B
    })

    it('returns all scale tones for dorian', () => {
      // D dorian has no avoid notes
      const scaleTones = computeAvailableScaleTones(
        2,
        'dorian',
        'minor',
        60,
        72
      )
      // Should have all 7 notes in range
      expect(scaleTones.length).toBeGreaterThanOrEqual(7)
    })
  })

  describe('computeAvailableTensions', () => {
    it('returns 9th, 11th, 13th as appropriate', () => {
      // Dm7: D F A C (bass = D = 50)
      const voicing = [50, 53, 57, 60] // D3, F3, A3, C4
      const tensions = computeAvailableTensions(voicing, 2, 'dorian', 60, 72)

      // 9th from D = E (64), should be included in dorian
      // 11th from D = G (67), included for dorian
      // 13th from D = B (71), included

      expect(tensions).toContain(64) // E (9th)
      expect(tensions).toContain(67) // G (11th)
      expect(tensions).toContain(71) // B (13th)
    })

    it('excludes 11th for ionian mode', () => {
      // Cmaj7: C E G B (bass = C = 48)
      const voicing = [48, 52, 55, 59]
      const tensions = computeAvailableTensions(voicing, 0, 'ionian', 60, 72)

      // 11th (F) is avoided in ionian
      expect(tensions).not.toContain(65) // F (11th)
    })

    it('excludes 11th for major mode alias', () => {
      // Cmaj7: C E G B (bass = C = 48)
      const voicing = [48, 52, 55, 59]
      const tensions = computeAvailableTensions(voicing, 0, 'major', 60, 72)

      // 11th (F) is avoided in major (alias for ionian)
      expect(tensions).not.toContain(65) // F (11th)
    })

    it('major alias produces same tensions as ionian', () => {
      const voicing = [48, 52, 55, 59] // Cmaj7
      const majorTensions = computeAvailableTensions(
        voicing,
        0,
        'major',
        60,
        72
      )
      const ionianTensions = computeAvailableTensions(
        voicing,
        0,
        'ionian',
        60,
        72
      )
      expect(majorTensions).toEqual(ionianTensions)
    })

    it('returns empty for empty voicing', () => {
      const tensions = computeAvailableTensions([], 0, 'ionian', 60, 72)
      expect(tensions).toEqual([])
    })
  })

  describe('computePitchSpace', () => {
    it('returns categorized pitch space', () => {
      // Am7 in A aeolian
      const voicing = [57, 60, 64, 67] // A C E G
      const space = computePitchSpace(voicing, 9, 'aeolian', 'minor', 60, 72)

      expect(space.chordTones).toBeDefined()
      expect(space.scaleTones).toBeDefined()
      expect(space.tensions).toBeDefined()
      expect(space.all).toBeDefined()
    })

    it('all contains union of all categories', () => {
      const voicing = [57, 60, 64, 67]
      const space = computePitchSpace(voicing, 9, 'aeolian', 'minor', 60, 72)

      // All should be sorted
      expect(space.all).toEqual([...space.all].sort((a, b) => a - b))

      // All should contain all chord tones
      for (const ct of space.chordTones) {
        expect(space.all).toContain(ct)
      }
    })

    it('respects chord quality for avoid notes', () => {
      // C major chord in ionian with major quality
      const voicing = [48, 52, 55]
      const space = computePitchSpace(voicing, 0, 'ionian', 'major', 60, 72)

      // F (65) should be excluded as avoid note
      expect(space.scaleTones).not.toContain(65)
    })

    it('accepts major as mode and produces same result as ionian', () => {
      const voicing = [48, 52, 55] // C major triad
      const majorSpace = computePitchSpace(voicing, 0, 'major', 'major', 60, 72)
      const ionianSpace = computePitchSpace(
        voicing,
        0,
        'ionian',
        'major',
        60,
        72
      )
      expect(majorSpace).toEqual(ionianSpace)
    })

    it('accepts minor as mode and produces same result as aeolian', () => {
      const voicing = [57, 60, 64, 67] // Am7
      const minorSpace = computePitchSpace(voicing, 9, 'minor', 'minor', 60, 72)
      const aeolianSpace = computePitchSpace(
        voicing,
        9,
        'aeolian',
        'minor',
        60,
        72
      )
      expect(minorSpace).toEqual(aeolianSpace)
    })
  })

  describe('isChordTone', () => {
    it('returns true for chord tones', () => {
      const chordTones = [60, 64, 67] // C, E, G
      expect(isChordTone(60, chordTones)).toBe(true) // C4
      expect(isChordTone(72, chordTones)).toBe(true) // C5 (same pitch class)
      expect(isChordTone(64, chordTones)).toBe(true) // E4
    })

    it('returns false for non-chord tones', () => {
      const chordTones = [60, 64, 67] // C, E, G
      expect(isChordTone(62, chordTones)).toBe(false) // D
      expect(isChordTone(65, chordTones)).toBe(false) // F
    })

    it('uses midiToPitchClass from pitch module', () => {
      const chordTones = [60] // C4
      // Verify octave equivalence works via shared midiToPitchClass
      expect(midiToPitchClass(60)).toBe(midiToPitchClass(72))
      expect(isChordTone(72, chordTones)).toBe(true)
    })
  })
})
