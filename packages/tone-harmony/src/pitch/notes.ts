/**
 * Pitch utilities for harmony operations.
 *
 * Core note conversion is provided by @heygrady/tone-midi:
 * - noteNameToMidi, midiToNoteName, transposeNote, getPitchClass, getOctave
 *
 * This module adds harmony-specific utilities not in tone-midi.
 */

import { noteNameToMidi } from './midi'

/**
 * Change the octave of a note string.
 * (Not in tone-midi - harmony-specific)
 *
 * @param note - The note (e.g., "C4")
 * @param octave - The new octave
 * @returns The note with new octave (e.g., "C5")
 *
 * @example
 * setOctave('C#4', 5)  // → 'C#5'
 */
export function setOctave(note: string, octave: number): string {
  const match = note.match(/^([A-Ga-g][#b]?)/)
  const pitchClass = match?.[1] ?? 'C'
  return `${pitchClass}${octave}`
}

/**
 * Get the interval in semitones between two note strings.
 * (Not in tone-midi - harmony-specific)
 *
 * @param noteA - First note
 * @param noteB - Second note
 * @returns Interval in semitones (positive if B higher)
 *
 * @example
 * getInterval('C4', 'G4')   // → 7 (perfect 5th)
 * getInterval('C4', 'C5')   // → 12 (octave)
 */
export function getInterval(noteA: string, noteB: string): number {
  return noteNameToMidi(noteB) - noteNameToMidi(noteA)
}

/**
 * Extract pitch class (0-11) from MIDI note.
 * Alias for getPitchClass from tone-midi with consistent naming.
 *
 * @param midi - MIDI note number
 * @returns Pitch class (0=C, 1=C#, ..., 11=B)
 *
 * @example
 * midiToPitchClass(60)  // → 0 (C)
 * midiToPitchClass(61)  // → 1 (C#)
 */
export function midiToPitchClass(midi: number): number {
  return ((midi % 12) + 12) % 12
}

/**
 * Extract octave from MIDI note.
 * Alias for getOctave from tone-midi with MIDI input.
 *
 * @param midi - MIDI note number
 * @returns Octave number
 *
 * @example
 * midiToOctave(60)  // → 4
 * midiToOctave(72)  // → 5
 */
export function midiToOctave(midi: number): number {
  return Math.floor(midi / 12) - 1
}
