/**
 * Types for Euclidean rhythm generation.
 *
 * @packageDocumentation
 */

/**
 * Euclidean rhythm parameters for generating mathematically coherent patterns.
 *
 * Euclidean rhythms distribute k pulses as evenly as possible across n steps,
 * producing patterns found in traditional music worldwide.
 *
 * @example
 * ```typescript
 * // Cuban tresillo: 3 hits in 8 steps
 * const tresillo: EuclideanParams = { k: 3, n: 8 }
 *
 * // With rotation offset
 * const offbeat: EuclideanParams = { k: 3, n: 8, rotation: 1 }
 * ```
 */
export interface EuclideanParams {
  /** Number of pulses (hits) */
  k: number
  /** Number of steps (time slots) */
  n: number
  /** Optional rotation offset */
  rotation?: number | undefined
}
