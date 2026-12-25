/**
 * Metric strength hierarchy for rhythm generation.
 *
 * Encodes the Western 4/4 time metric hierarchy where:
 * - Beat 1 (step 0) is strongest
 * - Beat 3 (step 8) has secondary stress
 * - Beats 2 and 4 (steps 4, 12) are weak
 * - Eighth note offbeats (steps 2, 6, 10, 14) have moderate strength
 * - Sixteenth notes (odd steps) are weakest
 *
 * @packageDocumentation
 */

/**
 * Metric strength for each 16th note position in 4/4 time.
 * Higher values = stronger beats.
 *
 * @example
 * ```typescript
 * const strength = METRIC_STRENGTH[0]  // 1.0 - downbeat
 * const weak = METRIC_STRENGTH[1]      // 0.1 - 16th note
 * ```
 */
export const METRIC_STRENGTH: readonly number[] = [
  1.0, // Beat 1 - downbeat (strongest)
  0.1, // 16th (a)
  0.3, // 8th offbeat (e)
  0.1, // 16th (a)
  0.5, // Beat 2 (weak beat)
  0.1, // 16th
  0.3, // 8th offbeat (e)
  0.1, // 16th
  0.8, // Beat 3 (secondary stress)
  0.1, // 16th
  0.3, // 8th offbeat (e)
  0.1, // 16th
  0.5, // Beat 4 (weak beat)
  0.1, // 16th
  0.3, // 8th offbeat (e)
  0.1, // 16th
] as const

/**
 * Get the metric strength for a step position.
 * Wraps around for positions outside 0-15.
 *
 * @param step - Step position (0-based)
 * @returns Metric strength value between 0 and 1
 */
export function getMetricStrength(step: number): number {
  const wrappedStep = ((step % 16) + 16) % 16
  return METRIC_STRENGTH[wrappedStep] ?? 0
}

/**
 * Check if a step position is a strong beat.
 * Strong beats are quarter note positions (0, 4, 8, 12).
 *
 * @param step - Step position (0-based)
 * @returns true if the step is a strong beat
 */
export function isStrongBeat(step: number): boolean {
  const wrappedStep = ((step % 16) + 16) % 16
  return wrappedStep % 4 === 0
}

/**
 * Check if a step position is a downbeat (beat 1 or 3).
 * Downbeats have the strongest metric emphasis.
 *
 * @param step - Step position (0-based)
 * @returns true if the step is a downbeat
 */
export function isDownbeat(step: number): boolean {
  const wrappedStep = ((step % 16) + 16) % 16
  return wrappedStep === 0 || wrappedStep === 8
}

/**
 * Check if a step position is on a quarter note beat.
 *
 * @param step - Step position (0-based)
 * @returns true if the step is on a quarter note position
 */
export function isOnBeat(step: number): boolean {
  const wrappedStep = ((step % 16) + 16) % 16
  return wrappedStep % 4 === 0
}

/**
 * Check if a step position falls on an eighth note division.
 * Even positions (0, 2, 4, 6, 8, 10, 12, 14) are eighth notes.
 *
 * @param step - Step position (0-based)
 * @returns true if the step is on an eighth note position
 */
export function isEighthNote(step: number): boolean {
  const wrappedStep = ((step % 16) + 16) % 16
  return wrappedStep % 2 === 0
}

/**
 * Check if a step position is an offbeat.
 *
 * @param step - Step position (0-based)
 * @param resolution - Resolution for offbeat detection: 8 for 8th note offbeats, 4 for quarter note offbeats (default: 8)
 * @returns true if the step is an offbeat at the given resolution
 */
export function isOffbeat(step: number, resolution: number = 8): boolean {
  const wrappedStep = ((step % 16) + 16) % 16

  if (resolution === 8) {
    // 8th note offbeats: 2, 6, 10, 14 (even positions not on quarter notes)
    return wrappedStep % 2 === 0 && wrappedStep % 4 !== 0
  }

  if (resolution === 4) {
    // Quarter note offbeats: 4, 12 (beats 2 and 4)
    return wrappedStep % 4 === 0 && wrappedStep % 8 !== 0
  }

  // Default: any position not on the downbeat
  return wrappedStep !== 0
}

/**
 * Get all positions with metric strength >= 0.5.
 *
 * @returns Array of step positions (0, 4, 8, 12)
 */
export function getStrongBeatPositions(): number[] {
  const positions: number[] = []
  for (let i = 0; i < METRIC_STRENGTH.length; i++) {
    const strength = METRIC_STRENGTH[i]
    if (strength !== undefined && strength >= 0.5) {
      positions.push(i)
    }
  }
  return positions
}

/**
 * Get the accent pattern derived from metric strength.
 * Returns the METRIC_STRENGTH array for use in velocity calculations.
 *
 * @returns The metric strength array
 */
export function getAccentPattern(): readonly number[] {
  return METRIC_STRENGTH
}
