/**
 * Velocity accent patterns and humanization.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'
import { clamp, lerp } from '@heygrady/tone-math'
import type { ProbabilityGrid } from '../probability/types.js'

/**
 * Default accent pattern: emphasizes downbeats and upbeats.
 * 4-step pattern for 16th note groups within a beat.
 */
const DEFAULT_ACCENT_PATTERN = [1, 0.7, 0.85, 0.7] as const

/**
 * Get velocity boost for chord boundary accents.
 * Applies accent on step 0 when a new chord starts.
 *
 * @param step - The step position (0-15 for 16th notes)
 * @param isNewChord - Whether a new chord starts at this step
 * @param accentAmount - The velocity boost amount (default 0.1)
 * @returns The velocity boost to add (0 or accentAmount)
 */
export function getChordBoundaryAccent(
  step: number,
  isNewChord: boolean,
  accentAmount = 0.1
): number {
  // Only accent step 0 (downbeat) when a new chord starts
  if (step === 0 && isNewChord) {
    return accentAmount
  }
  return 0
}

/**
 * Add human-like velocity variation.
 * Combines beat emphasis with random variation.
 *
 * @param baseVelocity - The base velocity (0-1)
 * @param step - The step position (0-based)
 * @param amount - The amount of random variation (0-1)
 * @param rng - The random number generator
 * @returns The humanized velocity (0.1-1.0)
 */
export function humanizeVelocity(
  baseVelocity: number,
  step: number,
  amount: number,
  rng: Rng
): number {
  // Add beat emphasis: downbeats (0, 4, 8, 12) get a boost
  const isDownbeat = step % 4 === 0
  const beatEmphasis = isDownbeat ? 0.1 : 0

  // Add random variation
  const randomVariation = (rng.next() - 0.5) * 2 * amount

  // Combine with base velocity
  const velocity = baseVelocity + beatEmphasis + randomVariation

  // Clamp to valid range (0.1 minimum to avoid silent notes)
  return clamp(velocity, 0.1, 1)
}

/**
 * Create velocity accent pattern.
 * Returns the accent multiplier for a given step based on pattern position.
 *
 * @param step - The step position (0-based)
 * @param pattern - Custom accent pattern (default: emphasizes downbeats)
 * @returns The accent multiplier (0-1)
 */
export function accentPattern(
  step: number,
  pattern: readonly number[] = DEFAULT_ACCENT_PATTERN
): number {
  if (pattern.length === 0) {
    return 1 // No pattern means full velocity
  }
  // Handle negative values by wrapping
  const normalizedStep =
    ((step % pattern.length) + pattern.length) % pattern.length
  return pattern[normalizedStep] ?? 1
}

/**
 * Get velocity from a probability grid.
 * Maps probability values (0-1) to velocity range.
 *
 * @param grid - The probability grid
 * @param step - The step position (0-based)
 * @param minVelocity - The minimum velocity (default 0.4)
 * @param maxVelocity - The maximum velocity (default 1.0)
 * @returns The velocity value mapped from probability
 */
export function getVelocityFromGrid(
  grid: ProbabilityGrid,
  step: number,
  minVelocity = 0.4,
  maxVelocity = 1.0
): number {
  if (grid.length === 0) {
    return minVelocity
  }
  // Handle negative values by wrapping
  const normalizedStep = ((step % grid.length) + grid.length) % grid.length
  const probability = grid[normalizedStep] ?? 0

  // Map probability to velocity range
  return lerp(minVelocity, maxVelocity, probability)
}

/**
 * Create a crescendo velocity curve over steps.
 * Linear interpolation from startVelocity to endVelocity.
 *
 * @param step - The current step (0-based)
 * @param totalSteps - The total number of steps
 * @param startVelocity - The starting velocity (default 0.4)
 * @param endVelocity - The ending velocity (default 1.0)
 * @returns The velocity at the current step
 */
export function crescendo(
  step: number,
  totalSteps: number,
  startVelocity = 0.4,
  endVelocity = 1.0
): number {
  if (totalSteps <= 0) {
    return endVelocity
  }
  // Clamp progress to 0-1
  const progress = clamp(step / totalSteps, 0, 1)
  return lerp(startVelocity, endVelocity, progress)
}

/**
 * Create a decrescendo velocity curve over steps.
 * Linear interpolation from startVelocity to endVelocity (typically decreasing).
 *
 * @param step - The current step (0-based)
 * @param totalSteps - The total number of steps
 * @param startVelocity - The starting velocity (default 1.0)
 * @param endVelocity - The ending velocity (default 0.4)
 * @returns The velocity at the current step
 */
export function decrescendo(
  step: number,
  totalSteps: number,
  startVelocity = 1.0,
  endVelocity = 0.4
): number {
  if (totalSteps <= 0) {
    return endVelocity
  }
  // Clamp progress to 0-1
  const progress = clamp(step / totalSteps, 0, 1)
  return lerp(startVelocity, endVelocity, progress)
}
