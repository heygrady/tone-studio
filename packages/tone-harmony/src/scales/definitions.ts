/**
 * Scale interval definitions.
 */

import type { ScaleFlavor, ScaleName } from './types'

/**
 * Default major scale used as fallback.
 */
const MAJOR_SCALE: readonly number[] = [0, 2, 4, 5, 7, 9, 11]

/**
 * Scale interval definitions.
 *
 * Each scale is defined as an array of semitone offsets from the root.
 * The root (0) is always included as the first element.
 */
export const SCALES: Record<ScaleName, readonly number[]> = {
  // Common scales
  major: MAJOR_SCALE,
  minor: [0, 2, 3, 5, 7, 8, 10], // Natural minor
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  melodicMinor: [0, 2, 3, 5, 7, 9, 11], // Ascending

  // Modes (Church modes)
  ionian: MAJOR_SCALE, // Same as major
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10], // Same as natural minor
  locrian: [0, 1, 3, 5, 6, 8, 10],

  // Pentatonic scales
  majorPentatonic: [0, 2, 4, 7, 9],
  minorPentatonic: [0, 3, 5, 7, 10],

  // Blues scales
  blues: [0, 3, 5, 6, 7, 10],
  majorBlues: [0, 2, 3, 4, 7, 9],

  // Synthetic scales
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  wholeTone: [0, 2, 4, 6, 8, 10],
  diminished: [0, 2, 3, 5, 6, 8, 9, 11], // Half-whole
  augmented: [0, 3, 4, 7, 8, 11],
}

/**
 * Scale intervals for modes (used in pitch space computation).
 */
export const SCALE_INTERVALS: Record<ScaleFlavor, readonly number[]> = {
  // Common name aliases
  major: SCALES.major,
  minor: SCALES.minor,
  // Modes
  aeolian: SCALES.aeolian,
  dorian: SCALES.dorian,
  phrygian: SCALES.phrygian,
  ionian: SCALES.ionian,
  lydian: SCALES.lydian,
  mixolydian: SCALES.mixolydian,
  locrian: SCALES.locrian,
}
