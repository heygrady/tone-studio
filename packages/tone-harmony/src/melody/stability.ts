/**
 * Pitch stability classification for melody generation.
 *
 * Provides utilities for classifying pitches by their stability
 * relative to the tonic, useful for phrase endings and melodic targeting.
 */

import type { EndingTarget, StabilityLevel } from './types'

/**
 * Stability classification by scale degree (pitch class relative to root).
 *
 * - Stable (0, 3, 4, 7): Root, m3, M3, P5 - good for endings
 * - Semi-stable (8, 9): b6, 6 - context-dependent
 * - Unstable (others): Create forward motion
 */
export const DEGREE_STABILITY: Record<number, StabilityLevel> = {
  0: 'stable', // Root
  1: 'unstable', // m2
  2: 'unstable', // M2
  3: 'stable', // m3
  4: 'stable', // M3
  5: 'unstable', // P4
  6: 'unstable', // tritone
  7: 'stable', // P5
  8: 'semi-stable', // m6
  9: 'semi-stable', // M6
  10: 'unstable', // m7
  11: 'unstable', // M7
}

/**
 * Get stability level for a pitch class.
 *
 * @param pitchClass - Pitch class relative to key (0-11)
 * @returns StabilityLevel
 */
export function getPitchClassStability(pitchClass: number): StabilityLevel {
  const normalized = ((pitchClass % 12) + 12) % 12
  return DEGREE_STABILITY[normalized] ?? 'unstable'
}

/**
 * Check if a pitch class is appropriate for an ending.
 *
 * @param pitchClass - Pitch class relative to key (0-11)
 * @param target - Ending target type
 * @returns True if appropriate
 */
export function isAppropriateForEnding(
  pitchClass: number,
  target: EndingTarget
): boolean {
  const stability = getPitchClassStability(pitchClass)

  switch (target) {
    case 'resolve':
      return stability === 'stable'
    case 'suspend':
      return stability === 'unstable' || stability === 'semi-stable'
    case 'any':
      return true
    default:
      return true
  }
}

/**
 * Get all stable pitch classes.
 *
 * @returns Array of stable pitch classes [0, 3, 4, 7]
 */
export function getStablePitchClasses(): number[] {
  return [0, 3, 4, 7]
}

/**
 * Get all unstable pitch classes.
 *
 * @returns Array of unstable pitch classes [1, 2, 5, 6, 10, 11]
 */
export function getUnstablePitchClasses(): number[] {
  return [1, 2, 5, 6, 10, 11]
}

/**
 * Get semi-stable pitch classes.
 *
 * @returns Array of semi-stable pitch classes [8, 9]
 */
export function getSemiStablePitchClasses(): number[] {
  return [8, 9]
}

/**
 * Filter MIDI notes by stability.
 *
 * @param midiNotes - Array of MIDI notes
 * @param keyPc - Key pitch class (0-11)
 * @param target - Ending target
 * @returns Filtered array of appropriate notes
 */
export function filterByStability(
  midiNotes: number[],
  keyPc: number,
  target: EndingTarget
): number[] {
  return midiNotes.filter((midi) => {
    const relativePc = (((midi - keyPc) % 12) + 12) % 12
    return isAppropriateForEnding(relativePc, target)
  })
}

/**
 * Rank notes by stability (stable first).
 *
 * @param midiNotes - Array of MIDI notes
 * @param keyPc - Key pitch class
 * @returns Sorted array (most stable first)
 */
export function rankByStability(midiNotes: number[], keyPc: number): number[] {
  const stabilityOrder: Record<StabilityLevel, number> = {
    stable: 0,
    'semi-stable': 1,
    unstable: 2,
  }

  return [...midiNotes].sort((a, b) => {
    const aRelative = (((a - keyPc) % 12) + 12) % 12
    const bRelative = (((b - keyPc) % 12) + 12) % 12
    const aStability = getPitchClassStability(aRelative)
    const bStability = getPitchClassStability(bRelative)
    return stabilityOrder[aStability] - stabilityOrder[bStability]
  })
}
