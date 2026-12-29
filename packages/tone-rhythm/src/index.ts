/**
 * @heygrady/tone-rhythm
 *
 * Pure TypeScript rhythm primitives for generative music composition.
 *
 * Note: Rng is NOT re-exported. Import from @heygrady/tone-math directly.
 *
 * @example
 * ```typescript
 * import { Rng } from '@heygrady/tone-math'
 * import { shouldTrigger, gridFromPattern, isFillWindow } from '@heygrady/tone-rhythm'
 *
 * const rng = new Rng('my-seed')
 * const kickPattern = gridFromPattern('x...x...x...x...')
 *
 * for (let step = 0; step < 16; step++) {
 *   if (shouldTrigger(kickPattern[step], rng)) {
 *     // Play kick
 *   }
 * }
 * ```
 *
 * @packageDocumentation
 */

// ═══════════════════════════════════════════════════════════════════════════
// CORE TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type { RhythmStep } from './types.js'

// ═══════════════════════════════════════════════════════════════════════════
// PROBABILITY
// Note: Rng is NOT re-exported. Import from @heygrady/tone-math directly.
// ═══════════════════════════════════════════════════════════════════════════

export type { ProbabilityGrid } from './probability/index.js'
export {
  // Constants
  DRUM_PATTERNS,
  getProbability,
  gridFromPattern,
  interpolateGrids,
  // Functions
  shouldTrigger,
  shouldTriggerStep,
} from './probability/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// EUCLIDEAN
// ═══════════════════════════════════════════════════════════════════════════

export type { EuclideanParams } from './euclidean/index.js'
export {
  bjorklund,
  calculateRhythmDensity,
  densityToEuclideanParams,
  EUCLIDEAN_PRESETS,
  // Constants
  EUCLIDEAN_RHYTHMS,
  // Functions
  euclidean,
  euclideanParamsToRhythm,
  euclideanToRhythmSteps,
  euclideanToSteps,
  generateEuclideanRhythm,
  getEuclideanPreset,
  rotateRhythm,
} from './euclidean/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// METRIC
// ═══════════════════════════════════════════════════════════════════════════

export {
  calculateSyncopation,
  computeMetricVelocity,
  getAccentPattern,
  // Functions
  getMetricStrength,
  getStrongBeatPositions,
  humanizeMetricVelocity,
  isDownbeat,
  isEighthNote,
  isOffbeat,
  isOnBeat,
  isStrongBeat,
  // Constants
  METRIC_STRENGTH,
} from './metric/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// VELOCITY
// ═══════════════════════════════════════════════════════════════════════════

export type { VelocityCurve } from './velocity/index.js'
export {
  accentPattern,
  crescendo,
  decrescendo,
  getChordBoundaryAccent,
  // Functions
  getSynthwaveVelocityCurve,
  getVelocityFromCurve,
  getVelocityFromGrid,
  humanizeVelocity,
  VELOCITY_CURVE_FLAT,
  // Constants
  VELOCITY_CURVE_SWMW,
} from './velocity/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// ARTICULATION
// ═══════════════════════════════════════════════════════════════════════════

export type { ArticulationStyle } from './articulation/index.js'
export {
  // Functions
  calculateGateTime,
  calculateGateTimeCustom,
  // Constants
  GATE_MULTIPLIERS,
  getArticulationForInterval,
  getArticulationFromGate,
  isGlideNote,
} from './articulation/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// HUMANIZATION
// ═══════════════════════════════════════════════════════════════════════════

export type {
  GhostNoteResult,
  HumanizationConfig,
  HumanizationContext,
  HumanizationResult,
  HumanizedStep,
  StepData,
} from './humanization/index.js'
export {
  applyVelocityVariance,
  // Constants
  DEFAULT_HUMANIZATION,
  getTimingOffset,
  HUMANIZATION_PRESETS,
  humanizeBar,
  humanizeStep,
  maybeGhostNote,
  // Functions
  maybeOmit,
} from './humanization/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// DENSITY
// ═══════════════════════════════════════════════════════════════════════════

export type { SectionName } from './density/index.js'
export {
  blendGridsWithDensity,
  calculateGridDensity,
  getDensityForSection,
  offsetProbabilityGrid,
  scaleGridAsymmetric,
  // Functions
  scaleProbabilityGrid,
  sparsifyGrid,
} from './density/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// SWING
// ═══════════════════════════════════════════════════════════════════════════

export type { SwingConfig, SwingMeter } from './swing/index.js'
export {
  applySwing,
  getSwingPositions,
  // Functions
  swingOffset,
} from './swing/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// TIME
// ═══════════════════════════════════════════════════════════════════════════

export type { BBSPosition, FillDensity } from './time/index.js'
export {
  bbsToStep,
  // Constants
  DEFAULT_PHRASE_LENGTH,
  DEFAULT_STEPS_PER_BAR,
  FILL_WINDOW_START,
  FILL_WINDOW_STEPS,
  formatBBS,
  getBarWithinPhrase,
  getFillDensity,
  getFillWindowSteps,
  getPhraseNumber,
  // Functions
  isFillWindow,
  isPhraseEndBar,
  isPhraseStartBar,
  parseBBS,
  STEPS_PER_BEAT,
  shouldPlayFill,
  stepToBBS,
} from './time/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// PATTERNS
// ═══════════════════════════════════════════════════════════════════════════

export type { PatternEntry, PatternFeatures } from './patterns/index.js'
export {
  ALL_DRUM_PATTERNS,
  ALL_MELODIC_PATTERNS,
  ARP_PATTERNS,
  BASS_PATTERNS,
  // Functions
  featureDistance,
  // Instances
  globalPatternRegistry,
  HAT_PATTERNS,
  // Pattern Data
  KICK_PATTERNS,
  LEAD_PATTERNS,
  // Classes
  PatternRegistry,
  SNARE_PATTERNS,
  TOM_PATTERNS,
} from './patterns/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// PHRASE ARC
// ═══════════════════════════════════════════════════════════════════════════

export * from './phraseArc/index.js'

// ═══════════════════════════════════════════════════════════════════════════
// GROOVE
// ═══════════════════════════════════════════════════════════════════════════

export * from './groove/index.js'
