/**
 * Gate time calculations for articulation.
 *
 * Gate time determines how long a note sounds relative to its grid position.
 * - Gate < 1.0: Note is shorter than grid (staccato)
 * - Gate = 1.0: Note fills the grid (legato)
 * - Gate > 1.0: Note overlaps the next (triggers portamento on mono synths)
 *
 * @packageDocumentation
 */

import type { ArticulationStyle } from './types.js'

/**
 * Gate time multipliers for each articulation style.
 */
export const GATE_MULTIPLIERS: Record<ArticulationStyle, number> = {
  staccato: 0.8,
  legato: 1.0,
  overlap: 1.1,
} as const

/**
 * Calculate gate time based on articulation style.
 *
 * @param baseSteps - The base duration in steps (e.g., 4 for a quarter note)
 * @param style - The articulation style
 * @returns The gate time in steps
 */
export function calculateGateTime(
  baseSteps: number,
  style: ArticulationStyle
): number {
  return baseSteps * GATE_MULTIPLIERS[style]
}

/**
 * Calculate gate time with custom multiplier.
 *
 * @param baseSteps - The base duration in steps
 * @param gateMultiplier - The gate multiplier (0+)
 * @returns The gate time in steps (clamped to 0 minimum)
 */
export function calculateGateTimeCustom(
  baseSteps: number,
  gateMultiplier: number
): number {
  // Clamp negative multipliers to 0
  const clampedMultiplier = Math.max(0, gateMultiplier)
  return baseSteps * clampedMultiplier
}

/**
 * Check if gate time will trigger glide/portamento.
 * Glide occurs when the note duration exceeds the step duration,
 * causing overlap with the next note.
 *
 * @param gateTime - The gate time (note duration)
 * @param stepDuration - The step duration (grid spacing)
 * @returns True if the note will glide into the next
 */
export function isGlideNote(gateTime: number, stepDuration: number): boolean {
  return gateTime > stepDuration
}

/**
 * Infer articulation style from gate multiplier.
 * Uses thresholds to categorize the multiplier:
 * - < 0.95: staccato
 * - 0.95 - 1.05: legato
 * - > 1.05: overlap
 *
 * @param gateMultiplier - The gate multiplier
 * @returns The inferred articulation style
 */
export function getArticulationFromGate(
  gateMultiplier: number
): ArticulationStyle {
  if (gateMultiplier < 0.95) {
    return 'staccato'
  }
  if (gateMultiplier > 1.05) {
    return 'overlap'
  }
  return 'legato'
}

/**
 * Get recommended articulation based on interval size.
 * Large intervals (>5 semitones) use overlap for portamento.
 * This creates smooth slides on mono synths for dramatic effect.
 *
 * @param intervalSemitones - The interval in semitones (can be negative)
 * @param defaultStyle - The default style for small intervals (default: 'legato')
 * @returns The recommended articulation style
 */
export function getArticulationForInterval(
  intervalSemitones: number,
  defaultStyle: ArticulationStyle = 'legato'
): ArticulationStyle {
  // Use absolute value for interval comparison
  const absInterval = Math.abs(intervalSemitones)

  // Large intervals (> 5 semitones) trigger overlap for portamento
  if (absInterval > 5) {
    return 'overlap'
  }

  return defaultStyle
}
