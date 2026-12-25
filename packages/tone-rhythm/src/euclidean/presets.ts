/**
 * Pre-defined Euclidean rhythm presets.
 *
 * @packageDocumentation
 */

import type { RhythmStep } from '../types.js'

import { euclidean, euclideanParamsToRhythm } from './bjorklund.js'
import type { EuclideanParams } from './types.js'

/**
 * Common Euclidean rhythm presets as boolean arrays.
 *
 * These represent traditional rhythms from around the world that
 * can be expressed as Euclidean patterns.
 *
 * @example
 * ```typescript
 * // Cuban tresillo
 * EUCLIDEAN_RHYTHMS.tresillo
 * // [true, false, false, true, false, false, true, false]
 * ```
 */
export const EUCLIDEAN_RHYTHMS = {
  /** E(3,8) - Cuban tresillo */
  tresillo: euclidean(3, 8),
  /** E(5,8) - Cuban cinquillo (rotated for traditional pattern) */
  cinquillo: euclidean(5, 8, 2),
  /** E(3,4) - Basic waltz */
  waltz: euclidean(3, 4),
  /** E(4,12) - Even quarter notes in 12/8 */
  fourInTwelve: euclidean(4, 12),
  /** E(5,12) - West African bell pattern */
  westAfrican: euclidean(5, 12),
  /** E(7,16) - Brazilian bossa nova */
  bossaNova: euclidean(7, 16),
  /** E(9,16) - Dense 16th pattern */
  dense16: euclidean(9, 16),
} as const

/**
 * Pre-defined Euclidean patterns as EuclideanParams.
 *
 * These can be used with euclideanParamsToRhythm() to generate
 * RhythmStep arrays.
 *
 * @example
 * ```typescript
 * const params = EUCLIDEAN_PRESETS.tresillo
 * const rhythm = euclideanParamsToRhythm(params)
 * ```
 */
export const EUCLIDEAN_PRESETS: Record<string, EuclideanParams> = {
  tresillo: { k: 3, n: 8, rotation: 0 },
  cinquillo: { k: 5, n: 8, rotation: 2 },
  fourOnFloor: { k: 4, n: 16, rotation: 0 },
  sparseDriving: { k: 5, n: 16, rotation: 0 },
  activeSixteenths: { k: 7, n: 16, rotation: 0 },
  dense: { k: 9, n: 16, rotation: 0 },
  offbeatTresillo: { k: 3, n: 8, rotation: 1 },
  halfTime: { k: 2, n: 16, rotation: 0 },
} as const

/**
 * Get a preset Euclidean rhythm pattern as RhythmStep array.
 *
 * @param presetName - Name of the preset
 * @returns RhythmStep array, or empty array if preset not found
 *
 * @example
 * ```typescript
 * const tresillo = getEuclideanPreset('tresillo')
 * // [{ step: 0, duration: 1, isStrong: true }, ...]
 * ```
 */
export function getEuclideanPreset(
  presetName: keyof typeof EUCLIDEAN_PRESETS
): RhythmStep[] {
  const preset = EUCLIDEAN_PRESETS[presetName]
  if (!preset) return []
  return euclideanParamsToRhythm(preset)
}
