import type { Library, Pattern, Progression } from '../types.js'
import { SPACE_PROG_HARMONIC_PATTERNS } from './spaceProgHarmonicPatterns.js'
import { SPACE_PROG_RHYTHM_PATTERNS } from './spaceProgRhythmPatterns.js'

const SPACE_PROG_PATTERNS: readonly Pattern[] = [
  ...SPACE_PROG_RHYTHM_PATTERNS,
  ...SPACE_PROG_HARMONIC_PATTERNS,
]

const SPACE_PROG_PROGRESSIONS: readonly Progression[] = [
  {
    kind: 'progression',
    name: 'prog-dorian-breathe',
    mode: 'dorian',
    role: 'slow',
    note: 'Iconic Breathe / Shine On slow 2-bar Dorian i - IV oscillation.',
    harmony: [['i'], ['i'], ['IV'], ['IV']],
  },
  {
    kind: 'progression',
    name: 'prog-dorian-journey',
    mode: 'dorian',
    role: 'period',
    note: 'Extended 8-bar Dorian space-prog journey.',
    harmony: [['i'], ['i'], ['IV'], ['IV'], ['VII'], ['IV'], ['i'], ['i']],
  },
  {
    kind: 'progression',
    name: 'prog-dorian-vamp-9',
    mode: 'dorian',
    role: 'standard',
    note: 'Lush 4-bar Dorian i9 - IV9 atmospheric vamp with suspended ninth air.',
    harmony: [['i9'], ['IV9'], ['i7'], ['IVadd9']],
  },
  {
    kind: 'progression',
    name: 'prog-mixolydian-anthem',
    mode: 'mixolydian',
    role: 'period',
    note: 'Soaring 8-bar Mixolydian bVII - IV - I stadium rock anthem.',
    harmony: [['I'], ['I'], ['VII'], ['IV'], ['I'], ['VII'], ['IV'], ['Iadd9']],
  },
  {
    kind: 'progression',
    name: 'prog-mixolydian-drift',
    mode: 'mixolydian',
    role: 'slow',
    note: 'Spacious 4-bar Mixolydian I - VII - IV - I floating rock cycle.',
    harmony: [['I'], ['VII'], ['IV'], ['I']],
  },
  {
    kind: 'progression',
    name: 'prog-lydian-float',
    mode: 'lydian',
    role: 'period',
    note: 'Radiant 8-bar Lydian float (Imaj7 - II - Imaj9 - V) evoking Marooned and Cluster One.',
    harmony: [
      ['Imaj7'],
      ['Imaj7'],
      ['II'],
      ['II'],
      ['Imaj9'],
      ['V'],
      ['II'],
      ['Imaj7'],
    ],
  },
  {
    kind: 'progression',
    name: 'prog-minor-shine',
    mode: 'minor',
    role: 'period',
    note: 'Dramatic Shine On minor progression (i - VI - VII - i).',
    harmony: [['i'], ['i'], ['VI'], ['VII'], ['i'], ['III'], ['iv'], ['VI']],
  },
  {
    kind: 'progression',
    name: 'prog-minor-climb',
    mode: 'minor',
    role: 'standard',
    note: 'Emotional minor climb resolving through V.',
    harmony: [['i'], ['iv'], ['VI'], ['V']],
  },
  {
    kind: 'progression',
    name: 'prog-aeolian-slowburn',
    mode: 'minor',
    role: 'slow',
    note: 'Aeolian slow-burn with 2-bar holds and emotional VI - iv7 - VII - i resolution.',
    harmony: [['i'], ['i'], ['VI'], ['VI'], ['iv7'], ['iv7'], ['VII'], ['i']],
  },
  {
    kind: 'progression',
    name: 'prog-major-fly',
    mode: 'major',
    role: 'period',
    note: 'Wide soaring major space-prog anthem.',
    harmony: [['I'], ['I'], ['V'], ['IV'], ['I'], ['vi'], ['IV'], ['I']],
  },
  {
    kind: 'progression',
    name: 'prog-major-open',
    mode: 'major',
    role: 'slow',
    note: 'Open atmospheric I - IV slow rock swell.',
    harmony: [['I'], ['I'], ['IV'], ['IV']],
  },
]

export const spaceProgLibrary: Library = {
  patterns: Object.fromEntries(SPACE_PROG_PATTERNS.map((p) => [p.name, p])),
  progressions: Object.fromEntries(
    SPACE_PROG_PROGRESSIONS.map((p) => [p.name, p])
  ),
}
