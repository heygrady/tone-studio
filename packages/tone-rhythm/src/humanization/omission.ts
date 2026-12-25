/**
 * Note omission (micro-silence) for humanization.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'

/**
 * Strong beat protection factor.
 * Strong beats are 30% less likely to be omitted.
 */
const STRONG_BEAT_PROTECTION = 0.3

/**
 * Decide whether to omit a note (micro-silence).
 * Strong beats are less likely to be omitted.
 *
 * @param rng - Random number generator
 * @param probability - Base probability of omission (0-1)
 * @param isStrongBeat - Whether this is a strong metric position
 * @returns true if the note should be omitted
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { maybeOmit } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('seed')
 * if (maybeOmit(rng, 0.05, false)) {
 *   // Skip this note for micro-silence
 * }
 * ```
 */
export function maybeOmit(
  rng: Rng,
  probability: number,
  isStrongBeat?: boolean
): boolean {
  if (probability <= 0) {
    return false
  }

  if (probability >= 1) {
    return true
  }

  // Reduce probability on strong beats
  const effectiveProbability = isStrongBeat
    ? probability * (1 - STRONG_BEAT_PROTECTION)
    : probability

  return rng.chance(effectiveProbability)
}
