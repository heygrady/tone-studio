/**
 * Atmospheric voicing helpers for pad synthesis.
 */

/**
 * Voicing strategy types for atmospheric pads.
 */
export type AtmoVoicingStrategy = 'quartal' | 'cluster' | 'sus4' | 'extended'

/**
 * Pad extension types.
 */
export type PadExtensionType = 'add9' | 'sus2' | 'sus4' | 'add11' | 'none'

/**
 * Pitch register bounds.
 */
export interface PitchRegister {
  minPitch: number
  maxPitch: number
  targetOctave: number
}

/**
 * Result of pad extension selection.
 */
export interface PadExtensionResult {
  type: PadExtensionType
  voicing: number[]
}

/**
 * Select voicing strategy based on musical context.
 *
 * @param tensionState - 'call' (building) or 'response' (resolving)
 * @param tension - Tension macro (0-1)
 * @param phraseProgress - Progress through phrase (0-1)
 * @returns Recommended voicing strategy
 */
export function selectAtmoVoicingStrategy(
  tensionState: 'call' | 'response',
  tension: number,
  phraseProgress: number
): AtmoVoicingStrategy {
  if (tensionState === 'call' && tension > 0.6) {
    return 'cluster'
  }

  if (tensionState === 'response' && phraseProgress > 0.75) {
    return 'sus4'
  }

  if (tension > 0.5) {
    return 'extended'
  }

  return 'quartal'
}

/**
 * Get probability of adding extensions based on context.
 *
 * @param tension - Tension macro (0-1)
 * @param tensionState - Current tension state
 * @returns Probability 0-0.7
 */
export function getExtensionProbability(
  tension: number,
  tensionState: 'call' | 'response'
): number {
  const baseProbability = tension * 0.7
  const stateModifier = tensionState === 'call' ? 1.2 : 0.8
  return Math.min(0.7, baseProbability * stateModifier)
}

/**
 * Get pitch register bounds from brightness macro.
 *
 * @param brightness - Brightness macro (0-1)
 * @returns Register bounds
 */
export function getRegisterFromBrightness(brightness: number): PitchRegister {
  const b = Math.max(0, Math.min(1, brightness))
  const shift = Math.round(b * 12)

  const minPitch = 48 + shift
  const maxPitch = 72 + shift
  const targetOctave = 4 + Math.round(b)

  return { minPitch, maxPitch, targetOctave }
}
