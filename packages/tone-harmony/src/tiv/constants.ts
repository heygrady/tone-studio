/**
 * Pre-computed TIV constants and chord pitch class mappings.
 */

import { extractHarmonicFeatures } from './features'
import { calculateTIV } from './math'
import type { HarmonicFeatures, TonalIntervalVector } from './types'

/**
 * Pitch class sets for common chord types (rooted at C).
 */
export const CHORD_PITCH_CLASSES: Record<string, readonly number[]> = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  diminished: [0, 3, 6],
  augmented: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  major7: [0, 4, 7, 11],
  minor7: [0, 3, 7, 10],
  dominant7: [0, 4, 7, 10],
  diminished7: [0, 3, 6, 9],
  halfDiminished7: [0, 3, 6, 10],
} as const

/**
 * Roman numeral to chord quality mapping.
 */
export const NUMERAL_MAP: Record<string, string> = {
  I: 'major',
  i: 'minor',
  II: 'major',
  ii: 'minor',
  III: 'major',
  iii: 'minor',
  IV: 'major',
  iv: 'minor',
  V: 'major',
  v: 'minor',
  VI: 'major',
  vi: 'minor',
  VII: 'major',
  vii: 'diminished',
  'vii°': 'diminished',
  I7: 'major7',
  i7: 'minor7',
  IV7: 'major7',
  V7: 'dominant7',
  ii7: 'minor7',
  iii7: 'minor7',
  vi7: 'minor7',
  'vii°7': 'halfDiminished7',
}

/**
 * Pre-computed TIV for C major (tonic reference).
 */
export const TONIC_TIV: TonalIntervalVector = calculateTIV([0, 4, 7])

/**
 * Pre-computed TIVs for all chord qualities.
 */
export const QUALITY_TIVS: Record<string, TonalIntervalVector> = {
  major: calculateTIV(CHORD_PITCH_CLASSES.major as number[]),
  minor: calculateTIV(CHORD_PITCH_CLASSES.minor as number[]),
  diminished: calculateTIV(CHORD_PITCH_CLASSES.diminished as number[]),
  augmented: calculateTIV(CHORD_PITCH_CLASSES.augmented as number[]),
  sus2: calculateTIV(CHORD_PITCH_CLASSES.sus2 as number[]),
  sus4: calculateTIV(CHORD_PITCH_CLASSES.sus4 as number[]),
  major7: calculateTIV(CHORD_PITCH_CLASSES.major7 as number[]),
  minor7: calculateTIV(CHORD_PITCH_CLASSES.minor7 as number[]),
  dominant7: calculateTIV(CHORD_PITCH_CLASSES.dominant7 as number[]),
}

// Pre-computed features cache
const featureCache = new Map<string, HarmonicFeatures>()

/**
 * Get cached features for a numeral.
 *
 * @param numeral - Roman numeral (e.g., 'I', 'vi', 'V7')
 * @returns Cached HarmonicFeatures
 */
export function getCachedFeatures(numeral: string): HarmonicFeatures {
  if (featureCache.has(numeral)) {
    const cached = featureCache.get(numeral)
    if (cached) return cached
  }

  const pitchClasses = numeralToPitchClasses(numeral)
  const features = extractHarmonicFeatures(pitchClasses)
  featureCache.set(numeral, features)
  return features
}

/**
 * Convert numeral to pitch classes.
 *
 * @param numeral - Roman numeral (e.g., 'I', 'vi')
 * @returns Pitch class array
 */
export function numeralToPitchClasses(numeral: string): number[] {
  // Extract root from numeral
  const rootMatch = numeral.match(/^(b|#)?([IViv]+)/i)
  if (!rootMatch) return [0, 4, 7] // Default to major

  const [, accidental, romanPart] = rootMatch
  const quality = NUMERAL_MAP[numeral] ?? 'major'
  const basePitchClasses =
    CHORD_PITCH_CLASSES[quality] ?? CHORD_PITCH_CLASSES.major

  // Calculate root offset from numeral
  const romanToSemitone: Record<string, number> = {
    i: 0,
    I: 0,
    ii: 2,
    II: 2,
    iii: 4,
    III: 4,
    iv: 5,
    IV: 5,
    v: 7,
    V: 7,
    vi: 9,
    VI: 9,
    vii: 11,
    VII: 11,
  }

  let rootOffset = romanToSemitone[romanPart?.toLowerCase() ?? 'i'] ?? 0
  if (accidental === 'b') rootOffset -= 1
  if (accidental === '#') rootOffset += 1

  // Transpose pitch classes
  return (basePitchClasses as number[]).map((pc) => (pc + rootOffset) % 12)
}

/**
 * Get pre-computed TIV for a numeral.
 *
 * @param numeral - Roman numeral
 * @returns TonalIntervalVector
 */
export function getTIV(numeral: string): TonalIntervalVector {
  const pitchClasses = numeralToPitchClasses(numeral)
  return calculateTIV(pitchClasses)
}
