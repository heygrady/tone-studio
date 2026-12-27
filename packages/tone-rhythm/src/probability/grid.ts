/**
 * Probability grid functions for rhythm generation.
 *
 * Note: Rng is NOT re-exported. Import from @heygrady/tone-math directly.
 *
 * @packageDocumentation
 */

import type { Rng } from '@heygrady/tone-math'
import { clamp, lerp } from '@heygrady/tone-math'

import type { ProbabilityGrid } from './types.js'

/**
 * Determine if a step should trigger based on probability.
 *
 * @param probability - Probability value between 0 and 1
 * @param rng - Seeded RNG instance
 * @returns true if the step should trigger
 */
export function shouldTrigger(probability: number, rng: Rng): boolean {
  // Handle edge cases exactly
  if (probability <= 0) return false
  if (probability >= 1) return true
  return rng.next() < probability
}

/**
 * Determine if a specific step in a grid should trigger.
 *
 * @param grid - Probability grid
 * @param step - Step index (0-based)
 * @param intensity - Intensity multiplier (0-1), scales the grid probability
 * @param rng - Seeded RNG instance
 * @returns true if the step should trigger
 */
export function shouldTriggerStep(
  grid: ProbabilityGrid,
  step: number,
  intensity: number,
  rng: Rng
): boolean {
  const baseProbability = getProbability(grid, step)
  const scaledProbability = baseProbability * clamp(intensity, 0, 1)
  return shouldTrigger(scaledProbability, rng)
}

/**
 * Get the probability for a specific step in a grid.
 * Wraps around if step is out of bounds.
 *
 * @param grid - Probability grid
 * @param step - Step index (0-based)
 * @returns Probability value between 0 and 1
 */
export function getProbability(grid: ProbabilityGrid, step: number): number {
  if (grid.length === 0) return 0
  // Handle negative steps and wrap around
  const wrappedStep = ((step % grid.length) + grid.length) % grid.length
  return grid[wrappedStep] ?? 0
}

/**
 * Interpolate between two probability grids.
 *
 * @param gridA - First probability grid
 * @param gridB - Second probability grid
 * @param blend - Blend amount (0 = gridA, 1 = gridB)
 * @returns Blended probability grid
 */
export function interpolateGrids(
  gridA: ProbabilityGrid,
  gridB: ProbabilityGrid,
  blend: number
): ProbabilityGrid {
  // Use the longer grid length
  const length = Math.max(gridA.length, gridB.length)
  const clampedBlend = clamp(blend, 0, 1)

  const result: ProbabilityGrid = []
  for (let i = 0; i < length; i++) {
    const a = getProbability(gridA, i)
    const b = getProbability(gridB, i)
    result.push(lerp(a, b, clampedBlend))
  }

  return result
}

/**
 * Convert a pattern string to a probability grid.
 *
 * Pattern characters:
 * - 'x' or 'X': 1.0 (always trigger)
 * - '.': 0.0 (never trigger)
 * - '0'-'9': 0.0-0.9 (decimal probability)
 *
 * @param pattern - Pattern string (e.g., 'x...x...x...x...')
 * @returns Probability grid
 */
export function gridFromPattern(pattern: string): ProbabilityGrid {
  return pattern.split('').map((char) => {
    if (char === 'x' || char === 'X') return 1
    if (char === '.') return 0
    const num = Number.parseInt(char, 10)
    if (!Number.isNaN(num) && num >= 0 && num <= 9) {
      return num / 10
    }
    return 0
  })
}

/**
 * Common drum patterns as probability grids.
 */
export const DRUM_PATTERNS = {
  /** Four on the floor kick pattern */
  fourOnFloor: gridFromPattern('x...x...x...x...'),
  /** Backbeat snare pattern (2 and 4) */
  backbeat: gridFromPattern('....x.......x...'),
  /** Eighth note hi-hat pattern */
  eighthHat: gridFromPattern('x.x.x.x.x.x.x.x.'),
  /** Sixteenth note hi-hat pattern */
  sixteenthHat: gridFromPattern('xxxxxxxxxxxxxxxx'),
  /** Hi-hat between the beats */
  offbeatHat: gridFromPattern('..x...x...x...x.'),
} as const
