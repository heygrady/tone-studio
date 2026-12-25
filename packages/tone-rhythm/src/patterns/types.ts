/**
 * Pattern types for tone-rhythm.
 *
 * @packageDocumentation
 */

import type { ProbabilityGrid } from '../probability/types.js'

/**
 * Feature vector for pattern matching.
 *
 * Used by the PatternRegistry for nearest-neighbor searches.
 */
export interface PatternFeatures {
  /** 0-1: Sparse (quarter notes) → Dense (16ths) */
  density: number
  /** 0-1: Repetitive → Chaotic (fills) */
  variation: number
  /** 0-1: On-grid → Offbeat */
  syncopation: number
}

/**
 * A pattern entry in the registry.
 */
export interface PatternEntry {
  /** Internal ID (e.g., 'kick-four-on-floor') */
  id: string
  /** Feature vector for nearest-neighbor matching */
  features: PatternFeatures
  /** The actual pattern data */
  grid: ProbabilityGrid
  /** Optional melodic indices (for arps/bass) */
  notes?: number[] | undefined
  /** Optional human-readable name */
  name?: string | undefined
}

/**
 * Calculate Euclidean distance between feature vectors.
 *
 * Uses 3D Euclidean distance in feature space (density, variation, syncopation).
 *
 * @param a - First feature vector
 * @param b - Second feature vector
 * @returns Distance between the two vectors
 *
 * @example
 * ```ts
 * const a = { density: 0, variation: 0, syncopation: 0 }
 * const b = { density: 1, variation: 0, syncopation: 0 }
 * featureDistance(a, b) // 1.0
 * ```
 */
export function featureDistance(
  a: PatternFeatures,
  b: PatternFeatures
): number {
  const dd = a.density - b.density
  const dv = a.variation - b.variation
  const ds = a.syncopation - b.syncopation
  return Math.sqrt(dd * dd + dv * dv + ds * ds)
}
