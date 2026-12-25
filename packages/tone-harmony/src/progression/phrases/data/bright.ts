/**
 * Bright phrase presets.
 *
 * Major-key progressions with high brightness values, suitable for
 * uplifting, positive, and energetic moods.
 */

import type { HarmonicPhraseEntry } from '../types'

/**
 * Collection of bright/uplifting chord progressions.
 */
export const BRIGHT_PHRASES: HarmonicPhraseEntry[] = [
  {
    progression: ['I', 'V', 'vi', 'IV'],
    features: { tension: 0.3, brightness: 0.8, complexity: 0.4 },
    metadata: {
      name: 'Pop Progression',
      style: 'pop',
      tags: ['uplifting', 'common', 'four-chord'],
    },
  },
  {
    progression: ['I', 'IV', 'V', 'V'],
    features: { tension: 0.4, brightness: 0.85, complexity: 0.3 },
    metadata: {
      name: 'Simple Bright',
      style: 'pop',
      tags: ['simple', 'uplifting', 'classic'],
    },
  },
  {
    progression: ['I', 'iii', 'IV', 'V'],
    features: { tension: 0.35, brightness: 0.75, complexity: 0.45 },
    metadata: {
      name: 'Major Climb',
      style: 'pop',
      tags: ['ascending', 'building'],
    },
  },
  {
    progression: ['IV', 'V', 'I', 'I'],
    features: { tension: 0.25, brightness: 0.9, complexity: 0.25 },
    metadata: {
      name: 'Resolution',
      style: 'pop',
      tags: ['resolution', 'ending', 'triumphant'],
    },
  },
  {
    progression: ['I', 'IV', 'vi', 'V'],
    features: { tension: 0.35, brightness: 0.78, complexity: 0.4 },
    metadata: {
      name: 'Anthem',
      style: 'pop',
      tags: ['anthem', 'uplifting', 'four-chord'],
    },
  },
  {
    progression: ['I', 'V', 'IV', 'IV'],
    features: { tension: 0.3, brightness: 0.82, complexity: 0.3 },
    metadata: {
      name: 'Dreamy Major',
      style: 'pop',
      tags: ['dreamy', 'floating', 'simple'],
    },
  },
]
