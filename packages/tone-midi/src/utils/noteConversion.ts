/**
 * Note conversion utilities
 *
 * Pure functions for converting between MIDI note numbers, frequencies,
 * and note names using equal temperament (12-TET) tuning.
 */

import { A440_MIDI, FLAT_NOTE_NAMES, NOTE_NAMES } from '../constants'
import type { MidiNote, NoteName, Octave, PitchClass } from '../types'

// ===== MIDI ↔ Frequency Conversion =====

/**
 * Convert MIDI note number to frequency in Hz
 *
 * Uses equal temperament (12-TET) tuning with A4 = 440 Hz.
 * Formula: f = 440 * 2^((n - 69) / 12)
 *
 * @param note - MIDI note number (0-127)
 * @returns Frequency in Hz
 *
 * @example
 * ```typescript
 * midiToFrequency(69 as MidiNote)  // 440.00 Hz (A4)
 * midiToFrequency(60 as MidiNote)  // 261.63 Hz (C4)
 * midiToFrequency(0 as MidiNote)   // 8.18 Hz (C-1)
 * ```
 */
export function midiToFrequency(note: MidiNote): number {
  // f = 440 * 2^((n - 69) / 12)
  return 440 * 2 ** ((note - A440_MIDI) / 12)
}

/**
 * Convert frequency in Hz to MIDI note number
 *
 * Rounds to the nearest semitone.
 * Formula: n = 69 + 12 * log2(f / 440)
 *
 * @param frequency - Frequency in Hz (must be positive)
 * @returns MIDI note number (clamped to 0-127)
 *
 * @example
 * ```typescript
 * frequencyToMidi(440)     // 69 (A4)
 * frequencyToMidi(261.63)  // 60 (C4)
 * frequencyToMidi(450)     // 70 (A#4, rounded)
 * ```
 */
export function frequencyToMidi(frequency: number): MidiNote {
  // n = 69 + 12 * log2(f / 440)
  const midiNote = A440_MIDI + 12 * Math.log2(frequency / 440)
  const rounded = Math.round(midiNote)

  // Clamp to valid MIDI range
  return Math.max(0, Math.min(127, rounded)) as MidiNote
}

/**
 * Convert frequency in Hz to MIDI note with cent offset
 *
 * Returns exact pitch for microtonal use cases.
 * Cent offset ranges from -50 to +50 cents (1 semitone = 100 cents).
 *
 * @param frequency - Frequency in Hz (must be positive)
 * @returns Object with MIDI note and cent offset
 *
 * @example
 * ```typescript
 * frequencyToMidiWithCents(440)
 * // { note: 69, cents: 0 }
 *
 * frequencyToMidiWithCents(445)
 * // { note: 69, cents: ~19.6 } (slightly sharp A4)
 * ```
 */
export function frequencyToMidiWithCents(frequency: number): {
  note: MidiNote
  cents: number
} {
  // Calculate exact MIDI note (fractional)
  const exactMidi = A440_MIDI + 12 * Math.log2(frequency / 440)

  // Round to nearest semitone
  const roundedNote = Math.round(exactMidi)

  // Calculate cent offset (-50 to +50)
  const cents = (exactMidi - roundedNote) * 100

  // Clamp note to valid MIDI range
  const clampedNote = Math.max(0, Math.min(127, roundedNote)) as MidiNote

  return {
    note: clampedNote,
    cents,
  }
}

// ===== MIDI ↔ Note Name Conversion =====

/**
 * Convert MIDI note number to note name
 *
 * Uses scientific pitch notation (middle C = C4).
 * Octave range: -1 to 9
 *
 * @param note - MIDI note number (0-127)
 * @param useFlats - Use flat notation instead of sharps (default: false)
 * @returns Note name in scientific pitch notation
 *
 * @example
 * ```typescript
 * midiToNoteName(60 as MidiNote)        // "C4" (middle C)
 * midiToNoteName(69 as MidiNote)        // "A4"
 * midiToNoteName(61 as MidiNote)        // "C#4"
 * midiToNoteName(61 as MidiNote, true)  // "Db4"
 * midiToNoteName(0 as MidiNote)         // "C-1"
 * ```
 */
export function midiToNoteName(note: MidiNote, useFlats = false): NoteName {
  // Calculate octave: MIDI octave starts at C, C4 = 60
  // octave = floor(note / 12) - 1
  const octave = Math.floor(note / 12) - 1

  // Calculate pitch class (0-11)
  const pitchClass = note % 12

  // Lookup note name
  const noteNames = useFlats ? FLAT_NOTE_NAMES : NOTE_NAMES
  const noteName = noteNames[pitchClass]

  // Format: "C4", "C#4", "C-1"
  return `${noteName}${octave}` as NoteName
}

/**
 * Parse note name into pitch class and octave
 *
 * Supports both sharps (#) and flats (b).
 * Case-insensitive parsing.
 *
 * @param noteName - Note name (e.g., "C4", "C#4", "Db4", "C-1")
 * @returns Pitch class (0-11) and octave (-1 to 9)
 * @throws Error if note name format is invalid
 *
 * @example
 * ```typescript
 * parseNoteName("C4")   // { pitchClass: 0, octave: 4 }
 * parseNoteName("C#4")  // { pitchClass: 1, octave: 4 }
 * parseNoteName("Db4")  // { pitchClass: 1, octave: 4 }
 * parseNoteName("c-1")  // { pitchClass: 0, octave: -1 }
 * ```
 */
