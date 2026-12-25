/**
 * Phrase selection utilities.
 *
 * Provides functions for selecting phrases based on harmonic features
 * and composition macros.
 */

import { featureDistance, type HarmonicFeatures } from '../../tiv'
import { globalPhraseRegistry } from './registry'
import type {
  CompositionMacros,
  HarmonicPhraseEntry,
  PhraseSearchOptions,
} from './types'

/**
 * Calculate harmonic feature distance.
 *
 * Re-exported for convenience.
 *
 * @param a - First feature vector
 * @param b - Second feature vector
 * @returns Euclidean distance
 */
export function harmonicFeatureDistance(
  a: HarmonicFeatures,
  b: HarmonicFeatures
): number {
  return featureDistance(a, b)
}

/**
 * Select best phrase for given features and macros.
 *
 * The composition macros adjust the target features before searching.
 * If macros are provided, the final target is averaged between the
 * original features and the macro values.
 *
 * @param features - Target harmonic features
 * @param macros - Optional composition macros to adjust target
 * @returns Best matching phrase or null if none found
 *
 * @example
 * const phrase = selectPhrase(
 *   { tension: 0.5, brightness: 0.5, complexity: 0.5 },
 *   { brightness: 0.8 } // Push toward brighter phrases
 * )
 */
export function selectPhrase(
  features: HarmonicFeatures,
  macros?: CompositionMacros
): HarmonicPhraseEntry | null {
  // Adjust features based on macros
  const adjustedFeatures: HarmonicFeatures = {
    tension: features.tension,
    brightness: features.brightness,
    complexity: features.complexity,
  }

  if (macros) {
    if (macros.tension !== undefined) {
      adjustedFeatures.tension = (adjustedFeatures.tension + macros.tension) / 2
    }
    if (macros.brightness !== undefined) {
      adjustedFeatures.brightness =
        (adjustedFeatures.brightness + macros.brightness) / 2
    }
    if (macros.energy !== undefined) {
      // Energy affects complexity
      adjustedFeatures.complexity =
        (adjustedFeatures.complexity + macros.energy) / 2
    }
  }

  const candidates = globalPhraseRegistry.findByFeatures(adjustedFeatures, {
    maxResults: 1,
  })

  return candidates[0] ?? null
}

/**
 * Select multiple phrase candidates.
 *
 * Returns phrases sorted by feature distance (closest first).
 *
 * @param features - Target harmonic features
 * @param options - Search options
 * @returns Array of matching phrases
 *
 * @example
 * const candidates = selectPhraseCandidates(
 *   { tension: 0.5, brightness: 0.5, complexity: 0.5 },
 *   { maxResults: 5, style: 'synthwave' }
 * )
 */
export function selectPhraseCandidates(
  features: HarmonicFeatures,
  options?: PhraseSearchOptions
): HarmonicPhraseEntry[] {
  return globalPhraseRegistry.findByFeatures(features, options)
}

/**
 * Select phrase from a custom list.
 *
 * Useful when you have a specific set of phrases to choose from
 * rather than using the global registry.
 *
 * @param phrases - Custom phrase list
 * @param features - Target features
 * @returns Best matching phrase or null if list is empty
 *
 * @example
 * const myPhrases = [phrase1, phrase2, phrase3]
 * const best = selectPhraseFrom(myPhrases, { tension: 0.3, brightness: 0.8, complexity: 0.4 })
 */
export function selectPhraseFrom(
  phrases: HarmonicPhraseEntry[],
  features: HarmonicFeatures
): HarmonicPhraseEntry | null {
  if (phrases.length === 0) return null

  const firstPhrase = phrases[0]
  if (!firstPhrase) return null
  let bestPhrase = firstPhrase
  let bestDistance = featureDistance(bestPhrase.features, features)

  for (let i = 1; i < phrases.length; i++) {
    const phrase = phrases[i]
    if (!phrase) continue
    const distance = featureDistance(phrase.features, features)
    if (distance < bestDistance) {
      bestDistance = distance
      bestPhrase = phrase
    }
  }

  return bestPhrase
}

/**
 * Select phrases by brightness category.
 *
 * Convenience function for selecting bright, balanced, or dark phrases.
 *
 * @param category - Brightness category ('bright' | 'balanced' | 'dark')
 * @param options - Search options
 * @returns Array of matching phrases
 */
export function selectPhrasesByBrightness(
  category: 'bright' | 'balanced' | 'dark',
  options?: PhraseSearchOptions
): HarmonicPhraseEntry[] {
  const targetBrightness =
    category === 'bright' ? 0.8 : category === 'dark' ? 0.25 : 0.5

  return globalPhraseRegistry.findByFeatures(
    { tension: 0.5, brightness: targetBrightness, complexity: 0.5 },
    options
  )
}
