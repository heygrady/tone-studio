/**
 * Harmonic feature extraction from TIV (Tonal Interval Vector).
 *
 * Provides brightness, complexity, and tension analysis based on DFT components.
 */

import { calculateTIV, magnitude, tivDistance } from './math'
import type {
  HarmonicFeatures,
  PitchClassSet,
  TonalIntervalVector,
} from './types'

/**
 * Reference brightness values for common chord types.
 *
 * Based on perceptual studies of chord brightness.
 * Higher m3/m4 ratio correlates with brighter perception.
 */
export const BRIGHTNESS_TABLE: Record<string, number> = {
  major: 0.8,
  major7: 0.85,
  dominant7: 0.65,
  minor: 0.4,
  minor7: 0.45,
  diminished: 0.2,
  augmented: 0.7,
  sus2: 0.6,
  sus4: 0.5,
}

/**
 * Calculate perceptual brightness from a TIV.
 *
 * Uses the ratio of major 3rd (m4) to minor 3rd (m3) components.
 * Higher ratio indicates brighter chord.
 *
 * @param tiv - TonalIntervalVector
 * @returns Brightness value (0-1)
 */
export function calculateBrightness(tiv: TonalIntervalVector): number {
  const m3Mag = magnitude(tiv.m3)
  const m4Mag = magnitude(tiv.m4)

  // Use sigmoid to normalize ratio to 0-1
  const ratio = m4Mag / (m3Mag + 0.001) // Avoid division by zero
  const normalized = 1 / (1 + Math.exp(-2 * (ratio - 1)))

  return Math.max(0, Math.min(1, normalized))
}

/**
 * Calculate harmonic complexity from a TIV.
 *
 * Measures the "evenness" of TIV component distribution.
 * More complex chords have more evenly distributed components.
 *
 * @param tiv - TonalIntervalVector
 * @returns Complexity value (0-1)
 */
export function calculateComplexity(tiv: TonalIntervalVector): number {
  const magnitudes: number[] = []
  for (let k = 1; k <= 6; k++) {
    const key = `m${k}` as keyof TonalIntervalVector
    magnitudes.push(magnitude(tiv[key]))
  }

  const total = magnitudes.reduce((sum, m) => sum + m, 0)
  if (total === 0) return 0

  // Calculate entropy-like measure
  let entropy = 0
  for (const mag of magnitudes) {
    const p = mag / total
    if (p > 0) {
      entropy -= p * Math.log2(p)
    }
  }

  // Normalize to 0-1 (max entropy is log2(6) ≈ 2.58)
  return entropy / Math.log2(6)
}

/**
 * Calculate tension as distance from major triad TIV.
 *
 * Major triad serves as "rest" reference.
 *
 * @param tiv - TonalIntervalVector
 * @param tonicTIV - Reference tonic TIV (default: C major)
 * @returns Tension value (0-1)
 */
export function calculateTension(
  tiv: TonalIntervalVector,
  tonicTIV?: TonalIntervalVector
): number {
  const reference = tonicTIV ?? calculateTIV([0, 4, 7]) // C major default
  const distance = tivDistance(tiv, reference)

  // Normalize using empirical max
  return Math.min(1, distance / 4.0)
}

/**
 * Extract all harmonic features from a pitch class set.
 *
 * @param pitchClasses - Array of pitch classes (0-11)
 * @returns HarmonicFeatures object
 *
 * @example
 * extractHarmonicFeatures([0, 4, 7])  // C major
 * // → { tension: 0.0, brightness: 0.8, complexity: 0.3 }
 */
export function extractHarmonicFeatures(
  pitchClasses: PitchClassSet
): HarmonicFeatures {
  const tiv = calculateTIV(pitchClasses)

  return {
    tension: calculateTension(tiv),
    brightness: calculateBrightness(tiv),
    complexity: calculateComplexity(tiv),
  }
}

/**
 * Compare two pitch sets by harmonic similarity.
 *
 * @param a - First pitch class set
 * @param b - Second pitch class set
 * @returns Similarity score (0-1, 1 = identical)
 */
export function harmonicSimilarity(a: PitchClassSet, b: PitchClassSet): number {
  const tivA = calculateTIV(a)
  const tivB = calculateTIV(b)
  const distance = tivDistance(tivA, tivB)

  // Convert distance to similarity (inverse relationship)
  return Math.max(0, 1 - distance / 6.0)
}

/**
 * Calculate Euclidean distance between two HarmonicFeatures vectors.
 *
 * Used for finding similar phrases in feature space.
 *
 * @param a - First feature vector
 * @param b - Second feature vector
 * @returns Euclidean distance
 *
 * @example
 * const a = { tension: 0.2, brightness: 0.8, complexity: 0.4 }
 * const b = { tension: 0.3, brightness: 0.7, complexity: 0.5 }
 * featureDistance(a, b) // ≈ 0.17
 */
export function featureDistance(
  a: HarmonicFeatures,
  b: HarmonicFeatures
): number {
  const tensionDiff = (a.tension - b.tension) ** 2
  const brightnessDiff = (a.brightness - b.brightness) ** 2
  const complexityDiff = (a.complexity - b.complexity) ** 2
  return Math.sqrt(tensionDiff + brightnessDiff + complexityDiff)
}
