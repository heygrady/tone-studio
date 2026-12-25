/**
 * Scale type definitions.
 */

/**
 * Names of available scales.
 */
export type ScaleName =
  // Common scales
  | 'major'
  | 'minor'
  | 'harmonicMinor'
  | 'melodicMinor'
  // Modes
  | 'ionian'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'aeolian'
  | 'locrian'
  // Pentatonic
  | 'majorPentatonic'
  | 'minorPentatonic'
  // Blues
  | 'blues'
  | 'majorBlues'
  // Synthetic
  | 'chromatic'
  | 'wholeTone'
  | 'diminished'
  | 'augmented'

/**
 * Scale flavor for mode selection (7-note scales).
 * Used for pitch space computation.
 *
 * Accepts both technical mode names ('ionian', 'aeolian') and
 * common names ('major', 'minor') for ergonomic use with KeyCenter.mode.
 */
export type ScaleFlavor =
  | 'major'
  | 'minor'
  | 'ionian'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'aeolian'
  | 'locrian'
