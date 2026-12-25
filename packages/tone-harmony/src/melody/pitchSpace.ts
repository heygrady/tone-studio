/**
 * Pitch space computation for melody generation.
 *
 * Computes available notes for a given harmonic context by categorizing
 * into chord tones, scale tones, and tensions.
 */

import { midiToPitchClass } from '../pitch'
import type { ScaleFlavor } from '../scales'
import { SCALE_INTERVALS } from '../scales'
import type { MelodyChordQuality, PitchSpace } from './types'

/**
 * Mode-specific avoid notes (pitch classes that clash with chord tones).
 */
export const AVOID_NOTES_BY_MODE: Record<ScaleFlavor, readonly number[]> = {
  // Common name aliases
  major: [5], // Same as ionian — 4 clashes with major 3rd
  minor: [8], // Same as aeolian — b6 clashes with 5th
  // Modes
  aeolian: [8], // b6 clashes with 5th
  dorian: [], // Raised 6th resolves b6 clash
  phrygian: [1], // b2 very tense
  ionian: [5], // 4 clashes with major 3rd
  lydian: [], // #4 is characteristic
  mixolydian: [5], // 4 same as ionian
  locrian: [1, 6], // b2 and b5 unstable
}

/**
 * Convert key name to pitch class.
 *
 * @param key - Key name (e.g., "C", "F#", "Bb")
 * @returns Pitch class (0-11)
 */
export function keyToPitchClass(key: string): number {
  const noteMap: Record<string, number> = {
    C: 0,
    'C#': 1,
    Db: 1,
    D: 2,
    'D#': 3,
    Eb: 3,
    E: 4,
    F: 5,
    'F#': 6,
    Gb: 6,
    G: 7,
    'G#': 8,
    Ab: 8,
    A: 9,
    'A#': 10,
    Bb: 10,
    B: 11,
  }
  return noteMap[key] ?? 0
}

/**
 * Extract pitch classes from voicing.
 *
 * @param voicing - Array of MIDI notes
 * @returns Sorted array of unique pitch classes
 */
export function voicingToPitchClasses(voicing: number[]): number[] {
  const pitchClasses = new Set<number>()
  for (const pitch of voicing) {
    pitchClasses.add(midiToPitchClass(pitch))
  }
  return Array.from(pitchClasses).sort((a, b) => a - b)
}

/**
 * Get avoid notes for a mode and chord quality.
 *
 * @param mode - Scale mode
 * @param chordQuality - Chord quality (default: 'minor')
 * @returns Array of pitch class offsets to avoid
 */
export function getAvoidNotes(
  mode: ScaleFlavor,
  chordQuality: MelodyChordQuality = 'minor'
): readonly number[] {
  const modeAvoids = AVOID_NOTES_BY_MODE[mode]

  if (
    chordQuality === 'major' &&
    mode !== 'lydian' &&
    !modeAvoids.includes(5)
  ) {
    return [...modeAvoids, 5]
  }

  return modeAvoids
}

/**
 * Compute scale pitch classes from root and mode.
 *
 * @param rootPitchClass - Key root (0-11)
 * @param mode - Scale mode
 * @returns Array of pitch classes in the scale
 */
export function computeScalePitchClasses(
  rootPitchClass: number,
  mode: ScaleFlavor
): number[] {
  const intervals = SCALE_INTERVALS[mode]
  return intervals.map((interval) => (rootPitchClass + interval) % 12)
}

/**
 * Compute available chord tones within range.
 *
 * @param voicing - Current chord voicing (MIDI)
 * @param floor - Minimum MIDI pitch
 * @param ceiling - Maximum MIDI pitch
 * @returns Array of MIDI notes that are chord tones
 */
export function computeAvailableChordTones(
  voicing: number[],
  floor: number,
  ceiling: number
): number[] {
  const pitchClasses = voicingToPitchClasses(voicing)
  const available: number[] = []

  for (let midi = floor; midi <= ceiling; midi++) {
    const pc = midiToPitchClass(midi)
    if (pitchClasses.includes(pc)) {
      available.push(midi)
    }
  }

  return available
}

/**
 * Compute available scale tones (excluding avoid notes).
 *
 * @param rootPitchClass - Key root (0-11)
 * @param mode - Scale mode
 * @param chordQuality - Chord quality for avoid notes
 * @param floor - Minimum MIDI pitch
 * @param ceiling - Maximum MIDI pitch
 * @returns Array of MIDI notes in the scale (minus avoids)
 */
