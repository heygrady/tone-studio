/**
 * Groove types for tone-rhythm.
 *
 * @packageDocumentation
 */

/**
 * A 16-step accent weight pattern (one bar in 16th notes).
 * Values are 0-1, representing the emphasis at each step.
 */
export type GrooveSkeleton = number[]

/**
 * Complete groove matrix with all parameters.
 */
export interface GrooveMatrix {
  /** 16-step accent weights [0-1] */
  skeleton: GrooveSkeleton
  /** Swing amount [0-1] */
  swing: number
  /** Syncopation level [0-1] */
  syncopation: number
  /** Ghost note density [0-1] */
  ghosting: number
}

/**
 * Input vectors for groove generation.
 */
export interface GrooveVectors {
  /** 0-1: Calm → Intense */
  energy: number
  /** 0-1: Straight → Syncopated */
  syncopation: number
  /** 0-1: Dry → Wet (affects ghosting) */
  atmosphere?: number | undefined
}

/**
 * Configuration for groove generation.
 */
export interface GrooveConfig {
  /** Base swing amount (default: 0) */
  baseSwing?: number | undefined
  /** Minimum weight for strong beats (default: 0.3) */
  minStrongBeatWeight?: number | undefined
  /** Energy threshold for eighth notes (default: 0.3) */
  eighthNoteThreshold?: number | undefined
}