export function parseNoteName(noteName: string): {
  pitchClass: PitchClass
  octave: Octave
} {
  // Regex: [A-G][#|b]?[-]?[0-9]
  // Matches: C4, C#4, Db4, C-1, etc.
  const match = noteName.match(/^([A-Ga-g])([#b]?)([-]?)(\d+)$/)

  if (!match) {
    throw new Error(`Invalid note name format: "${noteName}"`)
  }

  const [, noteLetter, accidental, negativeSign, octaveStr] = match

  // Parse octave (non-null assertions safe after match check)
  if (!octaveStr) {
    throw new Error(`Invalid note name format: "${noteName}"`)
  }
  const octaveNum = Number.parseInt(octaveStr, 10)
  const octave = (negativeSign === '-' ? -octaveNum : octaveNum) as Octave

  // Validate octave range (-1 to 9)
  if (octave < -1 || octave > 9) {
    throw new Error(`Octave out of range: ${octave} (must be -1 to 9)`)
  }

  // Map note letter to base pitch class (non-null safe after regex match)
  if (!noteLetter) {
    throw new Error(`Invalid note letter: "${noteLetter}"`)
  }
  const noteLetterUpper = noteLetter.toUpperCase()
  const basePitchClass: Record<string, number> = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11,
  }

  let pitchClass = basePitchClass[noteLetterUpper]

  if (pitchClass === undefined) {
    throw new Error(`Invalid note letter: "${noteLetter}"`)
  }

  // Apply accidental
  if (accidental === '#') {
    pitchClass += 1
  } else if (accidental === 'b') {
    pitchClass -= 1
  }

  // Wrap pitch class to 0-11
  pitchClass = ((pitchClass % 12) + 12) % 12

  return {
    pitchClass: pitchClass as PitchClass,
    octave,
  }
}

/**
 * Convert note name to MIDI number
 *
 * Supports both sharps (#) and flats (b).
 * Case-insensitive parsing.
 *
 * @param noteName - Note name (e.g., "C4", "C#4", "Db4")
 * @returns MIDI note number (0-127)
 * @throws Error if note name format is invalid or out of MIDI range
 *
 * @example
 * ```typescript
 * noteNameToMidi("C4")   // 60 (middle C)
 * noteNameToMidi("A4")   // 69 (A440)
 * noteNameToMidi("C#4")  // 61
 * noteNameToMidi("Db4")  // 61 (enharmonic equivalent)
 * noteNameToMidi("c-1")  // 0 (lowest MIDI note)
 * noteNameToMidi("G9")   // 127 (highest MIDI note)
 * ```
 */
export function noteNameToMidi(noteName: string): MidiNote {
  const { pitchClass, octave } = parseNoteName(noteName)

  // Calculate MIDI note: (octave + 1) * 12 + pitchClass
  // C-1 = 0, C0 = 12, C1 = 24, ..., C4 = 60
  const midiNote = (octave + 1) * 12 + pitchClass

  // Validate MIDI range
  if (midiNote < 0 || midiNote > 127) {
    throw new Error(
      `Note name "${noteName}" is out of MIDI range (0-127): ${midiNote}`
    )
  }

  return midiNote as MidiNote
}

// ===== Note Manipulation =====

/**
 * Transpose note by semitones
 *
 * Shifts a MIDI note up or down by the specified number of semitones.
 * Result is clamped to valid MIDI range (0-127).
 *
 * @param note - MIDI note number (0-127)
 * @param semitones - Number of semitones to transpose (positive = up, negative = down)
 * @returns Transposed MIDI note (clamped to 0-127)
 *
 * @example
 * ```typescript
 * transposeNote(60 as MidiNote, 12)   // 72 (C4 → C5)
 * transposeNote(60 as MidiNote, -12)  // 48 (C4 → C3)
 * transposeNote(120 as MidiNote, 20)  // 127 (clamped)
 * ```
 */
export function transposeNote(note: MidiNote, semitones: number): MidiNote {
  const transposed = note + semitones
  return Math.max(0, Math.min(127, Math.round(transposed))) as MidiNote
}

/**
 * Get pitch class from MIDI note (0-11)
 *
 * Pitch class represents the note within an octave:
 * C=0, C#=1, D=2, D#=3, E=4, F=5, F#=6, G=7, G#=8, A=9, A#=10, B=11
 *
 * @param note - MIDI note number (0-127)
 * @returns Pitch class (0-11)
 *
 * @example
 * ```typescript
 * getPitchClass(60 as MidiNote)  // 0 (C)
 * getPitchClass(61 as MidiNote)  // 1 (C#)
 * getPitchClass(69 as MidiNote)  // 9 (A)
 * ```
 */
export function getPitchClass(note: MidiNote): PitchClass {
  return (note % 12) as PitchClass
}

/**
 * Get octave from MIDI note (-1 to 9)
 *
 * Octave follows Scientific Pitch Notation where C4 = MIDI 60.
 *
 * @param note - MIDI note number (0-127)
 * @returns Octave number (-1 to 9)
 *
 * @example
 * ```typescript
 * getOctave(0 as MidiNote)    // -1 (C-1)
 * getOctave(60 as MidiNote)   // 4 (C4)
 * getOctave(127 as MidiNote)  // 9 (G9)
 * ```
 */
export function getOctave(note: MidiNote): Octave {
  return (Math.floor(note / 12) - 1) as Octave
}
