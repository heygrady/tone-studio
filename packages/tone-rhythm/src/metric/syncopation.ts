/**
 * Syncopation calculation and metric-based velocity functions.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'
import { clamp } from '@heygrady/tone-math'

import { getMetricStrength } from './strength.js'

/**
 * Calculate the syncopation level of a rhythm pattern.
 *
 * Syncopation is measured as 1 minus the average metric strength of the notes.
 * Higher syncopation means more notes on weak beats.
 *
 * @param steps - Array of step positions (0-15)
 * @returns Syncopation level between 0 and 1
 *
 * @example
 * ```typescript
 * // No syncopation: all downbeats
 * calculateSyncopation([0, 8])  // ~0.1
 *
 * // High syncopation: all weak beats
 * calculateSyncopation([1, 3, 5, 7])  // ~0.9
 * ```
 */
export function calculateSyncopation(steps: number[]): number {
  if (steps.length === 0) return 0

  const totalStrength = steps.reduce((sum, step) => {
    return sum + getMetricStrength(step)
  }, 0)

  const averageStrength = totalStrength / steps.length

  // Syncopation is inverse of average strength
  return 1 - averageStrength
}

/**
 * Compute velocity based on metric strength.
 *
 * Stronger beats get higher velocity based on accent strength.
 *
 * @param step - Step position (0-15)
 * @param baseVelocity - Base velocity (0-1)
 * @param accentStrength - How much metric strength affects velocity (0-1, default: 0.2)
 * @returns Computed velocity between 0 and 1
 *
 * @example
 * ```typescript
 * computeMetricVelocity(0, 0.8)      // Downbeat: higher velocity
 * computeMetricVelocity(1, 0.8)      // 16th note: lower velocity
 * computeMetricVelocity(0, 0.8, 0.5) // Strong accent on downbeat
 * ```
 */
export function computeMetricVelocity(
  step: number,
  baseVelocity: number,
  accentStrength: number = 0.2
): number {
  const metricStrength = getMetricStrength(step)

  // Scale the accent contribution by metric strength
  const accentBoost = metricStrength * accentStrength

  // Apply accent to base velocity
  const velocity = baseVelocity + accentBoost

  return clamp(velocity, 0, 1)
}

/**
 * Apply humanized velocity variation based on metric position.
 *
 * Combines metric-based velocity with random variation.
 *
 * @param step - Step position (0-15)
 * @param baseVelocity - Base velocity (0-1)
 * @param variance - Maximum variance amount (0-1)
 * @param rng - Seeded RNG instance (REQUIRED)
 * @returns Humanized velocity between 0 and 1
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 *
 * const rng = new Rng('my-seed')
 * const velocity = humanizeMetricVelocity(0, 0.8, 0.1, rng)
 * ```
 */
export function humanizeMetricVelocity(
  step: number,
  baseVelocity: number,
  variance: number,
  rng: Rng
): number {
  // Get the metric-based velocity first
  const metricVelocity = computeMetricVelocity(step, baseVelocity)

  // Apply random variance (centered around 0)
  const randomOffset = (rng.next() * 2 - 1) * variance

  return clamp(metricVelocity + randomOffset, 0, 1)
}
