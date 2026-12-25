/**
 * Euclidean rhythm generation domain.
 *
 * @packageDocumentation
 */

export {
  bjorklund,
  calculateRhythmDensity,
  densityToEuclideanParams,
  euclidean,
  euclideanParamsToRhythm,
  euclideanToRhythmSteps,
  euclideanToSteps,
  generateEuclideanRhythm,
  rotateRhythm,
} from './bjorklund.js'

export {
  EUCLIDEAN_PRESETS,
  EUCLIDEAN_RHYTHMS,
  getEuclideanPreset,
} from './presets.js'

export type { EuclideanParams } from './types.js'
