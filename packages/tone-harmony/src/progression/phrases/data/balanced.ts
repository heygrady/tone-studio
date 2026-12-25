/**
 * Balanced phrase presets.
 *
 * Minor-key progressions with medium brightness values, suitable for
 * synthwave, retrowave, and emotionally balanced moods.
 */

import type { HarmonicPhraseEntry } from '../types'

/**
 * Collection of balanced/synthwave chord progressions.
 */
export const BALANCED_PHRASES: HarmonicPhraseEntry[] = [
  {
    progression: ['i', 'III', 'VI', 'VII'],
    features: { tension: 0.5, brightness: 0.5, complexity: 0.5 },
    metadata: {
      name: 'Synthwave Standard',
      style: 'synthwave',
      tags: ['standard', 'minor', 'classic'],
    },
  },
  {
    progression: ['i', 'VI', 'III', 'VII'],
    features: { tension: 0.45, brightness: 0.55, complexity: 0.45 },
    metadata: {
      name: 'Synthwave Alt',
      style: 'synthwave',
      tags: ['minor', 'driving', 'alternate'],
    },
  },
  {
    progression: ['i', 'iv', 'VII', 'III'],
    features: { tension: 0.55, brightness: 0.45, complexity: 0.5 },
    metadata: {
      name: 'Minor Journey',
      style: 'synthwave',
      tags: ['minor', 'journey', 'melancholic'],
    },
  },
  {
    progression: ['VI', 'VII', 'i', 'i'],
    features: { tension: 0.4, brightness: 0.5, complexity: 0.35 },
    metadata: {
      name: 'Minor Resolution',
      style: 'synthwave',
      tags: ['resolution', 'minor', 'ending'],
    },
  },
  {
    progression: ['i', 'VII', 'VI', 'VII'],
    features: { tension: 0.48, brightness: 0.52, complexity: 0.42 },
    metadata: {
      name: 'Neon Drive',
      style: 'synthwave',
      tags: ['driving', 'energetic', 'retro'],
    },
  },
  {
    progression: ['i', 'III', 'VII', 'VI'],
    features: { tension: 0.52, brightness: 0.48, complexity: 0.48 },
    metadata: {
      name: 'Night City',
      style: 'synthwave',
      tags: ['atmospheric', 'nocturnal', 'minor'],
    },
  },
]
