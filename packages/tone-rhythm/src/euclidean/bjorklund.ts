/**
 * Euclidean rhythm generation algorithms.
 *
 * Provides both a fast bucket algorithm and the classic Bjorklund algorithm
 * for generating mathematically optimal rhythm distributions.
 *
 * @packageDocumentation
 */

import { clamp } from '@heygrady/tone-math'

import { isStrongBeat } from '../metric/strength.js'
import type { RhythmStep } from '../types.js'

import type { EuclideanParams } from './types.js'

/**
 * Generate a Euclidean rhythm pattern.
 *
 * Uses the Bjorklund algorithm to produce canonical Euclidean rhythms
 * that distribute k hits as evenly as possible across n steps.
 *
 * @param hits - Number of pulses (k)
 * @param steps - Number of steps (n)
 * @param rotation - Optional rotation offset (default: 0)
 * @returns Boolean array where true = hit, false = rest
 *
 * @example
 * ```typescript
 * // Cuban tresillo E(3,8)
 * euclidean(3, 8)
 * // [true, false, false, true, false, false, true, false]
 * ```
 */
export function euclidean(
  hits: number,
  steps: number,
  rotation: number = 0
): boolean[] {
  // Delegate to bjorklund for canonical patterns
  return bjorklund(hits, steps, rotation)
}

/**
 * Generate a Euclidean rhythm pattern using the Bjorklund algorithm.
 *
 * The classic algorithm that produces mathematically optimal distributions.
 * Named after Bjorklund's work at LANL on neutron accelerator timing.
 *
 * @param k - Number of pulses
 * @param n - Number of steps
 * @param rotation - Optional rotation offset (default: 0)
 * @returns Boolean array where true = hit, false = rest
 *
 * @example
 * ```typescript
 * // E(5,13) - complex Euclidean pattern
 * bjorklund(5, 13)
 * ```
 */
export function bjorklund(
  k: number,
  n: number,
  rotation: number = 0
): boolean[] {
  if (n <= 0) return []
  if (k <= 0) return Array(n).fill(false) as boolean[]
  if (k >= n) return Array(n).fill(true) as boolean[]

  // Canonical Euclidean rhythm algorithm using Bresenham line drawing
  // Distributes k hits as evenly as possible across n steps
  const pattern: boolean[] = []

  // Use Bresenham to distribute k hits across n steps
  // This produces the maximal evenness property
  let previous = -1
  for (let i = 0; i < n; i++) {
    // For step i, check if a new hit should occur
    // Using scaled integer arithmetic: (i * k) / n gives the hit count at step i
    const current = Math.floor((i * k) / n)
    if (current !== previous) {
      pattern.push(true)
      previous = current
    } else {
      pattern.push(false)
    }
  }

  // Apply user-requested rotation
  if (rotation !== 0) {
    return rotateArray(pattern, rotation)
  }

  return pattern
}

/**
 * Alias for bjorklund function.
 */
export const generateEuclideanRhythm = bjorklund

/**
 * Convert Euclidean parameters to step indices.
 *
 * @param hits - Number of pulses
 * @param steps - Number of steps
 * @param rotation - Optional rotation offset
 * @returns Array of step indices where hits occur
 *
 * @example
 * ```typescript
 * euclideanToSteps(3, 8)
 * // [0, 3, 5]
 * ```
 */
export function euclideanToSteps(
  hits: number,
  steps: number,
  rotation: number = 0
): number[] {
  const pattern = euclidean(hits, steps, rotation)
  const indices: number[] = []

  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i]) {
      indices.push(i)
    }
  }

  return indices
}

/**
 * Convert a boolean pattern to a RhythmStep array.
 *
 * @param pattern - Boolean array where true = hit
 * @param defaultDuration - Default duration for each step (default: 1)
 * @returns Array of RhythmStep objects
 *
 * @example
 * ```typescript
 * const pattern = euclidean(3, 8)
 * const steps = euclideanToRhythmSteps(pattern)
 * // [{ step: 0, duration: 1, isStrong: true }, ...]
 * ```
 */
export function euclideanToRhythmSteps(
  pattern: boolean[],
  defaultDuration: number = 1
): RhythmStep[] {
  const steps: RhythmStep[] = []

  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i]) {
      steps.push({
        step: i,
        duration: defaultDuration,
        isStrong: isStrongBeat(i),
      })
    }
  }

  return steps
}

