/**
 * Dark phrase presets.
 *
 * Minor-key progressions with low brightness and high tension,
 * suitable for darkwave, gothic, and intense moods.
 */

import type { HarmonicPhraseEntry } from '../types'

/**
 * Collection of dark/intense chord progressions.
 */
export const DARK_PHRASES: HarmonicPhraseEntry[] = [
  {
    progression: ['i', 'iv', 'i', 'v'],
    features: { tension: 0.7, brightness: 0.25, complexity: 0.4 },
    metadata: {
      name: 'Dark Minor',
      style: 'darkwave',
      tags: ['dark', 'minor', 'brooding'],
    },
  },
  {
    progression: ['i', 'bVI', 'bVII', 'i'],
    features: { tension: 0.65, brightness: 0.3, complexity: 0.55 },
    metadata: {
      name: 'Borrowed Flat',
      style: 'darkwave',
      tags: ['dark', 'chromatic', 'borrowed'],
    },
  },
  {
    progression: ['i', 'vii°', 'III', 'iv'],
    features: { tension: 0.75, brightness: 0.2, complexity: 0.65 },
    metadata: {
      name: 'Diminished Path',
      style: 'darkwave',
      tags: ['dark', 'diminished', 'tense'],
    },
  },
  {
    progression: ['iv', 'i', 'v', 'i'],
    features: { tension: 0.6, brightness: 0.35, complexity: 0.4 },
    metadata: {
      name: 'Minor Cycle',
      style: 'darkwave',
      tags: ['dark', 'cycle', 'repetitive'],
    },
  },
  {
    progression: ['i', 'bVI', 'iv', 'i'],
    features: { tension: 0.68, brightness: 0.28, complexity: 0.5 },
    metadata: {
      name: 'Gothic',
      style: 'darkwave',
      tags: ['gothic', 'dramatic', 'intense'],
    },
  },
  {
    progression: ['i', 'iv', 'bVI', 'v'],
    features: { tension: 0.72, brightness: 0.22, complexity: 0.58 },
    metadata: {
      name: 'Descent',
      style: 'darkwave',
      tags: ['dark', 'descending', 'ominous'],
    },
  },
]
