/**
 * Phrase arc modulation for multi-bar rhythmic variation.
 *
 * Provides modulation factors across a 4-bar phrase structure.
 * This enables natural "breathing" in rhythm patterns with density
 * and velocity changes that follow musical phrasing.
 *
 * @packageDocumentation
 */

import { clamp, lerp } from '@heygrady/tone-math'
import type {
  PhraseArcConfig,
  PhraseArcModulation,
  PhraseRegion,
} from './types.js'

/** Default phrase arc phrase length in bars */
export const DEFAULT_ARC_PHRASE_LENGTH = 4

/** Default density modulation range */
export const DEFAULT_ARC_DENSITY_RANGE: [number, number] = [0.8, 1.2]

/** Default velocity modulation range */
export const DEFAULT_ARC_VELOCITY_RANGE: [number, number] = [0.9, 1.1]

/**
 * Region definitions with their target modulation values.
 * Format: [densityTarget, velocityTarget]
 *
 * These are normalized values that will be mapped to the configured ranges:
 * - 0.85 = low end of range
 * - 1.0 = middle of range
 * - 1.1 = high end of range
 */
export const REGION_TARGETS: Record<PhraseRegion, [number, number]> = {
  establish: [0.9, 0.95], // Slightly understated
  build: [1.0, 1.0], // Neutral
  peak: [1.1, 1.05], // Energized
  transition: [0.85, 0.9], // Pull back for contrast
}

/** Ordered list of regions for index lookup */
const REGION_ORDER: readonly PhraseRegion[] = [
  'establish',
  'build',
  'peak',
  'transition',
]

/**
 * Get the region for a given bar within a phrase.
 *
 * @param barInPhrase - Bar number within the phrase (0-indexed)
 * @param phraseLength - Total phrase length (default: 4)
 * @returns The phrase region for this bar
 *
 * @example
 * ```typescript
 * import { getRegionForBar } from '@heygrady/tone-rhythm'
 *
 * getRegionForBar(0, 4) // 'establish'
 * getRegionForBar(1, 4) // 'build'
 * getRegionForBar(2, 4) // 'peak'
 * getRegionForBar(3, 4) // 'transition'
 * ```
 */
export function getRegionForBar(
  barInPhrase: number,
  phraseLength: number = 4
): PhraseRegion {
  const wrappedBar =
    ((barInPhrase % phraseLength) + phraseLength) % phraseLength
  const normalized = wrappedBar / phraseLength

  if (normalized < 0.25) return 'establish'
  if (normalized < 0.5) return 'build'
  if (normalized < 0.75) return 'peak'
  return 'transition'
}

/**
 * Get phrase arc modulation for a given position.
 *
 * @param bar - Current bar number (0-indexed)
 * @param step - Current step within bar (0-15)
 * @param config - Optional configuration
 * @returns Modulation values for density and velocity
 *
 * @example
 * ```typescript
 * import { getPhraseArcModulation } from '@heygrady/tone-rhythm'
 *
 * const mod = getPhraseArcModulation(2, 8) // Bar 2, step 8
 * const scaledDensity = baseDensity * mod.densityModulation
 * const scaledVelocity = baseVelocity * mod.velocityModulation
 * ```
 */
