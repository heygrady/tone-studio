/**
 * Melody domain type definitions.
 */

/**
 * Chord quality for avoid-note filtering in melody generation.
 * Named differently from chords/ChordQuality to avoid conflicts.
 */
export type MelodyChordQuality = 'major' | 'minor' | 'diminished' | 'suspended'

/**
 * Pitch stability classification.
 */
export type StabilityLevel = 'stable' | 'semi-stable' | 'unstable'

/**
 * Target for phrase ending decisions.
 */
export type EndingTarget = 'resolve' | 'suspend' | 'any'

/**
 * Result from computing the full pitch space.
 */
export interface PitchSpace {
  /** Chord tones (always safe) */
  chordTones: number[]
  /** Scale tones (minus avoid notes) */
  scaleTones: number[]
  /** Tension tones (9th, 11th, 13th) */
  tensions: number[]
  /** All available notes combined */
  all: number[]
}
