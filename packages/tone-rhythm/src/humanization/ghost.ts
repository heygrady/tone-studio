/**
 * Ghost note generation for humanization.
 *
 * Ghost notes are quiet passing tones that add movement between notes.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'
import { clamp } from '@heygrady/tone-math'
import type { GhostNoteResult } from './types.js'

/**
 * Maximum semitone distance for ghost note neighbors.
 */
const GHOST_NOTE_RANGE = 3

/**
 * Minimum velocity for ghost notes.
 */
const GHOST_MIN_VELOCITY = 0.3

/**
 * Maximum velocity for ghost notes.
 */
const GHOST_MAX_VELOCITY = 0.4

/**
 * Maybe generate a ghost note on an empty step.
 * Ghost notes are quiet passing tones that add movement.
 *
 * @param previousMidi - Previous MIDI note number (null if no previous)
 * @param availablePitches - Array of MIDI pitches available for ghost notes
 * @param rng - Random number generator
 * @param probability - Probability of generating a ghost note (0-1)
 * @returns Ghost note result or null
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { maybeGhostNote } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('seed')
 * const ghost = maybeGhostNote(60, [58, 59, 61, 62], rng, 0.1)
 * if (ghost) {
 *   // Play ghost note at ghost.pitch with ghost.velocity
 * }
 * ```
 */
export function maybeGhostNote(
  previousMidi: number | null,
  availablePitches: number[],
  rng: Rng,
  probability: number
): GhostNoteResult | null {
  // Check probability first
  if (probability <= 0 || !rng.chance(probability)) {
    return null
  }

  // Need a reference pitch for neighbor calculation
  if (previousMidi === null) {
    return null
  }

  // Need available pitches
  if (availablePitches.length === 0) {
    return null
  }

  // Find neighbor pitches (within range, not the same as previous)
  const neighbors = availablePitches.filter(
    (p) => p !== previousMidi && Math.abs(p - previousMidi) <= GHOST_NOTE_RANGE
  )

  // No valid neighbors
  if (neighbors.length === 0) {
    return null
  }

  // Pick a random neighbor
  const pitch = rng.pick(neighbors)

  // Random velocity in ghost range
  const velocity = rng.rangeFloat(GHOST_MIN_VELOCITY, GHOST_MAX_VELOCITY)

  return {
    pitch,
    durationSteps: 1,
    velocity,
  }
}

/**
 * Apply velocity variance to a base velocity.
 *
 * @param baseVelocity - Starting velocity (0-1)
 * @param variance - Maximum variance amount (+/-) (0-1)
 * @param rng - Random number generator
 * @returns Adjusted velocity clamped to 0-1
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { applyVelocityVariance } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('seed')
 * const velocity = applyVelocityVariance(0.8, 0.1, rng)
 * // velocity will be between 0.7 and 0.9
 * ```
 */
export function applyVelocityVariance(
  baseVelocity: number,
  variance: number,
  rng: Rng
): number {
  if (variance <= 0) {
    return baseVelocity
  }

  // Random offset between -variance and +variance
  const offset = rng.variant() * variance

  return clamp(baseVelocity + offset, 0, 1)
}