export function getPhraseArcModulation(
  bar: number,
  step: number,
  config?: PhraseArcConfig
): PhraseArcModulation {
  const phraseLength = config?.phraseLength ?? DEFAULT_ARC_PHRASE_LENGTH
  const densityRange = config?.densityRange ?? DEFAULT_ARC_DENSITY_RANGE
  const velocityRange = config?.velocityRange ?? DEFAULT_ARC_VELOCITY_RANGE

  // Calculate position within phrase
  const barInPhrase = ((bar % phraseLength) + phraseLength) % phraseLength
  const stepsPerBar = 16
  const totalStepsInPhrase = phraseLength * stepsPerBar
  const currentStep = barInPhrase * stepsPerBar + step
  const phraseProgress = currentStep / totalStepsInPhrase

  // Determine region
  const region = getRegionForBar(barInPhrase, phraseLength)

  // Calculate region progress (0-1 within the region)
  const regionIndex = REGION_ORDER.indexOf(region)
  const regionStart = regionIndex * 0.25
  const regionProgress = clamp((phraseProgress - regionStart) / 0.25, 0, 1)

  // Get target values for current region
  const targets = REGION_TARGETS[region]
  const densityTarget = targets[0]
  const velocityTarget = targets[1]

  // Map targets to configured ranges
  // Target range is approximately 0.85 to 1.1 (0.25 span)
  // We normalize this to 0-1 for lerp
  const densityNormalized = (densityTarget - 0.85) / 0.25
  const velocityNormalized = (velocityTarget - 0.85) / 0.25

  const densityModulation = clamp(
    lerp(densityRange[0], densityRange[1], densityNormalized),
    densityRange[0],
    densityRange[1]
  )

  const velocityModulation = clamp(
    lerp(velocityRange[0], velocityRange[1], velocityNormalized),
    velocityRange[0],
    velocityRange[1]
  )

  return {
    region,
    densityModulation,
    velocityModulation,
    regionProgress,
    phraseProgress,
  }
}

/**
 * Check if current position is at a phrase boundary.
 *
 * @param bar - Current bar number (0-indexed)
 * @param step - Current step within bar (0-15)
 * @param phraseLength - Phrase length in bars (default: 4)
 * @returns true if at the start of a new phrase
 *
 * @example
 * ```typescript
 * import { isPhraseBoundary } from '@heygrady/tone-rhythm'
 *
 * isPhraseBoundary(0, 0)  // true - start of first phrase
 * isPhraseBoundary(4, 0)  // true - start of second phrase
 * isPhraseBoundary(0, 1)  // false - not at step 0
 * isPhraseBoundary(1, 0)  // false - not at phrase start
 * ```
 */
export function isPhraseBoundary(
  bar: number,
  step: number,
  phraseLength: number = 4
): boolean {
  return bar % phraseLength === 0 && step === 0
}

/**
 * Check if current position is in the transition region.
 * Useful for triggering fills or variations.
 *
 * @param bar - Current bar number (0-indexed)
 * @param phraseLength - Phrase length in bars (default: 4)
 * @returns true if in the transition region
 *
 * @example
 * ```typescript
 * import { isTransitionRegion } from '@heygrady/tone-rhythm'
 *
 * isTransitionRegion(3, 4) // true - bar 3 of 4-bar phrase
 * isTransitionRegion(7, 4) // true - bar 7 = bar 3 of second phrase
 * isTransitionRegion(2, 4) // false - bar 2 is 'peak' region
 * ```
 */
export function isTransitionRegion(
  bar: number,
  phraseLength: number = 4
): boolean {
  const barInPhrase = ((bar % phraseLength) + phraseLength) % phraseLength
  return getRegionForBar(barInPhrase, phraseLength) === 'transition'
}

/**
 * Get intensity level (0-1) based on phrase position.
 * Peaks at region 'peak', lowest at 'transition'.
 *
 * @param bar - Current bar number (0-indexed)
 * @param step - Current step within bar (0-15)
 * @param phraseLength - Phrase length in bars (default: 4)
 * @returns Intensity value between 0 and 1
 *
 * @example
 * ```typescript
 * import { getPhraseIntensity } from '@heygrady/tone-rhythm'
 *
 * const intensity = getPhraseIntensity(2, 0) // High - peak region
 * const low = getPhraseIntensity(3, 0)       // Low - transition region
 * ```
 */
export function getPhraseIntensity(
  bar: number,
  step: number,
  phraseLength: number = 4
): number {
  const mod = getPhraseArcModulation(bar, step, { phraseLength })

  // Map density modulation (0.8-1.2) to intensity (0-1)
  // 0.8 -> 0, 1.2 -> 1
  return clamp((mod.densityModulation - 0.8) / 0.4, 0, 1)
}