export function computeAvailableScaleTones(
  rootPitchClass: number,
  mode: ScaleFlavor,
  chordQuality: MelodyChordQuality = 'minor',
  floor: number,
  ceiling: number
): number[] {
  const scalePitchClasses = computeScalePitchClasses(rootPitchClass, mode)
  const avoidPitchClasses = getAvoidNotes(mode, chordQuality).map(
    (offset) => (rootPitchClass + offset) % 12
  )

  const available: number[] = []

  for (let midi = floor; midi <= ceiling; midi++) {
    const pc = midiToPitchClass(midi)
    if (scalePitchClasses.includes(pc) && !avoidPitchClasses.includes(pc)) {
      available.push(midi)
    }
  }

  return available
}

/**
 * Compute available tension tones.
 *
 * @param voicing - Current chord voicing (MIDI)
 * @param rootPitchClass - Key root (0-11)
 * @param mode - Scale mode
 * @param floor - Minimum MIDI pitch
 * @param ceiling - Maximum MIDI pitch
 * @returns Array of MIDI notes that are valid tensions
 */
export function computeAvailableTensions(
  voicing: number[],
  rootPitchClass: number,
  mode: ScaleFlavor,
  floor: number,
  ceiling: number
): number[] {
  const bassPitch = voicing[0]
  if (bassPitch === undefined) return []

  const bassPc = midiToPitchClass(bassPitch)
  const scalePitchClasses = computeScalePitchClasses(rootPitchClass, mode)
  const avoidPitchClasses = getAvoidNotes(mode, 'minor').map(
    (offset) => (rootPitchClass + offset) % 12
  )

  const tensionPitchClasses: number[] = []

  // 9th (14 semitones from bass)
  const ninthPc = (bassPc + 14) % 12
  if (
    scalePitchClasses.includes(ninthPc) &&
    !avoidPitchClasses.includes(ninthPc)
  ) {
    tensionPitchClasses.push(ninthPc)
  }

  // 11th (17 semitones) - avoid in major modes
  const eleventhPc = (bassPc + 17) % 12
  if (
    scalePitchClasses.includes(eleventhPc) &&
    !avoidPitchClasses.includes(eleventhPc) &&
    mode !== 'ionian' &&
    mode !== 'major' &&
    mode !== 'lydian'
  ) {
    tensionPitchClasses.push(eleventhPc)
  }

  // 13th (21 semitones)
  const thirteenthPc = (bassPc + 21) % 12
  if (
    scalePitchClasses.includes(thirteenthPc) &&
    !avoidPitchClasses.includes(thirteenthPc)
  ) {
    tensionPitchClasses.push(thirteenthPc)
  }

  const available: number[] = []
  for (let midi = floor; midi <= ceiling; midi++) {
    const pc = midiToPitchClass(midi)
    if (tensionPitchClasses.includes(pc)) {
      available.push(midi)
    }
  }

  return available
}

/**
 * Compute the complete pitch space for a harmonic context.
 *
 * @param voicing - Current chord voicing (MIDI)
 * @param rootPitchClass - Key root (0-11)
 * @param mode - Scale mode
 * @param chordQuality - Chord quality for avoid notes
 * @param floor - Minimum MIDI pitch
 * @param ceiling - Maximum MIDI pitch
 * @returns PitchSpace with categorized available notes
 */
export function computePitchSpace(
  voicing: number[],
  rootPitchClass: number,
  mode: ScaleFlavor,
  chordQuality: MelodyChordQuality = 'minor',
  floor: number,
  ceiling: number
): PitchSpace {
  const chordTones = computeAvailableChordTones(voicing, floor, ceiling)
  const scaleTones = computeAvailableScaleTones(
    rootPitchClass,
    mode,
    chordQuality,
    floor,
    ceiling
  )
  const tensions = computeAvailableTensions(
    voicing,
    rootPitchClass,
    mode,
    floor,
    ceiling
  )

  const allSet = new Set([...chordTones, ...scaleTones, ...tensions])
  const all = Array.from(allSet).sort((a, b) => a - b)

  return { chordTones, scaleTones, tensions, all }
}

/**
 * Check if a MIDI note is a chord tone.
 *
 * @param midi - MIDI note to check
 * @param chordTones - Array of chord tone MIDI notes
 * @returns True if the note is a chord tone
 */
export function isChordTone(midi: number, chordTones: number[]): boolean {
  const pc = midiToPitchClass(midi)
  return chordTones.some((ct) => midiToPitchClass(ct) === pc)
}
