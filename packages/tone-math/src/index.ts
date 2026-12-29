/**
 * @heygrady/tone-math
 *
 * Shared primitives for tone-studio packages.
 *
 * @packageDocumentation
 */

export type {
  BezierTuple,
  EasingFunction,
  EasingPreset,
  EasingType,
} from './easing/index.js'
// Easing
export {
  applyEasing,
  BEZIER_PRESETS,
  backIn,
  backInOut,
  backOut,
  bounceIn,
  bounceInOut,
  bounceOut,
  circleIn,
  circleInOut,
  circleOut,
  createBezierEasing,
  cubicIn,
  cubicInOut,
  cubicOut,
  // Presets
  EASING_PRESETS,
  elasticIn,
  elasticInOut,
  elasticOut,
  expoIn,
  expoInOut,
  expoOut,
  // Functions
  getEasingFunction,
  // Individual presets for tree-shaking
  linear,
  polyIn,
  polyInOut,
  polyOut,
  quadIn,
  quadInOut,
  quadOut,
  sineIn,
  sineInOut,
  sineOut,
} from './easing/index.js'
// Math
export {
  clamp,
  euclideanDistance,
  featureDistance3D,
  inverseLerp,
  lerp,
  normalize,
  remap,
  smootherstep,
  smoothstep,
} from './math/index.js'
export type { RNG } from './rng/index.js'
// RNG
export { globalRng, Rng } from './rng/index.js'
export type { MeterGrid, MusicalPosition, TimeSignature } from './time/index.js'
// Time
export {
  bbsStringToStep,
  // Functions
  beatsToSeconds,
  // Constants
  DEFAULT_TIME_SIGNATURE,
  getSixteenthsPerBar,
  getSixteenthsPerBeat,
  noteValueToSixteenths,
  offsetBbs,
  parsePosition,
  positionToBeats,
  positionToSeconds,
  positionToSixteenths,
  positionToString,
  sixteenthsToPosition,
  sixteenthsToSeconds,
  stepToBbsString,
} from './time/index.js'
