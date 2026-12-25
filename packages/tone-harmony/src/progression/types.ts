/**
 * Progression domain types.
 *
 * Types for probabilistic chord progression generation.
 */

import type { Rng } from '@heygrady/tone-math'

/**
 * Chord transition matrix: Map of current chord to next chord probabilities.
 *
 * The outer map key is the current chord (e.g., 'i', 'IV', 'V').
 * The inner map contains possible next chords with their probability weights.
 *
 * @example
 * const matrix: ChordTransitionMatrix = new Map([
 *   ['i', new Map([['IV', 0.5], ['V', 0.3], ['i', 0.2]])],
 *   ['IV', new Map([['V', 0.6], ['i', 0.4]])],
 *   ['V', new Map([['i', 0.8], ['IV', 0.2]])],
 * ])
 */
export type ChordTransitionMatrix = Map<string, Map<string, number>>

/**
 * Configuration for ChordMarkov.
 */
export interface ChordMarkovConfig {
  /** Transition matrix (REQUIRED) */
  matrix: ChordTransitionMatrix
  /** Chord voicings as MIDI pitch arrays (REQUIRED) */
  voicings: Record<string, number[]>
  /** Seeded random number generator (REQUIRED for reproducibility) */
  rng: Rng
  /** Initial chord to start from */
  initial?: string | undefined
  /** Max times a chord can repeat before forcing change (default: 2) */
  maxRepeats?: number | undefined
  /** Enable voice leading between chords (default: true) */
  voiceLeading?: boolean | undefined
  /** Minimum octave for voice leading (default: 2) */
  minOctave?: number | undefined
  /** Maximum octave for voice leading (default: 5) */
  maxOctave?: number | undefined
}
