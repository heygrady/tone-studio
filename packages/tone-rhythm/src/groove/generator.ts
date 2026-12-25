/**
 * GrooveGenerator - three-layer algorithm for accent patterns.
 *
 * Creates accent/velocity patterns from macro vectors using:
 * 1. Foundation: Quarter note backbeat (always present)
 * 2. Energy: Add eighth notes as energy increases
 * 3. Syncopation: Accent off-beats with "push" logic
 *
 * @packageDocumentation
 */

import { clamp, lerp } from '@heygrady/tone-math'

import type {
  GrooveConfig,
  GrooveMatrix,
  GrooveSkeleton,
  GrooveVectors,
} from './types.js'

/**
 * Foundation layer weights (quarter notes).
 * Beats 1, 2, 3, 4 at steps 0, 4, 8, 12.
 */
export const FOUNDATION_WEIGHTS: readonly number[] = [
  1.0,
  0,
  0,
  0, // Beat 1 (downbeat - strongest)
  1.0,
  0,
  0,
  0, // Beat 2
  0.9,
  0,
  0,
  0, // Beat 3 (slightly weaker)
  1.0,
  0,
  0,
  0, // Beat 4
]

/**
 * Energy layer positions (eighth notes between quarters).
 * Steps 2, 6, 10, 14.
 */
export const ENERGY_POSITIONS = [2, 6, 10, 14] as const

/**
 * Syncopation positions (upbeats before strong beats).
 * Steps 3, 7, 11, 15.
 */
export const SYNCOPATION_POSITIONS = [3, 7, 11, 15] as const

/**
 * Generate a groove skeleton from vectors.
 *
 * Three-layer algorithm:
 * 1. Foundation: Quarter note backbeat (always present)
 * 2. Energy: Add eighth notes as energy increases (threshold 0.3)
 * 3. Syncopation: Accent off-beats with "push" logic
 *
 * @param vectors - Input vectors (energy, syncopation, atmosphere)
 * @param config - Optional configuration
 * @returns 16-step skeleton with accent weights
 *
 * @example
 * ```ts
 * const skeleton = generateGrooveSkeleton({ energy: 0.7, syncopation: 0.5 })
 * // Returns: [1.0, 0.1, 0.7, 0.3, 0.95, 0.1, 0.65, 0.25, ...]
 * ```
 */
export function generateGrooveSkeleton(
  vectors: GrooveVectors,
  config?: GrooveConfig
): GrooveSkeleton {
  const { minStrongBeatWeight = 0.3, eighthNoteThreshold = 0.3 } = config ?? {}

  const { energy, syncopation } = vectors

  // Start with foundation layer (copy)
  const skeleton = [...FOUNDATION_WEIGHTS]

  // Layer 2: Energy - add eighth notes
  if (energy > eighthNoteThreshold) {
    const normalizedEnergy =
      (energy - eighthNoteThreshold) / (1 - eighthNoteThreshold)
    const eighthWeight = lerp(0.5, 0.85, normalizedEnergy)
    for (const pos of ENERGY_POSITIONS) {
      skeleton[pos] = eighthWeight
    }
  }

  // Layer 3: Syncopation - accent off-beats with push logic
  if (syncopation > 0.1) {
    for (const pos of SYNCOPATION_POSITIONS) {
      const nextStrongBeat = (pos + 1) % 16

      // Weight based on syncopation level
      const syncWeight = lerp(0.2, 0.6, syncopation)
      skeleton[pos] = syncWeight

      // "Push" logic: reduce the following strong beat slightly
      // This creates anticipation effect
      if (syncopation > 0.4) {
        const pushAmount = (syncopation - 0.4) * 0.3
        const currentValue = skeleton[nextStrongBeat] ?? 0
        skeleton[nextStrongBeat] = Math.max(
          minStrongBeatWeight,
          currentValue - pushAmount
        )
      }
    }
  }

  // Critical: Strong beats never drop below minimum
  for (let i = 0; i < 16; i += 4) {
    const currentValue = skeleton[i] ?? 0
    skeleton[i] = Math.max(currentValue, minStrongBeatWeight)
  }

  return skeleton
}

/**
 * Generate a complete groove matrix from vectors.
 *
 * @param vectors - Input vectors
 * @param config - Optional configuration
 * @returns Complete groove matrix with skeleton, swing, syncopation, ghosting
 */
export function generateGrooveMatrix(
  vectors: GrooveVectors,
  config?: GrooveConfig
): GrooveMatrix {
  const skeleton = generateGrooveSkeleton(vectors, config)

  // Derive swing from energy (higher energy = less swing)
  const baseSwing = config?.baseSwing ?? 0
  const swingModulation = 1 - vectors.energy * 0.3
  const swing = clamp(baseSwing * swingModulation, 0, 1)

  // Ghosting from atmosphere (if provided)
  const ghosting = clamp(vectors.atmosphere ?? 0.1, 0, 1)

  return {
    skeleton,
    swing,
    syncopation: vectors.syncopation,
    ghosting,
  }
}

/**
 * Apply groove skeleton to a velocity array.
 *
 * @param baseVelocity - Base velocity value (0-1)
 * @param skeleton - Groove skeleton weights
 * @param strength - How much to apply the groove (0-1)
 * @returns Array of velocities for each step
 */
export function applyGrooveToVelocity(
  baseVelocity: number,
  skeleton: GrooveSkeleton,
  strength = 1.0
): number[] {
  return skeleton.map((weight) => {
    const modulation = lerp(1.0, weight, strength)
    return clamp(baseVelocity * modulation, 0, 1)
  })
}

/**
 * Blend two groove skeletons.
 *
 * @param a - First skeleton
 * @param b - Second skeleton
 * @param blend - Blend factor (0 = a, 1 = b)
 * @returns Blended skeleton
 */
export function blendGrooveSkeletons(
  a: GrooveSkeleton,
  b: GrooveSkeleton,
  blend: number
): GrooveSkeleton {
  const result: number[] = []
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0
    const vb = b[i] ?? 0
    result.push(lerp(va, vb, blend))
  }
  return result
}