/**
 * Create RhythmStep array from EuclideanParams.
 *
 * @param params - Euclidean parameters
 * @param stepsPerBar - Steps per bar for duration calculation (default: 16)
 * @returns Array of RhythmStep objects
 *
 * @example
 * ```typescript
 * const params: EuclideanParams = { k: 3, n: 8 }
 * const steps = euclideanParamsToRhythm(params)
 * ```
 */
export function euclideanParamsToRhythm(
  params: EuclideanParams,
  stepsPerBar: number = 16
): RhythmStep[] {
  const pattern = euclidean(params.k, params.n, params.rotation ?? 0)

  // Scale pattern to stepsPerBar if needed
  if (params.n !== stepsPerBar && params.n > 0) {
    const scaledPattern: boolean[] = Array(stepsPerBar).fill(false)
    const scale = stepsPerBar / params.n

    for (let i = 0; i < pattern.length; i++) {
      if (pattern[i]) {
        const scaledIndex = Math.floor(i * scale)
        scaledPattern[scaledIndex] = true
      }
    }

    return euclideanToRhythmSteps(scaledPattern)
  }

  return euclideanToRhythmSteps(pattern)
}

/**
 * Calculate the density of a rhythm pattern.
 *
 * @param rhythm - Array of RhythmStep objects
 * @param stepsPerBar - Total steps in a bar (default: 16)
 * @returns Density value between 0 and 1
 *
 * @example
 * ```typescript
 * const steps = euclideanToRhythmSteps(euclidean(8, 16))
 * calculateRhythmDensity(steps) // 0.5
 * ```
 */
export function calculateRhythmDensity(
  rhythm: RhythmStep[],
  stepsPerBar: number = 16
): number {
  if (stepsPerBar <= 0) return 0
  return rhythm.length / stepsPerBar
}

/**
 * Find Euclidean parameters that best match a target density.
 *
 * @param targetDensity - Target density (0-1)
 * @param n - Number of steps (default: 16)
 * @returns EuclideanParams that approximate the target density
 *
 * @example
 * ```typescript
 * densityToEuclideanParams(0.5, 16)
 * // { k: 8, n: 16, rotation: 0 }
 * ```
 */
export function densityToEuclideanParams(
  targetDensity: number,
  n: number = 16
): EuclideanParams {
  const clampedDensity = clamp(targetDensity, 0, 1)

  // Calculate k from density, clamped to valid range
  let k = Math.round(clampedDensity * n)

  // Ensure at least 1 hit and at most n-1 hits
  k = clamp(k, 1, n - 1)

  return {
    k,
    n,
    rotation: 0,
  }
}

/**
 * Rotate a rhythm pattern by a number of steps.
 *
 * @param rhythm - Array of RhythmStep objects
 * @param offset - Number of steps to rotate (positive = forward)
 * @param stepsPerBar - Total steps in a bar (default: 16)
 * @returns New array with rotated step positions
 *
 * @example
 * ```typescript
 * const steps = [{ step: 0, duration: 1, isStrong: true }]
 * rotateRhythm(steps, 4)
 * // [{ step: 4, duration: 1, isStrong: true }]
 * ```
 */
export function rotateRhythm(
  rhythm: RhythmStep[],
  offset: number,
  stepsPerBar: number = 16
): RhythmStep[] {
  return rhythm.map((step) => ({
    ...step,
    step: (((step.step + offset) % stepsPerBar) + stepsPerBar) % stepsPerBar,
    isStrong: isStrongBeat(
      (((step.step + offset) % stepsPerBar) + stepsPerBar) % stepsPerBar
    ),
  }))
}

/**
 * Rotate a boolean array by a number of positions.
 *
 * @param arr - Array to rotate
 * @param amount - Number of positions to rotate (positive = forward/right)
 * @returns Rotated array
 */
function rotateArray<T>(arr: T[], amount: number): T[] {
  if (arr.length === 0) return arr

  const normalizedAmount = ((amount % arr.length) + arr.length) % arr.length
  return [...arr.slice(normalizedAmount), ...arr.slice(0, normalizedAmount)]
}
