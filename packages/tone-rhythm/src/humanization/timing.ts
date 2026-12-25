/**
 * Micro-timing humanization.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'

/**
 * Default maximum timing offset in seconds.
 */
const DEFAULT_MAX_OFFSET = 0.02

/**
 * Downbeat timing reduction factor.
 * Downbeats are 50% more accurate (less offset).
 */
const DOWNBEAT_ACCURACY_FACTOR = 0.5

/**
 * Calculate micro-timing offset for humanization.
 * Downbeats are more accurate than off-beats.
 *
 * @param step - Step position (0-15)
 * @param rng - Random number generator
 * @param maxOffset - Maximum offset in seconds (default: 0.02)
 * @returns Timing offset in seconds (positive or negative)
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { getTimingOffset } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('seed')
 * const offset = getTimingOffset(0, rng) // Downbeat - smaller offset
 * const noteTime = baseTime + offset
 * ```
 */
export function getTimingOffset(
  step: number,
  rng: Rng,
  maxOffset: number = DEFAULT_MAX_OFFSET
): number {
  if (maxOffset <= 0) {
    return 0
  }

  // Determine if this is a downbeat (beat 1 or 3)
  const wrappedStep = ((step % 16) + 16) % 16
  const isDownbeat = wrappedStep === 0 || wrappedStep === 8

  // Reduce offset for downbeats (they should be more accurate)
  const effectiveMaxOffset = isDownbeat
    ? maxOffset * DOWNBEAT_ACCURACY_FACTOR
    : maxOffset

  // Random offset between -effectiveMaxOffset and +effectiveMaxOffset
  return rng.variant() * effectiveMaxOffset
}
