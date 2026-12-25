/**
 * Swing offset calculations.
 *
 * Swing (or shuffle) creates a lopsided rhythm by delaying every other
 * eighth note position. At full triplet swing, the offbeat is delayed
 * to the third triplet position (2/3 of the way through the beat pair).
 *
 * @packageDocumentation
 */

import type { RhythmStep } from '../types.js'

/**
 * Default resolution for swing (16th notes).
 */
const DEFAULT_RESOLUTION = 16

/**
 * Maximum swing offset as a fraction of the beat pair.
 * Full triplet swing = 1/3 (the offbeat moves to the 3rd triplet position).
 */
const MAX_SWING_FRACTION = 1 / 3

/**
 * Get the swing positions for a resolution.
 * These are the positions that get delayed when swing is applied.
 *
 * In 16th notes: steps 2, 6, 10, 14 (the "e" of each beat)
 * In 8th notes: steps 1, 3, 5, 7 (the offbeats)
 *
 * @param resolution - Grid resolution (8 or 16, default: 16)
 * @returns Array of step positions that receive swing
 *
 * @example
 * ```typescript
 * import { getSwingPositions } from '@heygrady/tone-rhythm'
 *
 * getSwingPositions(16) // [2, 6, 10, 14]
 * getSwingPositions(8)  // [1, 3, 5, 7]
 * ```
 */
export function getSwingPositions(
  resolution: number = DEFAULT_RESOLUTION
): number[] {
  if (resolution === 8) {
    // 8th note resolution: odd positions
    return [1, 3, 5, 7]
  }

  // 16th note resolution: positions 2, 6, 10, 14
  // These are the "e" positions (8th note offbeats in 16th note grid)
  return [2, 6, 10, 14]
}

/**
 * Check if a step position is a swing position.
 *
 * @param step - Step position (0-based)
 * @param resolution - Grid resolution (default: 16)
 * @returns true if this position receives swing offset
 */
function isSwingPosition(
  step: number,
  resolution: number = DEFAULT_RESOLUTION
): boolean {
  const wrappedStep =
    resolution === 8 ? ((step % 8) + 8) % 8 : ((step % 16) + 16) % 16
  const positions = getSwingPositions(resolution)
  return positions.includes(wrappedStep)
}

/**
 * Generate a swing timing offset for a step.
 * Swing affects every other 8th note position.
 *
 * The offset is a fraction of a "step" in the grid. For 16th notes,
 * this is the fraction of a 16th note to delay. At full swing (1.0),
 * the offbeat is delayed by 1/3 of the beat pair (creates triplet feel).
 *
 * @param step - Step position (0-based)
 * @param amount - Swing amount (0-1, where 1 = full triplet swing)
 * @param resolution - Grid resolution (default: 16)
 * @returns Swing offset as a fraction of a step (0 to ~0.33)
 *
 * @example
 * ```typescript
 * import { swingOffset } from '@heygrady/tone-rhythm'
 *
 * swingOffset(0, 0.5)   // 0 - downbeat, no swing
 * swingOffset(2, 0.5)   // ~0.17 - swing position, half swing
 * swingOffset(2, 1.0)   // ~0.33 - swing position, full triplet swing
 * ```
 */
export function swingOffset(
  step: number,
  amount: number,
  resolution: number = DEFAULT_RESOLUTION
): number {
  // No swing if amount is 0
  if (amount <= 0) {
    return 0
  }

  // Only swing positions get offset
  if (!isSwingPosition(step, resolution)) {
    return 0
  }

  // Calculate offset: amount scales from 0 to MAX_SWING_FRACTION
  return amount * MAX_SWING_FRACTION
}

/**
 * Add swing to a rhythm pattern.
 * Shifts off-beat 8th notes slightly for "shuffle" feel.
 *
 * @param rhythm - Array of rhythm steps
 * @param swingAmount - Swing amount (0-1)
 * @returns New array with swing-adjusted step positions
 *
 * @example
 * ```typescript
 * import { applySwing, type RhythmStep } from '@heygrady/tone-rhythm'
 *
 * const rhythm: RhythmStep[] = [
 *   { step: 2, duration: 2, isStrong: false },
 *   { step: 6, duration: 2, isStrong: false },
 * ]
 *
 * const swung = applySwing(rhythm, 0.5)
 * // Steps are now shifted forward
 * ```
 */
export function applySwing(
  rhythm: RhythmStep[],
  swingAmount: number
): RhythmStep[] {
  if (swingAmount <= 0) {
    return rhythm.map((step) => ({ ...step }))
  }

  return rhythm.map((step) => {
    const offset = swingOffset(step.step, swingAmount)
    return {
      ...step,
      step: step.step + offset,
    }
  })
}
