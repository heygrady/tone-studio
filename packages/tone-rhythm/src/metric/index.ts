/**
 * Metric strength and syncopation domain.
 *
 * @packageDocumentation
 */

export {
  getAccentPattern,
  getMetricStrength,
  getStrongBeatPositions,
  isDownbeat,
  isEighthNote,
  isOffbeat,
  isOnBeat,
  isStrongBeat,
  METRIC_STRENGTH,
} from './strength.js'

export {
  calculateSyncopation,
  computeMetricVelocity,
  humanizeMetricVelocity,
} from './syncopation.js'
