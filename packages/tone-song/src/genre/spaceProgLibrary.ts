import type { Library, Pattern, Progression } from '../types.js'

const SPACE_PROG_PATTERNS: readonly Pattern[] = [
  // --- Drums: spacious Nick Mason half-time / slow-rock pockets (NO frantic EDM rolls) ---
  {
    kind: 'pattern',
    name: 'prog-drums-mason',
    part: 'drums',
    note: 'Spacious Nick Mason half-time pocket with deep ringing snare and ride shimmer.',
    bars: [
      {
        kick: 'X.........o.....',
        snare: '........X.......',
        ride: 'x...o...x...o...',
      },
      {
        kick: 'X.....o...o.....',
        snare: '........X......o',
        ride: 'x...o...x...o...',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-time',
    part: 'drums',
    note: 'Slow-rock 2 & 4 pocket with open breathing ride and warm tom accents.',
    bars: [
      {
        kick: 'X.........x.....',
        snare: '....X.......X...',
        hat: 'x...o...x...o...',
        ride: '................',
        tom: '..............o.',
      },
      {
        kick: 'X.....o...x.....',
        snare: '....X.......X...',
        hat: '................',
        ride: 'x...o...x...o...',
        tom: '................',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-drums-calm',
    part: 'drums',
    note: 'Gentle atmospheric ride & rimshot pulse for verses and bridges.',
    bars: [
      {
        kick: 'x...............',
        rim: '........o.......',
        ride: 'o.......o.......',
      },
      {
        kick: 'x.........o.....',
        rim: '........o.......',
        ride: 'o...o...o.......',
      },
    ],
  },
  // --- Fills: gentle atmospheric tom swells ---
  {
    kind: 'pattern',
    name: 'prog-fill-swell',
    part: 'fill',
    lands: 'ride',
    note: 'Measured Pink Floyd descending tom swell into the next phrase.',
    bars: [
      {
        kick: 'X...............',
        snare: '........x.......',
        tom: '..........o.x.X.',
        ride: 'x...o...........',
      },
    ],
  },
  // --- Bass: deep melodic Roger Waters sustain & slow walking counter-melodies ---
  {
    kind: 'pattern',
    name: 'prog-bass-waters',
    part: 'bass',
    in: 'chord',
    note: 'Deep sustained root-fifth-octave Roger Waters pedal bass.',
    bars: [
      { notes: '1---------..5---', loud: 'X...........o...' },
      { notes: '1-------5---3---', loud: 'X.......o...o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-walk',
    part: 'bass',
    in: 'key',
    note: 'Slow melodic walking counter-melody beneath soaring pads.',
    bars: [
      { notes: '1-------..3-5---', loud: 'X.........o.....' },
      { notes: '5-------4---3---', loud: '........o...o...' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-bass-pedal',
    part: 'bass',
    in: 'chord',
    note: 'Wide, cavernous whole-bar pedal bass for intros and outros.',
    bars: [{ notes: '1---------------', loud: 'o...............' }],
  },
  // --- Chords: lush Hammond B3 / Farfisa / Solina organ & pad swells ---
  {
    kind: 'pattern',
    name: 'prog-chords-organ',
    part: 'chords',
    note: 'Sustained Hammond B3 / Leslie organ swell holding across barlines.',
    bars: [{ chord: 'x---------------' }, { chord: 'o---------------' }],
  },
  {
    kind: 'pattern',
    name: 'prog-chords-breathe',
    part: 'chords',
    note: 'Slow breathing organ chord pulse with gentle half-bar swell.',
    bars: [{ chord: 'x-------o-------' }, { chord: 'x---------------' }],
  },
  // --- Arp / Clean Guitar: Shine On / Breathe echoing open-interval arpeggios ---
  {
    kind: 'pattern',
    name: 'prog-arp-shine',
    part: 'arp',
    in: 'chord',
    note: 'Wide echoing clean-guitar broken chord (1 - 5 - 9 - 3) with generous space.',
    bars: [
      {
        notes: '1---5---9---3---',
        octave: '........^.......',
        loud: '....o...X...o...',
      },
      { notes: '5---3---1-------', loud: '....o...o.......' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-arp-echoes',
    part: 'arp',
    in: 'chord',
    note: 'Floating dotted-feel echoing guitar arpeggio leaving wide open silence.',
    bars: [
      { notes: '1-----5-----3---', loud: '......o.....o...' },
      {
        notes: '5-----9---------',
        octave: '......^.........',
        loud: '......o.........',
      },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-arp-intro',
    part: 'arp',
    in: 'chord',
    note: 'Sparse atmospheric guitar chime for intros and outros.',
    bars: [{ notes: '1-------5-------', loud: 'o.......o.......' }],
  },
  // --- Leads: slow, soaring, vocal David Gilmour phrases (40-55% breathing space) ---
  {
    kind: 'pattern',
    name: 'prog-lead-gilmour',
    part: 'lead',
    in: 'key',
    note: 'Soaring vocal Gilmour phrase with long holds and generous breathing space.',
    bars: [
      { notes: '....5-------8---', loud: '............X...' },
      { notes: '7---5-----------', loud: '....o...........' },
      { notes: '........3---5---', loud: '........o.......' },
      { notes: '1---------------', loud: 'X...............' },
    ],
  },
  {
    kind: 'pattern',
    name: 'prog-lead-horizon',
    part: 'lead',
    in: 'key',
    note: 'Expressive Dorian pentatonic climb with lingering singing sustain.',
    bars: [
      { notes: '1---....3---5---', loud: '........o...X...' },
      { notes: '6-------5-------', loud: 'X.......o.......' },
      { notes: '....8-------6---', loud: '....X.......o...' },
      { notes: '5---------------', loud: 'X...............' },
    ],
  },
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
